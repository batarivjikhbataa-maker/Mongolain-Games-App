import type {
  AiProviderDiagnostics,
  AiSourceRef,
  AiTaskComplexity,
} from '../../types/loreverse';

export type ProviderId = 'gemini' | 'openai';

export type ErrorClassification = NonNullable<AiProviderDiagnostics['errorClassification']>;

export interface ProviderConfig {
  primaryProvider: ProviderId;
  fallbackProvider?: ProviderId;
  geminiApiKey?: string;
  openaiApiKey?: string;
  geminiModels: Record<AiTaskComplexity, string>;
  openaiModels: Record<AiTaskComplexity, string>;
  timeoutMs: number;
  maxRetries: number;
}

export interface ProviderMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ProviderCallRequest {
  complexity: AiTaskComplexity;
  systemPrompt: string;
  messages: ProviderMessage[];
  enableWebSearch?: boolean;
  inlineImages?: Array<{ mimeType: string; base64Data: string }>;
}

export interface ProviderCallResponse {
  ok: boolean;
  text: string;
  webSources: AiSourceRef[];
  diagnostics: AiProviderDiagnostics;
  errorMessage?: string;
}

export function classifyUpstreamError(status?: number, err?: unknown): ErrorClassification {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (err.name === 'TimeoutError' || err.name === 'AbortError' || msg.includes('timeout')) {
      return 'timeout';
    }
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('econn')) {
      return 'network_error';
    }
  }
  if (status === 429) return 'rate_limit';
  if (status === 401 || status === 403) return 'auth_error';
  if (status === 404) return 'model_not_found';
  if (status === 400) return 'invalid_request';
  if (status && status >= 500) return 'server_error';
  return 'server_error';
}

export function isRetryableClassification(cls: ErrorClassification): boolean {
  return cls === 'timeout' || cls === 'rate_limit' || cls === 'network_error' || cls === 'server_error';
}

export function selectModelForTask(
  provider: ProviderId,
  complexity: AiTaskComplexity,
  config: ProviderConfig,
): string {
  return provider === 'gemini'
    ? config.geminiModels[complexity]
    : config.openaiModels[complexity];
}

function parseDataUrlBase64(dataUrl: string): { mimeType: string; base64Data: string } | null {
  const m = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) return null;
  return {
    mimeType: m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase(),
    base64Data: m[2],
  };
}

export function extractInlineImages(dataUrls: string[]): Array<{ mimeType: string; base64Data: string }> {
  return dataUrls
    .map(parseDataUrlBase64)
    .filter((item): item is { mimeType: string; base64Data: string } => Boolean(item));
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiOnce(
  apiKey: string,
  model: string,
  req: ProviderCallRequest,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<{
  ok: boolean;
  status?: number;
  text?: string;
  webSources: AiSourceRef[];
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  error?: unknown;
}> {
  const contents = req.messages
    .filter((m) => m.role !== 'system')
    .map((m, idx, arr) => {
      const isLastUser = idx === arr.length - 1 && m.role === 'user';
      const parts: Array<Record<string, unknown>> = [{ text: m.content }];
      if (isLastUser && req.inlineImages && req.inlineImages.length > 0) {
        for (const img of req.inlineImages) {
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64Data,
            },
          });
        }
      }
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

  const payload: Record<string, unknown> = {
    systemInstruction: {
      parts: [{ text: req.systemPrompt }],
    },
    contents,
  };

  if (req.enableWebSearch) {
    payload.tools = [{ google_search: {} }];
  }

  try {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      },
    );

    if (!res.ok) {
      return { ok: false, status: res.status, webSources: [], error: new Error(`Gemini HTTP ${res.status}`) };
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

    const candidate = json.candidates?.[0];
    const text = (candidate?.content?.parts ?? [])
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    const webSources: AiSourceRef[] = (candidate?.groundingMetadata?.groundingChunks ?? [])
      .map((ch, idx) =>
        ch.web?.uri
          ? {
              title: ch.web.title || ch.web.uri,
              type: 'web' as const,
              refId: `web-${idx}`,
              url: ch.web.uri,
            }
          : null,
      )
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    if (!text) {
      return { ok: false, status: 502, webSources, error: new Error('Empty Gemini response') };
    }

    return {
      ok: true,
      text,
      webSources,
      promptTokens: json.usageMetadata?.promptTokenCount,
      completionTokens: json.usageMetadata?.candidatesTokenCount,
      totalTokens: json.usageMetadata?.totalTokenCount,
    };
  } catch (err) {
    return { ok: false, webSources: [], error: err };
  }
}

