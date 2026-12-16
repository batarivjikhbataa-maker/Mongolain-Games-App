import type {
  AiAttachment,
  AiScriptProfile,
  QuestionCategory,
} from '../../types/loreverse';

export interface NormalizedMongolianAnalysis {
  originalQuery: string;
  normalizedQuery: string;
  scriptProfile: AiScriptProfile;
  preferredResponseLanguage: 'mn' | 'en';
  preservedIdentifiers: string[];
  detectedFollowUpReference: boolean;
}

export interface QuestionClassificationResult {
  primaryCategory: QuestionCategory;
  secondaryCategories: QuestionCategory[];
  confidence: number;
  isOpenEnded: boolean;
  matchedSignals: string[];
}

const CYRILLIC_RE = /[\u0400-\u04FF]/;
const LATIN_WORD_RE = /[A-Za-z]/;

// Preserves technical identifiers (CamelCase, snake_case, API paths, package names, URLs, backtick code)
const TECHNICAL_TOKEN_RE =
  /(`[^`]+`|https?:\/\/\S+|[A-Za-z_][A-Za-z0-9_]*\.[A-Za-z0-9_().]+|[A-Za-z]+[A-Z][A-Za-z0-9]*|[a-z]+_[a-z0-9_]+|@[a-z0-9-]+\/[a-z0-9-]+|\b(?:React|TypeScript|JavaScript|Kotlin|Java|Android|Supabase|PostgreSQL|Firebase|SQL|RLS|JWT|API|HTTP|JSON|CSS|HTML|CORS|Deno|Vite|Genshin|Honkai|Star Rail|ZZZ|PUBG|Arlecchino|Furina|Neuvillette|Nahida|Kazuha|Bennett|Firefly|Acheron|Miyabi)\b)/g;

const LATIN_MONGOLIAN_LEXICON: ReadonlyArray<[RegExp, string]> = [
  [/\bsain\s+b(ai|e)?n(u|uu)\b/gi, 'сайн байна уу'],
  [/\byu\s+b(ai)?na\b/gi, 'юу байна'],
  [/\bmedeelel\b/gi, 'мэдээлэл'],
  [/\bmongol\s*heleer\b/gi, 'монгол хэлээр'],
  [/\bmongoloor\b/gi, 'монголоор'],
  [/\borchuul(j|aad|ah|na)?\b/gi, 'орчуул'],
  [/\btailbarla(j|ad|h|na)?\b/gi, 'тайлбарла'],
  [/\bzuvluguu\b/gi, 'зөвлөгөө'],
  [/\byaaj\b|\byaj\b/gi, 'яаж'],
  [/\bherhen\b|\bkherkhen\b/gi, 'хэрхэн'],
  [/\bkhed\b|\bhed\b/gi, 'хэд'],
  [/\byamar\b|\bymar\b/gi, 'ямар'],
  [/\byug\b|\byu\s+ve\b/gi, 'юу вэ'],
  [/\bve\b|\bbe\b/gi, 'вэ'],
  [/\bter\s*n(i)?\b/gi, 'тэр нь'],
  [/\bumnuh\b|\bumno?kh\b/gi, 'өмнөх'],
  [/\bhariult\b/gi, 'хариулт'],
  [/\burgeljluul(eh|eed)?\b/gi, 'үргэлжлүүл'],
  [/\btogloom(iin)?\b/gi, 'тоглоом'],
  [/\bshildeg\b/gi, 'шилдэг'],
  [/\bzarch(ih|lah|iig)?\b|\bzar\b/gi, 'зар'],
  [/\bhuselt\b/gi, 'хүсэлт'],
  [/\bbag(iin)?\b/gi, 'баг'],
  [/\bzevseg\b/gi, 'зэвсэг'],
  [/\bnuuts\s*ug\b/gi, 'нууц үг'],
  [/\bunuudur\b/gi, 'өнөөдөр'],
  [/\bsuuliin\s+uyiin\b/gi, 'сүүлийн үеийн'],
  [/\bshine\s+medee\b/gi, 'шинэ мэдээ'],
  [/\bshine\b/gi, 'шинэ'],
  [/\bmedee\b/gi, 'мэдээ'],
  [/\bashigla(h|j|ad)?\b/gi, 'ашиглах'],
  [/\bbichih\b/gi, 'бичих'],
  [/\bzasah\b/gi, 'засах'],
  [/\baldaa\b/gi, 'алдаа'],
  [/\bbod(oh|ood|log[oa]?)\b/gi, 'бодох'],
  [/\bharii(ya)?\b/gi, 'харья'],
  [/\bsain\b/gi, 'сайн'],
  [/\bbaina\b|\bbna\b|\bbnu\b/gi, 'байна'],
  [/\btuslaa(ch|rai)?\b/gi, 'туслаарай'],
  [/\bdeer\b/gi, 'дээр'],
  [/\bdoor\b/gi, 'доор'],
  [/\bboloh\s*uu\b/gi, 'болох уу'],
  [/\bbolno\b/gi, 'болно'],
  [/\bshalgah\b/gi, 'шалгах'],
  [/\byagad\b|\byagaad\b/gi, 'яагаад'],
];

const COLLOQUIAL_CYRILLIC_REWRITES: ReadonlyArray<[RegExp, string]> = [
  [/(?<![\p{L}\p{N}_])(?:бну|бнү)(?![\p{L}\p{N}_])/giu, 'байна уу'],
  [/(?<![\p{L}\p{N}_])бна(?![\p{L}\p{N}_])/giu, 'байна'],
  [/(?<![\p{L}\p{N}_])юу\s+бн(?![\p{L}\p{N}_])/giu, 'юу байна'],
  [/(?<![\p{L}\p{N}_])(?:яажийн|яажын)(?![\p{L}\p{N}_])/giu, 'яаж байна'],
  [/(?<![\p{L}\p{N}_])яахуу(?![\p{L}\p{N}_])/giu, 'яах вэ'],
  [/(?<![\p{L}\p{N}_])болхүү(?![\p{L}\p{N}_])/giu, 'болох уу'],
  [/(?<![\p{L}\p{N}_])тгүл(?![\p{L}\p{N}_])/giu, 'тэгвэл'],
];

const FOLLOW_UP_PATTERNS: RegExp[] = [
  /^\s*(continue|go on|elaborate|more details?|explain more|why|how so|next step|step \d+)\b/i,
  /\b(that one|this one|the previous|previous answer|above code|earlier|same for|compare it with|convert (?:that|it) to|fix (?:that|it))\b/i,
  /^\s*(?:үргэлжлүүл|цааш нь|дэлгэрүүл|яагаад|тэгвэл|дараагийн алхам)/iu,
  /(?<![\p{L}\p{N}_])(?:тэр нь|тэрний|тэрнийг|өмнөх хариулт|дээрх код|үүнийг|үүнтэй|адилаар|түүний|тэр дүрийн|тэр зарын)(?![\p{L}\p{N}_])/iu,
];

export function extractPreservedIdentifiers(text: string): string[] {
  const matches = text.match(TECHNICAL_TOKEN_RE) ?? [];
  return Array.from(new Set(matches.map((m) => m.trim()).filter(Boolean)));
}

export function normalizeMongolianQuery(
  rawQuery: string,
  uiLanguage: 'mn' | 'en',
): NormalizedMongolianAnalysis {
  const originalQuery = rawQuery.trim();
  const hasCyrillic = CYRILLIC_RE.test(originalQuery);
  const hasLatin = LATIN_WORD_RE.test(originalQuery);

  const preservedIdentifiers = extractPreservedIdentifiers(originalQuery);

  // Protect technical tokens before applying transliteration normalization
  const placeholders: string[] = [];
  let working = originalQuery.replace(TECHNICAL_TOKEN_RE, (match) => {
    const token = `__PRESERVE_${placeholders.length}__`;
    placeholders.push(match);
    return token;
  });

  let latinMnHits = 0;
  for (const [pattern, replacement] of LATIN_MONGOLIAN_LEXICON) {
    if (pattern.test(working)) {
      latinMnHits += 1;
      working = working.replace(pattern, replacement);
    }
  }

  for (const [pattern, replacement] of COLLOQUIAL_CYRILLIC_REWRITES) {
    working = working.replace(pattern, replacement);
  }

  // Restore protected identifiers untouched
  working = working.replace(/__PRESERVE_(\d+)__/g, (_m, idx) => placeholders[Number(idx)] ?? '');

  let scriptProfile: AiScriptProfile = 'other';
  if (hasCyrillic && hasLatin) {
    scriptProfile = 'mn-en-mixed';
  } else if (hasCyrillic) {
    scriptProfile = 'mn-cyrillic';
  } else if (latinMnHits >= 1) {
    scriptProfile = 'mn-latin';
  } else if (hasLatin) {
    scriptProfile = 'en';
  }

  // Decide preferred response language
  let preferredResponseLanguage: 'mn' | 'en' = uiLanguage;
  if (/\b(in english|english please|англи хэлээр|англиар)\b/i.test(originalQuery)) {
    preferredResponseLanguage = 'en';
  } else if (/\b(in mongolian|монгол хэлээр|монголоор|mongol heleer|mongoloor)\b/i.test(originalQuery)) {
    preferredResponseLanguage = 'mn';
  } else if (scriptProfile === 'mn-cyrillic' || scriptProfile === 'mn-latin' || scriptProfile === 'mn-en-mixed') {
    preferredResponseLanguage = 'mn';
  } else if (scriptProfile === 'en') {
    preferredResponseLanguage = 'en';
  }

  const detectedFollowUpReference =
    FOLLOW_UP_PATTERNS.some((re) => re.test(originalQuery)) ||
    FOLLOW_UP_PATTERNS.some((re) => re.test(working));

  return {
    originalQuery,
    normalizedQuery: working.trim(),
    scriptProfile,
    preferredResponseLanguage,
    preservedIdentifiers,
    detectedFollowUpReference,
  };
}

interface CategoryRule {
  category: QuestionCategory;
  keywords: RegExp[];
  weight?: number;
}

const CATEGORY_RULES: readonly CategoryRule[] = [
  {
    category: 'genshin_builds_analysis',
    weight: 3,
    keywords: [
      /\b(genshin|arlecchino|furina|neuvillette|nahida|kazuha|raiden|hu tao|zhongli|bennett|yelan|xingqiu|xiangling|mavuika|xilonen|citlali|spiral abyss|artifact|constellation|c[0-6]r[1-5]|crit\s*rate|crit\s*dmg|crit\s*value|pyro|hydro|electro|dendro|anemo|cryo|geo|teyvat)\b/i,
      /(артефакт|геншин|арлекино|фурина|элемент|констел)/i,
    ],
  },
  {
    category: 'game_rankings_comparisons',
    weight: 2.5,
    keywords: [
      /\b(tier list|ranking|ranked|best\s+\w+\s+(?:in|for)|top\s+\d+|compare|comparison|versus|\bvs\.?\b|better than|meta\s+tier)\b/i,
      /(эрэмбэ|харьцуул|аль нь илүү|шилдэг\s+\d+|топ\s+\d+)/i,
    ],
  },
  {
    category: 'games_guides',
    weight: 2.1,
    keywords: [
      /\b(honkai|star rail|hsr|zenless|zzz|miyabi|firefly|acheron|pubg|mobile legends|mlbb|roblox|valorant|dota|cs2|minecraft|build|loadout|team comp|guide|patch|boss|resin|pity|gacha|marketplace|account)\b/i,
      /(тоглоом|билд|зэвсэг|баг бүрд|гаййд|заавар|патч|зар|хүсэлт|аккаунт)/i,
    ],
  },
  {
    category: 'programming_engineering',
    weight: 2.6,
    keywords: [
      /\b(kotlin|java|typescript|javascript|react|android|jetpack compose|supabase|postgresql|postgres|sql|firebase|firestore|api|rest|graphql|backend|frontend|debug(ging)?|stack trace|nullpointerexception|typeerror|syntax error|unit test|vitest|node:test|async|await|promise|rls|row level security|jwt|cors|edge function|vite|docker|git|regex|regular expression)\b/i,
      /(код|программ|алдаа|дебаг|сервер|өгөгдлийн сан|хүснэгт|функц|компонент)/i,
    ],
  },
  {
    category: 'mathematics',
    weight: 2.8,
    keywords: [
      /(?:^|[\s(])[-+]?\d+(?:\.\d+)?\s*[\+\-\*\/\^%]\s*[-+]?\d+/,
      /\d+(?:\.\d+)?\s*%\s*of\s*[-+]?\d+|\d+(?:\.\d+)?(?:-\s*(?:ийн|ын)|ын|ийн)?\s*\d+(?:\.\d+)?\s*%/i,
      /\b[-+]?\d+(?:\.\d+)?\s*(?:km|mi|miles?|c|f|celsius|fahrenheit|kg|lb|lbs)\s+(?:to|in)\s+(?:km|mi|miles?|c|f|celsius|fahrenheit|kg|lb|lbs)\b/i,
      /\b(calculate|compute|solve|equation|integral|derivative|matrix|probability|percentage|percent|sqrt|logarithm|pythagorean|algebra|geometry|fraction|average|median|variance)\b/i,
      /(бод|тооцоол|хувь|тэгшитгэл|геометр|алгебр|магадлал|язгуур|нийлбэр|үржвэр)/i,
    ],
  },
  {
    category: 'translation_language',
    weight: 2.5,
    keywords: [
      /\b(translate|translation|meaning of|how do you say|in english|in mongolian|grammar|spelling|conjugation|pronunciation|vocabulary|transliterate)\b/i,
      /(орчуул|орчуулга|монгол хэл|англи хэл|утга нь юу|дүрэм|зөв бичих|хэрхэн хэлэх)/i,
    ],
  },
  {
    category: 'science_technology',
    weight: 2.2,
    keywords: [
      /\b(physics|chemistry|biology|quantum|relativity|dna|rna|evolution|gravity|thermodynamics|photosynthesis|neuron|ai model|machine learning|cpu|gpu|semiconductor|astronomy|solar system|climate|energy)\b/i,
      /(физик|хими|биологи|шинжлэх ухаан|технологи|квант|атом|молекул|сансар|гэрэл|дулаан|хиймэл оюун|фотосинтез)/i,
    ],
  },
  {
    category: 'history_geography',
    weight: 2,
    keywords: [
      /\b(history|historical|empire|dynasty|chinggis|genghis|mongol empire|world war|revolution|ancient|century|geography|capital of|continent|mountain|river|population|country|border)\b/i,
      /(түүх|эзэнт гүрэн|чингис|зуун|газарзүй|нийслэл|тив|улс|нуур|мөрөн|уул|хүн ам|дайн)/i,
    ],
  },
  {
    category: 'education_learning',
    weight: 1.8,
    keywords: [
      /\b(study|learn|homework|essay|exam|curriculum|flashcard|explain like|teach me|lesson|course|university|scholarship)\b/i,
      /(сурах|хичээл|шалгалт|гэрийн даалгавар|тайлбарлаж өг|зааж өг|оюутан|тэтгэлэг|ном)/i,
    ],
  },
  {
    category: 'business_entrepreneurship',
    weight: 2,
    keywords: [
      /\b(startup|business plan|marketing|go-to-market|b2b|saas|revenue|customer acquisition|pitch deck|management|branding|strategy|kpi)\b/i,
      /(бизнес|стартап|маркетинг|борлуулалт|менежмент|хэрэглэгч|стратеги|брэнд|компани)/i,
    ],
  },
  {
    category: 'finance_economics',
    weight: 2.1,
    keywords: [
      /\b(finance|economics|inflation|interest rate|gdp|stock|etf|bond|investment|compound interest|budget|tax|exchange rate|currency|crypto|mortgage|roi)\b/i,
      /(санхүү|эдийн засаг|инфляци|хүү|татвар|хөрөнгө оруулалт|ханш|төгрөг|доллар|төсөв|ашиг)/i,
    ],
  },
  {
    category: 'health_wellness',
    weight: 2,
    keywords: [
      /\b(health|wellness|sleep|nutrition|protein|calories|workout|exercise|mental health|stress|hydration|vitamin|symptom|blood pressure|doctor)\b/i,
      /(эрүүл мэнд|нойр|хооллолт|шим тэжээл|дасгал|витамин|стресс|эмч|шинж тэмдэг|жин)/i,
    ],
  },
  {
    category: 'news_current_events',
    weight: 2.4,
    keywords: [
      /\b(latest news|current events?|today'?s|breaking|election|recent update|what happened|live score|stock price today|weather today|this week|this month)\b/i,
      /(?<![\p{L}\p{N}_])(?:мэдээ(?![\p{L}\p{N}_]|лэл)|өнөөдрийн|сүүлийн үеийн|шинэ мэдээ|саяхан болсон|одоогийн байдлаар|энэ долоо хоног)/iu,
    ],
  },
  {
    category: 'anime_manga_entertainment',
    weight: 2.2,
    keywords: [
      /\b(anime|manga|manhwa|webtoon|episode|season|naruto|one piece|jujutsu kaisen|attack on titan|demon slayer|studio ghibli|movie|series|ost|soundtrack)\b/i,
      /(анимэ|манга|кино|цуврал|анги|улирал|дүр|зохиол)/i,
    ],
  },
  {
    category: 'writing_content',
    weight: 2.0,
    keywords: [
      /\b(write\s+(?:an?|the)|draft\s+(?:an?|the))\b/i,
      /\b(cover letter|blog post|email|caption|script|poem|story|rewrite|proofread|summarize|summary|outline)\b/i,
      /(бичиж өг|найруул|имэйл|захидал|нийтлэл|өгүүллэг|товчил|хураангуйл|шүлэг|зохио)/i,
    ],
  },
  {
    category: 'logic_reasoning',
    weight: 2.3,
    keywords: [
      /\b(logic\s*puzzle|syllogism|paradox|deduce|deduction|contradiction|if all .* are .*)\b/i,
      /\b(logic|puzzle|riddle|prove|if and only if|fallacy|brain teaser|strategy analysis)\b/i,
      /(логик|оюуны бодлого|таавар|нотол|зөрчил|шалтгаан|дүгнэлт)/i,
    ],
  },
  {
    category: 'personal_productivity',
    weight: 1.9,
    keywords: [
      /\b(productivity|time management|pomodoro|habit|routine|schedule|to-do|prioritize|focus|procrastination|goal setting|notion)\b/i,
      /(бүтээмж|цаг төлөвлөлт|дадал|төлөвлөгөө|зорилго|анхаарал төвлөр|хуваарь)/i,
    ],
  },
  {
    category: 'image_document_understanding',
    weight: 2.8,
    keywords: [
      /\b(uploaded|attached|attachment|this document|this file|this pdf|this image|this screenshot|extract from|in the picture|read this text)\b/i,
      /(хавсаргасан|энэ файл|энэ баримт|энэ зураг|зураг дээрх|бичиг баримт)/i,
    ],
  },
  {
    category: 'casual_creative',
    weight: 2.2,
    keywords: [
      /(?:^|\s)(hi|hello|hey|good morning|good evening|how are you|thanks|thank you|bye)(?=$|[\s!.?])/i,
      /(?<![\p{L}\p{N}_])(?:сайн байна уу|сайн уу|юу байна|мэнд|баярлалаа)(?![\p{L}\p{N}_])/iu,
      /\b(joke|brainstorm|creative idea|creative|roleplay|fun fact|motivate me)\b/i,
      /(хошигнол|санаа өг|чөлөөт яриа|ярилцъя|урам зориг)/i,
    ],
  },
  {
    category: 'general_knowledge',
    weight: 1.3,
    keywords: [
      /\b(what is|who is|why does|how does|definition of|overview of|difference between|boiling point)\b/i,
      /(гэж юу вэ|хэн бэ|ямар утгатай|яагаад .* вэ|ялгаа нь юу|хэдэн\s+.+\s+вэ|буцлах|градус)/i,
    ],
  },
];

export function classifyQuestion(
  normalizedQuery: string,
  attachments: AiAttachment[] = [],
  conversationHistoryText = '',
): QuestionClassificationResult {
  const combinedSignals: Array<{ category: QuestionCategory; score: number; matches: string[] }> = [];

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    const matches: string[] = [];
    for (const pattern of rule.keywords) {
      const m = normalizedQuery.match(pattern);
      if (m) {
        score += rule.weight ?? 1.5;
        matches.push(m[0]);
      }
    }
    if (score > 0) {
      combinedSignals.push({ category: rule.category, score, matches });
    }
  }

  // Attachments strongly elevate image_document_understanding unless code/math explicitly dominates
  if (attachments.length > 0) {
    const existing = combinedSignals.find((s) => s.category === 'image_document_understanding');
    if (existing) {
      existing.score += 3.5;
      existing.matches.push(`attachment:${attachments.length}`);
    } else {
      combinedSignals.push({
        category: 'image_document_understanding',
        score: 3.5,
        matches: [`attachment:${attachments.length}`],
      });
    }
  }

  // Follow-up context boost if current query has low standalone signal
  if (combinedSignals.length === 0 && conversationHistoryText.trim().length > 0) {
    for (const rule of CATEGORY_RULES) {
      for (const pattern of rule.keywords) {
        const m = conversationHistoryText.match(pattern);
        if (m) {
          combinedSignals.push({
            category: rule.category,
            score: (rule.weight ?? 1) * 0.65,
            matches: [`context:${m[0]}`],
          });
          break;
        }
      }
    }
  }

  combinedSignals.sort((a, b) => b.score - a.score);

  if (combinedSignals.length === 0) {
    return {
      primaryCategory: 'open_ended',
      secondaryCategories: [],
      confidence: 0.45,
      isOpenEnded: true,
      matchedSignals: [],
    };
  }

  const top = combinedSignals[0];
  const secondaryCategories = combinedSignals
    .slice(1, 3)
    .filter((s) => s.score >= 1.5)
    .map((s) => s.category);

  const confidence = Math.min(0.98, Number((0.45 + top.score * 0.14).toFixed(2)));

  return {
    primaryCategory: top.category,
    secondaryCategories,
    confidence,
    isOpenEnded: false,
    matchedSignals: top.matches,
  };
}
