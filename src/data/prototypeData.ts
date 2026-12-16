import {
  AchievementItem,
  AuditLogEntry,
  CommunityPost,
  FriendItem,
  GameItem,
  GenshinBuild,
  MarketplaceItem,
  ModeratorMember,
  NewsItem,
  NotificationItemData,
  UserProfile,
} from '../types/loreverse';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_loreverse_arena_1797157450801.jpg';
export const HERO_WINTER_IMAGE = '/src/assets/images/hero_winter_fantasy_1797189856017.jpg';
export const WINTER_FESTIVAL_IMAGE = '/src/assets/images/winter_festival_banner_1797189856427.jpg';
export const NEW_YEAR_BANNER_DESKTOP = '/images/loreverse-new-year-banner.webp';
export const NEW_YEAR_BANNER_MOBILE = '/images/loreverse-new-year-banner-mobile.webp';

export const sampleProfile: UserProfile = {
  id: 'user-kaelen',
  username: 'Kaelen_MN',
  handle: '@kaelen_lore',
  email: 'genshin.lore.mn@gmail.com',
  bio: {
    en: 'Theorycrafter and bilingual build editor focused on Vaporize rotations, elemental gauge math, and competitive Abyss clears.',
    mn: 'Vaporize эргэлт, элементийн тооцоолол болон Abyss хурдан цэвэрлэгээний чиглэлээр мэргэшсэн хоёр хэлний билд редактор.',
  },
  region: 'Ulaanbaatar · Asia Server',
  joinedDate: '2024-03-14',
  level: 13,
  rank: 'Grandmaster',
  totalXp: 7460,
  guidesPublished: 18,
  postsPublished: 24,
  helpfulVotes: 2480,
  achievementsUnlocked: 14,
  achievementsTotal: 20,
  hoursTracked: 1420,
};

export const initialGames: GameItem[] = [
  {
    id: 'genshin-impact',
    title: 'Genshin Impact',
    genre: { en: 'Action RPG', mn: 'Тулаант RPG' },
    platforms: ['PC', 'PS5', 'iOS', 'Android'],
    releaseYear: 2020,
    rating: 4.8,
    activePlayers: '64.2M',
    patchVersion: '5.4',
    developer: 'HoYoverse',
    image: '/src/assets/images/game_genshin_teyvat_1797157449585.jpg',
    visualTone: 'crimson',
    featuredBuildsCount: 42,
    summary: {
      en: 'Open-world elemental action RPG built around four-character reaction synergies and Spiral Abyss optimization.',
      mn: 'Дөрвөн дүрийн элементийн урвал, хослол болон Spiral Abyss оновчлолд суурилсан нээлттэй ертөнцийн тулаант RPG.',
    },
    overview: {
      en: 'LOREVERSE maintains verified build sheets, weapon damage baselines, ER thresholds, and bilingual Mongolian/English rotation guides across every major patch cycle.',
      mn: 'LOREVERSE нь шинэ хувилбар бүрд зориулсан баталгаажсан билд хуудас, зэвсгийн хохирлын харьцуулалт, ER шаардлага болон монгол/англи эргэлтийн зааврыг нэгтгэдэг.',
    },
    highlights: [
      { en: 'Elemental reaction frame-data & ICD breakdown', mn: 'Элементийн урвал ба ICD фрейм задаргаа' },
      { en: 'Energy Recharge team calculators per chamber', mn: 'Өрөө бүрд тохирсон Energy Recharge тооцоолуур' },
      { en: 'Bilingual Mongolian & English artifact guides', mn: 'Монгол, Англи хоёр хэл дээрх артефактын заавар' },
    ],
  },
  {
    id: 'shadow-citadel',
    title: 'Shadow Citadel',
    genre: { en: 'Dark Action RPG', mn: 'Харанхуй RPG' },
    platforms: ['PC', 'PS5', 'Xbox'],
    releaseYear: 2025,
    rating: 4.7,
    activePlayers: '4.8M',
    patchVersion: '2.1',
    developer: 'Obsidian Forge',
    image: '/src/assets/images/game_shadow_citadel_1797157450750.jpg',
    visualTone: 'slate',
    featuredBuildsCount: 16,
    summary: {
      en: 'Precision parry-driven dungeon crawler featuring multi-stance greatswords and blood-ember alchemy.',
      mn: 'Олон байрлалт илдний тулаан болон галын алхимид тулгуурласан нарийвчилсан данжен RPG.',
    },
    overview: {
      en: 'Explore boss stagger windows, stamina management curves, and solo no-hit progression routes curated by veteran speedrunners.',
      mn: 'Боссын тэнцвэр алдах мөч, стамина удирдлага болон туршлагатай тоглогчдын ганцаарчилсан ахицын замыг судлаарай.',
    },
    highlights: [
      { en: 'Boss phase poise & parry frame tables', mn: 'Боссын шат бүрийн хамгаалалт эвдэх хүснэгт' },
      { en: 'Crimson ember talisman routing', mn: 'Улаан очны сахиусын байршлын зураглал' },
      { en: 'Co-op raid loadout benchmarks', mn: 'Хамтарсан рейдийн тоноглолын жишиг' },
    ],
  },
  {
    id: 'orbital-strike',
    title: 'Orbital Strike: Vanguard',
    genre: { en: 'Tactical Mech', mn: 'Тактикийн Мех' },
    platforms: ['PC', 'PS5'],
    releaseYear: 2026,
    rating: 4.6,
    activePlayers: '2.3M',
    patchVersion: '1.8',
    developer: 'Iron Vector Studio',
    image: '/src/assets/images/game_orbital_strike_1797157450542.jpg',
    visualTone: 'crimson',
    featuredBuildsCount: 11,
    summary: {
      en: 'Squad-based tactical mech warfare focusing on thermal loadouts, radar denial, and objective control.',
      mn: 'Дулааны ачаалал, радар саатуулалт болон бүсийн хяналтад төвлөрсөн багийн мех тулааны тоглоом.',
    },
    overview: {
      en: 'Detailed chassis weight distribution charts, reactor heat dissipation curves, and tournament map callouts.',
      mn: 'Хихтийн жингийн хуваарилалт, реакторын дулаан гадагшлуулалт болон тэмцээний газрын зургийн заавар.',
    },
    highlights: [
      { en: '5v5 competitive ranked map callouts', mn: '5v5 чансааны тоглолтын газрын зургийн нэршил' },
      { en: 'Chassis DPS vs heat efficiency curves', mn: 'Зэвсгийн хохирол ба халалтын харьцуулалт' },
      { en: 'Patch 1.8 railgun recoil adjustments', mn: '1.8 хувилбарын зэвсгийн буцаалтын шинэчлэл' },
    ],
  },
  {
    id: 'crimson-veil',
    title: 'Crimson Veil',
    genre: { en: 'Competitive Arena', mn: 'Өрсөлдөөнт Арена' },
    platforms: ['PC'],
    releaseYear: 2024,
    rating: 4.5,
    activePlayers: '7.1M',
    patchVersion: '4.3',
    developer: 'Valkyrie Labs',
    visualTone: 'crimson',
    featuredBuildsCount: 19,
    summary: {
      en: 'High-tickrate 3v3 tactical duelists arena with deterministic ability drafting and round economy.',
      mn: 'Тогтвортой чадварын сонголт болон үеийн эдийн засагтай 3v3 тактикийн тулааны арена.',
    },
    overview: {
      en: 'Track seasonal agent pick rates, counter-draft matrices, and round-by-round economy breakpoints.',
      mn: 'Улирлын баатрын сонголтын хувь, эсрэг тактикийн матриц болон үе бүрийн нөөцийн тооцоог хянаарай.',
    },
    highlights: [
      { en: 'Round 2 eco-buy probability trees', mn: '2-р үеийн худалдан авалтын магадлалын мод' },
      { en: 'Duelist cooldown overlap windows', mn: 'Чадварын сэргэх хугацааны давхцал' },
      { en: 'Crosshair & sensitivity converter notes', mn: 'Мэдрэг чанар ба онилгооны тохиргоо' },
    ],
  },
  {
    id: 'steppe-chronicles',
    title: 'Steppe Chronicles',
    genre: { en: 'Strategy RPG', mn: 'Стратеги RPG' },
    platforms: ['PC', 'iOS', 'Android'],
    releaseYear: 2025,
    rating: 4.9,
    activePlayers: '1.4M',
    patchVersion: '1.4',
    developer: 'Altai Interactive',
    visualTone: 'amber',
    featuredBuildsCount: 9,
    summary: {
      en: 'Turn-based tactical campaign inspired by nomadic cavalry formations and winter supply logistics.',
      mn: 'Нүүдэлчин морин цэргийн жагсаал болон өвлийн хангамжийн тактикт суурилсан ээлжийн стратеги RPG.',
    },
    overview: {
      en: 'Full Mongolian & English native lore archive, commander trait synergies, and Ironman campaign strategies.',
      mn: 'Монгол болон Англи хэл дээрх бүрэн түүхийн сан, жанжны ур чадварын хослол болон Ironman горимын стратеги.',
    },
    highlights: [
      { en: 'Terrain elevation & wind arrow modifiers', mn: 'Газрын өндөр ба салхины нөлөөний хүснэгт' },
      { en: 'Winter attrition supply chain planner', mn: 'Өвлийн хангамжийн замын төлөвлөгч' },
      { en: 'Native Mongolian lore glossary', mn: 'Монгол хэлний үндсэн нэр томьёоны тайлбар' },
    ],
  },
  {
    id: 'aether-protocol',
    title: 'Aether Protocol',
    genre: { en: 'Extraction Co-op', mn: 'Хамтарсан Экстракшн' },
    platforms: ['PC', 'PS5', 'Xbox'],
    releaseYear: 2026,
    rating: 4.4,
    activePlayers: '3.0M',
    patchVersion: '1.2',
    developer: 'Northline Works',
    visualTone: 'emerald',
    featuredBuildsCount: 8,
    summary: {
      en: 'Four-player hazard extraction missions with modular weapon cores and signal triangulation.',
      mn: 'Модуль зэвсгийн цөм болон дохио илрүүлэлттэй 4 тоглогчийн хамтарсан ажиллагаатай тоглоом.',
    },
    overview: {
      en: 'Squad role checklists, extraction timer benchmarks, and high-tier vault key routes.',
      mn: 'Багийн үүргийн шалгах хуудас, гарах хугацааны жишиг болон үнэт өрөөний түлхүүрийн чиглэлүүд.',
    },
    highlights: [
      { en: 'Sector 4 vault loot probability', mn: '4-р бүсийн олзны магадлалын хүснэгт' },
      { en: 'Tri-core suppressor durability math', mn: 'Чимээ намсгагчийн эдэлгээний тооцоо' },
      { en: 'Night raid stealth pathing', mn: 'Шөнийн дайралтын нууцлагдмал зам' },
    ],
  },
];

