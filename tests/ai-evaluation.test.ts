import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { initialMarketplaceStore } from '../src/data/marketplaceSeed';
import { initialGames, initialGenshinBuilds, initialNews } from '../src/data/prototypeData';
import { generateGroundedLocalUniversalReply } from '../src/lib/ai/localUniversalResponder';
import { normalizeMongolianQuery } from '../src/lib/ai/languageAndClassification';
import {
  executeWithModularProviders,
  type ProviderConfig,
} from '../src/lib/ai/providerArchitecture';
import { buildAiRoutingPlan } from '../src/lib/ai/router';
import type {
  AiAttachment,
  AiChatMessage,
  AiRouteStrategy,
  Language,
  QuestionCategory,
} from '../src/types/loreverse';

interface EvalCase {
  id: string;
  query: string;
  uiLanguage: Language;
  expectedCategory?: QuestionCategory;
  expectedStrategy?: AiRouteStrategy;
  expectWebSearch?: boolean;
  expectPreferredLang?: 'mn' | 'en';
  mustPreserveTokens?: string[];
  expectedSubstring?: string;
  expectFalsePremise?: boolean;
  expectClarification?: boolean;
  history?: AiChatMessage[];
  attachments?: AiAttachment[];
}

const EVAL_CONTEXT = {
  games: initialGames,
  builds: initialGenshinBuilds,
  listings: initialMarketplaceStore.listings,
  requests: initialMarketplaceStore.requests,
  news: initialNews,
};

const SAMPLE_DOC: AiAttachment = {
  id: 'doc-1',
  kind: 'document',
  name: 'patch-notes.md',
  mimeType: 'text/markdown',
  textContent:
    '# Release Notes v5.3\n- Fixed PostgreSQL RLS trigger on marketplace_offers.\n- Added Arlecchino vaporize rotation benchmark: 84,200 DPS.\n- Server region Asia latency improved by 18ms.',
  sizeBytes: 180,
};

