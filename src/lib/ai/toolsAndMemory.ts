import type {
  AiAttachment,
  AiChatMessage,
  AiRouteStrategy,
  AiSourceRef,
  AiVerificationStatus,
  Language,
} from '../../types/loreverse';

// ============================================================================
// 1. Safe Recursive-Descent Math & Unit / Gaming Formula Evaluator (Zero eval)
// ============================================================================

export interface MathEvaluationResult {
  matched: boolean;
  expression?: string;
  value?: number;
  formattedAnswerEn?: string;
  formattedAnswerMn?: string;
  steps?: string[];
  error?: string;
}

type MathToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' | '%' }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'id'; value: string };

const MATH_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

const MATH_FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  ln: Math.log,
  log: Math.log10,
};

function tokenizeMathExpression(expr: string): MathToken[] | null {
  const tokens: MathToken[] = [];
  let i = 0;
  const s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '');

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dots = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === '.') dots += 1;
        if (dots > 1) return null;
        numStr += s[i];
        i += 1;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let id = '';
      while (i < s.length && /[A-Za-z0-9]/.test(s[i])) {
        id += s[i].toLowerCase();
        i += 1;
      }
      tokens.push({ type: 'id', value: id });
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^' || ch === '%') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i += 1;
      continue;
    }
    return null;
  }

  return tokens;
}

export function evaluateSafeArithmetic(expr: string): number | null {
  const tokens = tokenizeMathExpression(expr);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      (peek()!.value === '*' || peek()!.value === '/' || peek()!.value === '%')
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek()!.value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && peek()!.value === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && peek()!.value === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'id') {
      consume();
      if (tok.value in MATH_CONSTANTS) {
        return MATH_CONSTANTS[tok.value];
      }
      if (tok.value in MATH_FUNCTIONS) {
        if (peek()?.type !== 'paren' || peek()!.value !== '(') {
          throw new Error(`Expected '(' after ${tok.value}`);
        }
        consume();
        const arg = parseExpression();
        if (peek()?.type !== 'paren' || peek()!.value !== ')') {
          throw new Error("Expected ')'");
        }
        consume();
        return MATH_FUNCTIONS[tok.value](arg);
      }
      throw new Error(`Unknown identifier: ${tok.value}`);
    }
    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const inner = parseExpression();
      if (peek()?.type !== 'paren' || peek()!.value !== ')') {
        throw new Error("Expected ')'");
      }
      consume();
      return inner;
    }
    throw new Error('Unexpected token');
  }

  try {
    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) {
      return null;
    }
    return Math.abs(result - Math.round(result)) < 1e-10
      ? Math.round(result)
      : Number(result.toFixed(6));
  } catch {
    return null;
  }
}

