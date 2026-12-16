import type { AiRoutingPlan } from './router';
import { formatSourcesFooter } from './toolsAndMemory';
import type {
  AiProviderDiagnostics,
  AiSourceRef,
  AiVerificationStatus,
  GameItem,
  GenshinBuild,
  Language,
  MarketplaceListing,
  MarketplaceRequest,
  NewsItem,
} from '../../types/loreverse';
import { isPubliclyVisibleListing, isPubliclyVisibleRequest } from '../marketplaceRepo';
import { formatMarketplacePrice } from '../marketplaceSecurity';

export interface LoreKnowledgeContext {
  games: GameItem[];
  builds: GenshinBuild[];
  listings: MarketplaceListing[];
  requests: MarketplaceRequest[];
  news: NewsItem[];
}

export interface UniversalLocalResult {
  reply: string;
  sources: AiSourceRef[];
  verificationStatus: AiVerificationStatus;
  diagnostics: AiProviderDiagnostics;
}

const VERIFIED_GENERAL_FACTS: ReadonlyArray<{
  id: string;
  patterns: RegExp[];
  title: string;
  en: string;
  mn: string;
}> = [
  {
    id: 'sci-water-boiling',
    patterns: [/\b(boiling point of water|water boil)\b/i, /(ус хэдэн градуст буцлах|усны буцлах цэг)/i],
    title: 'Physics · Boiling Point of Water',
    en: 'At standard atmospheric pressure (1 atm / 101.325 kPa), pure liquid water boils at **100°C (212°F / 373.15 K)**. At higher altitudes where air pressure is lower, water boils at a lower temperature.',
    mn: 'Стандарт атмосферийн даралт (1 atm / 101.325 kPa) дээр цэвэр ус **100°C (212°F / 373.15 K)** температурт буцалдаг. Өндөр ууланд агаарын даралт багасдаг тул илүү нам температурт буцална.',
  },
  {
    id: 'sci-photosynthesis',
    patterns: [/\bphotosynthesis\b/i, /фотосинтез/i],
    title: 'Biology · Photosynthesis',
    en: 'Photosynthesis converts light energy, carbon dioxide (CO₂), and water (H₂O) into glucose (C₆H₁₂O₆) and oxygen (O₂) inside chloroplasts: `6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂`.',
    mn: 'Фотосинтез нь ургамлын хлоропластад нарны гэрлийн энерги, нүүрсхүчлийн хий (CO₂) болон усыг (H₂O) глюкоз (C₆H₁₂O₆) ба хүчилтөрөгч (O₂) болгон хувиргах үйл явц: `6CO₂ + 6H₂O + гэрэл → C₆H₁₂O₆ + 6O₂`.',
  },
  {
    id: 'hist-mongol-empire',
    patterns: [/\b(mongol empire|chinggis khan|genghis khan|1206)\b/i, /(их монгол улс|чингис хаан)/i],
    title: 'History · Mongol Empire (1206)',
    en: 'Chinggis Khan unified the nomadic tribes of the Mongolian steppe and founded the Great Mongol State (Ikh Mongol Uls) in **1206**. Across the 13th century it became the largest contiguous land empire in world history.',
    mn: 'Чингис хаан **1206** онд тал нутгийн аймгуудыг нэгтгэн Их Монгол Улсыг байгуулсан бөгөөд 13-р зуунд дэлхийн түүхэн дэх хамгийн том хуурай газрын нэгдмэл эзэнт гүрэн болж өргөжсөн.',
  },
  {
    id: 'hsr-meta',
    patterns: [/\b(honkai|star rail|hsr|acheron|firefly|feixiao|robin|ruan mei)\b/i],
    title: 'Honkai: Star Rail · Verified Archetypes',
    en: 'Verified Honkai: Star Rail team cores:\n• **Confirmed Mechanics**: Break teams scale with Break Effect & SPD breakpoints; Acheron gains Slashed Dream stacks from ally debuff applications.\n• **Recommended Archetypes**: (1) Firefly + Harmony Trailblazer + Ruan Mei + Gallagher; (2) Acheron + 2 Nihility debuffers (Jiaoqiu/Pela/Silver Wolf) + Aventurine/Gallagher.',
    mn: 'Honkai: Star Rail баталгаажсан бүтэц:\n• **Баталгаатай механик**: Break багууд Break Effect ба SPD дээр суурилдаг; Acheron нь багийн гишүүдийн debuff-оор Ultimate цэнэглэдэг.\n• **Санал болгох баг**: (1) Firefly + Harmony Trailblazer + Ruan Mei + Gallagher; (2) Acheron + 2 Nihility debuffer (Jiaoqiu/Pela) + Aventurine/Gallagher.',
  },
  {
    id: 'zzz-meta',
    patterns: [/\b(zenless|zzz|miyabi|ellen|zhu yuan|anomaly|bangboo|drive disc)\b/i],
    title: 'Zenless Zone Zero · Combat Basics',
    en: 'Verified Zenless Zone Zero combat rules:\n• **Confirmed Mechanics**: Matching Attribute or Faction unlocks each Agent’s Additional Ability; Disorder triggers when a different Attribute Anomaly overrides an active one.\n• **Recommended Archetypes**: Anomaly Disorder (Miyabi/Jane + Yanagi/Burnice + Support) or Attack Hypercarry (Ellen/Zhu Yuan + Stun + Support).',
    mn: 'Zenless Zone Zero баталгаажсан зөвлөмж:\n• **Баталгаатай механик**: Ижил Attribute эсвэл Faction-тай дүр хослоход Additional Ability идэвхжинэ.\n• **Санал болгох баг**: Anomaly Disorder (Miyabi + Yanagi/Lycaon + Soukaku) эсвэл Attack + Stun + Support.',
  },
];