export const initialGenshinBuilds: GenshinBuild[] = [
  {
    id: 'arlecchino-crimson-vanguard',
    characterName: 'Arlecchino',
    title: {
      en: 'Bond of Life Vaporize Hypercarry',
      mn: 'Bond of Life Vaporize Үндсэн Хохирогч',
    },
    element: 'Pyro',
    role: 'Main DPS',
    weaponType: 'Polearm',
    rarity: 5,
    patchVersion: '5.4',
    status: 'Published',
    contributor: 'Kaelen_MN',
    reviewer: 'Sora_TC',
    updatedAt: '2026-12-10',
    views: 48920,
    saves: 6410,
    image: '/src/assets/images/genshin_pyro_warrior_1797157452026.jpg',
    summary: {
      en: 'Sustained Pyro normal-attack carry maximizing Bond of Life uptime with Fragment of Harmonic Whimsy and double-swirl or Vaporize anchors.',
      mn: 'Fragment of Harmonic Whimsy багц болон Vaporize дэмжлэгтэйгээр Bond of Life-ийн хугацааг дээд зэрэгт байлгах Pyro үндсэн довтолгооны билд.',
    },
    weapons: [
      {
        name: "Crimson Moon's Semblance",
        rarity: 5,
        refinement: 'R1',
        note: {
          en: 'Best-in-slot signature granting extra Bond of Life on Charged Attack and massive DMG Bonus.',
          mn: 'Charged Attack дээр нэмэлт Bond of Life өгдөг хамгийн тохиромжтой үндсэн зэвсэг.',
        },
      },
      {
        name: 'Staff of Homa',
        rarity: 5,
        refinement: 'R1',
        note: {
          en: 'Consistent CRIT DMG stat stick with reliable ATK scaling below 50% HP.',
          mn: 'CRIT DMG өндөр, HP 50%-иас доош үед ATK нэмэгдүүлдэг хүчтэй хувилбар.',
        },
      },
      {
        name: 'Deathmatch',
        rarity: 4,
        refinement: 'R5',
        note: {
          en: 'Top 4-star option balancing CRIT Rate needs and reliable single-target ATK.',
          mn: 'CRIT Rate тэнцвэржүүлэхэд хамгийн шилдэг 4-одтой сонголт.',
        },
      },
    ],
    artifacts: [
      {
        setName: 'Fragment of Harmonic Whimsy',
        pieces: '4-Piece',
        note: {
          en: 'Unmatched 54% DMG bonus triggered naturally whenever Bond of Life fluctuates.',
          mn: 'Bond of Life өөрчлөгдөх бүрд 54% DMG нэмэх үндсэн шилдэг багц.',
        },
      },
      {
        setName: "Gladiator's Finale",
        pieces: '4-Piece',
        note: {
          en: 'Strong resin-efficient alternative with +35% Normal Attack DMG.',
          mn: 'Жирийн довтолгооны хохирлыг 35% нэмдэг хэмнэлттэй хувилбар.',
        },
      },
    ],
    mainStats: {
      sands: { en: 'ATK% (or EM in pure Vaporize)', mn: 'ATK% (эсвэл цэвэр Vaporize үед EM)' },
      goblet: { en: 'Pyro DMG Bonus', mn: 'Pyro DMG Bonus' },
      circlet: { en: 'CRIT Rate / CRIT DMG (1:2 ratio)', mn: 'CRIT Rate / CRIT DMG (1:2 харьцаа)' },
    },
    substats: [
      { en: 'CRIT Rate / CRIT DMG (Target 80/180+)', mn: 'CRIT Rate / CRIT DMG (Зорилт 80/180+)' },
      { en: 'ATK% & Elemental Mastery (100–160 EM)', mn: 'ATK% ба Elemental Mastery (100–160 EM)' },
      { en: 'Energy Recharge (110–120% comfortable)', mn: 'Energy Recharge (110–120% хангалттай)' },
    ],
    talentPriority: [
      { en: '1. Normal Attack (Lv. 10)', mn: '1. Жирийн довтолгоо (Lv. 10)' },
      { en: '2. Elemental Skill (Lv. 8+)', mn: '2. Элементийн чадвар (Lv. 8+)' },
      { en: '3. Elemental Burst (Lv. 6–8, emergency heal)', mn: '3. Элементийн тэсрэлт (Lv. 6–8, яаралтай эмчилгээ)' },
    ],
    teamComp: [
      { name: 'Arlecchino', element: 'Pyro', role: 'Main DPS' },
      { name: 'Yelan', element: 'Hydro', role: 'Sub-DPS' },
      { name: 'Kazuha', element: 'Anemo', role: 'Support' },
      { name: 'Bennett', element: 'Pyro', role: 'Healer' },
    ],
    rotation: [
      {
        en: '01. Arlecchino Skill (E) to mark targets with Blood-Debt Directive.',
        mn: '01. Arlecchino-ийн Skill (E) ашиглаж дайснуудад Blood-Debt тэмдэг тавина.',
      },
      {
        en: '02. Yelan Skill + Burst (Q) → Bennett Burst (Q) → Kazuha Tap Skill (E) to swirl Pyro & Hydro.',
        mn: '02. Yelan E+Q → Bennett Q → Kazuha E дарааллаар Pyro болон Hydro swirl хийнэ.',
      },
      {
        en: '03. Arlecchino Charged Attack to absorb mark into Bond of Life, then execute 3×N3 Dash combos.',
        mn: '03. Arlecchino Charged Attack хийж Bond of Life цуглуулаад 3×N3 Dash комбо хийнэ.',
      },
    ],
    revisions: [
      {
        id: 'rev-3',
        version: 'v2.4',
        patch: '5.4',
        date: '2026-12-10',
        author: 'Sora_TC',
        summary: {
          en: 'Verified N3D dash cancel frame advantage vs N5 combo in multi-wave chambers.',
          mn: 'Олон давалгаат өрөөнд N3D болон N5 комбогийн фрейм давуу талыг шалгаж шинэчилсэн.',
        },
      },
      {
        id: 'rev-2',
        version: 'v2.0',
        patch: '5.1',
        date: '2026-10-18',
        author: 'Kaelen_MN',
        summary: {
          en: 'Added Mongolian rotation breakdown and updated EM Sands threshold for Yelan teams.',
          mn: 'Монгол хэл дээрх эргэлтийн тайлбар болон Yelan багийн EM цагны босгыг нэмсэн.',
        },
      },
    ],
    comments: [
      {
        id: 'c-1',
        author: 'Temuulen_GG',
        role: 'viewer',
        timestamp: '2h ago',
        body: 'N3D cancel feels super clean on 12-3-1. Switching to EM Sands added ~11% Vaporize damage.',
      },
      {
        id: 'c-2',
        author: 'Sora_TC',
        role: 'moderator',
        timestamp: '1d ago',
        body: 'Reviewed against Patch 5.4 Abyss HP thresholds. All ER values remain accurate.',
      },
    ],
  },
  {
    id: 'furina-tide-sovereign',
    characterName: 'Furina',
    title: {
      en: 'Golden Troupe Off-Field Fanfare Support',
      mn: 'Golden Troupe Талбайн Гаднах Fanfare Дэмжигч',
    },
    element: 'Hydro',
    role: 'Sub-DPS',
    weaponType: 'Sword',
    rarity: 5,
    patchVersion: '5.4',
    status: 'Published',
    contributor: 'Ariun_Lore',
    reviewer: 'Kaelen_MN',
    updatedAt: '2026-12-08',
    views: 39410,
    saves: 5190,
    summary: {
      en: 'Universal team-wide DMG% buffer paired with high off-field Salon Solitaire Hydro damage.',
      mn: 'Бүх багийн DMG%-ийг өсгөхийн зэрэгцээ талбайн гаднаас өндөр Hydro хохирол үзүүлдэг дэмжигч.',
    },
    weapons: [
      {
        name: 'Splendor of Tranquil Waters',
        rarity: 5,
        refinement: 'R1',
        note: {
          en: 'Signature weapon scaling Skill DMG and Max HP simultaneously.',
          mn: 'Skill хохирол болон Max HP-г зэрэг нэмэгдүүлдэг үндсэн зэвсэг.',
        },
      },
      {
        name: 'Fleuve Cendre Ferryman',
        rarity: 4,
        refinement: 'R5',
        note: {
          en: 'Accessible F2P weapon solving solo-Hydro Energy Recharge requirements.',
          mn: 'Үнэгүй авч болох, Energy Recharge асуудлыг шийддэг шилдэг сонголт.',
        },
      },
    ],
    artifacts: [
      {
        setName: 'Golden Troupe',
        pieces: '4-Piece',
        note: {
          en: '+70% Elemental Skill DMG while off-field; unconditional best-in-slot.',
          mn: 'Талбайн гадна +70% Skill DMG өгдөг хамгийн шилдэг багц.',
        },
      },
    ],
    mainStats: {
      sands: { en: 'ER% (Solo Hydro) / HP% (Double Hydro)', mn: 'ER% (Ганц Hydro) / HP% (Хос Hydro)' },
      goblet: { en: 'HP% (often beats Hydro DMG% with Fanfare)', mn: 'HP% (Fanfare-тай үед Hydro DMG%-оос давуу)' },
      circlet: { en: 'CRIT Rate / CRIT DMG', mn: 'CRIT Rate / CRIT DMG' },
    },
    substats: [
      { en: 'Energy Recharge (175–205% Solo / 145% Double)', mn: 'Energy Recharge (175–205% / 145%)' },
      { en: 'CRIT Rate / CRIT DMG', mn: 'CRIT Rate / CRIT DMG' },
      { en: 'HP% (Target 36,000–40,000 HP)', mn: 'HP% (Зорилт 36,000–40,000 HP)' },
    ],
    talentPriority: [
      { en: '1. Elemental Burst (Lv. 10)', mn: '1. Элементийн тэсрэлт (Lv. 10)' },
      { en: '2. Elemental Skill (Lv. 9–10)', mn: '2. Элементийн чадвар (Lv. 9–10)' },
      { en: '3. Normal Attack (Lv. 1)', mn: '3. Жирийн довтолгоо (Lv. 1)' },
    ],
    teamComp: [
      { name: 'Neuvillette', element: 'Hydro', role: 'Main DPS' },
      { name: 'Furina', element: 'Hydro', role: 'Sub-DPS' },
      { name: 'Kazuha', element: 'Anemo', role: 'Support' },
      { name: 'Xilonen', element: 'Geo', role: 'Healer' },
    ],
    rotation: [
      {
        en: '01. Furina Skill (E) in Ousia stance → Burst (Q) at the start of setup.',
        mn: '01. Furina Ousia төлөвт Skill (E) → Burst (Q) эхэлж дарна.',
      },
      {
        en: '02. Trigger team-wide healer burst immediately to stack Fanfare.',
        mn: '02. Багийн эмчлэгчийн Burst-ийг дарж Fanfare оноог хурдан дүүргэнэ.',
      },
      {
        en: '03. Swap to Main DPS for full 18s Fanfare window.',
        mn: '03. Үндсэн довтлогч руу шилжиж 18 секундийн баффыг бүрэн ашиглана.',
      },
    ],
    revisions: [
      {
        id: 'f-rev-1',
        version: 'v1.6',
        patch: '5.4',
        date: '2026-12-08',
        author: 'Ariun_Lore',
        summary: {
          en: 'Updated Xilonen Geo healer synergy slot and solo-Hydro ER thresholds.',
          mn: 'Xilonen-тэй хослох багийн бүрдэл болон ER босгыг шинэчилсэн.',
        },
      },
    ],
    comments: [],
  },
  {
    id: 'raiden-electro-emblem',
    characterName: 'Raiden Shogun',
    title: {
      en: 'Rational / Hypercarry Emblem Burst Driver',
      mn: 'Rational / Hypercarry Emblem Тэсрэлтийн Билд',
    },
    element: 'Electro',
    role: 'Driver',
    weaponType: 'Polearm',
    rarity: 5,
    patchVersion: '5.4',
    status: 'In Review',
    contributor: 'Batbold_TC',
    reviewer: 'Kaelen_MN',
    updatedAt: '2026-12-11',
    views: 28100,
    saves: 3420,
    summary: {
      en: 'High-ER Emblem burst carry refilling team energy while delivering frontloaded Electro slashes.',
      mn: 'Өндөр ER-ээр багийн энергийг нөхөж, хүчтэй Electro тэсрэлтийн хохирол үзүүлдэг үндсэн билд.',
    },
    weapons: [
      {
        name: 'Engulfing Lightning',
        rarity: 5,
        refinement: 'R1',
        note: {
          en: 'Converts excess Energy Recharge directly into ATK% during Burst.',
          mn: 'Илүү Energy Recharge-ийг шууд ATK% болгон хувиргана.',
        },
      },
      {
        name: 'The Catch',
        rarity: 4,
        refinement: 'R5',
        note: {
          en: 'Free fishing polearm with +32% Burst DMG and +12% Burst CRIT Rate.',
          mn: 'Үнэгүй авч болох, тэсрэлтийн хохирол ба CRIT Rate нэмдэг шилдэг 4-одтой зэвсэг.',
        },
      },
    ],
    artifacts: [
      {
        setName: 'Emblem of Severed Fate',
        pieces: '4-Piece',
        note: {
          en: 'Core set converting 250–270% ER into massive Elemental Burst scaling.',
          mn: '250–270% ER-ийг тэсрэлтийн хохирол болгон хувиргадаг үндсэн багц.',
        },
      },
    ],
    mainStats: {
      sands: { en: 'Energy Recharge / ATK%', mn: 'Energy Recharge / ATK%' },
      goblet: { en: 'Electro DMG% / ATK% (with Furina)', mn: 'Electro DMG% / ATK%' },
      circlet: { en: 'CRIT Rate / CRIT DMG', mn: 'CRIT Rate / CRIT DMG' },
    },
    substats: [
      { en: 'Energy Recharge (220–270%)', mn: 'Energy Recharge (220–270%)' },
      { en: 'CRIT Rate / CRIT DMG', mn: 'CRIT Rate / CRIT DMG' },
      { en: 'ATK%', mn: 'ATK%' },
    ],
    talentPriority: [
      { en: '1. Elemental Burst (Lv. 10)', mn: '1. Элементийн тэсрэлт (Lv. 10)' },
      { en: '2. Elemental Skill (Lv. 9)', mn: '2. Элементийн чадвар (Lv. 9)' },
      { en: '3. Normal Attack (Lv. 1)', mn: '3. Жирийн довтолгоо (Lv. 1)' },
    ],
    teamComp: [
      { name: 'Raiden Shogun', element: 'Electro', role: 'Driver' },
      { name: 'Xingqiu', element: 'Hydro', role: 'Sub-DPS' },
      { name: 'Xiangling', element: 'Pyro', role: 'Sub-DPS' },
      { name: 'Bennett', element: 'Pyro', role: 'Healer' },
    ],
    rotation: [
      {
        en: '01. Raiden Skill (E) → Xingqiu Skill + Burst → Bennett Burst + Skill.',
        mn: '01. Raiden E → Xingqiu E+Q → Bennett Q+E дарааллаар эхлүүлнэ.',
      },
      {
        en: '02. Xiangling Burst + Skill (snapshots Bennett ATK buff).',
        mn: '02. Xiangling Q+E хийж Bennett-ийн ATK баффыг хадгалж авна.',
      },
      {
        en: '03. Raiden Burst (Q) → 3×N3C + N1C combo to battery the entire squad.',
        mn: '03. Raiden Q дарж 3×N3C + N1C комбо хийж бүх багийн энергийг дүүргэнэ.',
      },
    ],
    revisions: [
      {
        id: 'r-rev-1',
        version: 'v1.9',
        patch: '5.4',
        date: '2026-12-11',
        author: 'Batbold_TC',
        summary: {
          en: 'Submitted Chevreuse Overload comparison notes for reviewer approval.',
          mn: 'Chevreuse Overload багийн харьцуулалтыг хянагчид илгээсэн.',
        },
      },
    ],
    comments: [],
  },
  {
    id: 'nahida-verdant-sage',
    characterName: 'Nahida',
    title: {
      en: 'Deepwood Quicken & Hyperbloom Enabler',
      mn: 'Deepwood Quicken ба Hyperbloom Дэмжигч',
    },
    element: 'Dendro',
    role: 'Support',
    weaponType: 'Catalyst',
    rarity: 5,
    patchVersion: '5.4',
    status: 'Pending Review',
    contributor: 'Nomuun_MN',
    reviewer: 'Unassigned',
    updatedAt: '2026-12-12',
    views: 15420,
    saves: 1980,
    summary: {
      en: 'Persistent Tri-Karma Dendro application with 30% Dendro RES shred and up to 250 EM team share.',
      mn: '30% Dendro эсэргүүцэл бууруулж, багт 250 хүртэл EM өгдөг тасралтгүй Dendro дэмжигч.',
    },
    weapons: [
      {
        name: 'A Thousand Floating Dreams',
        rarity: 5,
        refinement: 'R1',
        note: {
          en: 'High EM base plus team-wide Elemental Mastery aura.',
          mn: 'Өндөр EM ба бүх багт EM түгээдэг үндсэн зэвсэг.',
        },
      },
      {
        name: 'Sacrificial Fragments',
        rarity: 4,
        refinement: 'R1–R5',
        note: {
          en: '221 Elemental Mastery stat stick ideal for reaching 900+ EM.',
          mn: '900+ EM хүрэхэд хамгийн хялбар 4-одтой сонголт.',
        },
      },
    ],
    artifacts: [
      {
        setName: 'Deepwood Memories',
        pieces: '4-Piece',
        note: {
          en: 'Essential 30% Dendro RES shred for Hyperbloom, Nilou Bloom, and Spread teams.',
          mn: 'Hyperbloom болон Spread багт зайлшгүй шаардлагатай 30% RES бууруулалт.',
        },
      },
    ],
    mainStats: {
      sands: { en: 'Elemental Mastery', mn: 'Elemental Mastery' },
      goblet: { en: 'Elemental Mastery / Dendro DMG%', mn: 'Elemental Mastery / Dendro DMG%' },
      circlet: { en: 'CRIT Rate / Elemental Mastery', mn: 'CRIT Rate / Elemental Mastery' },
    },
    substats: [
      { en: 'Elemental Mastery (800–1000 EM)', mn: 'Elemental Mastery (800–1000 EM)' },
      { en: 'CRIT Rate / CRIT DMG', mn: 'CRIT Rate / CRIT DMG' },
      { en: 'Energy Recharge (120–135%)', mn: 'Energy Recharge (120–135%)' },
    ],
    talentPriority: [
      { en: '1. Elemental Skill (Lv. 10)', mn: '1. Элементийн чадвар (Lv. 10)' },
      { en: '2. Elemental Burst (Lv. 8)', mn: '2. Элементийн тэсрэлт (Lv. 8)' },
      { en: '3. Normal Attack (Lv. 1–6 if on-field)', mn: '3. Жирийн довтолгоо (Lv. 1–6)' },
    ],
    teamComp: [
      { name: 'Alhaitham', element: 'Dendro', role: 'Main DPS' },
      { name: 'Nahida', element: 'Dendro', role: 'Support' },
      { name: 'Xingqiu', element: 'Hydro', role: 'Sub-DPS' },
      { name: 'Kuki Shinobu', element: 'Electro', role: 'Healer' },
    ],
    rotation: [
      {
        en: '01. Nahida Hold Skill (E) sweeping all enemies, then Burst (Q).',
        mn: '01. Nahida Skill (E) удаан дарж бүх дайсныг холбоод Burst (Q) хийнэ.',
      },
      {
        en: '02. Xingqiu Burst → Kuki Skill → Alhaitham Spread/Hyperbloom uptime.',
        mn: '02. Xingqiu Q → Kuki E → Alhaitham довтолгооны цонхыг эхлүүлнэ.',
      },
    ],
    revisions: [
      {
        id: 'n-rev-1',
        version: 'v1.0',
        patch: '5.4',
        date: '2026-12-12',
        author: 'Nomuun_MN',
        summary: {
          en: 'Initial submission awaiting moderator review.',
          mn: 'Модераторын шалгалт хүлээж буй анхны хувилбар.',
        },
      },
    ],
    comments: [],
  },
  {
    id: 'kazuha-maple-ronin',
    characterName: 'Kaedehara Kazuha',
    title: {
      en: 'Viridescent Venerer Elemental Shredder',
      mn: 'Viridescent Venerer Элементийн Бууруулагч',
    },
    element: 'Anemo',
    role: 'Support',
    weaponType: 'Sword',
    rarity: 5,
    patchVersion: '5.3',
    status: 'Changes Requested',
    contributor: 'Erdene_Play',
    reviewer: 'Sora_TC',
    updatedAt: '2026-12-09',
    views: 21340,
    saves: 2790,
    summary: {
      en: 'Crowd-control Anemo buffer converting 1,000 EM into +40% Elemental DMG Bonus and -40% RES shred.',
      mn: '1,000 EM-ээр багт +40% Элементийн хохирол болон -40% эсэргүүцэл бууруулалт өгдөг Anemo дэмжигч.',
    },
    weapons: [
      {
        name: 'Favonius Sword',
        rarity: 4,
        refinement: 'R3–R5',
        note: {
          en: 'Frequently outperforms Freedom-Sworn in tight team energy rotations.',
          mn: 'Энергийн хэрэгцээ өндөр багт Freedom-Sworn-оос илүү тогтвортой ажилладаг.',
        },
      },
    ],
    artifacts: [
      {
        setName: 'Viridescent Venerer',
        pieces: '4-Piece',
        note: {
          en: 'Mandatory 40% Elemental RES shred on Swirl.',
          mn: 'Swirl урвалаар 40% эсэргүүцэл бууруулдаг заавал ашиглах багц.',
        },
      },
    ],
    mainStats: {
      sands: { en: 'Elemental Mastery / ER%', mn: 'Elemental Mastery / ER%' },
      goblet: { en: 'Elemental Mastery', mn: 'Elemental Mastery' },
      circlet: { en: 'Elemental Mastery', mn: 'Elemental Mastery' },
    },
    substats: [
      { en: 'Energy Recharge (160–190%)', mn: 'Energy Recharge (160–190%)' },
      { en: 'Elemental Mastery (800–1000)', mn: 'Elemental Mastery (800–1000)' },
      { en: 'CRIT Rate (30%+ if Favonius)', mn: 'CRIT Rate (Favonius үед 30%+)' },
    ],
    talentPriority: [
      { en: '1. Elemental Burst (Lv. 8)', mn: '1. Элементийн тэсрэлт (Lv. 8)' },
      { en: '2. Elemental Skill (Lv. 8)', mn: '2. Элементийн чадвар (Lv. 8)' },
      { en: '3. Normal Attack (Lv. 6)', mn: '3. Жирийн довтолгоо (Lv. 6)' },
    ],
    teamComp: [
      { name: 'Arlecchino', element: 'Pyro', role: 'Main DPS' },
      { name: 'Bennett', element: 'Pyro', role: 'Healer' },
      { name: 'Kaedehara Kazuha', element: 'Anemo', role: 'Support' },
      { name: 'Yelan', element: 'Hydro', role: 'Sub-DPS' },
    ],
    rotation: [
      {
        en: '01. Apply target element first → Kazuha Tap E + Plunge → Burst if needed.',
        mn: '01. Эхлээд үндсэн элемент наана → Kazuha E + Уналт → шаардлагатай бол Q.',
      },
    ],
    revisions: [
      {
        id: 'k-rev-1',
        version: 'v1.2',
        patch: '5.3',
        date: '2026-12-09',
        author: 'Erdene_Play',
        summary: {
          en: 'Reviewer requested Xiphos Moonlight ER breakpoint table before publishing.',
          mn: 'Хянагч нийтлэхээс өмнө Xiphos Moonlight ER хүснэгтийг нэмэхийг хүссэн.',
        },
      },
    ],
    comments: [],
  },
  {
    id: 'ganyu-morgana-classic',
    characterName: 'Ganyu',
    title: {
      en: 'Classic Morgana Freeze Archive',
      mn: 'Сонгодог Morgana Freeze Архив',
    },
    element: 'Cryo',
    role: 'Main DPS',
    weaponType: 'Bow',
    rarity: 5,
    patchVersion: '4.6',
    status: 'Outdated',
    contributor: 'Kaelen_MN',
    reviewer: 'Sora_TC',
    updatedAt: '2025-05-02',
    views: 11200,
    saves: 840,
    summary: {
      en: 'Legacy Blizzard Strayer Venti-Freeze blueprint kept for reference against modern unfreezable boss lineups.',
      mn: 'Шинэ боссуудад зориулж шинэчлэлт шаардлагатай хуучин Blizzard Strayer Freeze билд.',
    },
    weapons: [
      {
        name: "Amos' Bow",
        rarity: 5,
        refinement: 'R1',
        note: {
          en: 'Traditional Charged Shot amplifier.',
          mn: 'Уламжлалт Charged Shot хүчжүүлэгч.',
        },
      },
    ],
    artifacts: [
      {
        setName: 'Blizzard Strayer',
        pieces: '4-Piece',
        note: {
          en: 'Provides +40% CRIT Rate against frozen targets.',
          mn: 'Хөлдсөн дайсны эсрэг +40% CRIT Rate өгнө.',
        },
      },
    ],
    mainStats: {
      sands: { en: 'ATK%', mn: 'ATK%' },
      goblet: { en: 'Cryo DMG%', mn: 'Cryo DMG%' },
      circlet: { en: 'CRIT DMG', mn: 'CRIT DMG' },
    },
    substats: [
      { en: 'CRIT DMG', mn: 'CRIT DMG' },
      { en: 'ATK%', mn: 'ATK%' },
    ],
    talentPriority: [
      { en: '1. Normal Attack (Lv. 10)', mn: '1. Жирийн довтолгоо (Lv. 10)' },
      { en: '2. Elemental Burst (Lv. 9)', mn: '2. Элементийн тэсрэлт (Lv. 9)' },
    ],
    teamComp: [
      { name: 'Ganyu', element: 'Cryo', role: 'Main DPS' },
      { name: 'Mona', element: 'Hydro', role: 'Support' },
      { name: 'Venti', element: 'Anemo', role: 'Support' },
      { name: 'Diona', element: 'Cryo', role: 'Healer' },
    ],
    rotation: [
      {
        en: '01. Ganyu Q → Venti E+Q → Mona Q+E → Ganyu Charged Shots.',
        mn: '01. Ganyu Q → Venti E+Q → Mona Q+E → Ganyu Charged Shot.',
      },
    ],
    revisions: [
      {
        id: 'g-rev-1',
        version: 'v1.0',
        patch: '4.6',
        date: '2025-05-02',
        author: 'Kaelen_MN',
        summary: {
          en: 'Flagged Outdated for Patch 5.4 boss-heavy Abyss rotations.',
          mn: '5.4 хувилбарын Abyss-т тохирохгүй болсон тул Хуучирсан төлөвт орсон.',
        },
      },
    ],
    comments: [],
  },
  {
    id: 'navia-geo-draft',
    characterName: 'Navia',
    title: {
      en: 'Crystallize Quickswap Burst Draft',
      mn: 'Crystallize Quickswap Ноорог Билд',
    },
    element: 'Geo',
    role: 'Main DPS',
    weaponType: 'Claymore',
    rarity: 5,
    patchVersion: '5.4',
    status: 'Draft',
    contributor: 'Kaelen_MN',
    reviewer: 'Unassigned',
    updatedAt: '2026-12-12',
    views: 410,
    saves: 28,
    summary: {
      en: 'Work-in-progress Nighttime Whispers Geo shotgun calculations with Xilonen double-Geo core.',
      mn: 'Xilonen-тэй хосолсон Nighttime Whispers багцын ноорог тооцоолол.',
    },
    weapons: [
      {
        name: 'Verdict',
        rarity: 5,
        refinement: 'R1',
        note: { en: 'Signature Claymore.', mn: 'Үндсэн зэвсэг.' },
      },
    ],
    artifacts: [
      {
        setName: 'Nighttime Whispers in the Echoing Woods',
        pieces: '4-Piece',
        note: { en: 'Geo DMG% boost after Crystallize.', mn: 'Crystallize-ийн дараа Geo DMG% нэмнэ.' },
      },
    ],
    mainStats: {
      sands: { en: 'ATK%', mn: 'ATK%' },
      goblet: { en: 'Geo DMG%', mn: 'Geo DMG%' },
      circlet: { en: 'CRIT Rate', mn: 'CRIT Rate' },
    },
    substats: [{ en: 'CRIT Rate / CRIT DMG / ER 130%', mn: 'CRIT Rate / CRIT DMG / ER 130%' }],
    talentPriority: [{ en: '1. Elemental Skill (Lv. 10)', mn: '1. Элементийн чадвар (Lv. 10)' }],
    teamComp: [
      { name: 'Navia', element: 'Geo', role: 'Main DPS' },
      { name: 'Xilonen', element: 'Geo', role: 'Support' },
      { name: 'Furina', element: 'Hydro', role: 'Sub-DPS' },
      { name: 'Bennett', element: 'Pyro', role: 'Healer' },
    ],
    rotation: [{ en: '01. Furina E+Q → Xilonen E+N2 → Bennett Q → Navia E×2.', mn: '01. Furina E+Q → Xilonen E+N2 → Bennett Q → Navia E×2.' }],
    revisions: [],
    comments: [],
  },
  {
    id: 'amber-physical-rejected',
    characterName: 'Amber',
    title: {
      en: 'Physical Machine-Gun Aim-Cancel (Unverified)',
      mn: 'Физик Aim-Cancel Туршилт (Баталгаажаагүй)',
    },
    element: 'Pyro',
    role: 'Main DPS',
    weaponType: 'Bow',
    rarity: 4,
    patchVersion: '5.4',
    status: 'Rejected',
    contributor: 'GuestRunner_99',
    reviewer: 'Sora_TC',
    updatedAt: '2026-12-06',
    views: 920,
    saves: 14,
    summary: {
      en: 'Macro-dependent aim-cancel showcase rejected under fair-play and practical DPS guidelines.',
      mn: 'Макро ашиглалт шаардсан тул шударга тоглолтын шаардлагаар татгалзагдсан билд.',
    },
    weapons: [{ name: 'Rust', rarity: 4, refinement: 'R5', note: { en: 'Normal Attack bonus.', mn: 'Жирийн довтолгооны бонус.' } }],
    artifacts: [{ setName: 'Pale Flame', pieces: '4-Piece', note: { en: 'Physical DMG.', mn: 'Physical DMG.' } }],
    mainStats: {
      sands: { en: 'ATK%', mn: 'ATK%' },
      goblet: { en: 'Physical DMG%', mn: 'Physical DMG%' },
      circlet: { en: 'CRIT Rate', mn: 'CRIT Rate' },
    },
    substats: [{ en: 'CRIT / ATK%', mn: 'CRIT / ATK%' }],
    talentPriority: [{ en: '1. Normal Attack', mn: '1. Жирийн довтолгоо' }],
    teamComp: [{ name: 'Amber', element: 'Pyro', role: 'Main DPS' }],
    rotation: [{ en: 'Rejected submission — macro inputs disallowed.', mn: 'Татгалзсан — макро оролт зөвшөөрөгдөхгүй.' }],
    revisions: [],
    comments: [],
  },
];