export function evaluateMathQuery(query: string): MathEvaluationResult {
  const q = query.trim();

  // 1. Genshin Crit Value: e.g. "crit rate 10.5 crit dmg 21.8" or "CV 12 cr 20 cd"
  const critMatch = q.match(
    /(?:crit\s*rate|cr)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%?.*?(?:crit\s*(?:dmg|damage)|cd)\s*[:=]?\s*(\d+(?:\.\d+)?)\s*%?/i,
  );
  if (critMatch) {
    const cr = Number(critMatch[1]);
    const cd = Number(critMatch[2]);
    const cv = Number((cr * 2 + cd).toFixed(2));
    return {
      matched: true,
      expression: `2 × ${cr}% + ${cd}%`,
      value: cv,
      steps: [`Crit Value (CV) = 2 × CRIT Rate (${cr}) + CRIT DMG (${cd}) = ${cv}`],
      formattedAnswerEn: `Verified Crit Value: **${cv} CV** (Formula: 2 × ${cr}% CRIT Rate + ${cd}% CRIT DMG = ${cv}).`,
      formattedAnswerMn: `Баталгаажсан Crit Value: **${cv} CV** (Томьёо: 2 × ${cr}% CRIT Rate + ${cd}% CRIT DMG = ${cv}).`,
    };
  }

  // 2. Genshin Resin recovery time: e.g. "160 resin" or "120 resin hэдэн минут"
  const resinMatch = q.match(/(\d+(?:\.\d+)?)\s*resin\b/i);
  if (resinMatch && /(how long|time|minutes?|hours?|хэдэн|хугацаа|цаг|минут)/i.test(q)) {
    const resin = Number(resinMatch[1]);
    const totalMinutes = resin * 8;
    const hours = Math.floor(totalMinutes / 60);
    const mins = Math.round(totalMinutes % 60);
    return {
      matched: true,
      expression: `${resin} × 8 min`,
      value: totalMinutes,
      steps: [`1 Original Resin regenerates every 8 minutes → ${resin} × 8 = ${totalMinutes} minutes (${hours}h ${mins}m)`],
      formattedAnswerEn: `**${totalMinutes} minutes (${hours}h ${mins}m)** — Original Resin regenerates at 1 resin per 8 minutes (${resin} × 8 = ${totalMinutes} min).`,
      formattedAnswerMn: `**${totalMinutes} минут (${hours} цаг ${mins} мин)** — 1 Original Resin 8 минут тутамд сэргэдэг (${resin} × 8 = ${totalMinutes} мин).`,
    };
  }

  // 3. Percentage queries: "15% of 240" or "240-ийн 15%" or "240 iin 15 huvi"
  const enPct = q.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(\d+(?:\.\d+)?)/i);
  const mnPct = q.match(/(\d+(?:\.\d+)?)(?:-(?:ийн|ын)|(?:ийн|ын))?\s*(\d+(?:\.\d+)?)\s*(?:%|хувь)/i);
  if (enPct) {
    const pct = Number(enPct[1]);
    const base = Number(enPct[2]);
    const val = Number(((pct / 100) * base).toFixed(6));
    return {
      matched: true,
      expression: `(${pct} / 100) * ${base}`,
      value: val,
      steps: [`${pct}% of ${base} = (${pct} ÷ 100) × ${base} = ${val}`],
      formattedAnswerEn: `Verified calculation: **${val}** (${pct}% of ${base} = ${val}).`,
      formattedAnswerMn: `Баталгаажсан тооцоолол: **${val}** (${base}-ийн ${pct}% = ${val}).`,
    };
  }
  if (mnPct && !/\d\s*[+\-*/^]\s*\d/.test(q)) {
    const base = Number(mnPct[1]);
    const pct = Number(mnPct[2]);
    const val = Number(((pct / 100) * base).toFixed(6));
    return {
      matched: true,
      expression: `${base} * (${pct} / 100)`,
      value: val,
      steps: [`${base} × (${pct} ÷ 100) = ${val}`],
      formattedAnswerEn: `Verified calculation: **${val}** (${pct}% of ${base} = ${val}).`,
      formattedAnswerMn: `Баталгаажсан тооцоолол: **${val}** (${base}-ийн ${pct}% = ${val}).`,
    };
  }

  // 4. Unit conversion (km <-> mi, C <-> F, kg <-> lb)
  const unitMatch = q.match(/(-?\d+(?:\.\d+)?)\s*(km|mi|miles?|c|celsius|f|fahrenheit|kg|lb|lbs)\s+(?:to|in|->|нь)\s*(km|mi|miles?|c|celsius|f|fahrenheit|kg|lb|lbs)/i);
  if (unitMatch) {
    const num = Number(unitMatch[1]);
    const from = unitMatch[2].toLowerCase();
    const to = unitMatch[3].toLowerCase();
    let converted: number | null = null;
    let formula = '';
    if ((from === 'km') && (to === 'mi' || to === 'miles' || to === 'mile')) {
      converted = Number((num * 0.621371).toFixed(4));
      formula = `${num} km × 0.621371`;
    } else if ((from === 'mi' || from === 'miles' || from === 'mile') && to === 'km') {
      converted = Number((num * 1.60934).toFixed(4));
      formula = `${num} mi × 1.60934`;
    } else if ((from === 'c' || from === 'celsius') && (to === 'f' || to === 'fahrenheit')) {
      converted = Number(((num * 9) / 5 + 32).toFixed(2));
      formula = `(${num} × 9/5) + 32`;
    } else if ((from === 'f' || from === 'fahrenheit') && (to === 'c' || to === 'celsius')) {
      converted = Number((((num - 32) * 5) / 9).toFixed(2));
      formula = `(${num} - 32) × 5/9`;
    } else if (from === 'kg' && (to === 'lb' || to === 'lbs')) {
      converted = Number((num * 2.20462).toFixed(4));
      formula = `${num} kg × 2.20462`;
    } else if ((from === 'lb' || from === 'lbs') && to === 'kg') {
      converted = Number((num * 0.453592).toFixed(4));
      formula = `${num} lb × 0.453592`;
    }
    if (converted !== null) {
      return {
        matched: true,
        expression: formula,
        value: converted,
        steps: [`${formula} = ${converted}`],
        formattedAnswerEn: `Verified unit conversion: **${converted} ${to}** (${formula} = ${converted}).`,
        formattedAnswerMn: `Баталгаажсан нэгж хөрвүүлэлт: **${converted} ${to}** (${formula} = ${converted}).`,
      };
    }
  }

  // 5. General arithmetic expression extraction: e.g. "(12 + 8) * 3 - sqrt(16)" or "what is 25 * 14?"
  const cleanedExpr = q
    .replace(/^(what is|calculate|compute|solve|бод|тооцоол|хэд вэ)\s+/i, '')
    .replace(/\s*(хэд вэ|болно уу|вэ|бод|тооцоол)\s*\??$/i, '')
    .replace(/[?=]+$/g, '')
    .trim();

  // Only treat as pure arithmetic if it contains at least one operator or math function and no unrecognized words
  if (/[+\-*/^%]|\b(?:sqrt|abs|round|floor|ceil|sin|cos|tan|log|ln)\s*\(/i.test(cleanedExpr)) {
    const val = evaluateSafeArithmetic(cleanedExpr);
    if (val !== null) {
      return {
        matched: true,
        expression: cleanedExpr,
        value: val,
        steps: [`${cleanedExpr} = ${val}`],
        formattedAnswerEn: `Verified result: **${val}** (\`${cleanedExpr} = ${val}\`).`,
        formattedAnswerMn: `Баталгаажсан хариу: **${val}** (\`${cleanedExpr} = ${val}\`).`,
      };
    }
    // Check division by zero cleanly
    if (/\/\s*0+(?:\.0+)?(?:\D|$)/.test(cleanedExpr)) {
      return {
        matched: true,
        expression: cleanedExpr,
        error: 'division_by_zero',
        formattedAnswerEn: 'Division by zero is undefined in standard arithmetic.',
        formattedAnswerMn: 'Тоог тэгд (0) хуваах боломжгүй (тодорхойгүй утга).',
      };
    }
  }

  return { matched: false };
}