const PROGRAMMING_SNIPPETS: ReadonlyArray<{
  id: string;
  patterns: RegExp[];
  title: string;
  en: string;
  mn: string;
}> = [
  {
    id: 'prog-react-useeffect',
    patterns: [/\buseEffect\b/i],
    title: 'React · useEffect Lifecycle & StrictMode',
    en: '1. **Error / Symptom**: `useEffect` fires twice in dev or runs stale closures.\n2. **Root Cause**: React 19 `StrictMode` intentionally double-invokes mount/cleanup in development to catch missing cleanups, or a dependency array is missing/incorrect.\n3. **Impact**: Duplicate network requests, leaked timers/listeners, or stale UI state.\n4. **Solution**: Always return a cleanup function (`AbortController` / `clearTimeout`) and pass accurate dependencies (`[id]`).\n5. **Verification**: Wrap async calls with `let active = true; return () => { active = false; };` and re-run tests.',
    mn: '1. **Асуудал**: Dev горимд `useEffect` 2 удаа ажиллах эсвэл хуучирсан утга унших.\n2. **Үндсэн шалтгаан**: React 19 `StrictMode` нь хөгжүүлэлтийн үед cleanup алдааг илрүүлэхийн тулд mount/unmount-г зориуд давхар дууддаг, эсвэл dependency array дутуу байдаг.\n3. **Нөлөө**: Давхар API дуудалт, timer/listener алдагдал (memory leak).\n4. **Шийдэл**: `AbortController` эсвэл `return () => { active = false; }` cleanup заавал бичнэ.\n5. **Шалгалт**: Cleanup нэмсний дараа `npm run lint` болон unit тестээр баталгаажуулна.',
  },
  {
    id: 'prog-supabase-rls',
    patterns: [/\b(rls|row level security|supabase|postgres|postgresql)\b/i],
    title: 'Supabase & PostgreSQL · RLS & Query Security',
    en: '1. **Symptom**: Unauthorized row modification or `permission denied` errors in PostgreSQL/Supabase.\n2. **Root Cause**: `UPDATE` policies require both `USING` and `WITH CHECK`, and sensitive columns (like `role` or `moderation_status`) need `BEFORE UPDATE` triggers or column grants so row owners cannot self-promote.\n3. **Impact**: Vertical privilege escalation or broken writes.\n4. **Solution**: Enforce `auth.uid() = user_id`, use parameterized queries, and guard immutable/staff-only columns via `SECURITY DEFINER` triggers with `SET search_path = public`.\n5. **Verification**: Test both positive owner updates and negative non-owner/privileged column patches.',
    mn: '1. **Асуудал**: PostgreSQL/Supabase дээр зөвшөөрөлгүй өөрчлөлт эсвэл RLS алдаа гарах.\n2. **Үндсэн шалтгаан**: `UPDATE` бодлого дээр `WITH CHECK` дутуу байх, эсвэл `role`, `moderation_status` зэрэг баганыг `BEFORE UPDATE` trigger-ээр хамгаалаагүй байх.\n3. **Нөлөө**: Эрх хэтрүүлэлт (privilege escalation) эсвэл буруу бичилт.\n4. **Шийдэл**: `auth.uid() = user_id` шалгалт, параметртэй query, мөн `SECURITY DEFINER SET search_path = public` trigger ашиглана.\n5. **Шалгалт**: Энгийн хэрэглэгч болон staff эрхээр тус тусад нь эерэг/сөрөг тестээр шалгана.',
  },
  {
    id: 'prog-kotlin-npe',
    patterns: [/\b(kotlin|nullpointerexception|lateinit|jetpack compose|android)\b/i],
    title: 'Kotlin & Android · Null Safety & Lifecycle',
    en: '1. **Error**: `NullPointerException` / `UninitializedPropertyAccessException` or Compose state crash.\n2. **Root Cause**: Force-unwrapping (`!!`), uninitialized `lateinit var`, or collecting Flows without `collectAsStateWithLifecycle()`.\n3. **Impact**: App crash on configuration changes or background/foreground transitions.\n4. **Solution**: Replace `!!` with safe calls (`?.`) and Elvis (`?:`), initialize `StateFlow` in `ViewModel`, and collect safely in Compose.\n5. **Verification**: Add unit tests for null/empty states and run Android instrumentation/lint checks.',
    mn: '1. **Алдаа**: `NullPointerException` эсвэл `lateinit` зарлагдаагүй алдаа.\n2. **Үндсэн шалтгаан**: `!!` хүчээр задлах оператор, эхлүүлээгүй `lateinit var`, эсвэл Compose дээр lifecycle-гүйгээр `Flow` унших.\n3. **Нөлөө**: Дэлгэц эргүүлэх эсвэл background шилжих үед апп унах.\n4. **Шийдэл**: `!!`-ийн оронд `?.` ба `?:` ашиглаж, `ViewModel` дотор `StateFlow` болон `collectAsStateWithLifecycle()` хэрэглэнэ.\n5. **Шалгалт**: Null/хоосон төлөвийн unit тест нэмж шалгана.',
  },
  {
    id: 'prog-typescript',
    patterns: [/\b(typescript|javascript|async|await|promise)\b/i],
    title: 'TypeScript & Async Error Handling',
    en: '1. **Error**: Unhandled Promise rejection or `TypeError` on `undefined` payloads.\n2. **Root Cause**: Missing `try/catch` around `await`, unchecked `unknown` JSON shapes, or missing `AbortSignal.timeout`.\n3. **Impact**: Silent failures or hung requests.\n4. **Solution**: Type network responses explicitly, validate runtime shapes before reading nested fields, and pass `AbortSignal.timeout(ms)`.\n5. **Verification**: Run `tsc --noEmit` and unit tests covering failure paths.',
    mn: '1. **Алдаа**: Баригдаагүй Promise алдаа эсвэл `undefined` дээрх `TypeError`.\n2. **Үндсэн шалтгаан**: `await` дээр `try/catch` дутуу, гадаад JSON бүтцийг шалгаагүй, эсвэл timeout тохируулаагүй.\n3. **Нөлөө**: Хүсэлт гацах эсвэл алдаа нуугдах.\n4. **Шийдэл**: Буцах төрлийг нарийн тодорхойлж, runtime шалгалт ба `AbortSignal.timeout` ашиглана.\n5. **Шалгалт**: `tsc --noEmit` болон алдааны тохиолдлын тест ажиллуулж баталгаажуулна.',
  },
];