export const initialNews: NewsItem[] = [
  {
    id: 'news-1',
    category: { en: 'Patch Analysis', mn: 'Хувилбарын задлан' },
    title: {
      en: 'Patch 5.4 Elemental Reaction Scaling & Abyss HP Shifts',
      mn: '5.4 хувилбарын элементийн урвал ба Abyss HP өөрчлөлт',
    },
    excerpt: {
      en: 'Full breakdown of Floor 12 wave composition changes and updated ER breakpoints for Pyro and Hydro carries.',
      mn: '12-р давхрын давалгааны бүтэц болон Pyro, Hydro дүрүүдийн шинэчилсэн ER шаардлагын бүрэн задлан.',
    },
    body: {
      en: 'Patch 5.4 introduces tighter multi-wave boss transitions on Floor 12. Frontloaded rotations with shorter setup windows—especially Arlecchino Vaporize and Neuvillette Hypercarry—gain significant clear-time consistency when Energy Recharge targets are met without sacrificing CRIT ratios.',
      mn: '5.4 хувилбарт 12-р давхрын боссуудын шилжилт илүү хурдан болсон. Богино бэлтгэлтэй, өндөр эхний хохиролтой Arlecchino Vaporize болон Neuvillette багууд ER босгоо хангасан үед хамгийн тогтвортой цаг үзүүлж байна.',
    },
    author: 'Sora_TC',
    publishedAt: '2026-12-11',
    readTime: '5 min',
    gameTag: 'Genshin Impact',
    image: '/src/assets/images/game_genshin_teyvat_1797157449585.jpg',
  },
  {
    id: 'news-2',
    category: { en: 'Platform Update', mn: 'Платформын мэдээ' },
    title: {
      en: 'Bilingual Mongolian & English Build Verification Workflow',
      mn: 'Монгол, Англи хос хэлний билд баталгаажуулалтын стандарт',
    },
    excerpt: {
      en: 'How LOREVERSE editors standardize talent terms, artifact set names, and rotation steps across both locales.',
      mn: 'LOREVERSE редакторууд авьяас, артефактын нэршил болон эргэлтийн зааврыг хоёр хэл дээр хэрхэн жигдрүүлж байна вэ.',
    },
    body: {
      en: 'Every newly published build goes through a structured seven-stage review flow ensuring clear terminology in both English and Mongolian without machine-translated ambiguity.',
      mn: 'Шинээр нийтлэгдэж буй билд бүр 7 шатны хяналтын урсгалаар орж, англи болон монгол хэл дээрх нэр томьёог ойлгомжтой, алдаагүй байлгана.',
    },
    author: 'Kaelen_MN',
    publishedAt: '2026-12-09',
    readTime: '3 min',
    gameTag: 'LOREVERSE',
    image: HERO_BANNER_IMAGE,
  },
  {
    id: 'news-3',
    category: { en: 'Competitive', mn: 'Тэмцээний мэдээ' },
    title: {
      en: 'Orbital Strike 1.8 Railgun Recoil & Chassis Balance Notes',
      mn: 'Orbital Strike 1.8 хувилбарын зэвсэг ба их биений тэнцвэр',
    },
    excerpt: {
      en: 'Light scout frames receive heat-vent improvements while heavy artillery rifles see longer cooling windows.',
      mn: 'Хөнгөн тагнуулын мехийн дулаан гадагшлуулалт сайжирч, хүнд бууны хөрөх хугацаа нэмэгдлээ.',
    },
    body: {
      en: 'Season 4 scrim telemetry highlighted excessive long-range poke dominance. Patch 1.8 brings balanced heat penalties to encourage mid-range flanking.',
      mn: '4-р улирлын статистик холын зайн буудлага хэт давамгайлж байсныг харуулсан тул 1.8 шинэчлэлт дунд зайн тулааныг дэмжлээ.',
    },
    author: 'Vanguard_Desk',
    publishedAt: '2026-12-07',
    readTime: '4 min',
    gameTag: 'Orbital Strike',
    image: '/src/assets/images/game_orbital_strike_1797157450542.jpg',
  },
];

