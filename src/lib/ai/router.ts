import {
  classifyQuestion,
  normalizeMongolianQuery,
  type NormalizedMongolianAnalysis,
  type QuestionClassificationResult,
} from './languageAndClassification';
import {
  buildConversationContext,
  evaluateMathQuery,
  retrieveRelevantDocumentChunks,
  runVerificationAudit,
  type CompressedConversationContext,
  type DocumentChunk,
  type MathEvaluationResult,
  type VerificationAuditResult,
} from './toolsAndMemory';
import type {
  AiAttachment,
  AiChatMessage,
  AiRouteStrategy,
  AiSourceRef,
  AiTaskComplexity,
  Language,
} from '../../types/loreverse';

export interface AiRoutingPlan {
  analysis: NormalizedMongolianAnalysis;
  classification: QuestionClassificationResult;
  strategy: AiRouteStrategy;
  complexity: AiTaskComplexity;
  needsWebSearch: boolean;
  mathResult: MathEvaluationResult;
  documentChunks: DocumentChunk[];
  memoryContext: CompressedConversationContext;
  verification: VerificationAuditResult;
  effectiveTopicQuery: string;
}

const CURRENT_INFO_PATTERNS: RegExp[] = [
  /\b(today|yesterday|this week|this month|latest news|current news|breaking news|right now|live score|weather|stock price|exchange rate|who won|current president|current ceo|latest patch|newest patch|patch notes?\s*(?:202[5-9]|5\.[0-9]|6\.[0-9]|3\.[0-9]))\b/i,
  /(өнөөдөр|өчигдөр|энэ долоо хоног|сүүлийн үеийн мэдээ|одоогийн ханш|цаг агаар|шинэ мэдээ|саяхан|хамгийн сүүлийн патч)/i,
];

const EXPLICIT_WEB_SEARCH_PATTERNS: RegExp[] = [
  /\b(search the web|web search|look online|check online|verify online|find current sources|browse the internet)\b/i,
  /(интернэтээс хай|вэбээс хай|интернэтээр шалга|вэбээр шалга|эх сурвалжаас шалга|онлайнаар хай|интернэтээс судал)/i,
];

const STABLE_KNOWLEDGE_EXCLUDE_SEARCH: RegExp[] = [
  /\b(boiling point|speed of light|photosynthesis|pythagorean|newton|einstein|capital of|who invented|define|definition|how does .* work|difference between|in javascript|in typescript|in python|in kotlin|in react|postgresql)\b/i,
  /(буцлах цэг|гэрлийн хурд|фотосинтез|пифагор|нийслэл|гэж юу вэ|ялгаа нь юу|хэрхэн ажилладаг)/i,
];

const COMPLEX_REASONING_PATTERNS: RegExp[] = [
  /\b(architect|architecture|trade-?offs?|step[- ]by[- ]step|compare and contrast|multi[- ]step|proof|derive|optimize|design a system|security audit|migration strategy|debug|root cause|why does .* fail)\b/i,
  /(архитектур|давуу ба сул|алхам алхмаар|нотолгоо|системийн загвар|аюулгүй байдлын аудит|үндсэн шалтгаан|харьцуулж тайлбарла)/i,
];

export function buildAiRoutingPlan(params: {
  query: string;
  uiLanguage: Language;
  history?: AiChatMessage[];
  attachments?: AiAttachment[];
  preMatchedSources?: AiSourceRef[];
  maxContextTokens?: number;
}): AiRoutingPlan {
  const history = params.history ?? [];
  const attachments = params.attachments ?? [];
  const preMatchedSources = params.preMatchedSources ?? [];

  const analysis = normalizeMongolianQuery(params.query, params.uiLanguage);
  const memoryContext = buildConversationContext(
    history,
    analysis.normalizedQuery,
    analysis.detectedFollowUpReference,
    params.maxContextTokens ?? 2400,
  );

  // Combine topic hint when user uses anaphora ("that one", "тэрний", "continue")
  const effectiveTopicQuery = memoryContext.resolvedTopicHint
    ? `${analysis.normalizedQuery}\n${memoryContext.resolvedTopicHint}`
    : analysis.normalizedQuery;

  const historyText = memoryContext.recentTurns.map((t) => t.content).join(' ');
  const classification = classifyQuestion(effectiveTopicQuery, attachments, historyText);

  const mathResult = evaluateMathQuery(analysis.normalizedQuery);
  const documentChunks = retrieveRelevantDocumentChunks(analysis.normalizedQuery, attachments);

  const explicitlyRequestsWebSearch = EXPLICIT_WEB_SEARCH_PATTERNS.some((p) =>
    p.test(analysis.normalizedQuery),
  );
  const wantsCurrentInfo =
    explicitlyRequestsWebSearch ||
    (CURRENT_INFO_PATTERNS.some((p) => p.test(analysis.normalizedQuery)) &&
      !STABLE_KNOWLEDGE_EXCLUDE_SEARCH.some((p) => p.test(analysis.normalizedQuery)));

  // Choose initial routing strategy
  let strategy: AiRouteStrategy = 'direct_llm';
  if (attachments.length > 0 && (documentChunks.length > 0 || attachments.some((a) => a.kind === 'image'))) {
    strategy = 'document_retrieval';
  } else if (mathResult.matched) {
    strategy = 'math_verification';
  } else if (
    !explicitlyRequestsWebSearch &&
    (classification.primaryCategory === 'programming_engineering' ||
    /\b(stack trace|exception|bug|error|debug|kotlin|typescript|react|sql|supabase|postgres|firebase|android|regular expression|regex)\b/i.test(
      effectiveTopicQuery,
    )
    )) {
    strategy = 'programming_reasoning';
  } else if (wantsCurrentInfo || classification.primaryCategory === 'news_current_events') {
    strategy = 'current_info_search';
  } else if (
    classification.primaryCategory === 'genshin_builds_analysis' ||
    classification.primaryCategory === 'games_guides' ||
    classification.primaryCategory === 'game_rankings_comparisons'
  ) {
    strategy = 'game_knowledge';
  } else if (
    classification.primaryCategory === 'logic_reasoning' ||
    COMPLEX_REASONING_PATTERNS.some((p) => p.test(effectiveTopicQuery)) ||
    analysis.normalizedQuery.length > 260
  ) {
    strategy = 'multi_step_reasoning';
  }

  const verification = runVerificationAudit(
    analysis.normalizedQuery,
    memoryContext.recentTurns.length > 0,
    attachments.length > 0,
    strategy,
    preMatchedSources,
  );

  if (verification.falsePremiseReason) {
    strategy = 'uncertainty_honest';
  } else if (verification.ambiguityReason) {
    strategy = 'clarification';
  }

  let complexity: AiTaskComplexity = 'standard';
  if (
    strategy === 'clarification' ||
    strategy === 'math_verification' ||
    (strategy === 'direct_llm' && analysis.normalizedQuery.length < 70)
  ) {
    complexity = 'fast';
  } else if (
    strategy === 'multi_step_reasoning' ||
    strategy === 'programming_reasoning' ||
    attachments.length > 0 ||
    memoryContext.recentTurns.length >= 4
  ) {
    complexity = 'complex';
  }

  const needsWebSearch = strategy === 'current_info_search' && !verification.falsePremiseReason;

  return {
    analysis,
    classification,
    strategy,
    complexity,
    needsWebSearch,
    mathResult,
    documentChunks,
    memoryContext,
    verification,
    effectiveTopicQuery,
  };
}
