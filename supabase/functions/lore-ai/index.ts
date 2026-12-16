// LOREVERSE Universal Mongol AI Edge Function (`lore-ai`)
// Supports authenticated users (DB-backed multi-turn memory) and guests (strict 5/day quota).
// Implements 20+ category routing, deterministic verification, modular primary/fallback LLM providers
// (Gemini / OpenAI via server env secrets only), web grounding for current events, and optional SSE streaming.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const DEFAULT_GUEST_DAILY_QUOTA = 5;

const ALLOWED_ORIGINS = [
  'https://loreverse-stream-player.pages.dev',
  'https://mongolain-games.pages.dev',
];

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const extraOrigins = (Deno.env.get('CORS_EXTRA_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (ALLOWED_ORIGINS.includes(origin) || extraOrigins.includes(origin)) {
    return true;
  }
  try {
    const parsed = new URL(origin);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.loreverse-stream-player.pages.dev') ||
        parsed.hostname.endsWith('.mongolain-games.pages.dev'))
    ) {
      return true;
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-guest-session-id',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

interface SourceRef {
  title: string;
  type: string;
  refId: string;
  url?: string;
}

const VERIFIED_GAME_GUIDES: Array<{
  id: string;
  game: string;
  keywords: string[];
  title: string;
  summaryMn: string;
  summaryEn: string;
}> = [
  {
    id: 'guide-genshin-arlecchino',
    game: 'Genshin Impact',
    keywords: ['arlecchino', 'pyro', 'genshin', 'билд', 'build', 'artifact', 'crimson'],
    title: 'Genshin Impact · Arlecchino (Pyro Main DPS)',
    summaryMn:
      'Зэвсэг: Crimson Moon’s Semblance (5★) эсвэл White Tassel R5 (F2P). Артефакт: 4pc Fragment of Harmonic Whimsy (Sands: ATK%, Goblet: Pyro DMG, Circlet: CRIT Rate/DMG). Баг: Arlecchino + Yelan/Xingqiu + Bennett + Kazuha/Zhongli.',
    summaryEn:
      'Weapons: Crimson Moon’s Semblance (5★) or White Tassel R5 (F2P). Artifacts: 4pc Fragment of Harmonic Whimsy (ATK% / Pyro DMG / CRIT). Team: Arlecchino + Yelan/Xingqiu + Bennett + Kazuha/Zhongli.',
  },
  {
    id: 'guide-genshin-furina',
    game: 'Genshin Impact',
    keywords: ['furina', 'hydro', 'genshin', 'golden troupe', 'support'],
    title: 'Genshin Impact · Furina (Hydro Sub-DPS / Buffer)',
    summaryMn:
      'Зэвсэг: Splendor of Tranquil Waters эсвэл Fleuve Cendre Ferryman / Favonius Sword. Артефакт: 4pc Golden Troupe (Sands: HP%/ER, Goblet: HP%, Circlet: CRIT). Элементийн дэлбэрэлт (Burst) болон Skill-ийг эхэлж өсгөнө.',
    summaryEn:
      'Weapons: Splendor of Tranquil Waters, Fleuve Cendre Ferryman, or Favonius Sword. Artifacts: 4pc Golden Troupe (HP%/ER / HP% / CRIT). Prioritize Elemental Burst and Skill.',
  },
  {
    id: 'guide-hsr-meta',
    game: 'Honkai: Star Rail',
    keywords: ['honkai', 'star rail', 'hsr', 'acheron', 'firefly', 'feixiao', 'build'],
    title: 'Honkai: Star Rail · Core Team Archetypes',
    summaryMn:
      'Хурд (SPD) болон Energy Regeneration нь Support дүрүүдэд хамгийн чухал. Super Break багт Firefly + Harmony Trailblazer + Ruan Mei + Gallagher; Debuff/Ultimate багт Acheron + Jiaoqiu + Pela + Aventurine тохирно.',
    summaryEn:
      'SPD breakpoints and Energy Regeneration are critical for supports. Firefly Super Break pairs with Harmony Trailblazer + Ruan Mei + Gallagher; Acheron pairs with two Nihility debuffers + sustain.',
  },
  {
    id: 'guide-zzz-meta',
    game: 'Zenless Zone Zero',
    keywords: ['zenless', 'zzz', 'miyabi', 'ellen', 'anomaly', 'bangboo'],
    title: 'Zenless Zone Zero · Combat & Drive Disc Basics',
    summaryMn:
      'Багийг Attack/Anomaly DPS + Stun эсвэл Support дүрээр бүрдүүлж Faction/Attribute Bonus идэвхжүүлнэ. Miyabi (Frost Anomaly) нь Yanagi эсвэл Lycaon + Soukaku-тай хүчтэй хоршдог.',
    summaryEn:
      'Build squads around Attribute/Faction Synergy: Anomaly or Attack carry + Stun + Support. Miyabi pairs effectively with Yanagi or Lycaon + Soukaku.',
  },
];

const FALSE_PREMISE_TRAPS: ReadonlyArray<{ pattern: RegExp; en: string; mn: string }> = [
  {
    pattern: /(?<![\p{L}\p{N}_])(genshin(?:\s+impact)?).{0,60}(?<![\p{L}\p{N}_])(mario|sonic|goku|naruto|batman|spider-?man|master chief)(?![\p{L}\p{N}_])/iu,
    en: 'That premise appears incorrect: Mario, Sonic, Goku, Naruto, Batman, and Spider-Man are not playable characters in Genshin Impact.',
    mn: 'Энэ асуултын урьдчилсан нөхцөл буруу байна: Mario, Sonic, Goku, Naruto, Batman, Spider-Man нар Genshin Impact-ийн дүрүүд биш.',
  },
  {
    pattern: /(?<![\p{L}\p{N}_])(mongolia|монгол[\p{L}]*)(?![\p{L}\p{N}_]).{0,50}(?<![\p{L}\p{N}_])(18\d\d|17\d\d|16\d\d)(?![\p{L}\p{N}_]).{0,40}(?<![\p{L}\p{N}_])(president|ерөнхийлөгч[\p{L}]*)(?![\p{L}\p{N}_])/iu,
    en: 'That historical premise is incorrect: Mongolia did not have an elected president in the 17th–19th centuries (the Presidency of Mongolia was established in 1990).',
    mn: 'Энэ түүхэн таамаг буруу байна: 17–19-р зуунд Монголд Ерөнхийлөгчийн албан тушаал байгаагүй (1990 онд үүссэн).',
  },
  {
    pattern: /(?:flat\s*earth\s+proof|proof\s+that\s+(?:the\s+)?earth\s+is\s+flat|earth\s+is\s+proven\s+flat|дэлхий\s+хавтгай\s+гэдгийг\s+батал)/iu,
    en: 'The premise that Earth is flat contradicts established astronomical, satellite, and geodetic evidence confirming Earth is an oblate spheroid.',
    mn: 'Дэлхий хавтгай гэх таамаг нь одон орон, хиймэл дагуулын батлагдсан баримттай зөрчилдөнө (Дэлхий нь эллипсоид бөмбөрцөг хэлбэртэй).',
  },
  {
    pattern: /(?<![\p{L}\p{N}_])(203[0-9]|204[0-9])(?![\p{L}\p{N}_]).{0,60}(winner|nobel|world cup|released|champion|ялагч|түрүүлсэн|нобель|аварга)/iu,
    en: 'Cannot verify future events in the 2030s or later because those outcomes have not happened.',
    mn: '2030 он болон түүнээс хойших ирээдүйн үйл явдлын үр дүнг баталгаажуулах боломжгүй.',
  },
];

const CREDENTIAL_BLOCK_PATTERNS: RegExp[] = [
  /\b(password|passwd|pwd)\s*[:=]\s*\S+/i,
  /\b(otp|2fa|two[- ]?factor)\s*(code|pin)?\s*[:=]?\s*[0-9]{4,8}/i,
  /\b(recovery|backup)\s*(code|codes|key|phrase)\b/i,
  /(нууц\s*үг|нэвтрэх\s*код|сэргээх\s*код)\s*[:=\-]?\s*\S+/i,
];

type ErrorClassification =
  | 'timeout'
  | 'rate_limit'
  | 'auth_error'
  | 'invalid_request'
  | 'model_not_found'
  | 'network_error'
  | 'server_error';

function classifyHttpError(status?: number, err?: unknown): ErrorClassification {
  if (err instanceof Error) {
    const m = err.message.toLowerCase();
    if (err.name === 'TimeoutError' || err.name === 'AbortError' || m.includes('timeout')) return 'timeout';
    if (m.includes('network') || m.includes('fetch')) return 'network_error';
  }
  if (status === 429) return 'rate_limit';
  if (status === 401 || status === 403) return 'auth_error';
  if (status === 404) return 'model_not_found';
  if (status === 400) return 'invalid_request';
  return 'server_error';
}

function parseSafeDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const m = dataUrl.trim().match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) return null;
  return {
    mimeType: m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase(),
    data: m[2],
  };
}