export const initialPosts: CommunityPost[] = [
  {
    id: 'post-1',
    category: 'Theorycraft',
    author: 'Batbold_TC',
    authorTag: 'Abyss Rank #42',
    timestamp: '2h ago',
    title: {
      en: 'EM Sands vs ATK% Sands on Arlecchino with Yelan + Bennett',
      mn: 'Yelan + Bennett багт Arlecchino-д EM болон ATK% цагны аль нь илүү вэ?',
    },
    body: {
      en: 'Tested across 20 runs in 12-1: when Bennett wears Instructor or Noblesse with Sapwood Blade, EM Sands pulls ahead by 4.8% provided you hit 1,950+ ATK.',
      mn: '12-1 өрөөнд 20 удаа туршихад Bennett Noblesse-тэй үед нийт ATK 1,950+ хүрч байвал EM цаг 4.8%-иар илүү хохирол үзүүлж байна.',
    },
    gameTitle: 'Genshin Impact',
    upvotes: 142,
    replies: 28,
  },
  {
    id: 'post-2',
    category: 'LFG',
    author: 'Tuguldur_V',
    authorTag: 'Asia · AR 60',
    timestamp: '5h ago',
    title: {
      en: 'Looking for 2 squadmates for Orbital Strike weekend tournament scrims',
      mn: 'Амралтын өдрийн Orbital Strike бэлтгэлд 2 хамтрагч хайж байна',
    },
    body: {
      en: 'Running radar-support and medium brawler chassis. Voice comms in Mongolian or English, 20:00 ULAT.',
      mn: 'Радар дэмжигч болон дунд ангиллын мех тоглогч авна. Монгол эсвэл Англиар ярина, УБ цагаар 20:00.',
    },
    gameTitle: 'Orbital Strike: Vanguard',
    upvotes: 53,
    replies: 11,
  },
  {
    id: 'post-3',
    category: 'Showcase',
    author: 'Nomuun_MN',
    authorTag: 'Lore Archivist',
    timestamp: '1d ago',
    title: {
      en: 'Zero-hit Shadow Citadel Gatekeeper clear with Greatsword parry build',
      mn: 'Shadow Citadel Gatekeeper-ийг нэг ч цохилт авалгүй давсан бичлэг',
    },
    body: {
      en: 'Stagger window opens right after the third overhead ember slam—stack poise break talisman before phase two.',
      mn: 'Гурав дахь хүнд цохилтын дараа тэнцвэр алдах цонх нээгддэг тул хоёрдугаар шатны өмнө сахиусаа бэлдээрэй.',
    },
    gameTitle: 'Shadow Citadel',
    upvotes: 198,
    replies: 37,
  },
];