export function matchCatalogSources(
  query: string,
  ctx: LoreKnowledgeContext,
  language: Language,
): {
  sources: AiSourceRef[];
  matchedBuilds: GenshinBuild[];
  matchedGames: GameItem[];
  matchedListings: MarketplaceListing[];
  matchedRequests: MarketplaceRequest[];
  matchedNews: NewsItem[];
} {
  const lower = query.toLowerCase();
  const tokens = lower
    .split(/[\s,?.!()]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  const publicListings = ctx.listings.filter(isPubliclyVisibleListing);
  const publicRequests = ctx.requests.filter(isPubliclyVisibleRequest);

  const matchedGames = ctx.games.filter((g) => {
    const hay = `${g.title} ${g.genre.en} ${g.genre.mn} ${g.summary.en} ${g.summary.mn}`.toLowerCase();
    return tokens.some((tk) => hay.includes(tk));
  });

  const matchedBuilds = ctx.builds.filter((b) => {
    const hay = `${b.characterName} ${b.element} ${b.role} ${b.title.en} ${b.title.mn} ${b.summary.en} ${b.summary.mn}`.toLowerCase();
    return tokens.some((tk) => hay.includes(tk)) || (lower.includes('genshin') && lower.includes('build'));
  });

  const wantsMarket = /\b(listing|account|buy|sell|market)\b|(зар|аккаунт|үнэ)/i.test(lower);
  const wantsRequests = /\b(request)\b|(хүсэлт)/i.test(lower);

  const matchedListings = publicListings.filter((l) => {
    const hay = `${l.title} ${l.gameName} ${l.category} ${l.description} ${l.characterSkinDetails ?? ''} ${l.serverRegion ?? ''}`.toLowerCase();
    return tokens.some((tk) => hay.includes(tk)) || (wantsMarket && !wantsRequests);
  });

  const matchedRequests = publicRequests.filter((r) => {
    const hay = `${r.title} ${r.gameName} ${r.category} ${r.description}`.toLowerCase();
    return tokens.some((tk) => hay.includes(tk)) || wantsRequests;
  });

  const matchedNews = ctx.news.filter((n) => {
    const hay = `${n.title.en} ${n.title.mn} ${n.gameTag} ${n.excerpt.en} ${n.excerpt.mn}`.toLowerCase();
    return tokens.some((tk) => hay.includes(tk));
  });

  const sources: AiSourceRef[] = [
    ...matchedBuilds.slice(0, 3).map((b) => ({
      title: `${b.characterName} — ${b.title[language]} (Patch ${b.patchVersion})`,
      type: 'build' as const,
      refId: b.id,
    })),
    ...matchedGames.slice(0, 3).map((g) => ({
      title: `${g.title} (${g.patchVersion})`,
      type: 'game' as const,
      refId: g.id,
    })),
    ...matchedListings.slice(0, 3).map((l) => ({
      title: `${l.title} · ${formatMarketplacePrice(l.price, l.currency)}`,
      type: 'listing' as const,
      refId: l.id,
    })),
    ...matchedRequests.slice(0, 3).map((r) => ({
      title: `${r.title} (${formatMarketplacePrice(r.budgetMin, r.currency)}–${formatMarketplacePrice(r.budgetMax, r.currency)})`,
      type: 'request' as const,
      refId: r.id,
    })),
    ...matchedNews.slice(0, 2).map((n) => ({
      title: `${n.title[language]} (${n.publishedAt})`,
      type: 'news' as const,
      refId: n.id,
    })),
  ];

  return {
    sources,
    matchedBuilds,
    matchedGames,
    matchedListings,
    matchedRequests,
    matchedNews,
  };
}

export function generateGroundedLocalUniversalReply(params: {
  plan: AiRoutingPlan;
  context: LoreKnowledgeContext;
}): UniversalLocalResult {
  const { plan, context } = params;
  const lang = plan.analysis.preferredResponseLanguage;
  const isMn = lang === 'mn';

  // 1. False premise check
  if (plan.verification.falsePremiseReason) {
    return {
      reply: plan.verification.falsePremiseReason[lang],
      sources: [
        {
          title: isMn ? 'Баримтын шалгалт · Таамаг няцаалт' : 'Verification Guardrail · False Premise Check',
          type: 'verification',
          refId: 'verify-false-premise',
        },
      ],
      verificationStatus: 'false_premise_rejected',
      diagnostics: {
        providerUsed: 'deterministic-tool',
        modelUsed: 'verification-guardrail-v1',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  // 2. Ambiguous question -> concise clarification
  if (plan.verification.ambiguityReason) {
    return {
      reply: plan.verification.ambiguityReason[lang],
      sources: [],
      verificationStatus: 'clarification_needed',
      diagnostics: {
        providerUsed: 'deterministic-tool',
        modelUsed: 'clarification-router-v1',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  // 3. Deterministic math verification
  if (plan.strategy === 'math_verification' && plan.mathResult.matched) {
    const body = isMn
      ? plan.mathResult.formattedAnswerMn!
      : plan.mathResult.formattedAnswerEn!;
    const stepsLine =
      plan.mathResult.steps && plan.mathResult.steps.length > 0
        ? `\n\n${isMn ? 'Бодолтын алхам:' : 'Verification Step:'} ${plan.mathResult.steps.join(' → ')}`
        : '';
    return {
      reply: `${body}${stepsLine}`,
      sources: [
        {
          title: isMn ? 'Математикийн шууд тооцоолол' : 'Deterministic Math Verifier',
          type: 'verification',
          refId: 'math-verifier',
        },
      ],
      verificationStatus: 'verified_math',
      diagnostics: {
        providerUsed: 'deterministic-tool',
        modelUsed: 'safe-math-parser-v1',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  // 4. Document retrieval (user-provided files)
  if (plan.strategy === 'document_retrieval' && plan.documentChunks.length > 0) {
    const docSources: AiSourceRef[] = plan.documentChunks.map((ch) => ({
      title: `${ch.fileName} (Section ${ch.chunkIndex})`,
      type: 'document',
      refId: `${ch.attachmentId}-${ch.chunkIndex}`,
    }));
    const excerpts = plan.documentChunks
      .slice(0, 3)
      .map(
        (ch) =>
          `[${ch.fileName} · #${ch.chunkIndex}]\n${ch.text.slice(0, 420)}${ch.text.length > 420 ? '...' : ''}`,
      )
      .join('\n\n');

    return {
      reply:
        (isMn
          ? `Таны хавсаргасан баримтаас дараах холбогдох хэсгүүдийг шүүж гаргалаа:\n\n${excerpts}`
          : `Retrieved the most relevant sections from your attached document(s):\n\n${excerpts}`) +
        `\n\n${formatSourcesFooter(docSources, lang)}`,
      sources: docSources,
      verificationStatus: 'verified_document',
      diagnostics: {
        providerUsed: 'grounded-local',
        modelUsed: 'document-chunk-retriever-v1',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  // 5. Casual greeting
  if (plan.classification.primaryCategory === 'casual_creative' && plan.analysis.normalizedQuery.length < 40) {
    return {
      reply: isMn
        ? 'Сайн байна уу! Би LOREVERSE-ийн Mongol AI туслах байна. Тоглоомын билд (Genshin, HSR, ZZZ), программчлал, математик тооцоолол, орчуулга эсвэл ерөнхий мэдлэгийн аль ч асуултаар туслахад бэлэн.'
        : 'Hello! I am Mongol AI on LOREVERSE. Ask me about games and builds (Genshin, HSR, ZZZ), programming debugging, verified math, translations, attached files, or general topics.',
      sources: [],
      verificationStatus: 'llm_reasoned',
      diagnostics: {
        providerUsed: 'grounded-local',
        modelUsed: 'universal-local-v2',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  // 6. Catalog & verified knowledge matches
  const catalog = matchCatalogSources(plan.effectiveTopicQuery, context, lang);
  const sections: string[] = [];
  const allSources: AiSourceRef[] = [...catalog.sources];

  if (catalog.matchedBuilds.length > 0) {
    const lines = catalog.matchedBuilds.slice(0, 2).map((b) => {
      const topWeapon = b.weapons[0]?.name ?? '—';
      const topArtifact = b.artifacts[0]?.setName ?? '—';
      return isMn
        ? `• ${b.characterName} (${b.element} · ${b.role}) [Баталгаатай өгөгдөл]: ${b.summary.mn}\n  Зэвсэг: ${topWeapon} · Артефакт: ${topArtifact} · Статус: ${b.status}`
        : `• ${b.characterName} (${b.element} · ${b.role}) [Verified Catalog]: ${b.summary.en}\n  Weapon: ${topWeapon} · Artifact: ${topArtifact} · Status: ${b.status}`;
    });
    sections.push(
      `${isMn ? 'Genshin Impact баталгаажсан мэдээлэл (Catalog):' : 'Verified Genshin Impact Facts (Catalog):'}\n${lines.join('\n')}`,
    );
  }

  const factMatches = VERIFIED_GENERAL_FACTS.filter((f) =>
    f.patterns.some((p) => p.test(plan.effectiveTopicQuery)),
  );
  for (const f of factMatches) {
    sections.push(isMn ? f.mn : f.en);
    allSources.push({ title: f.title, type: 'guide', refId: f.id });
  }

  if (plan.strategy === 'programming_reasoning') {
    const progMatches = PROGRAMMING_SNIPPETS.filter((p) =>
      p.patterns.some((re) => re.test(plan.effectiveTopicQuery)),
    );
    if (progMatches.length > 0) {
      for (const pm of progMatches.slice(0, 2)) {
        sections.push(isMn ? pm.mn : pm.en);
        allSources.push({ title: pm.title, type: 'guide', refId: pm.id });
      }
    }
  }

  if (catalog.matchedGames.length > 0 && catalog.matchedBuilds.length === 0) {
    sections.push(
      `${isMn ? 'Тоглоомын мэдээлэл:' : 'Game Library Facts:'}\n` +
        catalog.matchedGames
          .slice(0, 3)
          .map((g) => `• ${g.title} (${g.patchVersion}) — ${g.summary[lang]} [${g.platforms.join(', ')}]`)
          .join('\n'),
    );
  }

  if (catalog.matchedListings.length > 0) {
    sections.push(
      `${isMn ? 'Идэвхтэй Marketplace зарууд:' : 'Active Marketplace Listings:'}\n` +
        catalog.matchedListings
          .slice(0, 3)
          .map((l) => `• ${l.title} (${l.gameName}) — ${formatMarketplacePrice(l.price, l.currency)}`)
          .join('\n'),
    );
  }

  if (catalog.matchedRequests.length > 0) {
    sections.push(
      `${isMn ? 'Идэвхтэй хүсэлтүүд:' : 'Active Player Requests:'}\n` +
        catalog.matchedRequests
          .slice(0, 3)
          .map(
            (r) =>
              `• ${r.title} (${r.gameName}) — ${formatMarketplacePrice(r.budgetMin, r.currency)}–${formatMarketplacePrice(r.budgetMax, r.currency)}`,
          )
          .join('\n'),
    );
  }

  if (catalog.matchedNews.length > 0 && sections.length < 2) {
    sections.push(
      `${isMn ? 'Холбогдох мэдээ:' : 'Related News:'}\n` +
        catalog.matchedNews
          .slice(0, 2)
          .map((n) => `• ${n.title[lang]} (${n.publishedAt}) — ${n.excerpt[lang]}`)
          .join('\n'),
    );
  }

  if (sections.length > 0) {
    return {
      reply: sections.join('\n\n'),
      sources: allSources,
      verificationStatus: catalog.sources.length > 0 ? 'verified_catalog' : 'llm_reasoned',
      diagnostics: {
        providerUsed: 'grounded-local',
        modelUsed: 'universal-local-v2',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  // 7. Honest uncertainty admission when live LLM / web search is unavailable for an open-ended or live-data query
  if (plan.needsWebSearch || plan.verification.requiresExternalCurrencyOrLiveRate) {
    return {
      reply: isMn
        ? 'Одоогийн байдлаар шууд вэб хайлт болон бодит цагийн мэдээллийн сервер холбогдоогүй (локал горим) байгаа тул өнөөдрийн ханш, мэдээ эсвэл хамгийн сүүлийн үеийн үйл явдлыг таамаглан хариулах боломжгүй.'
        : 'Live web search and real-time server models are currently offline in local mode, so I cannot verify live exchange rates, breaking news, or current events without risking fabricated details.',
      sources: [],
      verificationStatus: 'unverified_uncertainty',
      diagnostics: {
        providerUsed: 'grounded-local',
        modelUsed: 'universal-local-v2',
        fallbackUsed: false,
        attempts: 1,
      },
    };
  }

  return {
    reply: isMn
      ? `Таны "${plan.analysis.originalQuery.slice(0, 80)}" асуултыг (${plan.classification.primaryCategory}) ангилалд таньсан боловч одоогоор амьд серверийн LLM (lore-ai) холбогдоогүй байна. Худал баримт зохиохгүйн тулд сервер идэвхтэй үед бүрэн хариулт өгөх бөгөөд локал горимд математик тооцоолол, код дебаг, хавсаргасан файл болон LOREVERSE тоглоомын баталгаатай мэдээллээр хариулах боломжтой.`
      : `I classified your question under "${plan.classification.primaryCategory}", but the live server LLM (lore-ai) is not connected right now. Rather than fabricating facts, I only provide verified math, code analysis, attached document retrieval, and confirmed LOREVERSE game/marketplace data in offline mode.`,
    sources: [],
    verificationStatus: 'unverified_uncertainty',
    diagnostics: {
      providerUsed: 'grounded-local',
      modelUsed: 'universal-local-v2',
      fallbackUsed: false,
      attempts: 1,
    },
  };
}