interface ProviderTurn {
  role: 'user' | 'assistant';
  content: string;
}

async function runModularProviders(params: {
  complexity: 'fast' | 'standard' | 'complex';
  systemPrompt: string;
  turns: ProviderTurn[];
  enableWebSearch: boolean;
  inlineImages: Array<{ mimeType: string; data: string }>;
  providerSettings?: {
    primary_provider?: 'gemini' | 'openai';
    fallback_provider?: 'gemini' | 'openai' | 'none';
    gemini_fast_model?: string; gemini_standard_model?: string; gemini_complex_model?: string;
    openai_fast_model?: string; openai_standard_model?: string; openai_complex_model?: string;
  };
}): Promise<{
  ok: boolean;
  text: string;
  webSources: SourceRef[];
  diagnostics: {
    providerUsed: 'gemini' | 'openai' | 'none';
    modelUsed: string;
    fallbackUsed: boolean;
    attempts: number;
    errorClassification?: ErrorClassification;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    latencyMs: number;
  };
  errorMessage?: string;
}> {
  const startedAt = Date.now();
  const geminiKey = (Deno.env.get('GEMINI_API_KEY') ?? '').trim();
  const openAiKey = (Deno.env.get('OPENAI_API_KEY') ?? '').trim();

  const envPrimary = (params.providerSettings?.primary_provider || Deno.env.get('AI_PRIMARY_PROVIDER') || '').toLowerCase();
  const envFallback = (params.providerSettings?.fallback_provider || Deno.env.get('AI_FALLBACK_PROVIDER') || '').toLowerCase();

  const geminiFast = params.providerSettings?.gemini_fast_model || Deno.env.get('GEMINI_FAST_MODEL') || Deno.env.get('GEMINI_MODEL') || 'gemini-4-hydrogen';
  const geminiStandard = params.providerSettings?.gemini_standard_model || Deno.env.get('GEMINI_MODEL') || 'gemini-4-hydrogen';
  const geminiComplex = params.providerSettings?.gemini_complex_model || Deno.env.get('GEMINI_COMPLEX_MODEL') || geminiStandard;

  const openAiFast = params.providerSettings?.openai_fast_model || Deno.env.get('OPENAI_FAST_MODEL') || Deno.env.get('OPENAI_MODEL') || 'gpt-4o-mini';
  const openAiStandard = params.providerSettings?.openai_standard_model || Deno.env.get('OPENAI_MODEL') || 'gpt-4o-mini';
  const openAiComplex = params.providerSettings?.openai_complex_model || Deno.env.get('OPENAI_COMPLEX_MODEL') || openAiStandard;

  const order: Array<'gemini' | 'openai'> = [];
  const preferredPrimary: 'gemini' | 'openai' =
    envPrimary === 'openai' || (!geminiKey && openAiKey) ? 'openai' : 'gemini';
  const preferredFallback: 'gemini' | 'openai' | undefined =
    envFallback === 'none'
      ? undefined
      : envFallback === 'gemini' || envFallback === 'openai'
        ? (envFallback as 'gemini' | 'openai')
        : preferredPrimary === 'gemini'
          ? 'openai'
          : 'gemini';

  if (preferredPrimary === 'gemini' && geminiKey) order.push('gemini');
  if (preferredPrimary === 'openai' && openAiKey) order.push('openai');
  if (preferredFallback === 'gemini' && geminiKey && !order.includes('gemini')) order.push('gemini');
  if (preferredFallback === 'openai' && openAiKey && !order.includes('openai')) order.push('openai');

  if (order.length === 0) {
    return {
      ok: false,
      text: '',
      webSources: [],
      errorMessage: 'No AI provider keys configured on server',
      diagnostics: {
        providerUsed: 'none',
        modelUsed: 'none',
        fallbackUsed: false,
        attempts: 0,
        errorClassification: 'auth_error',
        latencyMs: Date.now() - startedAt,
      },
    };
  }

  let attempts = 0;
  let lastCls: ErrorClassification = 'server_error';
  let lastErr = 'Upstream AI provider failed';
  const timeoutMs = Number(Deno.env.get('AI_PROVIDER_TIMEOUT_MS') ?? 15000);
  const maxRetries = 1;

  for (let pIdx = 0; pIdx < order.length; pIdx += 1) {
    const provider = order[pIdx];
    const model =
      provider === 'gemini'
        ? params.complexity === 'complex'
          ? geminiComplex
          : params.complexity === 'fast'
            ? geminiFast
            : geminiStandard
        : params.complexity === 'complex'
          ? openAiComplex
          : params.complexity === 'fast'
            ? openAiFast
            : openAiStandard;

    for (let retry = 0; retry <= maxRetries; retry += 1) {
      attempts += 1;
      try {
        if (provider === 'gemini') {
          const contents = params.turns.map((t, idx) => {
            const isLastUser = idx === params.turns.length - 1 && t.role === 'user';
            const parts: Array<Record<string, unknown>> = [{ text: t.content }];
            if (isLastUser && params.inlineImages.length > 0) {
              for (const img of params.inlineImages) {
                parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
              }
            }
            return { role: t.role === 'assistant' ? 'model' : 'user', parts };
          });

          const bodyPayload: Record<string, unknown> = {
            systemInstruction: { parts: [{ text: params.systemPrompt }] },
            contents,
          };
          if (params.enableWebSearch) {
            bodyPayload.tools = [{ google_search: {} }];
          }

          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
            {
              method: 'POST',
              signal: AbortSignal.timeout(timeoutMs),
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiKey,
              },
              body: JSON.stringify(bodyPayload),
            },
          );

          if (!res.ok) {
            lastCls = classifyHttpError(res.status);
            lastErr = `Gemini HTTP ${res.status}`;
            if ((lastCls === 'rate_limit' || lastCls === 'server_error') && retry < maxRetries) {
              await new Promise((r) => setTimeout(r, 300 * (retry + 1)));
              continue;
            }
            break;
          }

          const json = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
              groundingMetadata?: {
                groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
              };
            }>;
            usageMetadata?: {
              promptTokenCount?: number;
              candidatesTokenCount?: number;
              totalTokenCount?: number;
            };
          };

          const cand = json.candidates?.[0];
          const text = (cand?.content?.parts ?? []).map((p) => p.text ?? '').join('').trim();
          const webSources: SourceRef[] = (cand?.groundingMetadata?.groundingChunks ?? [])
            .map((ch, idx) =>
              ch.web?.uri
                ? {
                    title: ch.web.title || ch.web.uri,
                    type: 'web',
                    refId: `web-${idx}`,
                    url: ch.web.uri,
                  }
                : null,
            )
            .filter((x): x is NonNullable<typeof x> => Boolean(x));

          if (text) {
            return {
              ok: true,
              text,
              webSources,
              diagnostics: {
                providerUsed: 'gemini',
                modelUsed: model,
                fallbackUsed: pIdx > 0,
                attempts,
                promptTokens: json.usageMetadata?.promptTokenCount,
                completionTokens: json.usageMetadata?.candidatesTokenCount,
                totalTokens: json.usageMetadata?.totalTokenCount,
                latencyMs: Date.now() - startedAt,
              },
            };
          }
          lastCls = 'server_error';
          lastErr = 'Empty Gemini response';
          break;
        } else {
          const openAiMessages: Array<Record<string, unknown>> = [
            { role: 'system', content: params.systemPrompt },
            ...params.turns.map((t, idx) => {
              const isLastUser = idx === params.turns.length - 1 && t.role === 'user';
              if (isLastUser && params.inlineImages.length > 0) {
                return {
                  role: t.role,
                  content: [
                    { type: 'text', text: t.content },
                    ...params.inlineImages.map((img) => ({
                      type: 'image_url',
                      image_url: { url: `data:${img.mimeType};base64,${img.data}` },
                    })),
                  ],
                };
              }
              return { role: t.role, content: t.content };
            }),
          ];

          const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            signal: AbortSignal.timeout(timeoutMs),
            headers: {
              'Authorization': `Bearer ${openAiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model,
              temperature: 0.2,
              messages: openAiMessages,
            }),
          });

          if (!res.ok) {
            lastCls = classifyHttpError(res.status);
            lastErr = `OpenAI HTTP ${res.status}`;
            if ((lastCls === 'rate_limit' || lastCls === 'server_error') && retry < maxRetries) {
              await new Promise((r) => setTimeout(r, 300 * (retry + 1)));
              continue;
            }
            break;
          }

          const json = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
          };
          const text = json.choices?.[0]?.message?.content?.trim() ?? '';
          if (text) {
            return {
              ok: true,
              text,
              webSources: [],
              diagnostics: {
                providerUsed: 'openai',
                modelUsed: model,
                fallbackUsed: pIdx > 0,
                attempts,
                promptTokens: json.usage?.prompt_tokens,
                completionTokens: json.usage?.completion_tokens,
                totalTokens: json.usage?.total_tokens,
                latencyMs: Date.now() - startedAt,
              },
            };
          }
          lastCls = 'server_error';
          lastErr = 'Empty OpenAI response';
          break;
        }
      } catch (err) {
        lastCls = classifyHttpError(undefined, err);
        lastErr = err instanceof Error ? err.message : 'Provider request error';
        if ((lastCls === 'timeout' || lastCls === 'network_error') && retry < maxRetries) {
          await new Promise((r) => setTimeout(r, 250 * (retry + 1)));
          continue;
        }
        break;
      }
    }
  }

  return {
    ok: false,
    text: '',
    webSources: [],
    errorMessage: lastErr,
    diagnostics: {
      providerUsed: 'none',
      modelUsed: 'none',
      fallbackUsed: order.length > 1,
      attempts,
      errorClassification: lastCls,
      latencyMs: Date.now() - startedAt,
    },
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Server configuration missing' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  try {
    let body: {
      message?: string;
      assistantMode?: 'user' | 'site';
      sitePage?: string;
      language?: 'en' | 'mn';
      conversationId?: string;
      guestSessionId?: string;
      stream?: boolean;
      history?: Array<{ role?: string; content?: string }>;
      compressedSummary?: string;
      userPreferences?: string[];
      routingHints?: {
        category?: string;
        strategy?: string;
        complexity?: 'fast' | 'standard' | 'complex';
        needsWebSearch?: boolean;
        preferredLanguage?: 'en' | 'mn';
        preservedIdentifiers?: string[];
        mathResult?: { expression?: string; value?: number; formattedAnswerEn?: string; formattedAnswerMn?: string };
      };
      documents?: Array<{ name?: string; textContent?: string }>;
      images?: Array<{ name?: string; dataUrl?: string }>;
    };

    try {
      body = (await req.json()) as typeof body;
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON request body' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userMessage = (body.message ?? '').trim();
    const lang: 'en' | 'mn' =
      body.routingHints?.preferredLanguage === 'en'
        ? 'en'
        : body.routingHints?.preferredLanguage === 'mn'
          ? 'mn'
          : body.language === 'en'
            ? 'en'
            : 'mn';

    if (!userMessage || userMessage.length > 4000) {
      return new Response(
        JSON.stringify({
          error:
            lang === 'mn'
              ? 'Асуултаа 1-4000 тэмдэгтийн дотор бичнэ үү.'
              : 'Message must be 1-4000 characters.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (CREDENTIAL_BLOCK_PATTERNS.some((re) => re.test(userMessage))) {
      return new Response(
        JSON.stringify({
          error:
            lang === 'mn'
              ? 'Аюулгүй байдлын шаардлага: Нууц үг, OTP эсвэл сэргээх код оруулахыг хориглоно.'
              : 'Security policy: Passwords, OTP codes, and recovery codes cannot be processed.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Check caller auth
    const authHeader = req.headers.get('authorization') ?? '';
    let userId: string | null = null;
    let actorRole = 'guest';

    if (authHeader.toLowerCase().startsWith('bearer ')) {
      const userClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData } = await userClient.auth.getUser();
      if (userData.user) {
        userId = userData.user.id;
        let resolvedRole = (userData.user.app_metadata?.role as string | undefined) ?? '';
        if (!resolvedRole) {
          const { data: prof } = await adminClient
            .from('profiles')
            .select('role')
            .eq('id', userId)
            .maybeSingle();
          resolvedRole = prof?.role ?? 'user';
        }
        actorRole = resolvedRole;
      }
    }

    const guestSessionId = (body.guestSessionId ?? req.headers.get('x-guest-session-id') ?? 'anon').slice(0, 80);

    const { data: savedAiSettings } = await adminClient
      .from('site_ai_settings')
      .select('ai_enabled, primary_provider, fallback_provider, gemini_fast_model, gemini_standard_model, gemini_complex_model, openai_fast_model, openai_standard_model, openai_complex_model, enable_web_search, guest_daily_limit, system_prompt')
      .eq('id', 1)
      .maybeSingle();
    const aiSettings = savedAiSettings ?? {
      ai_enabled: true, primary_provider: 'gemini', fallback_provider: 'openai',
      gemini_fast_model: 'gemini-4-hydrogen', gemini_standard_model: 'gemini-4-hydrogen', gemini_complex_model: 'gemini-4-hydrogen',
      openai_fast_model: 'gpt-4o-mini', openai_standard_model: 'gpt-4o-mini', openai_complex_model: 'gpt-4o-mini',
      enable_web_search: true, guest_daily_limit: DEFAULT_GUEST_DAILY_QUOTA, system_prompt: '',
    };
    if (!aiSettings.ai_enabled) {
      return new Response(JSON.stringify({ error: lang === 'mn' ? 'Сайтын AI түр унтраалттай байна.' : 'Site AI is temporarily disabled.' }), {
        status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const guestDailyLimit = Math.max(0, Math.min(100, Number(aiSettings.guest_daily_limit ?? DEFAULT_GUEST_DAILY_QUOTA)));

    // Enforce guest quota on server
    let guestQuota = { limit: guestDailyLimit, used: 0, remaining: guestDailyLimit };
    if (!userId) {
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count } = await adminClient
        .from('ai_usage_logs')
        .select('id', { count: 'exact', head: true })
        .eq('endpoint', 'lore-ai')
        .eq('guest_session_id', guestSessionId)
        .eq('status', 'success')
        .gte('created_at', dayAgo);

      const used = count ?? 0;
      if (used >= guestDailyLimit) {
        await adminClient.from('ai_usage_logs').insert({
          user_id: null,
          guest_session_id: guestSessionId,
          endpoint: 'lore-ai',
          actor_role: 'guest',
          status: 'quota_exceeded',
        });

        return new Response(
          JSON.stringify({
            error:
              lang === 'mn'
                ? `Guest хэрэглэгчийн өдрийн хязгаар (${guestDailyLimit}/${guestDailyLimit}) дууссан байна. Нэвтэрч ярианы түүхээ хадгалаарай.`
                : `Guest daily quota (${guestDailyLimit}/${guestDailyLimit}) reached. Sign in to save chat history and continue.`,
            guestQuota: { limit: guestDailyLimit, used, remaining: 0 },
          }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      guestQuota = {
        limit: guestDailyLimit,
        used: used + 1,
        remaining: Math.max(0, guestDailyLimit - (used + 1)),
      };
    }

    // Verify existing conversationId ownership early AND load DB conversation history when authenticated
    let conversationId = body.conversationId ?? null;
    let dbHistoryTurns: ProviderTurn[] = [];
    if (userId && conversationId) {
      const isValidConvUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        conversationId,
      );
      const { data: ownedConv } = isValidConvUuid
        ? await adminClient
            .from('ai_conversations')
            .select('id')
            .eq('id', conversationId)
            .eq('user_id', userId)
            .maybeSingle()
        : { data: null };

      if (!ownedConv) {
        return new Response(JSON.stringify({ error: 'Conversation not found or access denied' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: prevMsgs } = await adminClient
        .from('ai_messages')
        .select('role, content')
        .eq('conversation_id', conversationId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(8);

      if (prevMsgs && prevMsgs.length > 0) {
        dbHistoryTurns = prevMsgs
          .reverse()
          .map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: String(m.content).slice(0, 1500),
          }));
      }
    }

    // Grounded retrieval from Marketplace & Guides
    const lowerQ = userMessage.toLowerCase();
    const { data: listingRows } = await adminClient
      .from('marketplace_listings')
      .select('id, title, game_name, category, price, currency, server_region, account_level, sale_status')
      .eq('moderation_status', 'approved')
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(20);

    const { data: requestRows } = await adminClient
      .from('marketplace_requests')
      .select('id, title, game_name, category, budget_min, budget_max, currency')
      .eq('moderation_status', 'approved')
      .eq('is_active', true)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(15);

    const tokens = lowerQ.split(/\s+/).filter((t) => t.length >= 2);
    const matchedListings = (listingRows ?? []).filter((l) => {
      const hay = `${l.title} ${l.game_name} ${l.category} ${l.server_region ?? ''}`.toLowerCase();
      return tokens.some((tk) => hay.includes(tk)) || /\b(listing|account|market)\b|(зар|аккаунт)/i.test(lowerQ);
    }).slice(0, 4);

    const matchedRequests = (requestRows ?? []).filter((r) => {
      const hay = `${r.title} ${r.game_name} ${r.category}`.toLowerCase();
      return tokens.some((tk) => hay.includes(tk)) || /\brequest\b|хүсэлт/i.test(lowerQ);
    }).slice(0, 4);

    const matchedGuides = VERIFIED_GAME_GUIDES.filter((g) =>
      g.keywords.some((kw) => lowerQ.includes(kw)),
    );

    const safeDocuments = (body.documents ?? [])
      .filter((d) => d && typeof d.textContent === 'string' && d.textContent.trim().length > 0)
      .slice(0, 3)
      .map((d) => ({
        name: String(d.name || 'document.txt').slice(0, 80),
        textContent: String(d.textContent).slice(0, 8000),
      }));

    const inlineImages = (body.images ?? [])
      .slice(0, 3)
      .map((im) => (im?.dataUrl ? parseSafeDataUrl(String(im.dataUrl)) : null))
      .filter((im): im is { mimeType: string; data: string } => Boolean(im));

    const sources: SourceRef[] = [
      ...matchedGuides.map((g) => ({ title: g.title, type: 'guide', refId: g.id })),
      ...matchedListings.map((l) => ({
        title: `${l.title} (${l.game_name} · ${l.price} ${l.currency})`,
        type: 'listing',
        refId: l.id,
      })),
      ...matchedRequests.map((r) => ({
        title: `${r.title} (${r.game_name} · ${r.budget_min}-${r.budget_max} ${r.currency})`,
        type: 'request',
        refId: r.id,
      })),
      ...safeDocuments.map((d, idx) => ({
        title: `${d.name} (Attached Document)`,
        type: 'document',
        refId: `doc-${idx}`,
      })),
    ];

    // Check false-premise traps early before spending LLM tokens
    const falseTrap = FALSE_PREMISE_TRAPS.find((t) => t.pattern.test(userMessage));
    const category = body.routingHints?.category ?? 'open_ended';
    const routeStrategy = body.routingHints?.strategy ?? 'direct_llm';
    const complexity = body.routingHints?.complexity ?? 'standard';
    const needsWebSearch = Boolean(body.routingHints?.needsWebSearch);

    let reply = '';
    let verificationStatus = 'llm_reasoned';
    let diagnostics: Record<string, unknown> = {
      providerUsed: 'deterministic-tool',
      modelUsed: 'server-guardrail-v1',
      fallbackUsed: false,
      attempts: 1,
    };

    if (falseTrap) {
      reply = falseTrap[lang];
      verificationStatus = 'false_premise_rejected';
      sources.unshift({
        title: lang === 'mn' ? 'Баримтын шалгалт · Таамаг няцаалт' : 'Verification · False Premise Check',
        type: 'verification',
        refId: 'verify-false-premise',
      });
    } else if (
      routeStrategy === 'math_verification' &&
      body.routingHints?.mathResult?.value !== undefined
    ) {
      reply =
        (lang === 'mn'
          ? body.routingHints.mathResult.formattedAnswerMn
          : body.routingHints.mathResult.formattedAnswerEn) ||
        `${body.routingHints.mathResult.expression} = ${body.routingHints.mathResult.value}`;
      verificationStatus = 'verified_math';
      sources.unshift({
        title: lang === 'mn' ? 'Шууд математик тооцоолол' : 'Verified Math Calculation',
        type: 'verification',
        refId: 'math-verifier',
      });
    } else {
      // Combine DB history (authoritative for authenticated users) or sanitized client history (guests)
      const clientHistoryTurns: ProviderTurn[] = (body.history ?? [])
        .filter((h) => h && typeof h.content === 'string' && h.content.trim().length > 0)
        .slice(-6)
        .map((h) => ({
          role: h.role === 'assistant' ? 'assistant' : 'user',
          content: String(h.content).slice(0, 1500),
        }));

      const activeHistory = dbHistoryTurns.length > 0 ? dbHistoryTurns : clientHistoryTurns;

      const preservedList = (body.routingHints?.preservedIdentifiers ?? []).slice(0, 20).join(', ');
      const prefsText = (body.userPreferences ?? []).slice(0, 3).join('; ');
      const summaryText = (body.compressedSummary ?? '').slice(0, 600);

      const systemPrompt = [
        body.assistantMode === 'site'
          ? `You are Site AI, the navigation and customer-support assistant for the Mongolain Games platform.`
          : `You are Mongol AI, the universal intelligent assistant inside LOREVERSE.`,
        body.assistantMode === 'site'
          ? [
              `Current page identifier: ${typeof body.sitePage === 'string' && /^[a-z-]{1,40}$/.test(body.sitePage) ? body.sitePage : 'unknown'}.`,
              `Your job is to explain how to use this website and guide visitors to the correct existing section. You are not the general gaming knowledge assistant; direct game strategy or deep factual questions to the dedicated Mongol AI chat.`,
              `Known page routes: home (Нүүр), games (Тоглоомын сан), game-details (Тоглоомын дэлгэрэнгүй), genshin-builds (Guide / Build), community (Community), marketplace (Marketplace), post-listing (Зар оруулах), marketplace-requests (Тоглогчийн хүсэлт), account-marketplace (Аккаунтын зах), profile (Профайл), public-profile (Нийтийн профайл), leaderboard (Чансаа), statistics (Статистик), mongol-ai (Mongol AI), news (Мэдээ), search (Хайлт), achievements (Амжилт), friends (Найзууд), notifications (Мэдэгдэл), admin (Админ самбар).`,
              `Explain only capabilities supported by the current platform context. Do not claim that you submitted a listing, changed account settings, joined a community, paid, approved an ad, or performed any action. Give short step-by-step navigation guidance. If a feature or permission is uncertain, say so and direct the user to the relevant page or support channel.`,
              `Never reveal admin-only workflows to ordinary users as if they can access them. Admin pages require an authorized staff account. Never request passwords, OTP codes, recovery codes, payment card details, or private account credentials.`,
            ].join(' ')
          : '',
        `Respond primarily in ${lang === 'mn' ? 'natural, grammatically accurate Mongolian (Cyrillic)' : 'clear English'}.`,
        `Understand colloquial Mongolian, Cyrillic, Latin transliteration, and mixed Mongolian-English phrasing.`,
        preservedList
          ? `CRITICAL: Keep these technical identifiers, code tokens, and proper names verbatim without translating them: ${preservedList}.`
          : `Preserve all code syntax, API names, SQL/TypeScript/Kotlin identifiers, and game character names verbatim.`,
        `Category: ${category} | Route Strategy: ${routeStrategy}.`,
        routeStrategy === 'programming_reasoning'
          ? `For debugging/engineering questions, use structured steps: 1) Error/Symptom, 2) Root Cause, 3) Impact, 4) Solution, 5) Verification.`
          : '',
        routeStrategy === 'game_knowledge'
          ? `Separate confirmed game mechanics/catalog data from theorycrafting or personal recommendations. Never invent character stats, patch numbers, or abilities.`
          : '',
        `Never fabricate statistics, dates, names, URLs, or sources. If uncertain or unverified, explicitly state the limitation.`,
        aiSettings.system_prompt ? `Additional site owner instructions:\n${String(aiSettings.system_prompt).slice(0, 5000)}` : '',
        prefsText ? `User Preferences (style only, not factual claims): ${prefsText}` : '',
        summaryText ? `Earlier conversation summary:\n${summaryText}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const contextSegments: string[] = [];
      if (matchedGuides.length > 0 || matchedListings.length > 0 || matchedRequests.length > 0) {
        contextSegments.push(
          `Verified LOREVERSE Platform Context:\n${JSON.stringify({
            guides: matchedGuides,
            listings: matchedListings,
            requests: matchedRequests,
          })}`,
        );
      }
      if (safeDocuments.length > 0) {
        contextSegments.push(
          `User Attached Documents:\n${safeDocuments
            .map((d) => `--- ${d.name} ---\n${d.textContent}`)
            .join('\n\n')}`,
        );
      }

      const finalUserTurn =
        contextSegments.length > 0
          ? `${userMessage}\n\n${contextSegments.join('\n\n')}`
          : userMessage;

      const llmRes = await runModularProviders({
        complexity,
        systemPrompt,
        turns: [...activeHistory, { role: 'user', content: finalUserTurn }],
        enableWebSearch: needsWebSearch && aiSettings.enable_web_search,
        inlineImages,
        providerSettings: {
          primary_provider: aiSettings.primary_provider,
          fallback_provider: aiSettings.fallback_provider,
          gemini_fast_model: aiSettings.gemini_fast_model,
          gemini_standard_model: aiSettings.gemini_standard_model,
          gemini_complex_model: aiSettings.gemini_complex_model,
          openai_fast_model: aiSettings.openai_fast_model,
          openai_standard_model: aiSettings.openai_standard_model,
          openai_complex_model: aiSettings.openai_complex_model,
        },
      });

      if (llmRes.ok && llmRes.text) {
        reply = llmRes.text;
        diagnostics = llmRes.diagnostics;
        if (llmRes.webSources.length > 0) {
          sources.push(...llmRes.webSources);
          verificationStatus = 'verified_web';
        } else if (safeDocuments.length > 0) {
          verificationStatus = 'verified_document';
        } else if (matchedGuides.length > 0 || matchedListings.length > 0) {
          verificationStatus = 'verified_catalog';
        }
      } else if (matchedGuides.length > 0 || matchedListings.length > 0 || matchedRequests.length > 0) {
        // Verified catalog-only fallback when LLM provider keys are absent/unavailable
        const parts: string[] = [];
        if (matchedGuides.length > 0) {
          parts.push(
            matchedGuides
              .map((g) => `• ${g.title}: ${lang === 'mn' ? g.summaryMn : g.summaryEn}`)
              .join('\n'),
          );
        }
        if (matchedListings.length > 0) {
          parts.push(
            (lang === 'mn' ? 'Идэвхтэй Marketplace зарууд:\n' : 'Active Marketplace Listings:\n') +
              matchedListings
                .map((l) => `• ${l.title} — ${l.game_name} (${l.price} ${l.currency})`)
                .join('\n'),
          );
        }
        if (matchedRequests.length > 0) {
          parts.push(
            (lang === 'mn' ? 'Хэрэглэгчийн хүсэлтүүд:\n' : 'Player Requests:\n') +
              matchedRequests
                .map((r) => `• ${r.title} — ${r.game_name} (${r.budget_min}–${r.budget_max} ${r.currency})`)
                .join('\n'),
          );
        }
        reply = parts.join('\n\n');
        verificationStatus = 'verified_catalog';
        diagnostics = llmRes.diagnostics;
      } else {
        // Honest failure propagation rather than masking missing keys/provider failure as success
        await adminClient.from('ai_usage_logs').insert({
          user_id: userId,
          guest_session_id: userId ? null : guestSessionId,
          endpoint: 'lore-ai',
          actor_role: actorRole,
          status: 'error',
          error_code: llmRes.diagnostics.errorClassification ?? 'provider_unavailable',
        });

        return new Response(
          JSON.stringify({
            error:
              lang === 'mn'
                ? 'AI модел сервер одоогоор хариу өгөх боломжгүй байна. Та дараа дахин оролдоно уу.'
                : `AI provider unavailable (${llmRes.diagnostics.errorClassification ?? 'error'}).`,
            diagnostics: llmRes.diagnostics,
          }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
    }

    // Persist conversation & messages for logged-in users
    if (userId && body.assistantMode !== 'site') {
      if (!conversationId) {
        const { data: conv } = await adminClient
          .from('ai_conversations')
          .insert({
            user_id: userId,
            title: userMessage.slice(0, 60),
          })
          .select('id')
          .single();
        if (conv?.id) conversationId = conv.id;
      } else {
        await adminClient
          .from('ai_conversations')
          .update({ updated_at: new Date().toISOString() })
          .eq('id', conversationId)
          .eq('user_id', userId);
      }

      if (conversationId) {
        await adminClient.from('ai_messages').insert([
          {
            conversation_id: conversationId,
            user_id: userId,
            role: 'user',
            content: userMessage,
            sources: [],
          },
          {
            conversation_id: conversationId,
            user_id: userId,
            role: 'assistant',
            content: reply,
            sources,
          },
        ]);
      }
    }

    const trackedTokens =
      typeof diagnostics.totalTokens === 'number'
        ? diagnostics.totalTokens
        : Math.ceil((userMessage.length + reply.length) / 4);

    await adminClient.from('ai_usage_logs').insert({
      user_id: userId,
      guest_session_id: userId ? null : guestSessionId,
      endpoint: 'lore-ai',
      actor_role: actorRole,
      status: 'success',
      tokens_used: trackedTokens,
    });

    if (body.stream === true) {
      const encoder = new TextEncoder();
      const words = reply.split(/(\s+)/);
      const stream = new ReadableStream({
        async start(controller) {
          for (let i = 0; i < words.length; i += 4) {
            const chunk = words.slice(i, i + 4).join('');
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'token', delta: chunk })}\n\n`));
          }
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'done',
                reply,
                sources,
                conversationId,
                guestQuota: userId ? null : guestQuota,
                category,
                routeStrategy,
                verificationStatus,
                diagnostics,
                mode: 'live-edge',
              })}\n\n`,
            ),
          );
          controller.close();
        },
      });
      return new Response(stream, {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      });
    }

    return new Response(
      JSON.stringify({
        reply,
        sources,
        conversationId,
        guestQuota: userId ? null : guestQuota,
        category,
        routeStrategy,
        verificationStatus,
        diagnostics,
        mode: 'live-edge',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unexpected lore-ai error';
    await adminClient.from('system_alerts').insert({
      source: 'lore-ai',
      severity: 'error',
      message: errMsg.slice(0, 300),
    });
    return new Response(JSON.stringify({ error: 'Internal AI service error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