export const initialMarketplaceItems: MarketplaceItem[] = [
  {
    id: 'prod-1',
    category: 'Hardware',
    name: {
      en: 'Valkyrie Crimson Edition Wireless Headset',
      mn: 'Valkyrie Crimson утасгүй тоглоомын чихэвч',
    },
    seller: 'LOREVERSE Gear Lab',
    priceUsd: 169,
    rating: 4.9,
    stockStatus: { en: 'In Stock', mn: 'Бэлэн байгаа' },
    image: '/src/assets/images/gear_crimson_headset_1797157450946.jpg',
    description: {
      en: 'Low-latency 2.4GHz wireless esports headset with CNC anodized crimson hinges and detachable broadcast mic.',
      mn: 'Хурдан 2.4GHz утасгүй холболттой, хөнгөн цагаан улаан нугастай киберспортын чихэвч.',
    },
  },
  {
    id: 'prod-2',
    category: 'Digital',
    name: {
      en: 'Patch 5.4 Bilingual Abyss Frame-Data Pack',
      mn: '5.4 хувилбарын хоёр хэлний Abyss дата багц',
    },
    seller: 'Sora_TC Studio',
    priceUsd: 14,
    rating: 4.8,
    stockStatus: { en: 'Instant Download', mn: 'Шууд татах' },
    description: {
      en: 'Printable high-resolution character rotation cards, ER spreadsheets, and artifact scoring sheets in EN & MN.',
      mn: 'Монгол, Англи хэл дээрх эргэлтийн карт, ER хүснэгт болон артефакт үнэлгээний багц.',
    },
  },
  {
    id: 'prod-3',
    category: 'Collectibles',
    name: {
      en: 'Obsidian Citadel Enamel Crest Pin Set',
      mn: 'Obsidian Citadel металл тэмдгийн цуглуулга',
    },
    seller: 'Altai Craft',
    priceUsd: 32,
    rating: 4.7,
    stockStatus: { en: 'Limited Run', mn: 'Цөөн тоотой' },
    description: {
      en: 'Matte black nickel-plated collector emblems featuring crimson enamel inlay and numbered backing card.',
      mn: 'Хар никель бүрхүүлтэй, улаан паалантай дугаарлагдсан цуглуулгын тэмдэг.',
    },
  },
  {
    id: 'prod-4',
    category: 'Hardware',
    name: {
      en: 'Obsidian Control Deskmat (900×400mm)',
      mn: 'Obsidian Control хулганы том дэвсгэр (900×400мм)',
    },
    seller: 'LOREVERSE Gear Lab',
    priceUsd: 39,
    rating: 4.9,
    stockStatus: { en: 'In Stock', mn: 'Бэлэн байгаа' },
    description: {
      en: 'Micro-woven low-friction cloth surface with stitched zero-fray edges and topographic crimson grid.',
      mn: 'Хурдан хөдөлгөөнд тохирсон нарийн сүлжээст гадаргуу, элэгдэхгүй оёдолтой.',
    },
  },
];