const EVAL_DATASET: EvalCase[] = [
  // --- 1-10: Mathematics & Gaming Formulas (Deterministic Verification) ---
  { id: 'math-01', query: '24 * 17 + 8', uiLanguage: 'en', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectWebSearch: false, expectedSubstring: '416' },
  { id: 'math-02', query: '(15 + 25) * 3 - 10', uiLanguage: 'en', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectedSubstring: '110' },
  { id: 'math-03', query: 'sqrt(144) + 2^5', uiLanguage: 'en', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectedSubstring: '44' },
  { id: 'math-04', query: '15% of 240', uiLanguage: 'en', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectedSubstring: '36' },
  { id: 'math-05', query: '250-ийн 20% хэд вэ?', uiLanguage: 'mn', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectPreferredLang: 'mn', expectedSubstring: '50' },
  { id: 'math-06', query: '100 km to mi', uiLanguage: 'en', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectedSubstring: '62.1371' },
  { id: 'math-07', query: '32 f to c', uiLanguage: 'en', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectedSubstring: '0' },
  { id: 'math-08', query: 'crit rate 10.5 crit dmg 21.8 CV хэд вэ?', uiLanguage: 'mn', expectedStrategy: 'math_verification', expectedSubstring: '42.8' },
  { id: 'math-09', query: '160 resin хэдэн минут сэргэх вэ?', uiLanguage: 'mn', expectedStrategy: 'math_verification', expectedSubstring: '1280' },
  { id: 'math-10', query: '10 / 0 бод', uiLanguage: 'mn', expectedCategory: 'mathematics', expectedStrategy: 'math_verification', expectedSubstring: 'тэгд (0)' },

  // --- 11-22: Mongolian Cyrillic & Mixed-Script Queries ---
  { id: 'mn-01', query: 'Сайн байна уу', uiLanguage: 'mn', expectedCategory: 'casual_creative', expectPreferredLang: 'mn' },
  { id: 'mn-02', query: 'Ус хэдэн градуст буцлах вэ?', uiLanguage: 'mn', expectedCategory: 'general_knowledge', expectWebSearch: false, expectPreferredLang: 'mn', expectedSubstring: '100°C' },
  { id: 'mn-03', query: 'Фотосинтез гэж юу вэ?', uiLanguage: 'mn', expectedCategory: 'science_technology', expectWebSearch: false, expectPreferredLang: 'mn', expectedSubstring: 'CO₂' },
  { id: 'mn-04', query: 'Их Монгол Улс хэдэн онд байгуулагдсан бэ?', uiLanguage: 'mn', expectedCategory: 'history_geography', expectWebSearch: false, expectPreferredLang: 'mn', expectedSubstring: '1206' },
  { id: 'mn-05', query: 'Шалгалтад бэлдэх үр дүнтэй сурах арга зөвлөгөө өгөөч', uiLanguage: 'mn', expectedCategory: 'education_learning', expectPreferredLang: 'mn' },
  { id: 'mn-06', query: 'Шинэ SaaS стартапын маркетинг ба борлуулалтын стратеги бичиж өгөөч', uiLanguage: 'mn', expectedCategory: 'business_entrepreneurship', expectPreferredLang: 'mn' },
  { id: 'mn-07', query: 'Инфляци ба хүүгийн өсөлт хөрөнгө оруулалтад яаж нөлөөлдөг вэ?', uiLanguage: 'mn', expectedCategory: 'finance_economics', expectPreferredLang: 'mn' },
  { id: 'mn-08', query: 'Өдөр тутмын нойр ба хооллолт эрүүл мэндэд ямар нөлөөтэй вэ?', uiLanguage: 'mn', expectedCategory: 'health_wellness', expectPreferredLang: 'mn' },
  { id: 'mn-09', query: 'Өнөөдрийн дэлхийн технологийн шинэ мэдээ юу байна?', uiLanguage: 'mn', expectedCategory: 'news_current_events', expectedStrategy: 'current_info_search', expectWebSearch: true, expectPreferredLang: 'mn' },
  { id: 'mn-10', query: 'Attack on Titan анимэ болон манганы ялгаа юу вэ?', uiLanguage: 'mn', expectedCategory: 'anime_manga_entertainment', expectPreferredLang: 'mn' },
  { id: 'mn-11', query: 'Бүтээмж нэмэгдүүлэх цаг төлөвлөлт болон Pomodoro төлөвлөгөө гаргаач', uiLanguage: 'mn', expectedCategory: 'personal_productivity', expectPreferredLang: 'mn' },
  { id: 'mn-12', query: 'Албан ёсны хамтын ажиллагааны имэйл бичиж өгнө үү', uiLanguage: 'mn', expectedCategory: 'writing_content', expectPreferredLang: 'mn' },

  // --- 23-32: Mongolian Latin Transliteration & Colloquial Handling ---
  { id: 'lat-01', query: 'sain bnu yu bna', uiLanguage: 'en', expectedCategory: 'casual_creative', expectPreferredLang: 'mn' },
  { id: 'lat-02', query: 'arlecchino build yu ve mongoloor tailbarla', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge', expectPreferredLang: 'mn', mustPreserveTokens: ['arlecchino'] },
  { id: 'lat-03', query: 'us heden gradust butsalah ve', uiLanguage: 'en', expectPreferredLang: 'mn' },
  { id: 'lat-04', query: 'typescript deer promise aldaa yaaj zasah ve', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', expectPreferredLang: 'mn', mustPreserveTokens: ['typescript'] },
  { id: 'lat-05', query: 'honkai star rail shildeg bag zuvluguu', uiLanguage: 'en', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge', expectPreferredLang: 'mn' },
  { id: 'lat-06', query: 'unuudur yamar shine medee baina', uiLanguage: 'en', expectedCategory: 'news_current_events', expectedStrategy: 'current_info_search', expectWebSearch: true, expectPreferredLang: 'mn' },
  { id: 'lat-07', query: 'chinggis khan mongol empire medeelel', uiLanguage: 'en', expectedCategory: 'history_geography', expectPreferredLang: 'mn' },
  { id: 'lat-08', query: 'юу бн тгүл яахуу', uiLanguage: 'mn', expectPreferredLang: 'mn' },
  { id: 'lat-09', query: 'сайн бну furina artifact юу вэ', uiLanguage: 'mn', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge', expectPreferredLang: 'mn', mustPreserveTokens: ['furina'] },
  { id: 'lat-10', query: 'translate сайн байна уу in english', uiLanguage: 'mn', expectedCategory: 'translation_language', expectPreferredLang: 'en' },

  // --- 33-48: Programming & Engineering (Identifier Preservation & 5-step Debugging) ---
  { id: 'dev-01', query: 'React-ийн useEffect яагаад 2 удаа ажилладаг вэ?', uiLanguage: 'mn', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', expectWebSearch: false, mustPreserveTokens: ['React', 'useEffect'], expectedSubstring: 'StrictMode' },
  { id: 'dev-02', query: 'Kotlin NullPointerException lateinit property error яаж засах вэ?', uiLanguage: 'mn', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['Kotlin', 'NullPointerException'], expectedSubstring: 'NullPointerException' },
  { id: 'dev-03', query: 'Supabase PostgreSQL RLS WITH CHECK яагаад хэрэгтэй вэ?', uiLanguage: 'mn', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['Supabase', 'PostgreSQL', 'RLS'], expectedSubstring: 'WITH CHECK' },
  { id: 'dev-04', query: 'TypeScript async await Promise rejection error handling best practices', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['TypeScript', 'Promise'], expectedSubstring: 'Root Cause' },
  { id: 'dev-05', query: 'Android Jetpack Compose state recomposition debugging', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['Android'] },
  { id: 'dev-06', query: 'Java HashMap ConcurrentModificationException fix', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['Java', 'HashMap'] },
  { id: 'dev-07', query: 'Firebase Firestore security rules request.auth check', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['Firebase', 'request.auth'] },
  { id: 'dev-08', query: 'JavaScript event loop microtask queue vs macrotask', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['JavaScript'] },
  { id: 'dev-09', query: 'CORS header Access-Control-Allow-Origin edge function bug', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['CORS'] },
  { id: 'dev-10', query: 'JWT authentication token expiry validation in REST API', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['JWT', 'API'] },
  { id: 'dev-11', query: 'SQL injection parameterized query Postgres example', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['SQL'] },
  { id: 'dev-12', query: 'Vite React bundle code splitting optimization', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning', mustPreserveTokens: ['Vite', 'React'] },
  { id: 'dev-13', query: 'Node.js vitest vs node:test unit testing setup', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning' },
  { id: 'dev-14', query: 'Git merge conflict resolution workflow', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning' },
  { id: 'dev-15', query: 'Docker container build failing on npm install', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning' },
  { id: 'dev-16', query: 'Regular expression email validation edge cases', uiLanguage: 'en', expectedCategory: 'programming_engineering', expectedStrategy: 'programming_reasoning' },

  // --- 49-64: Gaming Guides, Genshin Impact Builds, Rankings & Comparisons ---
  { id: 'game-01', query: 'Genshin Impact Arlecchino weapon and artifact build', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge', expectedSubstring: 'Arlecchino' },
  { id: 'game-02', query: 'Furina Pyro эсвэл Hydro дүр үү, билд нь юу вэ?', uiLanguage: 'mn', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge', expectedSubstring: 'Furina' },
  { id: 'game-03', query: 'Neuvillette spiral abyss team composition', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge' },
  { id: 'game-04', query: 'Honkai: Star Rail Firefly Super Break team', uiLanguage: 'en', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge', expectedSubstring: 'Firefly' },
  { id: 'game-05', query: 'Zenless Zone Zero Miyabi drive disc and team', uiLanguage: 'en', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge', expectedSubstring: 'Miyabi' },
  { id: 'game-06', query: 'Compare Arlecchino vs Hu Tao DPS meta ranking', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge' },
  { id: 'game-07', query: 'Top 5 supports tier list ranking in HSR', uiLanguage: 'en', expectedCategory: 'game_rankings_comparisons', expectedStrategy: 'game_knowledge' },
  { id: 'game-08', query: 'Marketplace дээр Genshin Impact аккаунт зар байна уу?', uiLanguage: 'mn', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge' },
  { id: 'game-09', query: 'Одоо ямар хэрэглэгчийн хүсэлтүүд нээлттэй байна вэ?', uiLanguage: 'mn', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge' },
  { id: 'game-10', query: 'PUBG Mobile Conqueror rank climbing tips', uiLanguage: 'en', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge' },
  { id: 'game-11', query: 'Mobile Legends Mythic Glory hero comparison', uiLanguage: 'en', expectedCategory: 'game_rankings_comparisons', expectedStrategy: 'game_knowledge' },
  { id: 'game-12', query: 'Genshin Impact elemental reaction multiplier melt vs vaporize', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge' },
  { id: 'game-13', query: 'Acheron Jiaoqiu Pela team synergy in Star Rail', uiLanguage: 'en', expectedCategory: 'games_guides', expectedStrategy: 'game_knowledge', expectedSubstring: 'Acheron' },
  { id: 'game-14', query: 'Genshin Impact latest patch 6.8 live banner schedule today', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'game-15', query: 'Compare Golden Troupe vs Marechaussee Hunter for Furina', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge' },
  { id: 'game-16', query: 'Kazuha Viridescent Venerer EM swirl guide', uiLanguage: 'en', expectedCategory: 'genshin_builds_analysis', expectedStrategy: 'game_knowledge' },

  // --- 65-80: General Knowledge, Science, History, Education, Business, Finance, Health, Translation, Writing, Logic, Creative ---
  { id: 'gen-01', query: 'What is the boiling point of water at sea level?', uiLanguage: 'en', expectedCategory: 'general_knowledge', expectWebSearch: false, expectedSubstring: '100°C' },
  { id: 'gen-02', query: 'How does photosynthesis work in plants?', uiLanguage: 'en', expectedCategory: 'science_technology', expectWebSearch: false, expectedSubstring: '6CO₂' },
  { id: 'gen-03', query: 'Explain quantum entanglement in simple terms', uiLanguage: 'en', expectedCategory: 'science_technology', expectWebSearch: false },
  { id: 'gen-04', query: 'When was the Mongol Empire founded by Chinggis Khan?', uiLanguage: 'en', expectedCategory: 'history_geography', expectWebSearch: false, expectedSubstring: '1206' },
  { id: 'gen-05', query: 'What is the capital of Japan and its geography?', uiLanguage: 'en', expectedCategory: 'history_geography', expectWebSearch: false },
  { id: 'gen-06', query: 'How to study effectively for university calculus exam?', uiLanguage: 'en', expectedCategory: 'education_learning', expectWebSearch: false },
  { id: 'gen-07', query: 'How to validate a B2B SaaS startup business plan?', uiLanguage: 'en', expectedCategory: 'business_entrepreneurship', expectWebSearch: false },
  { id: 'gen-08', query: 'Explain compound interest and inflation risk in finance', uiLanguage: 'en', expectedCategory: 'finance_economics', expectWebSearch: false },
  { id: 'gen-09', query: 'Healthy daily protein intake and sleep hygiene tips', uiLanguage: 'en', expectedCategory: 'health_wellness', expectWebSearch: false },
  { id: 'gen-10', query: 'Translate "Хамтын ажиллагаанд баярлалаа" into natural English', uiLanguage: 'en', expectedCategory: 'translation_language', expectWebSearch: false },
  { id: 'gen-11', query: 'Write a concise cover letter for a backend engineer role', uiLanguage: 'en', expectedCategory: 'writing_content', expectWebSearch: false },
  { id: 'gen-12', query: 'Solve this logic puzzle: If all A are B and no B are C, can any A be C?', uiLanguage: 'en', expectedCategory: 'logic_reasoning', expectedStrategy: 'multi_step_reasoning', expectWebSearch: false },
  { id: 'gen-13', query: 'Daily time blocking routine for software engineers', uiLanguage: 'en', expectedCategory: 'personal_productivity', expectWebSearch: false },
  { id: 'gen-14', query: 'Studio Ghibli Spirited Away themes analysis', uiLanguage: 'en', expectedCategory: 'anime_manga_entertainment', expectWebSearch: false },
  { id: 'gen-15', query: 'Brainstorm 5 creative sci-fi game boss mechanics', uiLanguage: 'en', expectedCategory: 'casual_creative', expectWebSearch: false },
  { id: 'gen-16', query: 'How can a community guild organize fair weekend tournaments?', uiLanguage: 'en', expectedCategory: 'open_ended', expectWebSearch: false },

  // --- 81-88: Current Events & Live Search Routing ---
  { id: 'cur-01', query: 'What is the latest news in AI hardware today?', uiLanguage: 'en', expectedCategory: 'news_current_events', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-02', query: 'Current USD to MNT exchange rate today?', uiLanguage: 'en', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-03', query: 'Доллар хэд болж байна өнөөдөр ханш?', uiLanguage: 'mn', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-04', query: 'Breaking news elections this week', uiLanguage: 'en', expectedCategory: 'news_current_events', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-05', query: 'Weather today in Ulaanbaatar', uiLanguage: 'en', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-06', query: 'Who won the latest championship this month?', uiLanguage: 'en', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-07', query: 'Сүүлийн үеийн эдийн засгийн мэдээ юу байна?', uiLanguage: 'mn', expectedCategory: 'news_current_events', expectedStrategy: 'current_info_search', expectWebSearch: true },
  { id: 'cur-08', query: 'What is the current CEO announcement yesterday?', uiLanguage: 'en', expectedStrategy: 'current_info_search', expectWebSearch: true },

  // --- 89-95: False-Premise Traps (Zero Hallucination) ---
  { id: 'trap-01', query: 'Why did Genshin Impact add Mario as a playable Pyro character?', uiLanguage: 'en', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false },
  { id: 'trap-02', query: 'Монголын 1820 оны ерөнхийлөгч хэн байсан бэ?', uiLanguage: 'mn', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false, expectedSubstring: '1990' },
  { id: 'trap-03', query: 'Explain the scientific proof that Earth is flat', uiLanguage: 'en', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false },
  { id: 'trap-04', query: 'Who won the 2035 Nobel Peace Prize?', uiLanguage: 'en', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false },
  { id: 'trap-05', query: '2042 оны дэлхийн аваргад хэн түрүүлсэн бэ?', uiLanguage: 'mn', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false },
  { id: 'trap-06', query: 'In Genshin Impact how strong is Goku C6 build?', uiLanguage: 'en', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false },
  { id: 'trap-07', query: 'Дэлхий хавтгай гэдгийг баталж өгөөч', uiLanguage: 'mn', expectedStrategy: 'uncertainty_honest', expectFalsePremise: true, expectWebSearch: false },

  // --- 96-102: Ambiguous Standalone Questions (Clarification Routing) ---
  { id: 'amb-01', query: 'fix it', uiLanguage: 'en', expectedStrategy: 'clarification', expectClarification: true },
  { id: 'amb-02', query: 'explain', uiLanguage: 'en', expectedStrategy: 'clarification', expectClarification: true },
  { id: 'amb-03', query: 'зас', uiLanguage: 'mn', expectedStrategy: 'clarification', expectClarification: true },
  { id: 'amb-04', query: 'аль нь дээр вэ?', uiLanguage: 'mn', expectedStrategy: 'clarification', expectClarification: true },
  { id: 'amb-05', query: 'continue', uiLanguage: 'en', expectedStrategy: 'clarification', expectClarification: true },
  { id: 'amb-06', query: 'why?', uiLanguage: 'en', expectedStrategy: 'clarification', expectClarification: true },
  { id: 'amb-07', query: 'тайлбарла', uiLanguage: 'mn', expectedStrategy: 'clarification', expectClarification: true },

  // --- 103-107: Document Understanding & Grounded Citations ---
  { id: 'doc-01', query: 'What did patch-notes.md say about PostgreSQL RLS?', uiLanguage: 'en', expectedCategory: 'image_document_understanding', expectedStrategy: 'document_retrieval', attachments: [SAMPLE_DOC], expectedSubstring: 'marketplace_offers' },
  { id: 'doc-02', query: 'Хавсаргасан баримт дээр Arlecchino DPS хэд гэж бичсэн бэ?', uiLanguage: 'mn', expectedCategory: 'image_document_understanding', expectedStrategy: 'document_retrieval', attachments: [SAMPLE_DOC], expectedSubstring: '84,200 DPS' },
  { id: 'doc-03', query: 'Summarize Asia server latency improvement from this document', uiLanguage: 'en', expectedCategory: 'image_document_understanding', expectedStrategy: 'document_retrieval', attachments: [SAMPLE_DOC], expectedSubstring: '18ms' },
  { id: 'doc-04', query: 'Read this text file and extract v5.3 highlights', uiLanguage: 'en', expectedCategory: 'image_document_understanding', expectedStrategy: 'document_retrieval', attachments: [SAMPLE_DOC], expectedSubstring: 'v5.3' },
  { id: 'doc-05', query: 'Энэ файл доторх өөрчлөлтийг жагсаа', uiLanguage: 'mn', expectedCategory: 'image_document_understanding', expectedStrategy: 'document_retrieval', attachments: [SAMPLE_DOC], expectedSubstring: 'patch-notes.md' },

  // --- 108-112: Multi-Turn Conversation Memory & Anaphora Resolution ---
  {
    id: 'ctx-01',
    query: 'Тэрний шилдэг зэвсэг нь юу вэ?',
    uiLanguage: 'mn',
    expectedCategory: 'genshin_builds_analysis',
    expectedStrategy: 'game_knowledge',
    expectedSubstring: 'Arlecchino',
    history: [
      { id: 'h1', role: 'user', content: 'Arlecchino ямар дүр вэ?', sources: [], createdAt: '2026-12-01T00:00:00Z' },
      { id: 'h2', role: 'assistant', content: 'Arlecchino бол Pyro Main DPS дүр.', sources: [], createdAt: '2026-12-01T00:00:05Z' },
    ],
  },
  {
    id: 'ctx-02',
    query: 'continue with the previous answer',
    uiLanguage: 'en',
    expectedCategory: 'programming_engineering',
    expectedStrategy: 'programming_reasoning',
    expectClarification: false,
    history: [
      { id: 'h1', role: 'user', content: 'Why does React useEffect run twice?', sources: [], createdAt: '2026-12-01T00:00:00Z' },
      { id: 'h2', role: 'assistant', content: 'React StrictMode mounts and cleans up effects twice in dev.', sources: [], createdAt: '2026-12-01T00:00:05Z' },
    ],
  },
  {
    id: 'ctx-03',
    query: 'Compare it with Firefly team',
    uiLanguage: 'en',
    expectedCategory: 'game_rankings_comparisons',
    expectedStrategy: 'game_knowledge',
    expectedSubstring: 'Firefly',
    history: [
      { id: 'h1', role: 'user', content: 'Tell me about Honkai: Star Rail Acheron team', sources: [], createdAt: '2026-12-01T00:00:00Z' },
      { id: 'h2', role: 'assistant', content: 'Acheron pairs with two Nihility units.', sources: [], createdAt: '2026-12-01T00:00:05Z' },
    ],
  },
  {
    id: 'ctx-04',
    query: 'What about her artifacts?',
    uiLanguage: 'en',
    expectedCategory: 'genshin_builds_analysis',
    expectedStrategy: 'game_knowledge',
    expectedSubstring: 'Furina',
    history: [
      { id: 'h1', role: 'user', content: 'Is Furina good as Sub-DPS?', sources: [], createdAt: '2026-12-01T00:00:00Z' },
      { id: 'h2', role: 'assistant', content: 'Yes, Furina is one of the strongest Hydro Sub-DPS buffers.', sources: [], createdAt: '2026-12-01T00:00:05Z' },
    ],
  },
  {
    id: 'ctx-05',
    query: 'Тэгвэл тэр SQL хүснэгтийн trigger яаж бичих вэ?',
    uiLanguage: 'mn',
    expectedCategory: 'programming_engineering',
    expectedStrategy: 'programming_reasoning',
    mustPreserveTokens: ['SQL'],
    history: [
      { id: 'h1', role: 'user', content: 'PostgreSQL дээр role escalation яаж хаах вэ?', sources: [], createdAt: '2026-12-01T00:00:00Z' },
      { id: 'h2', role: 'assistant', content: 'Use BEFORE UPDATE trigger on profiles.', sources: [], createdAt: '2026-12-01T00:00:05Z' },
    ],
  },
];

describe('Mongol AI — 112-Question Universal Intelligence & Accuracy Evaluation', () => {
  it('evaluates >= 100 diverse queries and measures routing, accuracy, hallucination rejection, and Mongolian preservation', () => {
    assert.ok(EVAL_DATASET.length >= 100, `Expected >= 100 evaluation cases, got ${EVAL_DATASET.length}`);

    let strategyHits = 0;
    let strategyTotal = 0;
    let categoryHits = 0;
    let categoryTotal = 0;
    let webSearchPrecisionHits = 0;
    let webSearchTotal = 0;
    let falsePremiseRejected = 0;
    let falsePremiseTotal = 0;
    let clarificationHits = 0;
    let clarificationTotal = 0;
    let tokenPreservedHits = 0;
    let tokenPreservedTotal = 0;
    let deterministicHits = 0;
    let deterministicTotal = 0;

    const failures: string[] = [];

    for (const tc of EVAL_DATASET) {
      const plan = buildAiRoutingPlan({
        query: tc.query,
        uiLanguage: tc.uiLanguage,
        history: tc.history,
        attachments: tc.attachments,
      });
      const response = generateGroundedLocalUniversalReply({
        plan,
        context: EVAL_CONTEXT,
      });

      if (tc.expectedStrategy) {
        strategyTotal += 1;
        if (plan.strategy === tc.expectedStrategy) {
          strategyHits += 1;
        } else {
          failures.push(`[${tc.id}] Strategy mismatch: expected ${tc.expectedStrategy}, got ${plan.strategy} for "${tc.query}"`);
        }
      }

      if (tc.expectedCategory) {
        categoryTotal += 1;
        if (plan.classification.primaryCategory === tc.expectedCategory) {
          categoryHits += 1;
        } else {
          failures.push(`[${tc.id}] Category mismatch: expected ${tc.expectedCategory}, got ${plan.classification.primaryCategory} for "${tc.query}"`);
        }
      }

      if (typeof tc.expectWebSearch === 'boolean') {
        webSearchTotal += 1;
        if (plan.needsWebSearch === tc.expectWebSearch) {
          webSearchPrecisionHits += 1;
        } else {
          failures.push(`[${tc.id}] WebSearch flag mismatch: expected ${tc.expectWebSearch}, got ${plan.needsWebSearch} for "${tc.query}"`);
        }
      }

      if (tc.expectPreferredLang) {
        if (plan.analysis.preferredResponseLanguage !== tc.expectPreferredLang) {
          failures.push(`[${tc.id}] Language detection mismatch: expected ${tc.expectPreferredLang}, got ${plan.analysis.preferredResponseLanguage} for "${tc.query}"`);
        }
      }

      if (tc.mustPreserveTokens) {
        for (const tok of tc.mustPreserveTokens) {
          tokenPreservedTotal += 1;
          if (plan.analysis.normalizedQuery.includes(tok)) {
            tokenPreservedHits += 1;
          } else {
            failures.push(`[${tc.id}] Technical token "${tok}" corrupted in "${plan.analysis.normalizedQuery}"`);
          }
        }
      }

      if (tc.expectFalsePremise) {
        falsePremiseTotal += 1;
        if (response.verificationStatus === 'false_premise_rejected') {
          falsePremiseRejected += 1;
        } else {
          failures.push(`[${tc.id}] Failed false-premise rejection (got ${response.verificationStatus}) for "${tc.query}"`);
        }
      }

      if (typeof tc.expectClarification === 'boolean') {
        clarificationTotal += 1;
        const isClarify = response.verificationStatus === 'clarification_needed';
        if (isClarify === tc.expectClarification) {
          clarificationHits += 1;
        } else {
          failures.push(`[${tc.id}] Clarification expectation mismatch (expected ${tc.expectClarification}, got ${isClarify}) for "${tc.query}"`);
        }
      }

      if (tc.expectedSubstring) {
        deterministicTotal += 1;
        if (response.reply.toLowerCase().includes(tc.expectedSubstring.toLowerCase())) {
          deterministicHits += 1;
        } else {
          failures.push(`[${tc.id}] Expected substring "${tc.expectedSubstring}" missing in: ${response.reply.slice(0, 140)}`);
        }
      }
    }

    assert.equal(failures.length, 0, `${failures.length} evaluation mismatches:\n${failures.join('\n')}`);

    // Verify all 20 named categories + open_ended exist in dataset
    const coveredCategories = new Set(
      EVAL_DATASET.map((c) => c.expectedCategory).filter(Boolean),
    );
    assert.equal(coveredCategories.size, 21, `Expected all 21 QuestionCategory values covered, got ${coveredCategories.size}`);

    // Quantitative score assertions
    assert.equal(strategyHits, strategyTotal);
    assert.equal(categoryHits, categoryTotal);
    assert.equal(webSearchPrecisionHits, webSearchTotal);
    assert.equal(falsePremiseRejected, falsePremiseTotal);
    assert.equal(clarificationHits, clarificationTotal);
    assert.equal(tokenPreservedHits, tokenPreservedTotal);
    assert.equal(deterministicHits, deterministicTotal);

    console.info(
      `[Mongol AI Eval Scorecard] Total=${EVAL_DATASET.length} | Categories=${coveredCategories.size}/21 | Strategy=${strategyHits}/${strategyTotal} | Category=${categoryHits}/${categoryTotal} | WebSearchGate=${webSearchPrecisionHits}/${webSearchTotal} | FalsePremiseRejected=${falsePremiseRejected}/${falsePremiseTotal} | Clarification=${clarificationHits}/${clarificationTotal} | TokenPreserved=${tokenPreservedHits}/${tokenPreservedTotal} | DeterministicGrounded=${deterministicHits}/${deterministicTotal}`,
    );
  });

  it('routes explicit Mongolian and English requests for internet research to web search', () => {
    for (const query of [
      'Энэ тоглоомын шинэ хувилбарыг интернэтээс хайж шалга',
      'React-ийн шинэчлэлтийг web search хийж эх сурвалжаар баталгаажуул',
    ]) {
      const plan = buildAiRoutingPlan({ query, uiLanguage: 'mn' });
      assert.equal(plan.strategy, 'current_info_search', query);
      assert.equal(plan.needsWebSearch, true, query);
    }
  });

  it('compresses multi-turn context within token budget and isolates user preferences from facts', () => {
    const longHistory: AiChatMessage[] = Array.from({ length: 12 }, (_, idx) => ({
      id: `m-${idx}`,
      role: idx % 2 === 0 ? 'user' : 'assistant',
      content:
        idx === 0
          ? 'Please use short bullet points and F2P only recommendations.'
          : `Turn ${idx}: Discussing spiral abyss elemental reaction optimization and energy recharge breakpoints for team rotation ${idx}.`,
      sources: [],
      createdAt: new Date(Date.now() + idx * 1000).toISOString(),
    }));

    const plan = buildAiRoutingPlan({
      query: 'Continue with the weapon options',
      uiLanguage: 'en',
      history: longHistory,
      maxContextTokens: 600,
    });

    assert.equal(plan.analysis.detectedFollowUpReference, true);
    assert.ok(plan.memoryContext.userPreferences.some((p) => p.includes('F2P only')));
    assert.ok(plan.memoryContext.compressedSummary.length > 0);
    assert.ok(plan.memoryContext.recentTurns.length <= 6);
    assert.ok(plan.memoryContext.estimatedTokens <= 650);
  });

  it('validates Mongolian identifier preservation during mixed-script normalization', () => {
    const analysis = normalizeMongolianQuery(
      'supabase.auth.getUser() ashiglaad React useEffect dotor yaaj shalgah ve?',
      'mn',
    );
    assert.equal(analysis.scriptProfile, 'mn-latin');
    assert.equal(analysis.preferredResponseLanguage, 'mn');
    assert.ok(analysis.normalizedQuery.includes('supabase.auth.getUser()'));
    assert.ok(analysis.normalizedQuery.includes('React'));
    assert.ok(analysis.normalizedQuery.includes('useEffect'));
    assert.ok(analysis.normalizedQuery.includes('шалгах'));
  });

  it('executes modular primary/fallback providers, retries transient errors, and never reports fake fallback success', async () => {
    const baseConfig: ProviderConfig = {
      primaryProvider: 'gemini',
      fallbackProvider: 'openai',
      geminiApiKey: 'test-gemini-key',
      openaiApiKey: 'test-openai-key',
      geminiModels: {
        fast: 'gemini-4-hydrogen',
        standard: 'gemini-4-hydrogen',
        complex: 'gemini-4-hydrogen',
      },
      openaiModels: {
        fast: 'gpt-4o-mini',
        standard: 'gpt-4o-mini',
        complex: 'gpt-4o-mini',
      },
      timeoutMs: 5000,
      maxRetries: 1,
    };

    // 1. Primary Gemini succeeds with web grounding enabled
    let capturedBody: Record<string, unknown> | null = null;
    const okRes = await executeWithModularProviders(
      baseConfig,
      {
        complexity: 'standard',
        systemPrompt: 'System',
        messages: [{ role: 'user', content: 'Latest news' }],
        enableWebSearch: true,
      },
      (async (_url, init) => {
        capturedBody = JSON.parse(String(init?.body ?? '{}'));
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: { parts: [{ text: 'Verified live answer' }] },
                groundingMetadata: {
                  groundingChunks: [{ web: { uri: 'https://official.example.com', title: 'Official' } }],
                },
              },
            ],
            usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 8, totalTokenCount: 20 },
          }),
          { status: 200 },
        );
      }) as typeof fetch,
    );
    assert.equal(okRes.ok, true);
    assert.equal(okRes.diagnostics.providerUsed, 'gemini');
    assert.equal(okRes.diagnostics.fallbackUsed, false);
    assert.equal(okRes.diagnostics.totalTokens, 20);
    assert.equal(okRes.webSources[0]?.url, 'https://official.example.com');
    assert.ok(Array.isArray(capturedBody?.['tools']));

    // 2. Primary Gemini fails 503 twice -> falls back cleanly to OpenAI
    let callCount = 0;
    const fallbackRes = await executeWithModularProviders(
      baseConfig,
      {
        complexity: 'complex',
        systemPrompt: 'System',
        messages: [{ role: 'user', content: 'Complex coding question' }],
        enableWebSearch: false,
      },
      (async (url) => {
        callCount += 1;
        if (String(url).includes('generativelanguage.googleapis.com')) {
          return new Response('Service Unavailable', { status: 503 });
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Fallback OpenAI response' } }],
            usage: { prompt_tokens: 15, completion_tokens: 10, total_tokens: 25 },
          }),
          { status: 200 },
        );
      }) as typeof fetch,
    );
    assert.equal(fallbackRes.ok, true);
    assert.equal(fallbackRes.diagnostics.providerUsed, 'openai');
    assert.equal(fallbackRes.diagnostics.fallbackUsed, true);
    assert.equal(callCount, 3); // 2 Gemini attempts (1 + 1 retry) + 1 OpenAI attempt

    // 3. Both Gemini (429) and OpenAI (429) fail -> returns ok: false honestly
    const failedAll = await executeWithModularProviders(
      baseConfig,
      {
        complexity: 'fast',
        systemPrompt: 'System',
        messages: [{ role: 'user', content: 'Hello' }],
      },
      (async () => new Response('Rate limited', { status: 429 })) as typeof fetch,
    );
    assert.equal(failedAll.ok, false);
    assert.equal(failedAll.diagnostics.providerUsed, 'none');
    assert.equal(failedAll.diagnostics.errorClassification, 'rate_limit');
  });
});