async function callOpenAiOnce(
  apiKey: string,
  model: string,
  req: ProviderCallRequest,
  timeoutMs: number,
  fetchImpl: typeof fetch,
): Promise<{
  ok: boolean;
  status?: number;
  text?: string;
  webSources: AiSourceRef[];
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  error?: unknown;
}> {
  const messagesPayload: Array<Record<string, unknown>> = [
    { role: 'system', content: req.systemPrompt },
    ...req.messages
      .filter((m) => m.role !== 'system')
      .map((m, idx, arr) => {
        const isLastUser = idx === arr.length - 1 && m.role === 'user';
        if (isLastUser && req.inlineImages && req.inlineImages.length > 0) {
          return {
            role: m.role,
            content: [
              { type: 'text', text: m.content },
              ...req.inlineImages.map((img) => ({
                type: 'image_url',
                image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
              })),
            ],
          };
        }
        return { role: m.role, content: m.content };
      }),
  ];

  try {
    const res = await fetchImpl('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: messagesPayload,
      }),
    });

    if (!res.ok) {
      return { ok: false, status: res.status, webSources: [], error: new Error(`OpenAI HTTP ${res.status}`) };
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    const text = json.choices?.[0]?.message?.content?.trim() ?? '';
    if (!text) {
      return { ok: false, status: 502, webSources: [], error: new Error('Empty OpenAI response') };
    }

    return {
      ok: true,
      text,
      webSources: [],
      promptTokens: json.usage?.prompt_tokens,
      completionTokens: json.usage?.completion_tokens,
      totalTokens: json.usage?.total_tokens,
    };
  } catch (err) {
    return { ok: false, webSources: [], error: err };
  }
}

export async function executeWithModularProviders(
  config: ProviderConfig,
  request: ProviderCallRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<ProviderCallResponse> {
  const startedAt = Date.now();
  const providerOrder: ProviderId[] = [];

  const hasKey = (p: ProviderId) =>
    p === 'gemini' ? Boolean(config.geminiApiKey?.trim()) : Boolean(config.openaiApiKey?.trim());

  if (hasKey(config.primaryProvider)) {
    providerOrder.push(config.primaryProvider);
  }
  if (
    config.fallbackProvider &&
    config.fallbackProvider !== config.primaryProvider &&
    hasKey(config.fallbackProvider)
  ) {
    providerOrder.push(config.fallbackProvider);
  }

  if (providerOrder.length === 0) {
    return {
      ok: false,
      text: '',
      webSources: [],
      errorMessage: 'No AI provider credentials configured on server.',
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

  let totalAttempts = 0;
  let lastErrorCls: ErrorClassification = 'server_error';
  let lastErrorMsg = 'All configured AI providers failed.';

  for (let pIdx = 0; pIdx < providerOrder.length; pIdx += 1) {
    const provider = providerOrder[pIdx];
    const model = selectModelForTask(provider, request.complexity, config);
    const apiKey =
      provider === 'gemini' ? config.geminiApiKey!.trim() : config.openaiApiKey!.trim();

    for (let retry = 0; retry <= config.maxRetries; retry += 1) {
      totalAttempts += 1;
      const result =
        provider === 'gemini'
          ? await callGeminiOnce(apiKey, model, request, config.timeoutMs, fetchImpl)
          : await callOpenAiOnce(apiKey, model, request, config.timeoutMs, fetchImpl);

      if (result.ok && result.text) {
        return {
          ok: true,
          text: result.text,
          webSources: result.webSources,
          diagnostics: {
            providerUsed: provider,
            modelUsed: model,
            fallbackUsed: pIdx > 0,
            attempts: totalAttempts,
            promptTokens: result.promptTokens,
            completionTokens: result.completionTokens,
            totalTokens: result.totalTokens,
            latencyMs: Date.now() - startedAt,
          },
        };
      }

      lastErrorCls = classifyUpstreamError(result.status, result.error);
      lastErrorMsg =
        result.error instanceof Error
          ? result.error.message
          : `Provider ${provider} failed (${lastErrorCls})`;

      if (!isRetryableClassification(lastErrorCls) || retry === config.maxRetries) {
        break;
      }

      await sleep(Math.min(1200, 200 * Math.pow(2, retry)));
    }
  }

  return {
    ok: false,
    text: '',
    webSources: [],
    errorMessage: lastErrorMsg,
    diagnostics: {
      providerUsed: 'none',
      modelUsed: selectModelForTask(providerOrder[0], request.complexity, config),
      fallbackUsed: providerOrder.length > 1,
      attempts: totalAttempts,
      errorClassification: lastErrorCls,
      latencyMs: Date.now() - startedAt,
    },
  };
}