export const initialAchievements: AchievementItem[] = [
  {
    id: 'ach-1',
    title: { en: 'Abyss Architect', mn: 'Abyss Архитектор' },
    description: {
      en: 'Publish 10 verified Genshin Impact build guides with bilingual notes.',
      mn: 'Хоёр хэл дээрх тайлбартай 10 баталгаажсан Genshin билд нийтлэх.',
    },
    game: 'Genshin Impact',
    tier: 'Crimson',
    progress: 10,
    target: 10,
    unlockedAt: '2026-11-28',
  },
  {
    id: 'ach-2',
    title: { en: 'Peer Reviewer', mn: 'Найдвартай хянагч' },
    description: {
      en: 'Complete 25 moderation or accuracy checks across community submissions.',
      mn: 'Нийгэмлэгийн 25 билдийн нарийвчлалыг шалгаж баталгаажуулах.',
    },
    game: 'LOREVERSE',
    tier: 'Gold',
    progress: 19,
    target: 25,
  },
  {
    id: 'ach-3',
    title: { en: 'Citadel Unbroken', mn: 'Эвдэгдээгүй цайз' },
    description: {
      en: 'Log 50 parry-only boss encounters in Shadow Citadel.',
      mn: 'Shadow Citadel-д 50 удаа зөвхөн parry ашиглан босс ялах.',
    },
    game: 'Shadow Citadel',
    tier: 'Silver',
    progress: 34,
    target: 50,
  },
  {
    id: 'ach-4',
    title: { en: 'Squad Tactician', mn: 'Багийн тактикч' },
    description: {
      en: 'Coordinate 15 tournament scrims with friends list squadmates.',
      mn: 'Найзуудын багтай 15 тэмцээний бэлтгэл тоглолт хийх.',
    },
    game: 'Orbital Strike: Vanguard',
    tier: 'Bronze',
    progress: 0,
    target: 15,
  },
];