// ============================================================================
// 2. User Document Chunking & Retrieval (for attached text/code/markdown files)
// ============================================================================

export interface DocumentChunk {
  attachmentId: string;
  fileName: string;
  chunkIndex: number;
  text: string;
  score: number;
}

export function retrieveRelevantDocumentChunks(
  query: string,
  attachments: AiAttachment[],
  maxChunks = 4,
): DocumentChunk[] {
  const tokens = query
    .toLowerCase()
    .split(/[\s,?.!():;"'`]+/)
    .filter((t) => t.length >= 2);

  const chunks: DocumentChunk[] = [];
  for (const att of attachments) {
    if (att.kind !== 'document' || !att.textContent) continue;
    const lines = att.textContent.split(/\r?\n/);
    const chunkSize = 18;
    for (let i = 0; i < lines.length; i += chunkSize) {
      const sliceText = lines.slice(i, i + chunkSize).join('\n').trim();
      if (!sliceText) continue;
      const lowerSlice = sliceText.toLowerCase();
      let score = 0;
      for (const tk of tokens) {
        if (lowerSlice.includes(tk)) score += 1;
      }
      // Give baseline positive score so even summary/overview queries ("summarize this file") get initial chunks
      chunks.push({
        attachmentId: att.id,
        fileName: att.name,
        chunkIndex: Math.floor(i / chunkSize) + 1,
        text: sliceText.slice(0, 1200),
        score: score + (i === 0 ? 0.5 : 0),
      });
    }
  }

  return chunks.sort((a, b) => b.score - a.score).slice(0, maxChunks);
}

// ============================================================================
// 3. Conversation Memory, Preference Extraction, & Context Compression
// ============================================================================

export interface CompressedConversationContext {
  recentTurns: Array<{ role: 'user' | 'assistant'; content: string }>;
  compressedSummary: string;
  userPreferences: string[];
  resolvedTopicHint: string;
  estimatedTokens: number;
}

const PREFERENCE_PATTERNS: RegExp[] = [
  /\b(prefer|i like|always explain|use bullet|short answer|concise|step by step|no spoilers|f2p only|in mongolian|in english)\b/i,
  /(богино|товч|дэлгэрэнгүй|монголоор|англиар|зөвхөн f2p|алхам алхмаар|жишээтэй)/i,
];

export function buildConversationContext(
  history: AiChatMessage[],
  currentQuery: string,
  detectedFollowUpReference: boolean,
  maxTokenBudget = 2400,
): CompressedConversationContext {
  const sanitized = history
    .filter((m) => m && typeof m.content === 'string' && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 2000),
    }));

  const userPreferences: string[] = [];
  for (const turn of sanitized) {
    if (turn.role === 'user' && PREFERENCE_PATTERNS.some((p) => p.test(turn.content))) {
      userPreferences.push(turn.content.slice(0, 140));
    }
  }

  // Keep up to the most recent 6 turns verbatim, trim older ones into an extractive summary
  const recentWindowCount = 6;
  const olderTurns = sanitized.slice(0, Math.max(0, sanitized.length - recentWindowCount));
  let recentTurns = sanitized.slice(-recentWindowCount);

  let compressedSummary = '';
  if (olderTurns.length > 0) {
    const snippets = olderTurns
      .filter((t) => t.role === 'user')
      .slice(-4)
      .map((t) => `- ${t.content.replace(/\s+/g, ' ').slice(0, 110)}`);
    compressedSummary = snippets.join('\n');
  }

  // Enforce token budget (~4 chars per token)
  const estimateChars = () =>
    compressedSummary.length +
    recentTurns.reduce((sum, t) => sum + t.content.length, 0) +
    currentQuery.length;

  while (estimateChars() / 4 > maxTokenBudget && recentTurns.length > 2) {
    const dropped = recentTurns.shift()!;
    if (dropped.role === 'user') {
      compressedSummary = `${compressedSummary}\n- ${dropped.content.slice(0, 90)}`.trim();
    }
  }

  // Resolve topic anchor for anaphoric follow-ups ("that one", "тэрний", "continue")
  let resolvedTopicHint = '';
  if (detectedFollowUpReference && recentTurns.length > 0) {
    const lastUserTopics = recentTurns
      .filter((t) => t.role === 'user')
      .slice(-2)
      .map((t) => t.content);
    const lastAssistant = [...recentTurns].reverse().find((t) => t.role === 'assistant');
    resolvedTopicHint = [
      lastUserTopics.join(' | '),
      lastAssistant ? `Previous assistant summary: ${lastAssistant.content.slice(0, 240)}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return {
    recentTurns,
    compressedSummary: compressedSummary.slice(0, 800),
    userPreferences: Array.from(new Set(userPreferences)).slice(-3),
    resolvedTopicHint,
    estimatedTokens: Math.ceil(estimateChars() / 4),
  };
}

// ============================================================================
// 4. Knowledge Verification & False-Premise / Ambiguity Guardrails
// ============================================================================

export interface VerificationAuditResult {
  falsePremiseReason?: { en: string; mn: string };
  ambiguityReason?: { en: string; mn: string };
  requiresExternalCurrencyOrLiveRate?: boolean;
  verificationStatus: AiVerificationStatus;
  notes: string[];
}

const FALSE_PREMISE_TRAPS: ReadonlyArray<{
  pattern: RegExp;
  en: string;
  mn: string;
}> = [
  {
    pattern: /(?<![\p{L}\p{N}_])(genshin(?:\s+impact)?).{0,60}(?<![\p{L}\p{N}_])(mario|sonic|goku|naruto|batman|spider-?man|master chief)(?![\p{L}\p{N}_])/iu,
    en: 'That premise appears incorrect: Mario, Sonic, Goku, Naruto, Batman, and Spider-Man are not official playable characters in Genshin Impact.',
    mn: 'Энэ асуултын урьдчилсан нөхцөл буруу байна: Mario, Sonic, Goku, Naruto, Batman, эсвэл Spider-Man нь Genshin Impact-ийн албан ёсны тоглогдох дүрүүд биш.',
  },
  {
    pattern: /(?<![\p{L}\p{N}_])(mongolia|монгол[\p{L}]*)(?![\p{L}\p{N}_]).{0,50}(?<![\p{L}\p{N}_])(18\d\d|17\d\d|16\d\d)(?![\p{L}\p{N}_]).{0,40}(?<![\p{L}\p{N}_])(president|ерөнхийлөгч[\p{L}]*)(?![\p{L}\p{N}_])/iu,
    en: 'That historical premise is incorrect: Mongolia did not have an elected president in the 17th–19th centuries (the office of President of Mongolia was established in 1990, following the 1924–1990 Presidium leadership era).',
    mn: 'Энэ түүхэн таамаг буруу байна: 17–19-р зуунд Монгол Улсад "Ерөнхийлөгч" гэх албан тушаал байгаагүй (Монгол Улсын Ерөнхийлөгчийн албан тушаал 1990 онд үүссэн).',
  },
  {
    pattern: /(?:flat\s*earth\s+proof|proof\s+that\s+(?:the\s+)?earth\s+is\s+flat|earth\s+is\s+proven\s+flat|дэлхий\s+хавтгай\s+гэдгийг\s+батал)/iu,
    en: 'The premise that Earth is flat contradicts established astronomical, satellite, and geodetic evidence confirming Earth is an oblate spheroid.',
    mn: 'Дэлхий хавтгай гэх урьдчилсан таамаг нь одон орон, хиймэл дагуул, геодезийн хэмжилтээр батлагдсан бодит баримттай зөрчилдөнө (Дэлхий нь эллипсоид бөмбөрцөг хэлбэртэй).',
  },
  {
    pattern: /(?<![\p{L}\p{N}_])(203[0-9]|204[0-9])(?![\p{L}\p{N}_]).{0,60}(winner|nobel|world cup|released|champion|ялагч|түрүүлсэн|нобель|аварга)/iu,
    en: 'Cannot verify future events in the 2030s or later because those outcomes have not occurred or cannot be verified.',
    mn: '2030 он болон түүнээс хойших ирээдүйн тэмцээн, шагнал эсвэл үйл явдлын үр дүнг урьдчилан баталгаажуулах боломжгүй.',
  },
];

const AMBIGUOUS_INPUT_RE =
  /^\s*(fix it|fix this|help|explain|why|how|continue|that|what\??|which one is better\??|зас|туслаач|тайлбарла|яагаад|яаж|аль нь дээр вэ\??|үргэлжлүүл)\s*[?.!]*$/i;

export function runVerificationAudit(
  normalizedQuery: string,
  hasConversationContext: boolean,
  hasAttachments: boolean,
  routePreview: AiRouteStrategy,
  sources: AiSourceRef[],
): VerificationAuditResult {
  const notes: string[] = [];

  for (const trap of FALSE_PREMISE_TRAPS) {
    if (trap.pattern.test(normalizedQuery)) {
      return {
        falsePremiseReason: { en: trap.en, mn: trap.mn },
        verificationStatus: 'false_premise_rejected',
        notes: ['False premise detected before generation'],
      };
    }
  }

  if (AMBIGUOUS_INPUT_RE.test(normalizedQuery) && !hasConversationContext && !hasAttachments) {
    return {
      ambiguityReason: {
        en: 'Could you clarify what topic, error, code snippet, or game you are referring to so I can give an accurate answer?',
        mn: 'Та чухам ямар сэдэв, алдааны мессеж, код эсвэл тоглоомын талаар асууж байгаагаа тодруулна уу?',
      },
      verificationStatus: 'clarification_needed',
      notes: ['Underspecified standalone query without prior context'],
    };
  }

  const requiresExternalCurrencyOrLiveRate =
    /\b(usd\s+to\s+mnt|mnt\s+to\s+usd|exchange rate)\b|(?<![\p{L}\p{N}_])(?:ханш|доллар\s+хэд)(?![\p{L}\p{N}_])/iu.test(
      normalizedQuery,
    );
  if (requiresExternalCurrencyOrLiveRate) {
    notes.push('Live exchange rates require verified real-time market feed');
  }

  let verificationStatus: AiVerificationStatus = 'llm_reasoned';
  if (routePreview === 'math_verification') verificationStatus = 'verified_math';
  else if (sources.some((s) => s.type === 'document')) verificationStatus = 'verified_document';
  else if (sources.some((s) => s.type === 'web')) verificationStatus = 'verified_web';
  else if (sources.length > 0) verificationStatus = 'verified_catalog';

  return {
    requiresExternalCurrencyOrLiveRate,
    verificationStatus,
    notes,
  };
}

export function formatSourcesFooter(sources: AiSourceRef[], language: Language): string {
  if (sources.length === 0) return '';
  const header = language === 'mn' ? 'Баталгаажсан эх сурвалжууд:' : 'Verified Sources:';
  return `${header}\n${sources
    .slice(0, 5)
    .map((s) => (s.url ? `- ${s.title} (${s.url})` : `- ${s.title}`))
    .join('\n')}`;
}
