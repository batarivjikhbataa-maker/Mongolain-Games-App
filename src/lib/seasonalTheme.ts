import {
  SeasonalCampaignConfig,
  SeasonalUserPreferences,
} from '../types/loreverse';

const SEASONAL_PREFS_STORAGE_KEY = 'loreverse_seasonal_prefs_v1';
const SEASONAL_CAMPAIGN_STORAGE_KEY = 'loreverse_seasonal_campaign_v1';

export const DEFAULT_SEASONAL_PREFERENCES: SeasonalUserPreferences = {
  themeEnabled: true,
  snowEnabled: true,
  intensity: 'gentle',
  deviceScope: 'all',
};

export function createDefaultSeasonalCampaign(referenceDate = new Date()): SeasonalCampaignConfig {
  const year = referenceDate.getMonth() === 0 ? referenceDate.getFullYear() - 1 : referenceDate.getFullYear();
  const nextYear = year + 1;

  return {
    id: `winter-festival-${year}-${nextYear}`,
    seasonYear: year,
    enabled: true,
    autoSchedule: true,
    startAt: `${year}-12-01T00:00`,
    endAt: `${nextYear}-01-07T23:59`,
    eventTitle: {
      en: 'Winter Festival & New Year Celebration',
      mn: 'Өвлийн Баяр ба Шинэ Жилийн Баярын Үе',
    },
    eventSubtitle: {
      en: 'Curated winter builds, featured snowy arenas, and community holiday challenges across LOREVERSE.',
      mn: 'LOREVERSE-ийн өвлийн билдүүд, онцлох тоглоомууд болон шинэ жилийн нийгэмлэгийн сорилтуудын нэгдсэн булан.',
    },
    bannerNote: {
      en: '',
      mn: '',
    },
    featuredGameIds: ['genshin-impact', 'shadow-citadel', 'steppe-chronicles'],
    marketplaceCategoryHighlight: 'account',
    challenges: [
      {
        id: 'winter-abyss-clear',
        title: {
          en: 'Winter Cryo & Pyro Synergy Run',
          mn: 'Өвлийн Cryo ба Pyro Хослолын Даалгавар',
        },
        gameName: 'Genshin Impact',
        objective: {
          en: 'Share a verified Melt or Vaporize rotation breakdown with community members during the Winter Festival.',
          mn: 'Өвлийн баярын үеэр Melt эсвэл Vaporize эргэлтийн баталгаажсан задлан шинжилгээгээ нийгэмлэгт хуваалцаарай.',
        },
        status: 'open',
      },
      {
        id: 'winter-citadel-squad',
        title: {
          en: 'Citadel Frostbound Squad Hunt',
          mn: 'Цайзын Өвлийн Багийн Аян',
        },
        gameName: 'Shadow Citadel',
        objective: {
          en: 'Form a party in Community LFG and document boss phase mechanics for new winter players.',
          mn: 'Нийгэмлэгийн LFG хэсэгт баг бүрдүүлж, шинэ тоглогчдод зориулсан боссын үе шатны зөвлөмж оруулаарай.',
        },
        status: 'open',
      },
    ],
  };
}

export function loadSeasonalPreferences(): SeasonalUserPreferences {
  if (typeof window === 'undefined') return DEFAULT_SEASONAL_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(SEASONAL_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_SEASONAL_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<SeasonalUserPreferences>;
    return {
      themeEnabled:
        typeof parsed.themeEnabled === 'boolean'
          ? parsed.themeEnabled
          : DEFAULT_SEASONAL_PREFERENCES.themeEnabled,
      snowEnabled:
        typeof parsed.snowEnabled === 'boolean'
          ? parsed.snowEnabled
          : DEFAULT_SEASONAL_PREFERENCES.snowEnabled,
      intensity:
        parsed.intensity === 'off' ||
        parsed.intensity === 'gentle' ||
        parsed.intensity === 'festive'
          ? parsed.intensity
          : DEFAULT_SEASONAL_PREFERENCES.intensity,
      deviceScope:
        parsed.deviceScope === 'all' ||
        parsed.deviceScope === 'desktop' ||
        parsed.deviceScope === 'mobile'
          ? parsed.deviceScope
          : DEFAULT_SEASONAL_PREFERENCES.deviceScope,
    };
  } catch {
    return DEFAULT_SEASONAL_PREFERENCES;
  }
}

export function saveSeasonalPreferences(prefs: SeasonalUserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEASONAL_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage failures
  }
}

export function loadSeasonalCampaign(): SeasonalCampaignConfig {
  const fallback = createDefaultSeasonalCampaign();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SEASONAL_CAMPAIGN_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SeasonalCampaignConfig>;
    return {
      ...fallback,
      ...parsed,
      eventTitle: {
        en: parsed.eventTitle?.en ?? fallback.eventTitle.en,
        mn: parsed.eventTitle?.mn ?? fallback.eventTitle.mn,
      },
      eventSubtitle: {
        en: parsed.eventSubtitle?.en ?? fallback.eventSubtitle.en,
        mn: parsed.eventSubtitle?.mn ?? fallback.eventSubtitle.mn,
      },
      bannerNote: {
        en: parsed.bannerNote?.en ?? fallback.bannerNote.en,
        mn: parsed.bannerNote?.mn ?? fallback.bannerNote.mn,
      },
      featuredGameIds: Array.isArray(parsed.featuredGameIds)
        ? parsed.featuredGameIds
        : fallback.featuredGameIds,
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : fallback.challenges,
    };
  } catch {
    return fallback;
  }
}

export function saveSeasonalCampaign(campaign: SeasonalCampaignConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEASONAL_CAMPAIGN_STORAGE_KEY, JSON.stringify(campaign));
  } catch {
    // Ignore storage failures
  }
}

export function isCampaignWithinSchedule(
  campaign: SeasonalCampaignConfig,
  now = new Date(),
): boolean {
  if (!campaign.enabled) return false;
  if (!campaign.autoSchedule) return true;

  const nowMs = now.getTime();
  const startMs = campaign.startAt ? Date.parse(campaign.startAt) : NaN;
  const endMs = campaign.endAt ? Date.parse(campaign.endAt) : NaN;

  if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  return true;
}

export function computeSeasonalRuntimeState(params: {
  campaign: SeasonalCampaignConfig;
  preferences: SeasonalUserPreferences;
  isMobileViewport: boolean;
  prefersReducedMotion: boolean;
  now?: Date;
}): {
  campaignScheduleActive: boolean;
  isSeasonalActive: boolean;
  isSnowVisible: boolean;
} {
  const campaignScheduleActive = isCampaignWithinSchedule(params.campaign, params.now);
  const isSeasonalActive = campaignScheduleActive && params.preferences.themeEnabled;

  const deviceMatches =
    params.preferences.deviceScope === 'all' ||
    (params.preferences.deviceScope === 'mobile' && params.isMobileViewport) ||
    (params.preferences.deviceScope === 'desktop' && !params.isMobileViewport);

  const isSnowVisible =
    isSeasonalActive &&
    params.preferences.snowEnabled &&
    params.preferences.intensity !== 'off' &&
    !params.prefersReducedMotion &&
    deviceMatches;

  return {
    campaignScheduleActive,
    isSeasonalActive,
    isSnowVisible,
  };
}

export function formatScheduleDateLabel(isoValue: string, language: 'en' | 'mn'): string | null {
  if (!isoValue) return null;
  const ms = Date.parse(isoValue);
  if (Number.isNaN(ms)) return null;
  try {
    return new Intl.DateTimeFormat(language === 'mn' ? 'mn-MN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return isoValue.replace('T', ' ').slice(0, 16);
  }
}