export const initialFriends: FriendItem[] = [
  {
    id: 'fr-1',
    username: 'Sora_TC',
    handle: '@sora_theorycraft',
    status: 'In Game',
    currentActivity: { en: 'Genshin Impact · Spiral Abyss Floor 12', mn: 'Genshin Impact · Abyss 12-р давхар' },
    mutualFriends: 12,
    rank: 'Lead Reviewer',
  },
  {
    id: 'fr-2',
    username: 'Batbold_TC',
    handle: '@batbold_mn',
    status: 'Online',
    currentActivity: { en: 'Reviewing Patch 5.4 ER spreadsheets', mn: '5.4 хувилбарын ER хүснэгт шалгаж байна' },
    mutualFriends: 8,
    rank: 'Theorycrafter',
  },
  {
    id: 'fr-3',
    username: 'Nomuun_MN',
    handle: '@nomuun_lore',
    status: 'Offline',
    currentActivity: { en: 'Last seen 3h ago in Shadow Citadel', mn: '3 цагийн өмнө Shadow Citadel тоглосон' },
    mutualFriends: 5,
    rank: 'Archivist',
  },
  {
    id: 'fr-4',
    username: 'Tuguldur_V',
    handle: '@tuguldur_vanguard',
    status: 'Online',
    currentActivity: { en: 'Sent a squad friend request', mn: 'Найзын хүсэлт илгээсэн' },
    mutualFriends: 4,
    rank: 'Mech Pilot',
    pendingRequest: true,
  },
];

export const initialNotifications: NotificationItemData[] = [
  {
    id: 'notif-1',
    type: 'moderation',
    title: { en: 'Build Review Status Updated', mn: 'Билд шалгалтын төлөв шинэчлэгдлээ' },
    message: {
      en: 'Arlecchino Bond of Life guide was marked Published by Sora_TC.',
      mn: 'Arlecchino Bond of Life зааврыг Sora_TC Нийтлэгдсэн төлөвт орууллаа.',
    },
    timestamp: '18m ago',
    read: false,
    targetPage: 'genshin-builds',
  },
  {
    id: 'notif-2',
    type: 'friend',
    title: { en: 'New Friend Request', mn: 'Шинэ найзын хүсэлт' },
    message: {
      en: 'Tuguldur_V wants to connect for Orbital Strike squad scrims.',
      mn: 'Tuguldur_V тантай Orbital Strike багийн бэлтгэлд холбогдох хүсэлт илгээлээ.',
    },
    timestamp: '1h ago',
    read: false,
    targetPage: 'friends',
  },
  {
    id: 'notif-3',
    type: 'build',
    title: { en: 'Comment on Your Build', mn: 'Таны билд дээр сэтгэгдэл бичлээ' },
    message: {
      en: 'Temuulen_GG shared Abyss 12-3-1 EM Sands test feedback.',
      mn: 'Temuulen_GG Abyss 12-3-1 EM цагны туршилтын сэтгэгдэл үлдээлээ.',
    },
    timestamp: '2h ago',
    read: true,
    targetPage: 'genshin-builds',
  },
  {
    id: 'notif-4',
    type: 'system',
    title: { en: 'Patch 5.4 Data Archive Ready', mn: '5.4 хувилбарын өгөгдөл бэлэн боллоо' },
    message: {
      en: 'Outdated build flags have been refreshed for Patch 5.4 comparisons.',
      mn: '5.4 хувилбарын харьцуулалтад зориулж хуучирсан билдийн тэмдэглэгээг шинэчиллээ.',
    },
    timestamp: '1d ago',
    read: true,
    targetPage: 'news',
  },
];

export const initialModerators: ModeratorMember[] = [
  {
    id: 'mod-1',
    username: 'Kaelen_MN',
    email: 'genshin.lore.mn@gmail.com',
    role: 'admin',
    appointedBy: 'System Root',
    appointedAt: '2024-03-14',
    reviewsCompleted: 142,
    active: true,
  },
  {
    id: 'mod-2',
    username: 'Sora_TC',
    email: 'sora.tc@loreverse.example',
    role: 'moderator',
    appointedBy: 'Kaelen_MN',
    appointedAt: '2025-02-10',
    reviewsCompleted: 89,
    active: true,
  },
  {
    id: 'mod-3',
    username: 'Ariun_Lore',
    email: 'ariun@loreverse.example',
    role: 'moderator',
    appointedBy: 'Kaelen_MN',
    appointedAt: '2025-09-22',
    reviewsCompleted: 47,
    active: true,
  },
];

export const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-10 14:22',
    actor: 'Sora_TC',
    actorRole: 'moderator',
    category: 'Moderation',
    target: 'Arlecchino · Bond of Life',
    action: { en: 'Transitioned In Review → Published', mn: 'Хянаж байгаа → Нийтлэгдсэн болгосон' },
    note: { en: 'Verified Patch 5.4 N3D frame timings.', mn: '5.4 хувилбарын N3D фрейм хугацааг баталгаажуулсан.' },
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-09 19:05',
    actor: 'Sora_TC',
    actorRole: 'moderator',
    category: 'Moderation',
    target: 'Kaedehara Kazuha · VV Shredder',
    action: { en: 'Transitioned In Review → Changes Requested', mn: 'Хянаж байгаа → Засвар шаардсан' },
    note: { en: 'Requested Xiphos Moonlight ER threshold table.', mn: 'Xiphos Moonlight ER хүснэгт нэмэхийг хүссэн.' },
  },
  {
    id: 'aud-3',
    timestamp: '2025-09-22 10:15',
    actor: 'Kaelen_MN',
    actorRole: 'admin',
    category: 'Role Change',
    target: 'Ariun_Lore',
    action: { en: 'Appointed as Moderator', mn: 'Модератороор томилсон' },
    note: { en: 'Assigned Hydro & Dendro bilingual build queue coverage.', mn: 'Hydro ба Dendro хоёр хэлний билд шалгалтыг хариуцуулсан.' },
  },
];
