import {
  AccountSaleStatus,
  BuildReviewStatus,
  Language,
  MarketplaceListingCategory,
  MarketplaceModerationStatus,
  MarketplaceRequestCategory,
  UserGameStatus,
} from '../types/loreverse';

export interface TranslationDictionary {
  brand: string;
  prototypeNotice: string;
  nav: {
    home: string;
    games: string;
    gameDetails: string;
    genshinBuilds: string;
    profile: string;
    publicProfile: string;
    leaderboard: string;
    statistics: string;
    community: string;
    marketplace: string;
    postListing: string;
    marketplaceRequests: string;
    accountMarketplace: string;
    mongolAi: string;
    news: string;
    search: string;
    achievements: string;
    friends: string;
    notifications: string;
    admin: string;
    more: string;
  };
  sidebarGroups: {
    discover: string;
    genshinMeta: string;
    socialMarket: string;
    accountGovernance: string;
  };
  controls: {
    searchPlaceholder: string;
    quickSearch: string;
    theme: string;
    themeDark: string;
    themeLight: string;
    themeSystem: string;
    language: string;
    rolePreview: string;
    roleViewer: string;
    roleModerator: string;
    roleEditor: string;
    roleAdmin: string;
    roleOwner: string;
    save: string;
    saved: string;
    share: string;
    copied: string;
    report: string;
    cancel: string;
    submit: string;
    resetFilters: string;
    viewAll: string;
    readMore: string;
    back: string;
    close: string;
    addToCart: string;
    cart: string;
    markRead: string;
    markAllRead: string;
    clear: string;
    previous: string;
    next: string;
    collapseSidebar: string;
    expandSidebar: string;
  };
  states: {
    loadingTitle: string;
    loadingDesc: string;
    emptyTitle: string;
    emptyDesc: string;
    errorTitle: string;
    errorDesc: string;
    retry: string;
    qaPreviewLabel: string;
    populated: string;
  };
  home: {
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    exploreBuilds: string;
    browseLibrary: string;
    featuredBuildsTitle: string;
    trendingGamesTitle: string;
    latestNewsTitle: string;
    platformMetrics: {
      activeGuides: string;
      trackedTitles: string;
      verifiedReviewers: string;
      supportedLocales: string;
    };
  };
  games: {
    title: string;
    subtitle: string;
    genreFilter: string;
    platformFilter: string;
    sortBy: string;
    allGenres: string;
    allPlatforms: string;
    sortRating: string;
    sortNewest: string;
    sortAlpha: string;
    openDetails: string;
  };
  gameDetails: {
    selectGame: string;
    overview: string;
    builds: string;
    patches: string;
    community: string;
    stats: string;
    developer: string;
    patch: string;
    activePlayers: string;
    rating: string;
    highlights: string;
  };
  genshin: {
    title: string;
    subtitle: string;
    allElements: string;
    allRoles: string;
    characterInfo: string;
    roleAndElement: string;
    weapons: string;
    artifacts: string;
    mainStats: string;
    substats: string;
    talentPriority: string;
    teamComp: string;
    rotationGuide: string;
    patchVersion: string;
    contributor: string;
    reviewer: string;
    revisionHistory: string;
    comments: string;
    addCommentPlaceholder: string;
    postComment: string;
    reportTitle: string;
    reportReasonPlaceholder: string;
    sands: string;
    goblet: string;
    circlet: string;
  };
  profile: {
    title: string;
    publicProfileTitle: string;
    level: string;
    rankTier: string;
    totalXp: string;
    xpHiddenByPrivacy: string;
    nextRankProgress: string;
    nextLevelProgress: string;
    xpToGo: string;
    maxRankReached: string;
    guidesPublished: string;
    postsPublished: string;
    helpfulVotes: string;
    achievementsLabel: string;
    hoursTracked: string;
    savedBuildsTab: string;
    achievementsTab: string;
    activityTab: string;
    rankHistoryTab: string;
    xpLedgerTab: string;
    privacyTitle: string;
    privacySubtitle: string;
    showTotalXpLabel: string;
    showTotalXpDesc: string;
    showOnLeaderboardLabel: string;
    showOnLeaderboardDesc: string;
    readOnlyOtherNotice: string;
    fairnessBadge: string;
    viewLeaderboard: string;
    compareWithMe: string;
    publicFieldsNotice: string;
  };
  leaderboard: {
    title: string;
    subtitle: string;
    yourPosition: string;
    hiddenFromBoard: string;
    hiddenFromBoardDesc: string;
    enableVisibility: string;
    timeframeLabel: string;
    timeDaily: string;
    timeWeekly: string;
    timeMonthly: string;
    timeAllTime: string;
    rankFilterLabel: string;
    allRanks: string;
    searchPlaceholder: string;
    colPosition: string;
    colPlayer: string;
    colRank: string;
    colLevel: string;
    colXp: string;
    colStats: string;
    colActions: string;
    viewProfile: string;
    compare: string;
    youTag: string;
    compareTitle: string;
    compareSubtitle: string;
    rankDeltaAhead: string;
    rankDeltaBehind: string;
    rankDeltaSame: string;
    xpDeltaHidden: string;
    fairnessTitle: string;
    fairnessDesc: string;
    xpRulesTitle: string;
    xpRulesSubtitle: string;
    integrityTitle: string;
    integrityDesc: string;
    blockedEventsLabel: string;
    blockedXpLabel: string;
    privacySafeLabel: string;
    startsAtRookie: string;
    noAdminBonus: string;
    postsShort: string;
    guidesShort: string;
    achievementsShort: string;
  };
  stats: {
    title: string;
    subtitle: string;
    seasonFilter: string;
    winRate: string;
    avgClearTime: string;
    peakRating: string;
    matchesLogged: string;
    weeklyActivity: string;
    characterUsage: string;
    savedGamesTitle: string;
    savedGamesSubtitle: string;
    totalSavedGames: string;
    colGameName: string;
    colCurrentStatus: string;
    noSavedGames: string;
    goToProfile: string;
  };
  userGames: {
    sectionTitle: string;
    sectionSubtitle: string;
    searchPlaceholder: string;
    statusLabel: string;
    addButton: string;
    alreadySaved: string;
    removeButton: string;
    duplicateNotice: string;
    emptyTitle: string;
    emptyDesc: string;
    noSearchMatches: string;
    catalogCountLabel: string;
    statuses: Record<UserGameStatus, string>;
    takeout: {
      title: string;
      subtitle: string;
      openTakeoutBtn: string;
      chooseFileBtn: string;
      readingFile: string;
      stepsTitle: string;
      step1: string;
      step2: string;
      step3: string;
      privacyNote: string;
      noRecordsFound: string;
      foundNoticePrefix: string;
      foundNoticeSuffix: string;
      filterPlaceholder: string;
      foundLabel: string;
      alreadyImportedLabel: string;
      selectedNewLabel: string;
      selectAll: string;
      deselectAll: string;
      importedBadge: string;
      sourceInstalls: string;
      sourceLibrary: string;
      sourcePurchases: string;
      importSelectedBtnPrefix: string;
      importSelectedBtnSuffix: string;
      importingProgress: string;
      importedResultPrefix: string;
      importedResultSuffix: string;
      skippedDuplicatesPrefix: string;
      skippedDuplicatesSuffix: string;
      partialFailurePrefix: string;
      partialFailureSuffix: string;
      importFailedError: string;
      addedBannerPrefix: string;
      addedBannerSuffix: string;
      skippedNotesPrefix: string;
      nonAppSkippedSuffix: string;
      incompleteSkippedSuffix: string;
    };
  };
  community: {
    title: string;
    subtitle: string;
    newPost: string;
    composerTitle: string;
    composerSubtitle: string;
    topicLabel: string;
    gameLabel: string;
    postTitleLabel: string;
    titlePlaceholder: string;
    postBodyLabel: string;
    bodyPlaceholder: string;
    allTopics: string;
    replies: string;
    upvote: string;
    publish: string;
    publishing: string;
    publishSuccess: string;
    emptyFieldsError: string;
    signInToPost: string;
  };
  marketplace: {
    title: string;
    subtitle: string;
    allCategories: string;
    inCart: string;
    checkoutNote: string;
    total: string;
  };
  marketSystem: {
    hubFeaturedTitle: string;
    hubNewTitle: string;
    hubAccountsTitle: string;
    hubRequestsTitle: string;
    hubGearTitle: string;
    searchPlaceholder: string;
    allTypes: string;
    postListingTitle: string;
    postListingSubtitle: string;
    requestsTitle: string;
    requestsSubtitle: string;
    accountMarketTitle: string;
    accountMarketSubtitle: string;
    sellAccountBtn: string;
    createTab: string;
    myListingsTab: string;
    browseRequestsTab: string;
    myRequestsTab: string;
    listingTypeLabel: string;
    requestTypeLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    gameLabel: string;
    gamePlaceholder: string;
    priceLabel: string;
    currencyLabel: string;
    budgetMinLabel: string;
    budgetMaxLabel: string;
    imagesLabel: string;
    imageUrlPlaceholder: string;
    addImageUrlBtn: string;
    uploadImagesBtn: string;
    removeImageBtn: string;
    contactLabel: string;
    contactPlaceholder: string;
    locationLabel: string;
    locationPlaceholder: string;
    expiresAtLabel: string;
    serverRegionLabel: string;
    accountLevelLabel: string;
    accountRankLabel: string;
    characterSkinLabel: string;
    characterSkinPlaceholder: string;
    saleStatusLabel: string;
    submitCreateListing: string;
    submitUpdateListing: string;
    submitCreateRequest: string;
    submitUpdateRequest: string;
    cancelEdit: string;
    editBtn: string;
    pauseBtn: string;
    activateBtn: string;
    deleteBtn: string;
    inactiveBadge: string;
    featuredBadge: string;
    inspectBtn: string;
    expressInterestBtn: string;
    sendOfferBtn: string;
    reportBtn: string;
    offerPriceLabel: string;
    offerMessageLabel: string;
    offerMessagePlaceholder: string;
    offerSubmitted: string;
    incomingOffersTitle: string;
    acceptOffer: string;
    declineOffer: string;
    reportReasonLabel: string;
    reportDetailsLabel: string;
    reportSubmitted: string;
    listingCreatedNotice: string;
    listingUpdatedNotice: string;
    requestCreatedNotice: string;
    requestUpdatedNotice: string;
    restrictedBannerTitle: string;
    accountSafetyTitle: string;
    accountSafetyDesc: string;
    accountSafetyNoCreds: string;
    filterGame: string;
    filterServer: string;
    filterMaxPrice: string;
    filterLevelRank: string;
    sortLabel: string;
    sortNewest: string;
    sortLowestPrice: string;
    allGames: string;
    allServers: string;
    noListingsTitle: string;
    noListingsDesc: string;
    noRequestsTitle: string;
    noRequestsDesc: string;
    categories: Record<MarketplaceListingCategory, string>;
    requestCategories: Record<MarketplaceRequestCategory, string>;
    moderationStatuses: Record<MarketplaceModerationStatus, string>;
    saleStatuses: Record<AccountSaleStatus, string>;
    adminMarketTitle: string;
    adminMarketSubtitle: string;
    adminTabListings: string;
    adminTabAccounts: string;
    adminTabRequests: string;
    adminTabReports: string;
    adminTabRestrictions: string;
    approveBtn: string;
    rejectBtn: string;
    flagBtn: string;
    featureBtn: string;
    unfeatureBtn: string;
    hideBtn: string;
    showBtn: string;
    resolveFlagBtn: string;
    dismissReportBtn: string;
    restrictUserBtn: string;
    unrestrictUserBtn: string;
    restrictUserIdPlaceholder: string;
    restrictUsernamePlaceholder: string;
    restrictReasonPlaceholder: string;
  };
  news: {
    title: string;
    subtitle: string;
    allCategories: string;
  };
  search: {
    title: string;
    subtitle: string;
    scopeAll: string;
    scopeGames: string;
    scopeBuilds: string;
    scopeNews: string;
    scopeCommunity: string;
    scopeMarket: string;
    resultsCount: string;
  };
  achievements: {
    title: string;
    subtitle: string;
    all: string;
    unlocked: string;
    inProgress: string;
    locked: string;
    progressLabel: string;
  };
  friends: {
    title: string;
    subtitle: string;
    allFriends: string;
    onlineNow: string;
    requests: string;
    addFriend: string;
    accept: string;
    decline: string;
    mutual: string;
  };
  notifications: {
    title: string;
    subtitle: string;
    all: string;
    unread: string;
  };
  admin: {
    title: string;
    subtitle: string;
    restrictedTitle: string;
    restrictedDesc: string;
    switchRoleHint: string;
    moderatorMgmt: string;
    adminOnlyBadge: string;
    appointMod: string;
    removeMod: string;
    modEmailPlaceholder: string;
    modUsernamePlaceholder: string;
    reviewQueue: string;
    auditHistory: string;
    actor: string;
    action: string;
    target: string;
    timestamp: string;
    note: string;
    approvePublish: string;
    requestChanges: string;
    markInReview: string;
    rejectBuild: string;
    markOutdated: string;
  };
  mongolAi: {
    title: string;
    subtitle: string;
    openButton: string;
    floatingLabel: string;
    newChat: string;
    historyTitle: string;
    guestHistoryNotice: string;
    guestQuotaLabel: string;
    loggedInHistorySaved: string;
    groundedNotice: string;
    inputPlaceholder: string;
    sendBtn: string;
    sending: string;
    sourcesTitle: string;
    emptyWelcome: string;
    signInToSave: string;
    modeEdge: string;
    modeLocal: string;
    attachBtn: string;
    attachmentHint: string;
    removeAttachment: string;
    memoryActive: string;
    prompts: {
      genshin: string;
      hsrZzz: string;
      marketListings: string;
      marketRequests: string;
    };
  };
  adminHub: {
    sections: {
      overview: string;
      adminAi: string;
      users: string;
      gameMgmt: string;
      marketplaceListings: string;
      requestsMgmt: string;
      accountSales: string;
      reportsModeration: string;
      aiStats: string;
      settings: string;
    };
    kpiTotalUsers: string;
    kpiActiveUsers: string;
    kpiTotalGames: string;
    kpiTotalListings: string;
    kpiPendingListings: string;
    kpiTotalRequests: string;
    kpiNewRequests: string;
    kpiAccountSales: string;
    kpiOpenReports: string;
    kpiAiCalls: string;
    kpiSystemAlerts: string;
    adminAiTitle: string;
    adminAiSubtitle: string;
    adminAiReadOnlyNotice: string;
    adminAiPlaceholder: string;
    adminAiAskBtn: string;
    adminAiPrompts: {
      todayListings: string;
      pendingListings: string;
      requestsCount: string;
      accountSalesCount: string;
      topGame: string;
      mostReported: string;
      recentErrors: string;
    };
    filterAll: string;
    filterNewToday: string;
    filterPending: string;
    filterReported: string;
    colRequestId: string;
    colRequester: string;
    colGame: string;
    colType: string;
    colTitle: string;
    colDescription: string;
    colBudget: string;
    colImage: string;
    colContact: string;
    colCreatedAt: string;
    colStatus: string;
    colActions: string;
    colServer: string;
    colLevel: string;
    colRank: string;
    colCharSkinItem: string;
    colSeller: string;
    colSaleStatus: string;
    closeRequestBtn: string;
    zoomImageBtn: string;
    noCredentialsNotice: string;
    aiStatsTitle: string;
    aiStatsSubtitle: string;
    systemAlertsTitle: string;
    resolveAlertBtn: string;
    rbacMatrixTitle: string;
    rbacMatrixSubtitle: string;
    dataSourceLabel: string;
  };
  statuses: Record<BuildReviewStatus, string>;
  auth: {
    signIn: string;
    signUp: string;
    googleSignIn: string;
    googleShort: string;
    signOut: string;
    signingOut: string;
    account: string;
    modalSignInTitle: string;
    modalSignUpTitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    showPassword: string;
    hidePassword: string;
    orContinueWith: string;
    signingIn: string;
    signingUp: string;
    googleLoading: string;
    noAccountPrompt: string;
    hasAccountPrompt: string;
    emailVerifyTitle: string;
    emailVerifyDesc: string;
    signedInBannerTitle: string;
    signedOutBannerTitle: string;
    signedOutBannerDesc: string;
    providerLabel: string;
    notConfiguredTitle: string;
    notConfiguredDesc: string;
    validation: {
      emailRequired: string;
      emailInvalid: string;
      passwordRequired: string;
      passwordMinLength: string;
      passwordMismatch: string;
    };
  };
  connectedAccounts: {
    sectionTitle: string;
    sectionSubtitle: string;
    privacyProtectedNote: string;
    googleTitle: string;
    googleConnectedBadge: string;
    googleNotConnectedBadge: string;
    googleSignedInDesc: string;
    googleLinkDesc: string;
    googleLinkBtn: string;
    googleLinking: string;
    googlePrimaryNote: string;
    googleSignInRequired: string;
    steamTitle: string;
    futureTitle: string;
    futureDesc: string;
    comingSoonBadge: string;
    discordLabel: string;
    twitchLabel: string;
    statusConnected: string;
    statusNotConnected: string;
  };
  steam: {
    cardTitle: string;
    cardSubtitle: string;
    notSignedInDesc: string;
    notConnectedMessage: string;
    notConnectedHint: string;
    connectButton: string;
    connectingButton: string;
    loadingText: string;
    errorTitle: string;
    retryButton: string;
    refreshButton: string;
    syncingButton: string;
    syncProfileButton: string;
    disconnectButton: string;
    disconnectingButton: string;
    disconnectConfirmTitle: string;
    disconnectConfirmDesc: string;
    disconnectConfirmAccept: string;
    disconnectConfirmCancel: string;
    verifiedBadge: string;
    steamIdLabel: string;
    profileUrlLabel: string;
    openProfileLink: string;
    totalGamesLabel: string;
    totalPlaytimeLabel: string;
    lastSyncedLabel: string;
    neverSynced: string;
    unavailableValue: string;
    recentlyPlayedTitle: string;
    recentlyPlayedEmpty: string;
    twoWeeksLabel: string;
    totalHoursLabel: string;
    privacyToggleLabel: string;
    privacyToggleDesc: string;
    privateProfileNotice: string;
    apiUnconfiguredNotice: string;
    syncSuccess: string;
    disconnectSuccess: string;
    popupBlockedNotice: string;
    publicNoticeBanner: string;
  };
  seasonal: {
    badgeLabel: string;
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    heroExploreGames: string;
    heroDiscoverEvents: string;
    festivalKicker: string;
    festivalTitle: string;
    featuredGamesTitle: string;
    challengesTitle: string;
    challengesEmpty: string;
    marketplaceTitle: string;
    marketplaceDesc: string;
    marketplaceCta: string;
    scheduleActiveWindow: string;
    scheduleEndsAt: string;
    scheduleNoEndDate: string;
    scheduleManagedByAdmin: string;
    settingsBtn: string;
    settingsTitle: string;
    settingsSubtitle: string;
    themeToggleLabel: string;
    snowToggleLabel: string;
    intensityLabel: string;
    intensityOff: string;
    intensityGentle: string;
    intensityFestive: string;
    deviceScopeLabel: string;
    deviceAll: string;
    deviceDesktop: string;
    deviceMobile: string;
    reducedMotionNotice: string;
    campaignInactiveNotice: string;
    statusOn: string;
    statusOff: string;
    challengeOpen: string;
    challengeUpcoming: string;
    challengeEnded: string;
    authBannerTitle: string;
    aiGreetingHint: string;
    adminTitle: string;
    adminSubtitle: string;
    adminEnableTheme: string;
    adminAutoSchedule: string;
    adminStartDate: string;
    adminEndDate: string;
    adminEventTitleEn: string;
    adminEventTitleMn: string;
    adminEventSubEn: string;
    adminEventSubMn: string;
    adminBannerNoteEn: string;
    adminBannerNoteMn: string;
    adminFeaturedGames: string;
    adminMarketCategory: string;
    adminChallengesLabel: string;
    adminAddChallenge: string;
    adminChallengeTitleEn: string;
    adminChallengeTitleMn: string;
    adminChallengeGame: string;
    adminChallengeGoalEn: string;
    adminChallengeGoalMn: string;
    adminResetDefault: string;
    adminSavedToast: string;
    adminScheduleStatusActive: string;
    adminScheduleStatusInactive: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    brand: 'LOREVERSE',
    prototypeNotice: 'Frontend UI/UX Prototype · Sample demonstration data only',
    nav: {
      home: 'Home',
      games: 'Games Library',
      gameDetails: 'Game Details',
      genshinBuilds: 'Genshin Builds',
      profile: 'Player Profile',
      publicProfile: 'Public Profile',
      leaderboard: 'Global Leaderboard',
      statistics: 'Game Statistics',
      community: 'Community',
      marketplace: 'Marketplace',
      postListing: 'Post Listing',
      marketplaceRequests: 'Send Request',
      accountMarketplace: 'Sell Account',
      mongolAi: 'Mongol AI',
      news: 'News & Updates',
      search: 'Search & Filters',
      achievements: 'Achievements',
      friends: 'Friends',
      notifications: 'Notifications',
      admin: 'Admin Dashboard',
      more: 'More',
    },
    sidebarGroups: {
      discover: 'Discover',
      genshinMeta: 'Builds & Telemetry',
      socialMarket: 'Community & Gear',
      accountGovernance: 'Account & Governance',
    },
    controls: {
      searchPlaceholder: 'Search games, Genshin builds, news, or gear...',
      quickSearch: 'Search',
      theme: 'Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      language: 'Language',
      rolePreview: 'UI Role Preview',
      roleViewer: 'Viewer',
      roleModerator: 'Moderator',
      roleEditor: 'Editor',
      roleAdmin: 'Admin',
      roleOwner: 'Owner',
      save: 'Save',
      saved: 'Saved',
      share: 'Share',
      copied: 'Link Copied',
      report: 'Report',
      cancel: 'Cancel',
      submit: 'Submit',
      resetFilters: 'Reset Filters',
      viewAll: 'View All',
      readMore: 'Read Article',
      back: 'Back',
      close: 'Close',
      addToCart: 'Add to Bag',
      cart: 'Bag',
      markRead: 'Mark read',
      markAllRead: 'Mark All Read',
      clear: 'Clear',
      previous: 'Previous',
      next: 'Next',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
    },
    states: {
      loadingTitle: 'Loading LOREVERSE view',
      loadingDesc: 'Preparing layout modules and formatted records.',
      emptyTitle: 'No matching entries found',
      emptyDesc: 'Adjust your active search query or reset filters to view all items.',
      errorTitle: 'Unable to display dataset',
      errorDesc: 'Simulated UI error state for layout resilience verification.',
      retry: 'Restore View',
      qaPreviewLabel: 'State Preview',
      populated: 'Populated',
    },
    home: {
      heroKicker: 'Editorial Gaming Intelligence · EN / MN',
      heroTitle: 'Precision builds, match telemetry, and curated lore in one interface.',
      heroSubtitle:
        'Explore verified Genshin Impact rotations, browse the game catalog, track seasonal performance, and coordinate with your squad across desktop and mobile.',
      exploreBuilds: 'Explore Genshin Builds',
      browseLibrary: 'Open Games Library',
      featuredBuildsTitle: 'Featured Genshin Impact Builds',
      trendingGamesTitle: 'Featured Titles in Library',
      latestNewsTitle: 'Latest News & Patch Notes',
      platformMetrics: {
        activeGuides: 'Curated Build Guides',
        trackedTitles: 'Library Titles',
        verifiedReviewers: 'Editorial Reviewers',
        supportedLocales: 'Bilingual Locales',
      },
    },
    games: {
      title: 'Games Library',
      subtitle: 'Browse indexed titles, current patch cycles, and community activity.',
      genreFilter: 'Genre',
      platformFilter: 'Platform',
      sortBy: 'Sort by',
      allGenres: 'All Genres',
      allPlatforms: 'All Platforms',
      sortRating: 'Highest Rated',
      sortNewest: 'Newest Release',
      sortAlpha: 'Alphabetical',
      openDetails: 'Inspect Title',
    },
    gameDetails: {
      selectGame: 'Selected Title',
      overview: 'Overview',
      builds: 'Related Builds',
      patches: 'Patch Notes',
      community: 'Discussions',
      stats: 'Telemetry',
      developer: 'Developer',
      patch: 'Current Patch',
      activePlayers: 'Monthly Players',
      rating: 'Community Rating',
      highlights: 'Key System Highlights',
    },
    genshin: {
      title: 'Genshin Impact Builds & Guides',
      subtitle: 'Verified character loadouts, artifact priorities, team synergies, and step-by-step rotations.',
      allElements: 'All Elements',
      allRoles: 'All Roles',
      characterInfo: 'Character Profile',
      roleAndElement: 'Role & Element',
      weapons: 'Weapon Recommendations',
      artifacts: 'Artifact Sets',
      mainStats: 'Main Stats',
      substats: 'Substat Priority',
      talentPriority: 'Talent Priority',
      teamComp: 'Team Composition',
      rotationGuide: 'Rotation Guide',
      patchVersion: 'Patch Version',
      contributor: 'Contributor',
      reviewer: 'Reviewed By',
      revisionHistory: 'Revision History',
      comments: 'Community Notes',
      addCommentPlaceholder: 'Add a rotation note or build question...',
      postComment: 'Post Comment',
      reportTitle: 'Report Build Issue',
      reportReasonPlaceholder: 'Describe outdated scaling, artifact typo, or broken rotation step...',
      sands: 'Sands',
      goblet: 'Goblet',
      circlet: 'Circlet',
    },
    profile: {
      title: 'Player Profile',
      publicProfileTitle: 'Public Player Profile',
      level: 'Level',
      rankTier: 'Account Rank',
      totalXp: 'Total XP',
      xpHiddenByPrivacy: 'Hidden by privacy setting',
      nextRankProgress: 'Progress to next Rank',
      nextLevelProgress: 'Progress to next Level',
      xpToGo: 'XP remaining',
      maxRankReached: 'Highest rank tier reached',
      guidesPublished: 'Published Guides',
      postsPublished: 'Community Posts',
      helpfulVotes: 'Helpful Votes',
      achievementsLabel: 'Achievements',
      hoursTracked: 'Hours Logged',
      savedBuildsTab: 'Saved Builds',
      achievementsTab: 'Achievements',
      activityTab: 'Recent Activity',
      rankHistoryTab: 'Rank History',
      xpLedgerTab: 'Verified XP Log',
      privacyTitle: 'Rank & Leaderboard Privacy',
      privacySubtitle: 'Control whether your Total XP and Leaderboard placement are visible to other LOREVERSE players. Email and private details are never shared publicly.',
      showTotalXpLabel: 'Show Total XP on public profile',
      showTotalXpDesc: 'When turned off, other users can still see your Rank and Level, while exact XP remains hidden.',
      showOnLeaderboardLabel: 'Appear on Global Leaderboard',
      showOnLeaderboardDesc: 'When turned off, your account is excluded from public Global Leaderboard rankings.',
      readOnlyOtherNotice: 'Read-only public profile — Rank, Level, and XP are computed strictly from verified actions and cannot be edited by other users.',
      fairnessBadge: 'Equal XP rules · No Admin/Moderator bonus',
      viewLeaderboard: 'Open Global Leaderboard',
      compareWithMe: 'Compare with My Rank',
      publicFieldsNotice: 'Only public fields (Username, Avatar, Rank, Level, and public stats) are shown.',
    },
    leaderboard: {
      title: 'Global Account Leaderboard',
      subtitle: 'Unified LOREVERSE ranking across all players. Sorted by verified, deduplicated XP with equal rules for every role.',
      yourPosition: 'Your Global Position',
      hiddenFromBoard: 'Hidden from public leaderboard',
      hiddenFromBoardDesc: 'Your privacy settings currently exclude your account from the Global Leaderboard.',
      enableVisibility: 'Manage Privacy',
      timeframeLabel: 'Timeframe',
      timeDaily: 'Daily',
      timeWeekly: 'Weekly',
      timeMonthly: 'Monthly',
      timeAllTime: 'All Time',
      rankFilterLabel: 'Rank Tier',
      allRanks: 'All Ranks',
      searchPlaceholder: 'Search players by username or @handle...',
      colPosition: 'Rank',
      colPlayer: 'Player',
      colRank: 'Tier',
      colLevel: 'Level',
      colXp: 'XP',
      colStats: 'Achievements · Posts',
      colActions: 'Actions',
      viewProfile: 'Profile',
      compare: 'Compare',
      youTag: 'You',
      compareTitle: 'Rank & Progress Comparison',
      compareSubtitle: 'Compare your global standing, tier progression, achievements, and posts against another player.',
      rankDeltaAhead: 'positions ahead of this player',
      rankDeltaBehind: 'positions behind this player',
      rankDeltaSame: 'Same position',
      xpDeltaHidden: 'Exact XP hidden by user privacy setting',
      fairnessTitle: 'Fairness & Anti-Fraud Guarantees',
      fairnessDesc: 'Every LOREVERSE account starts at Rookie and earns XP under identical action rules. Admin and Moderator roles receive zero XP multipliers or rank privileges.',
      xpRulesTitle: 'Standard XP Rules',
      xpRulesSubtitle: 'Applied identically to Viewer, Moderator, and Admin accounts.',
      integrityTitle: 'Duplicate & Fake XP Protection',
      integrityDesc: 'Deduplication keys and per-action caps automatically strip duplicate points and unverified XP injections.',
      blockedEventsLabel: 'Duplicate / Invalid Events Blocked',
      blockedXpLabel: 'Fake / Duplicate XP Stripped',
      privacySafeLabel: 'Public data only · Emails & private info excluded',
      startsAtRookie: 'New accounts start at Rookie (0 XP · Level 1)',
      noAdminBonus: 'Admin / Mod XP Multiplier: 1.0× (No Advantage)',
      postsShort: 'posts',
      guidesShort: 'guides',
      achievementsShort: 'ach.',
    },
    stats: {
      title: 'Game Statistics',
      subtitle: 'Seasonal Abyss clears, win ratios, and roster utilization metrics.',
      seasonFilter: 'Season',
      winRate: 'Clear Efficiency',
      avgClearTime: 'Avg Chamber Time',
      peakRating: 'Peak Rating',
      matchesLogged: 'Sessions Logged',
      weeklyActivity: 'Weekly Session Load',
      characterUsage: 'Top Character Deployment',
      savedGamesTitle: 'My Saved Games Overview',
      savedGamesSubtitle: 'Live status breakdown synced from your Profile My Games list.',
      totalSavedGames: 'Total Saved Games',
      colGameName: 'Game',
      colCurrentStatus: 'Current Status',
      noSavedGames: 'No saved games in your Profile yet. Search and save games in Profile to see your counts here.',
      goToProfile: 'Manage in Profile',
    },
    userGames: {
      sectionTitle: 'My Games',
      sectionSubtitle: 'Search games from the catalog, save them to your profile, and update your play status anytime.',
      searchPlaceholder: 'Search games to add to your profile...',
      statusLabel: 'Status',
      addButton: 'Save to Profile',
      alreadySaved: 'Saved',
      removeButton: 'Remove',
      duplicateNotice: 'This game is already in your My Games list.',
      emptyTitle: 'No games saved yet',
      emptyDesc: 'Use the search bar above to find a game and add it to your profile.',
      noSearchMatches: 'No games matched your search query.',
      catalogCountLabel: 'Catalog Results',
      statuses: {
        Playing: 'Playing',
        Active: 'Active',
        Paused: 'Paused',
        Completed: 'Completed',
        Planning: 'Planning',
        Dropped: 'Dropped',
      },
      takeout: {
        title: 'Import Google Play library',
        subtitle:
          'Import your Google Takeout ZIP or Play Store JSON files to add previously downloaded and purchased games to My Games.',
        openTakeoutBtn: 'Open Google Takeout',
        chooseFileBtn: 'Choose ZIP / JSON file',
        readingFile: 'Reading export...',
        stepsTitle: 'In Google Takeout:',
        step1: 'Deselect all → select Google Play Store.',
        step2: 'Export and download as a ZIP archive.',
        step3: 'Upload the ZIP or JSON file here.',
        privacyNote:
          'Processed strictly inside your browser. No Google password or OAuth token is requested.',
        noRecordsFound:
          'No Play Store app records were found. Choose Installs.json, Library.json, Purchase History.json, or Order History.json from Google Takeout.',
        foundNoticePrefix: 'Found',
        foundNoticeSuffix: 'app records. Select only your games before importing.',
        filterPlaceholder: 'Filter found apps by name or package ID...',
        foundLabel: 'Found',
        alreadyImportedLabel: 'Already imported',
        selectedNewLabel: 'Selected new',
        selectAll: 'Select all',
        deselectAll: 'Deselect all',
        importedBadge: 'Imported',
        sourceInstalls: 'Installs',
        sourceLibrary: 'Library',
        sourcePurchases: 'Purchases',
        importSelectedBtnPrefix: 'Import',
        importSelectedBtnSuffix: 'selected games',
        importingProgress: 'Importing games...',
        importedResultPrefix: 'Added',
        importedResultSuffix: 'games.',
        skippedDuplicatesPrefix: 'Skipped',
        skippedDuplicatesSuffix: 'duplicates.',
        partialFailurePrefix: 'games added, but',
        partialFailureSuffix: 'failed. Remaining selections were kept for retry.',
        importFailedError: 'Import failed. Please check your connection or sign-in status and try again.',
        addedBannerPrefix: 'Added',
        addedBannerSuffix: 'games to My Games.',
        skippedNotesPrefix: 'Filtered out:',
        nonAppSkippedSuffix: 'non-app items',
        incompleteSkippedSuffix: 'incomplete entries',
      },
    },
    community: {
      title: 'Community Hub',
      subtitle: 'Theorycraft threads, squad recruitment, and verified strategy breakdowns.',
      newPost: 'New Thread',
      composerTitle: 'Write a Post',
      composerSubtitle: 'Share theorycraft, strategy notes, or squad requests directly below.',
      topicLabel: 'Topic',
      gameLabel: 'Game',
      postTitleLabel: 'Post Title',
      titlePlaceholder: 'Enter a clear title for your post...',
      postBodyLabel: 'Post Content',
      bodyPlaceholder: 'Write your strategy, build analysis, or discussion details...',
      allTopics: 'All Topics',
      replies: 'Replies',
      upvote: 'Upvote',
      publish: 'Publish',
      publishing: 'Publishing...',
      publishSuccess: 'Your post has been published.',
      emptyFieldsError: 'Please enter both a title and post content before publishing.',
      signInToPost: 'Please sign in to write and publish a post.',
    },
    marketplace: {
      title: 'Marketplace',
      subtitle: 'Curated peripherals, community listings, game accounts, and player requests.',
      allCategories: 'All Categories',
      inCart: 'In Bag',
      checkoutNote: 'Prototype cart preview — checkout is disabled in standalone UI mode.',
      total: 'Estimated Total',
    },
    marketSystem: {
      hubFeaturedTitle: 'Featured Listings',
      hubNewTitle: 'Latest Community Listings',
      hubAccountsTitle: 'Game Accounts for Sale',
      hubRequestsTitle: 'Player Requests',
      hubGearTitle: 'LOREVERSE Gear & Digital Packs',
      searchPlaceholder: 'Search listings, games, accounts, or sellers...',
      allTypes: 'All Types',
      postListingTitle: 'Post a Listing',
      postListingSubtitle: 'Publish game items, currency, coaching/services, accounts, or collectibles and manage your active listings.',
      requestsTitle: 'Player Requests',
      requestsSubtitle: 'Post what game account, item, currency, or service you are looking to buy and review incoming offers.',
      accountMarketTitle: 'Account Marketplace',
      accountMarketSubtitle: 'Browse verified game accounts, filter by game/server/level/price, and express interest safely.',
      sellAccountBtn: 'Sell Game Account',
      createTab: 'Create Listing',
      myListingsTab: 'My Listings',
      browseRequestsTab: 'Browse Requests',
      myRequestsTab: 'My Requests & Offers',
      listingTypeLabel: 'Listing Type',
      requestTypeLabel: 'Request Type',
      titleLabel: 'Title',
      titlePlaceholder: 'Clear, descriptive title...',
      descriptionLabel: 'Description',
      descriptionPlaceholder: 'Describe condition, server, delivery method, or details (never include passwords/OTP)...',
      gameLabel: 'Game Name',
      gamePlaceholder: 'e.g. Genshin Impact, PUBG, Mobile Legends...',
      priceLabel: 'Price',
      currencyLabel: 'Currency',
      budgetMinLabel: 'Budget Min',
      budgetMaxLabel: 'Budget Max',
      imagesLabel: 'Images (Multiple supported)',
      imageUrlPlaceholder: 'Paste https:// image URL...',
      addImageUrlBtn: 'Add Image URL',
      uploadImagesBtn: 'Upload Images',
      removeImageBtn: 'Remove',
      contactLabel: 'Contact Method',
      contactPlaceholder: 'Discord, Telegram, or phone (no passwords/OTP)...',
      locationLabel: 'Location (Optional)',
      locationPlaceholder: 'e.g. Ulaanbaatar / Online',
      expiresAtLabel: 'Valid Until',
      serverRegionLabel: 'Server / Region',
      accountLevelLabel: 'Account Level',
      accountRankLabel: 'Rank',
      characterSkinLabel: 'Characters / Skins / Items',
      characterSkinPlaceholder: 'List notable characters, weapons, skins, or inventory...',
      saleStatusLabel: 'Sale Status',
      submitCreateListing: 'Publish Listing',
      submitUpdateListing: 'Save Changes',
      submitCreateRequest: 'Submit Request',
      submitUpdateRequest: 'Save Request Changes',
      cancelEdit: 'Cancel Edit',
      editBtn: 'Edit',
      pauseBtn: 'Pause',
      activateBtn: 'Activate',
      deleteBtn: 'Delete',
      inactiveBadge: 'Paused',
      featuredBadge: 'Featured',
      inspectBtn: 'Inspect',
      expressInterestBtn: 'Express Interest',
      sendOfferBtn: 'Send Offer',
      reportBtn: 'Report',
      offerPriceLabel: 'Offer Price',
      offerMessageLabel: 'Message to Seller / Buyer',
      offerMessagePlaceholder: 'Introduce your offer or ask about transfer details...',
      offerSubmitted: 'Your offer/inquiry was sent privately to the owner.',
      incomingOffersTitle: 'Incoming Offers & Inquiries',
      acceptOffer: 'Accept',
      declineOffer: 'Decline',
      reportReasonLabel: 'Report Reason',
      reportDetailsLabel: 'Details',
      reportSubmitted: 'Report submitted to moderators for review.',
      listingCreatedNotice: 'Listing saved and queued for moderator verification. You can manage, edit, pause, or delete it anytime under My Listings.',
      listingUpdatedNotice: 'Listing updated successfully.',
      requestCreatedNotice: 'Request submitted and queued for verification. Manage it under My Requests & Offers.',
      requestUpdatedNotice: 'Request updated successfully.',
      restrictedBannerTitle: 'Marketplace Posting Restricted',
      accountSafetyTitle: 'Account Trading Safety & Terms Warning',
      accountSafetyDesc: 'Buying or selling game accounts may violate a game publisher’s Terms of Service. To protect against scams and unauthorized transfers, verify seller history and use safe official transfer steps.',
      accountSafetyNoCreds: 'STRICTLY PROHIBITED: Never enter passwords, OTPs, 2FA seeds, or recovery codes anywhere on LOREVERSE.',
      filterGame: 'Game',
      filterServer: 'Server / Region',
      filterMaxPrice: 'Max Price',
      filterLevelRank: 'Level / Rank',
      sortLabel: 'Sort By',
      sortNewest: 'Newest',
      sortLowestPrice: 'Lowest Price',
      allGames: 'All Games',
      allServers: 'All Servers',
      noListingsTitle: 'No matching listings found',
      noListingsDesc: 'Adjust your filters or publish the first listing in this category.',
      noRequestsTitle: 'No matching requests found',
      noRequestsDesc: 'Post a new buyer request or reset your active filters.',
      categories: {
        account: 'Game Account',
        item: 'Game Item',
        currency: 'In-Game Currency',
        service: 'Gaming Service',
        other: 'Other',
      },
      requestCategories: {
        account_search: 'Find Game Account',
        item_buy: 'Buy Game Item',
        currency_buy: 'Buy In-Game Currency',
        service_order: 'Order Gaming Service',
        other: 'Other Request',
      },
      moderationStatuses: {
        pending: 'Pending Review',
        approved: 'Approved',
        rejected: 'Rejected',
        flagged: 'Flagged Suspicious',
      },
      saleStatuses: {
        available: 'Available',
        reserved: 'Reserved',
        sold: 'Sold',
      },
      adminMarketTitle: 'Marketplace Management',
      adminMarketSubtitle: 'Review new listings, verify account sales, resolve fraud reports, and manage user posting restrictions.',
      adminTabListings: 'All Listings',
      adminTabAccounts: 'Account Listings',
      adminTabRequests: 'Requests',
      adminTabReports: 'Reports',
      adminTabRestrictions: 'Restrictions',
      approveBtn: 'Approve',
      rejectBtn: 'Reject',
      flagBtn: 'Flag Fraud',
      featureBtn: 'Feature',
      unfeatureBtn: 'Unfeature',
      hideBtn: 'Hide',
      showBtn: 'Unhide',
      resolveFlagBtn: 'Flag & Resolve',
      dismissReportBtn: 'Dismiss',
      restrictUserBtn: 'Restrict User',
      unrestrictUserBtn: 'Lift Restriction',
      restrictUserIdPlaceholder: 'User ID (e.g. user-temuulen)',
      restrictUsernamePlaceholder: 'Username',
      restrictReasonPlaceholder: 'Reason for restriction...',
    },
    news: {
      title: 'News & Updates',
      subtitle: 'Patch breakdowns, balance notes, and community announcements.',
      allCategories: 'All Updates',
    },
    search: {
      title: 'Search & Filters',
      subtitle: 'Query across games, Genshin builds, articles, discussions, and marketplace items.',
      scopeAll: 'Everything',
      scopeGames: 'Games',
      scopeBuilds: 'Genshin Builds',
      scopeNews: 'News',
      scopeCommunity: 'Community',
      scopeMarket: 'Marketplace',
      resultsCount: 'results matched',
    },
    achievements: {
      title: 'Achievement System',
      subtitle: 'Track milestone progress across theorycrafting, community curation, and mastery.',
      all: 'All',
      unlocked: 'Unlocked',
      inProgress: 'In Progress',
      locked: 'Locked',
      progressLabel: 'Progress',
    },
    friends: {
      title: 'Friends System',
      subtitle: 'Manage squad connections, incoming invites, and active game status.',
      allFriends: 'All Friends',
      onlineNow: 'Online Now',
      requests: 'Requests',
      addFriend: 'Add Friend',
      accept: 'Accept',
      decline: 'Decline',
      mutual: 'mutual friends',
    },
    notifications: {
      title: 'Notifications',
      subtitle: 'Build review updates, friend requests, and platform notices.',
      all: 'All',
      unread: 'Unread',
    },
    admin: {
      title: 'Admin & Moderation Dashboard',
      subtitle: 'Role-protected moderation queue, moderator governance, and audit log ledger.',
      restrictedTitle: 'Role-Protected Workspace',
      restrictedDesc: 'This dashboard is restricted to Moderators and Admins. Switch the UI Role Preview in the sidebar or mobile drawer to inspect Moderator or Admin views.',
      switchRoleHint: 'Current UI preview role:',
      moderatorMgmt: 'Moderator Management',
      adminOnlyBadge: 'Admin Only',
      appointMod: 'Appoint Moderator',
      removeMod: 'Remove',
      modEmailPlaceholder: 'moderator@example.com',
      modUsernamePlaceholder: 'Handle / Username',
      reviewQueue: 'Build Review Queue',
      auditHistory: 'Audit History',
      actor: 'Actor',
      action: 'Action',
      target: 'Target',
      timestamp: 'Timestamp',
      note: 'Details',
      approvePublish: 'Publish',
      requestChanges: 'Request Changes',
      markInReview: 'Start Review',
      rejectBuild: 'Reject',
      markOutdated: 'Mark Outdated',
    },
    mongolAi: {
      title: 'Mongol AI — Gaming Assistant',
      subtitle: 'Ask about game guides, Genshin/HSR/ZZZ builds, or search verified Marketplace listings & requests in Mongolian or English.',
      openButton: 'Ask Mongol AI',
      floatingLabel: 'Mongol AI',
      newChat: 'New Chat',
      historyTitle: 'Saved Conversations',
      guestHistoryNotice: 'Guest mode: chat history is temporary. Sign in to save conversations.',
      guestQuotaLabel: 'Guest Quota Remaining Today',
      loggedInHistorySaved: 'Conversation history is saved to your account.',
      groundedNotice: 'Answers strictly from verified LOREVERSE knowledge & live Marketplace records. Never fabricates unknown facts.',
      inputPlaceholder: 'Ask about Genshin builds, Honkai: Star Rail, ZZZ, or search listings...',
      sendBtn: 'Send',
      sending: 'Thinking...',
      sourcesTitle: 'Verified Sources',
      emptyWelcome: 'Ask Mongol AI anything about supported games, builds, or active Marketplace listings and player requests.',
      signInToSave: 'Sign In to Save History',
      modeEdge: 'lore-ai Edge Function',
      modeLocal: 'Grounded Local Index',
      attachBtn: 'Attach File / Image',
      attachmentHint: 'Supports .txt, .md, .json, code files, and PNG/JPG/WebP images',
      removeAttachment: 'Remove attachment',
      memoryActive: 'Context memory active',
      prompts: {
        genshin: 'Best Arlecchino build & team in Genshin Impact?',
        hsrZzz: 'Give me Honkai: Star Rail and ZZZ team building tips',
        marketListings: 'Show available Genshin Impact account listings',
        marketRequests: 'What player requests are currently open?',
      },
    },
    adminHub: {
      sections: {
        overview: 'Overview',
        adminAi: 'Admin AI',
        users: 'Users',
        gameMgmt: 'Game Management',
        marketplaceListings: 'Marketplace Listings',
        requestsMgmt: 'Requests Management',
        accountSales: 'Game Account Sales',
        reportsModeration: 'Reports & Moderation',
        aiStats: 'AI Statistics',
        settings: 'Settings',
      },
      kpiTotalUsers: 'Total Users',
      kpiActiveUsers: 'Active Users (7d)',
      kpiTotalGames: 'Total Games',
      kpiTotalListings: 'Total Listings',
      kpiPendingListings: 'Pending Verification',
      kpiTotalRequests: 'Total Requests',
      kpiNewRequests: 'New Requests Today',
      kpiAccountSales: 'Account Sales',
      kpiOpenReports: 'Open Reports',
      kpiAiCalls: 'AI Requests',
      kpiSystemAlerts: 'System Alerts',
      adminAiTitle: 'Admin AI Assistant (admin-ai)',
      adminAiSubtitle: 'Read-only operations analyst grounded in real platform database metrics. Never performs unauthorized writes or fabricates numbers.',
      adminAiReadOnlyNotice: 'Read-Only Mode · Uses authorized staff role & real database snapshot',
      adminAiPlaceholder: 'Ask about today’s listings, pending reviews, top games, reports, or errors...',
      adminAiAskBtn: 'Ask Admin AI',
      adminAiPrompts: {
        todayListings: 'How many new listings were added today?',
        pendingListings: 'How many listings are pending approval?',
        requestsCount: 'How many player requests have been submitted?',
        accountSalesCount: 'How many account sales listings exist?',
        topGame: 'Which game has the most listings?',
        mostReported: 'Which listings have the most reports?',
        recentErrors: 'What errors or system warnings occurred recently?',
      },
      filterAll: 'All',
      filterNewToday: 'New Today',
      filterPending: 'Pending Review',
      filterReported: 'Reported',
      colRequestId: 'Request ID',
      colRequester: 'User',
      colGame: 'Game',
      colType: 'Type',
      colTitle: 'Title',
      colDescription: 'Description',
      colBudget: 'Budget',
      colImage: 'Image',
      colContact: 'Contact',
      colCreatedAt: 'Created',
      colStatus: 'Status',
      colActions: 'Actions',
      colServer: 'Server / Region',
      colLevel: 'Level',
      colRank: 'Rank',
      colCharSkinItem: 'Characters / Skins / Items',
      colSeller: 'Seller',
      colSaleStatus: 'Sale Status',
      closeRequestBtn: 'Close',
      zoomImageBtn: 'Zoom Image',
      noCredentialsNotice: 'Security Policy: Passwords, OTPs, recovery codes, and access tokens are never stored or displayed to admins.',
      aiStatsTitle: 'AI Usage & Quota Statistics',
      aiStatsSubtitle: 'Recorded lore-ai & admin-ai calls, guest quota hits, and error events.',
      systemAlertsTitle: 'System Errors & Warnings',
      resolveAlertBtn: 'Mark Resolved',
      rbacMatrixTitle: 'Role & Permission Matrix',
      rbacMatrixSubtitle: 'Enforced across UI guards, Supabase RLS policies, and Edge Function authorization.',
      dataSourceLabel: 'Metrics Source',
    },
    statuses: {
      Draft: 'Draft',
      'Pending Review': 'Pending Review',
      'In Review': 'In Review',
      Published: 'Published',
      'Changes Requested': 'Changes Requested',
      Rejected: 'Rejected',
      Outdated: 'Outdated',
    },
    auth: {
      signIn: 'Sign In',
      signUp: 'Sign Up',
      googleSignIn: 'Sign in with Google',
      googleShort: 'Google',
      signOut: 'Sign Out',
      signingOut: 'Signing out...',
      account: 'Account',
      modalSignInTitle: 'Sign in to LOREVERSE',
      modalSignUpTitle: 'Create your account',
      emailLabel: 'Email address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter password (min 6 characters)',
      confirmPasswordLabel: 'Confirm password',
      confirmPasswordPlaceholder: 'Re-enter your password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      orContinueWith: 'or continue with',
      signingIn: 'Signing in...',
      signingUp: 'Creating account...',
      googleLoading: 'Redirecting to Google...',
      noAccountPrompt: "Don't have an account?",
      hasAccountPrompt: 'Already have an account?',
      emailVerifyTitle: 'Check your inbox',
      emailVerifyDesc:
        'A confirmation link was sent to your email address. Please verify your email before signing in.',
      signedInBannerTitle: 'Authenticated Session',
      signedOutBannerTitle: 'Sign in to your account',
      signedOutBannerDesc:
        'Sign in with email or Google to connect your profile and keep your session synced.',
      providerLabel: 'Provider',
      notConfiguredTitle: 'Supabase Auth is not configured',
      notConfiguredDesc:
        'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables to enable live authentication.',
      validation: {
        emailRequired: 'Please enter your email address.',
        emailInvalid: 'Please enter a valid email address.',
        passwordRequired: 'Please enter your password.',
        passwordMinLength: 'Password must be at least 6 characters.',
        passwordMismatch: 'Passwords do not match.',
      },
    },
    connectedAccounts: {
      sectionTitle: 'Connected Accounts',
      sectionSubtitle:
        'Manage external providers linked to your LOREVERSE profile. Existing XP, ranks, achievements, and saved games always remain intact.',
      privacyProtectedNote:
        'Private Steam details and account tokens are never exposed publicly without your permission.',
      googleTitle: 'Google',
      googleConnectedBadge: 'Connected',
      googleNotConnectedBadge: 'Not Linked',
      googleSignedInDesc: 'Signed in via verified Google OAuth identity.',
      googleLinkDesc:
        'Link Google to your current account without creating a duplicate profile or merging unrelated users.',
      googleLinkBtn: 'Connect Google Account',
      googleLinking: 'Connecting Google...',
      googlePrimaryNote: 'Primary login identity (cannot be unlinked directly)',
      googleSignInRequired: 'Sign in with email or Google to manage connected accounts.',
      steamTitle: 'Steam',
      futureTitle: 'Future Integrations',
      futureDesc: 'Additional gaming platforms planned for upcoming LOREVERSE updates.',
      comingSoonBadge: 'Coming Soon',
      discordLabel: 'Discord',
      twitchLabel: 'Twitch',
      statusConnected: 'Connected',
      statusNotConnected: 'Not Connected',
    },
    steam: {
      cardTitle: 'Steam Account',
      cardSubtitle: 'Official Steam OpenID 2.0 verification and library sync.',
      notSignedInDesc: 'Sign in to LOREVERSE first before linking your Steam account.',
      notConnectedMessage: 'No Steam account is connected.',
      notConnectedHint:
        'Sign in directly through Steam OpenID—never enter your Steam password or SteamID manually.',
      connectButton: 'Connect Steam Account',
      connectingButton: 'Redirecting to Steam...',
      loadingText: 'Checking Steam connection status...',
      errorTitle: 'Could not load Steam status',
      retryButton: 'Retry',
      refreshButton: 'Sync Steam Data',
      syncingButton: 'Syncing...',
      syncProfileButton: 'Refresh Profile',
      disconnectButton: 'Disconnect Steam',
      disconnectingButton: 'Disconnecting...',
      disconnectConfirmTitle: 'Disconnect this Steam account?',
      disconnectConfirmDesc:
        'Your Steam profile link and cached library data will be removed. Your LOREVERSE profile, XP, ranks, and saved games stay safe.',
      disconnectConfirmAccept: 'Confirm Disconnect',
      disconnectConfirmCancel: 'Cancel',
      verifiedBadge: 'OpenID Verified',
      steamIdLabel: 'SteamID64',
      profileUrlLabel: 'Steam Profile',
      openProfileLink: 'Open Steam Profile',
      totalGamesLabel: 'Total Games',
      totalPlaytimeLabel: 'Total Playtime',
      lastSyncedLabel: 'Last Synced',
      neverSynced: 'Not synced yet',
      unavailableValue: 'Private / Unavailable',
      recentlyPlayedTitle: 'Recently Played Games',
      recentlyPlayedEmpty: 'No recent public playtime found in the last 2 weeks.',
      twoWeeksLabel: 'Last 2 weeks',
      totalHoursLabel: 'Total',
      privacyToggleLabel: 'Show verified Steam badge on public profile',
      privacyToggleDesc:
        'Disabled by default. When off, other players never see your Steam identity or game activity.',
      privateProfileNotice:
        'Your Steam game details or profile are private on Steam. Account verification stays active, and unavailable stats are never fabricated.',
      apiUnconfiguredNotice:
        'Steam Web API key (STEAM_API_KEY) is not configured on the server yet, so game stats sync is paused while OpenID linking works independently.',
      syncSuccess: 'Steam profile and library synced.',
      disconnectSuccess: 'Steam account disconnected safely.',
      popupBlockedNotice:
        'Popup window was blocked; continuing Steam verification in the current window.',
      publicNoticeBanner: 'Private Steam data is hidden unless explicitly enabled by the owner.',
    },
    seasonal: {
      badgeLabel: 'Winter Festival',
      heroKicker: 'New Year Celebration · Winter Festival',
      heroTitle: 'Enter the Winter Festival',
      heroSubtitle:
        'Celebrate the New Year in a world of games, legends and endless adventures.',
      heroExploreGames: 'Explore Games',
      heroDiscoverEvents: 'Discover Winter Events',
      festivalKicker: 'Seasonal Event',
      festivalTitle: 'Winter Festival Hub',
      featuredGamesTitle: 'Featured Winter Games',
      challengesTitle: 'New Year Gaming Challenges',
      challengesEmpty:
        'No active holiday challenges are configured yet. Check back or ask an administrator to publish verified event objectives.',
      marketplaceTitle: 'Seasonal Marketplace',
      marketplaceDesc:
        'Browse verified community listings and holiday gear highlights curated for the season.',
      marketplaceCta: 'Explore Marketplace',
      scheduleActiveWindow: 'Event Window',
      scheduleEndsAt: 'Ends',
      scheduleNoEndDate: 'No fixed end date configured by admin',
      scheduleManagedByAdmin: 'Schedule & event info managed in Admin Dashboard',
      settingsBtn: 'Seasonal Settings',
      settingsTitle: 'Christmas & New Year Theme Settings',
      settingsSubtitle:
        'Customize seasonal atmosphere and snowfall intensity. Preferences are saved on this device.',
      themeToggleLabel: 'Seasonal Theme',
      snowToggleLabel: 'Snowfall Effect',
      intensityLabel: 'Animation Intensity',
      intensityOff: 'Off',
      intensityGentle: 'Gentle',
      intensityFestive: 'Festive',
      deviceScopeLabel: 'Active On',
      deviceAll: 'Desktop & Mobile',
      deviceDesktop: 'Desktop Only',
      deviceMobile: 'Mobile Only',
      reducedMotionNotice:
        'Your device has "Reduce Motion" enabled, so snowfall animation is automatically paused.',
      campaignInactiveNotice:
        'The seasonal campaign is currently turned off or outside its scheduled dates in Admin Settings.',
      statusOn: 'ON',
      statusOff: 'OFF',
      challengeOpen: 'Open',
      challengeUpcoming: 'Upcoming',
      challengeEnded: 'Ended',
      authBannerTitle: 'Winter Festival Edition · Sign in to sync builds & marketplace activity',
      aiGreetingHint: 'Winter Festival mode active — ask Mongol AI about Cryo teams, winter events, or active listings.',
      adminTitle: 'Seasonal Event & Holiday Theme Control',
      adminSubtitle:
        'Turn the Christmas & New Year theme on/off, schedule automatic start/end dates, and manage verified Winter Festival details.',
      adminEnableTheme: 'Enable Seasonal Theme',
      adminAutoSchedule: 'Auto-switch by Start & End Dates',
      adminStartDate: 'Event Start Date',
      adminEndDate: 'Event End Date',
      adminEventTitleEn: 'Event Title (EN)',
      adminEventTitleMn: 'Event Title (MN)',
      adminEventSubEn: 'Event Subtitle (EN)',
      adminEventSubMn: 'Event Subtitle (MN)',
      adminBannerNoteEn: 'Optional Verified Announcement (EN)',
      adminBannerNoteMn: 'Optional Verified Announcement (MN)',
      adminFeaturedGames: 'Featured Winter Games',
      adminMarketCategory: 'Marketplace Highlight Category',
      adminChallengesLabel: 'Holiday Challenges',
      adminAddChallenge: 'Add Challenge',
      adminChallengeTitleEn: 'Challenge Title (EN)',
      adminChallengeTitleMn: 'Challenge Title (MN)',
      adminChallengeGame: 'Game Name',
      adminChallengeGoalEn: 'Objective (EN)',
      adminChallengeGoalMn: 'Objective (MN)',
      adminResetDefault: 'Reset Default Template',
      adminSavedToast: 'Seasonal event settings updated',
      adminScheduleStatusActive: 'Active Now',
      adminScheduleStatusInactive: 'Inactive / Outside Window',
    },
  },
  mn: {
    brand: 'LOREVERSE',
    prototypeNotice: 'Фронтенд UI/UX загвар · Зөвхөн үзүүлэнгийн өгөгдөл',
    nav: {
      home: 'Нүүр',
      games: 'Тоглоомын сан',
      gameDetails: 'Тоглоомын дэлгэрэнгүй',
      genshinBuilds: 'Genshin Билдүүд',
      profile: 'Тоглогчийн профайл',
      publicProfile: 'Хэрэглэгчийн профайл',
      leaderboard: 'Глобал чансаа',
      statistics: 'Тоглоомын статистик',
      community: 'Нийгэмлэг',
      marketplace: 'Зах зээл',
      postListing: 'Зар оруулах',
      marketplaceRequests: 'Хүсэлт илгээх',
      accountMarketplace: 'Account зарах',
      mongolAi: 'Mongol AI',
      news: 'Мэдээ ба Шинэчлэл',
      search: 'Хайлт ба Шүүлтүүр',
      achievements: 'Амжилтууд',
      friends: 'Найзууд',
      notifications: 'Мэдэгдлүүд',
      admin: 'Админ самбар',
      more: 'Бусад',
    },
    sidebarGroups: {
      discover: 'Нээх',
      genshinMeta: 'Билд ба Статистик',
      socialMarket: 'Нийгэмлэг ба Дэлгүүр',
      accountGovernance: 'Бүртгэл ба Удирдлага',
    },
    controls: {
      searchPlaceholder: 'Тоглоом, Genshin билд, мэдээ эсвэл бараа хайх...',
      quickSearch: 'Хайх',
      theme: 'Загвар',
      themeDark: 'Харанхуй',
      themeLight: 'Цайвар',
      themeSystem: 'Систем',
      language: 'Хэл',
      rolePreview: 'Эрхийн төлөв үзэх',
      roleViewer: 'Хэрэглэгч',
      roleModerator: 'Модератор',
      roleEditor: 'Редактор',
      roleAdmin: 'Админ',
      roleOwner: 'Эзэмшигч',
      save: 'Хадгалах',
      saved: 'Хадгалсан',
      share: 'Хуваалцах',
      copied: 'Холбоос хуулсан',
      report: 'Мэдэгдэх',
      cancel: 'Цуцлах',
      submit: 'Илгээх',
      resetFilters: 'Шүүлтүүр цэвэрлэх',
      viewAll: 'Бүгдийг үзэх',
      readMore: 'Дэлгэрэнгүй унших',
      back: 'Буцах',
      close: 'Хаах',
      addToCart: 'Сагсанд нэмэх',
      cart: 'Сагс',
      markRead: 'Уншсан',
      markAllRead: 'Бүгдийг уншсан болгох',
      clear: 'Цэвэрлэх',
      previous: 'Өмнөх',
      next: 'Дараах',
      collapseSidebar: 'Хажуугийн цэсийг хураах',
      expandSidebar: 'Хажуугийн цэсийг нээх',
    },
    states: {
      loadingTitle: 'LOREVERSE харагдац ачаалж байна',
      loadingDesc: 'Интерфэйсийн хэсгүүд болон өгөгдлийг бэлдэж байна.',
      emptyTitle: 'Тохирох илэрц олдсонгүй',
      emptyDesc: 'Хайлтын утгаа өөрчлөх эсвэл шүүлтүүрийг цэвэрлэнэ үү.',
      errorTitle: 'Өгөгдөл харуулах боломжгүй',
      errorDesc: 'Интерфэйсийн алдааны төлөвийг шалгах үзүүлэн.',
      retry: 'Дахин сэргээх',
      qaPreviewLabel: 'Төлөв шалгах',
      populated: 'Өгөгдөлтэй',
    },
    home: {
      heroKicker: 'Тоглоомын Мэдээллийн Платформ · EN / MN',
      heroTitle: 'Нарийвчилсан билд, тоглолтын статистик болон нийгэмлэгийн нэгдсэн орчин.',
      heroSubtitle:
        'Баталгаажсан Genshin Impact эргэлт, тоглоомын сан, улирлын үзүүлэлт болон багийн хамтын ажиллагааг ширээний болон гар утсаар саадгүй ашиглаарай.',
      exploreBuilds: 'Genshin Билд үзэх',
      browseLibrary: 'Тоглоомын сан руу',
      featuredBuildsTitle: 'Онцлох Genshin Impact билдүүд',
      trendingGamesTitle: 'Сан дахь онцлох тоглоомууд',
      latestNewsTitle: 'Сүүлийн мэдээ ба шинэчлэлт',
      platformMetrics: {
        activeGuides: 'Бэлтгэсэн билд заавар',
        trackedTitles: 'Сан дахь тоглоом',
        verifiedReviewers: 'Шалгасан хянагчид',
        supportedLocales: 'Хоёр хэлний дэмжлэг',
      },
    },
    games: {
      title: 'Тоглоомын сан',
      subtitle: 'Бүртгэлтэй тоглоомууд, одоогийн хувилбар болон идэвхтэй хэлэлцүүлэг.',
      genreFilter: 'Төрөл',
      platformFilter: 'Платформ',
      sortBy: 'Эрэмбэлэх',
      allGenres: 'Бүх төрөл',
      allPlatforms: 'Бүх платформ',
      sortRating: 'Өндөр үнэлгээтэй',
      sortNewest: 'Шинэ гарсан',
      sortAlpha: 'Үсгийн дарааллаар',
      openDetails: 'Дэлгэрэнгүй',
    },
    gameDetails: {
      selectGame: 'Сонгосон тоглоом',
      overview: 'Тойм',
      builds: 'Холбогдох билдүүд',
      patches: 'Шинэчлэлийн тэмдэглэл',
      community: 'Хэлэлцүүлэг',
      stats: 'Үзүүлэлт',
      developer: 'Хөгжүүлэгч',
      patch: 'Одоогийн хувилбар',
      activePlayers: 'Сарын тоглогчид',
      rating: 'Нийгэмлэгийн үнэлгээ',
      highlights: 'Системийн онцлох зүйлс',
    },
    genshin: {
      title: 'Genshin Impact Билд ба Заавар',
      subtitle: 'Дүрийн тоноглол, артефактын сонголт, багийн бүрдэл болон эргэлтийн нарийвчилсан заавар.',
      allElements: 'Бүх элемент',
      allRoles: 'Бүх үүрэг',
      characterInfo: 'Дүрийн мэдээлэл',
      roleAndElement: 'Үүрэг ба Элемент',
      weapons: 'Зэвсгийн зөвлөмж',
      artifacts: 'Артефактын багц',
      mainStats: 'Үндсэн үзүүлэлт',
      substats: 'Туслах үзүүлэлтийн дараалал',
      talentPriority: 'Авьяасын дараалал',
      teamComp: 'Багийн бүрдэл',
      rotationGuide: 'Эргэлтийн заавар',
      patchVersion: 'Тоглоомын хувилбар',
      contributor: 'Бэлтгэсэн',
      reviewer: 'Хянасан',
      revisionHistory: 'Засварын түүх',
      comments: 'Сэтгэгдэл',
      addCommentPlaceholder: 'Эргэлт болон билдийн талаар тэмдэглэл үлдээх...',
      postComment: 'Сэтгэгдэл илгээх',
      reportTitle: 'Билдийн алдаа мэдэгдэх',
      reportReasonPlaceholder: 'Буруу стат, хуучирсан хувилбар эсвэл алдааг тайлбарлана уу...',
      sands: 'Цаг (Sands)',
      goblet: 'Хундага (Goblet)',
      circlet: 'Титэм (Circlet)',
    },
    profile: {
      title: 'Тоглогчийн профайл',
      publicProfileTitle: 'Хэрэглэгчийн нийтийн профайл',
      level: 'Түвшин',
      rankTier: 'Бүртгэлийн зэрэг',
      totalXp: 'Нийт XP',
      xpHiddenByPrivacy: 'Нууцлалын тохиргоогоор нуусан',
      nextRankProgress: 'Дараагийн Rank хүртэлх ахиц',
      nextLevelProgress: 'Дараагийн Level хүртэлх ахиц',
      xpToGo: 'XP дутуу',
      maxRankReached: 'Хамгийн дээд зэрэгт хүрсэн',
      guidesPublished: 'Нийтэлсэн заавар',
      postsPublished: 'Нийтлэл',
      helpfulVotes: 'Тустай үнэлгээ',
      achievementsLabel: 'Амжилтууд',
      hoursTracked: 'Тоглосон цаг',
      savedBuildsTab: 'Хадгалсан билд',
      achievementsTab: 'Амжилтууд',
      activityTab: 'Сүүлийн үйлдэл',
      rankHistoryTab: 'Rank ахисан түүх',
      xpLedgerTab: 'Баталгаажсан XP бүртгэл',
      privacyTitle: 'Rank ба Чансааны нууцлал',
      privacySubtitle: 'Өөрийн нийт XP болон Глобал чансаанд харагдах эсэхээ удирдана уу. Имэйл болон хувийн мэдээлэл хэзээ ч нийтэд ил харагдахгүй.',
      showTotalXpLabel: 'Нийт XP-г нийтийн профайлд харуулах',
      showTotalXpDesc: 'Унтраасан үед бусад хэрэглэгч таны Rank болон Level-ийг харж болох ч нийт XP нууцлагдана.',
      showOnLeaderboardLabel: 'Global Leaderboard-д харагдах',
      showOnLeaderboardDesc: 'Унтраасан үед таны бүртгэл нийтийн Глобал чансааны жагсаалтад гарахгүй.',
      readOnlyOtherNotice: 'Зөвхөн харах горим — Хэрэглэгч өөр хүний XP болон Rank-ийг өөрчлөх боломжгүй.',
      fairnessBadge: 'Ижил XP дүрэм · Админ/Модераторын давуу тал байхгүй',
      viewLeaderboard: 'Глобал чансаа руу очих',
      compareWithMe: 'Өөрийн байртай харьцуулах',
      publicFieldsNotice: 'Зөвхөн нийтийн мэдээлэл (Username, Avatar, Rank, Level, статистик) харагдана.',
    },
    leaderboard: {
      title: 'Глобал хэрэглэгчдийн чансаа',
      subtitle: 'LOREVERSE платформын бүх хэрэглэгчийн нэгдсэн Rank систем. Бүх хэрэглэгч ижил дүрмээр баталгаажсан XP цуглуулна.',
      yourPosition: 'Таны одоогийн байр',
      hiddenFromBoard: 'Чансаанаас нуугдсан байна',
      hiddenFromBoardDesc: 'Таны нууцлалын тохиргоогоор таны бүртгэл Global Leaderboard-д харагдахгүй байна.',
      enableVisibility: 'Нууцлал засах',
      timeframeLabel: 'Хугацаа',
      timeDaily: 'Өдөр',
      timeWeekly: 'Долоо хоног',
      timeMonthly: 'Сар',
      timeAllTime: 'Бүх цаг үе',
      rankFilterLabel: 'Rank түвшин',
      allRanks: 'Бүх түвшин',
      searchPlaceholder: 'Хэрэглэгчийн нэр эсвэл @хаягаар хайх...',
      colPosition: 'Байр',
      colPlayer: 'Хэрэглэгч',
      colRank: 'Rank',
      colLevel: 'Level',
      colXp: 'XP',
      colStats: 'Амжилт · Нийтлэл',
      colActions: 'Үйлдэл',
      viewProfile: 'Профайл',
      compare: 'Харьцуулах',
      youTag: 'Та',
      compareTitle: 'Байрлал ба ахицын харьцуулалт',
      compareSubtitle: 'Өөрийн одоогийн байр, Rank ахиц, амжилт болон нийтлэлийн статистикийг бусад хэрэглэгчтэй харьцуулна уу.',
      rankDeltaAhead: 'байр илүү байна',
      rankDeltaBehind: 'байр дутуу байна',
      rankDeltaSame: 'Ижил байрлал',
      xpDeltaHidden: 'Хэрэглэгчийн нууцлалын тохиргоогоор XP нууцлагдсан',
      fairnessTitle: 'Шударга байдал ба Хуурамч XP хамгаалалт',
      fairnessDesc: 'Шинэ хэрэглэгч бүгд Rookie-оос эхэлнэ. ADMIN болон MODERATOR-д Rank болон XP-ийн ямар ч давуу тал олгохгүй.',
      xpRulesTitle: 'Нэгдсэн XP дүрэм',
      xpRulesSubtitle: 'Хэрэглэгч, Модератор, Админ бүгд яг ижил дүрмээр оноо авна.',
      integrityTitle: 'Давхардсан ба хуурамч оноог хасах систем',
      integrityDesc: 'Давхардсан үйлдэл болон баталгаагүй хуурамч XP оролдлогыг автоматаар хасаж цэвэрлэнэ.',
      blockedEventsLabel: 'Хаасан давхардсан/буруу үйлдэл',
      blockedXpLabel: 'Хассан хуурамч/давхар XP',
      privacySafeLabel: 'Зөвхөн нийтийн мэдээлэл · Имэйл ба нууц өгөгдөл ил гарахгүй',
      startsAtRookie: 'Шинэ хэрэглэгч Rookie (0 XP · Level 1)-оос эхэлнэ',
      noAdminBonus: 'Админ / Модератор XP үржүүлэгч: 1.0× (Давуу талгүй)',
      postsShort: 'нийтлэл',
      guidesShort: 'заавар',
      achievementsShort: 'амжилт',
    },
    stats: {
      title: 'Тоглоомын статистик',
      subtitle: 'Улирлын Abyss гүйцэтгэл, ялалтын хувь ба дүрийн ашиглалтын үзүүлэлт.',
      seasonFilter: 'Улирал',
      winRate: 'Гүйцэтгэлийн хувь',
      avgClearTime: 'Дундаж хугацаа',
      peakRating: 'Дээд оноо',
      matchesLogged: 'Бүртгэгдсэн тоглолт',
      weeklyActivity: 'Долоо хоногийн идэвх',
      characterUsage: 'Хамгийн их ашигласан дүрүүд',
      savedGamesTitle: 'Миний хадгалсан тоглоомууд',
      savedGamesSubtitle: 'Таны Profile дээрх My Games жагсаалтаас автоматаар шинэчлэгдэх статусын статистик.',
      totalSavedGames: 'Нийт хадгалсан тоглоом',
      colGameName: 'Тоглоомын нэр',
      colCurrentStatus: 'Одоогийн статус',
      noSavedGames: 'Таны Profile дээр хадгалсан тоглоом одоогоор алга байна. Profile хэсгээс тоглоом хайж хадгална уу.',
      goToProfile: 'Profile руу очих',
    },
    userGames: {
      sectionTitle: 'My Games — Миний тоглоомууд',
      sectionSubtitle: 'Каталогоос тоглоом хайж Profile дээрээ хадгалан, статусаа хүссэн үедээ шинэчилнэ үү.',
      searchPlaceholder: 'Profile дээр нэмэх тоглоомоо хайх...',
      statusLabel: 'Статус',
      addButton: 'Profile-д хадгалах',
      alreadySaved: 'Хадгалсан',
      removeButton: 'Устгах',
      duplicateNotice: 'Энэ тоглоом таны жагсаалтад аль хэдийн хадгалагдсан байна.',
      emptyTitle: 'Хадгалсан тоглоом алга',
      emptyDesc: 'Дээрх хайлтын хэсгээр тоглоом хайж өөрийн Profile дээр хадгална уу.',
      noSearchMatches: 'Хайлтад тохирох тоглоом олдсонгүй.',
      catalogCountLabel: 'Хайлтын илэрц',
      statuses: {
        Playing: 'Тоглож байгаа',
        Active: 'Идэвхтэй тоглодог',
        Paused: 'Түр завсарласан',
        Completed: 'Дуусгасан',
        Planning: 'Дараа тоглоно',
        Dropped: 'Тоглохоо больсон',
      },
      takeout: {
        title: 'Google Play тоглоомын сан импортлох',
        subtitle:
          'Google Takeout-оос татсан ZIP эсвэл Play Store JSON файлуудаа оруулж, өмнө татаж авсан болон худалдаж авсан тоглоомуудаа My Games-д нэмнэ.',
        openTakeoutBtn: 'Google Takeout нээх',
        chooseFileBtn: 'ZIP / JSON файл сонгох',
        readingFile: 'Файлыг уншиж байна...',
        stepsTitle: 'Takeout дээр:',
        step1: 'Deselect all → Google Play Store-ийг сонго.',
        step2: 'Экспортоо ZIP хэлбэрээр тат.',
        step3: 'ZIP эсвэл JSON файлыг энд оруул.',
        privacyNote:
          'Файл зөвхөн таны браузер дотор боловсруулагдана. Google нууц үг болон OAuth token шаардахгүй.',
        noRecordsFound:
          'Тоглоомын бүртгэл олдсонгүй. Google Play Store-ийн Installs.json, Library.json, Purchase History.json эсвэл Order History.json файлыг сонгоно уу.',
        foundNoticePrefix: 'Нийт',
        foundNoticeSuffix: 'аппын бүртгэл олдлоо. Зөвхөн тоглоомуудаа сонгоод импортолно уу.',
        filterPlaceholder: 'Олдсон аппуудаас нэр эсвэл package ID-аар шүүх...',
        foundLabel: 'Олдсон',
        alreadyImportedLabel: 'Өмнө импортолсон',
        selectedNewLabel: 'Сонгосон шинэ',
        selectAll: 'Бүгдийг сонгох',
        deselectAll: 'Сонголт цуцлах',
        importedBadge: 'Импортолсон',
        sourceInstalls: 'Суулгалт',
        sourceLibrary: 'Сан',
        sourcePurchases: 'Худалдан авалт',
        importSelectedBtnPrefix: 'Сонгосон',
        importSelectedBtnSuffix: 'тоглоом импортлох',
        importingProgress: 'Тоглоом импортолж байна...',
        importedResultPrefix: 'Нийт',
        importedResultSuffix: 'тоглоом нэмэгдлээ.',
        skippedDuplicatesPrefix: 'Давхардсан',
        skippedDuplicatesSuffix: 'тоглоомыг алгасав.',
        partialFailurePrefix: 'тоглоом амжилттай нэмэгдсэн боловч',
        partialFailureSuffix: 'тоглоом дээр алдаа гарлаа. Амжаагүй сонголтууд дахин оролдоход бэлэн үлдлээ.',
        importFailedError: 'Импортын явцад алдаа гарлаа. Холболт эсвэл нэвтрэлтээ шалгаад дахин оролдоно уу.',
        addedBannerPrefix: 'Нийт',
        addedBannerSuffix: 'тоглоом My Games-д нэмэгдлээ.',
        skippedNotesPrefix: 'Шүүж алгассан:',
        nonAppSkippedSuffix: 'апп бус контент',
        incompleteSkippedSuffix: 'дутуу мэдээлэлтэй мөр',
      },
    },
    community: {
      title: 'Нийгэмлэгийн төв',
      subtitle: 'Онолын хэлэлцүүлэг, баг бүрдүүлэлт болон стратегийн задлан.',
      newPost: 'Шинэ сэдэв',
      composerTitle: 'Пост бичих',
      composerSubtitle: 'Өөрийн стратеги, билд задлан болон хэлэлцүүлгийг энд шууд бичээд нийтлээрэй.',
      topicLabel: 'Сэдэв (Topic)',
      gameLabel: 'Тоглоом (Game)',
      postTitleLabel: 'Постын гарчиг',
      titlePlaceholder: 'Постын гарчиг оруулна уу...',
      postBodyLabel: 'Постын агуулга',
      bodyPlaceholder: 'Стратеги, зөвлөгөө эсвэл хэлэлцүүлгийн дэлгэрэнгүйг энд бичнэ үү...',
      allTopics: 'Бүх сэдэв',
      replies: 'Хариулт',
      upvote: 'Дэмжих',
      publish: 'Нийтлэх',
      publishing: 'Нийтэлж байна...',
      publishSuccess: 'Таны пост амжилттай нийтлэгдлээ.',
      emptyFieldsError: 'Нийтлэхийн өмнө гарчиг болон агуулгыг хоёуланг нь бөглөнө үү.',
      signInToPost: 'Пост бичих болон нийтлэхийн тулд эхлээд нэвтэрнэ үү.',
    },
    marketplace: {
      title: 'Зах зээл',
      subtitle: 'Тоглоомын бараа, аккаунт, үйлчилгээ, хэрэглэгчийн хүсэлт болон төхөөрөмжийн нэгдсэн зах зээл.',
      allCategories: 'Бүх ангилал',
      inCart: 'Сагсанд буй',
      checkoutNote: 'Загварын сагс — бие даасан UI горимд төлбөр хийгдэхгүй.',
      total: 'Нийт дүн',
    },
    marketSystem: {
      hubFeaturedTitle: 'Онцлох зарууд',
      hubNewTitle: 'Шинэ зарууд',
      hubAccountsTitle: 'Account зарууд',
      hubRequestsTitle: 'Хэрэглэгчийн хүсэлтүүд',
      hubGearTitle: 'LOREVERSE Тоног төхөөрөмж ба Багц',
      searchPlaceholder: 'Зар, тоглоом, аккаунт эсвэл худалдагч хайх...',
      allTypes: 'Бүх төрөл',
      postListingTitle: 'Зар оруулах',
      postListingSubtitle: 'Тоглоомын аккаунт, item, валют, үйлчилгээ болон бусад зарыг нийтэлж, өөрийн заруудаа удирдана уу.',
      requestsTitle: 'Хүсэлт илгээх',
      requestsSubtitle: 'Хайж буй аккаунт, item, валют эсвэл үйлчилгээний хүсэлт үүсгэж, ирсэн саналуудыг шалгана уу.',
      accountMarketTitle: 'Account зарах — Account Marketplace',
      accountMarketSubtitle: 'Баталгаажсан тоглоомын аккаунтуудыг тоглоом, сервер, түвшин, үнээр шүүж үзэх болон сонирхлоо илэрхийлэх.',
      sellAccountBtn: 'Account зарах зар нэмэх',
      createTab: 'Зар үүсгэх',
      myListingsTab: 'Миний зарууд',
      browseRequestsTab: 'Бүх хүсэлтүүд',
      myRequestsTab: 'Миний хүсэлт ба Санал',
      listingTypeLabel: 'Зарын төрөл',
      requestTypeLabel: 'Хүсэлтийн төрөл',
      titleLabel: 'Гарчиг',
      titlePlaceholder: 'Ойлгомжтой гарчиг оруулна уу...',
      descriptionLabel: 'Тайлбар',
      descriptionPlaceholder: 'Дэлгэрэнгүй тайлбар бичнэ үү (нууц үг, OTP, сэргээх код бичихийг хориглоно)...',
      gameLabel: 'Тоглоомын нэр',
      gamePlaceholder: 'Жнь: Genshin Impact, PUBG, Mobile Legends...',
      priceLabel: 'Үнэ',
      currencyLabel: 'Валют',
      budgetMinLabel: 'Доод төсөв',
      budgetMaxLabel: 'Дээд төсөв',
      imagesLabel: 'Зураг (Олон зураг оруулах боломжтой)',
      imageUrlPlaceholder: 'https:// зургийн холбоос оруулах...',
      addImageUrlBtn: 'Холбоос нэмэх',
      uploadImagesBtn: 'Зураг хуулах',
      removeImageBtn: 'Устгах',
      contactLabel: 'Холбоо барих арга',
      contactPlaceholder: 'Discord, Telegram эсвэл утас...',
      locationLabel: 'Байршил (сонголтоор)',
      locationPlaceholder: 'Жнь: Улаанбаатар / Онлайн',
      expiresAtLabel: 'Зар хүчинтэй хугацаа',
      serverRegionLabel: 'Server / Region',
      accountLevelLabel: 'Account level',
      accountRankLabel: 'Rank',
      characterSkinLabel: 'Character / Skin / Item мэдээлэл',
      characterSkinPlaceholder: 'Гол дүрүүд, зэвсэг, скиний жагсаалт...',
      saleStatusLabel: 'Худалдах төлөв',
      submitCreateListing: 'Зар нийтлэх',
      submitUpdateListing: 'Өөрчлөлт хадгалах',
      submitCreateRequest: 'Хүсэлт илгээх',
      submitUpdateRequest: 'Хүсэлт хадгалах',
      cancelEdit: 'Засвар цуцлах',
      editBtn: 'Засах',
      pauseBtn: 'Түр идэвхгүй болгох',
      activateBtn: 'Идэвхжүүлэх',
      deleteBtn: 'Устгах',
      inactiveBadge: 'Түр идэвхгүй',
      featuredBadge: 'Онцлох',
      inspectBtn: 'Дэлгэрэнгүй',
      expressInterestBtn: 'Сонирхлоо илэрхийлэх',
      sendOfferBtn: 'Санал илгээх',
      reportBtn: 'Гомдол мэдэгдэх',
      offerPriceLabel: 'Санал болгох үнэ',
      offerMessageLabel: 'Зурвас',
      offerMessagePlaceholder: 'Өөрийн санал эсвэл лавлах зүйлээ бичнэ үү...',
      offerSubmitted: 'Таны санал зар эзэмшигчид амжилттай илгээгдлээ.',
      incomingOffersTitle: 'Ирсэн санал ба Хүсэлт',
      acceptOffer: 'Зөвшөөрөх',
      declineOffer: 'Татгалзах',
      reportReasonLabel: 'Гомдлын шалтгаан',
      reportDetailsLabel: 'Тайлбар',
      reportSubmitted: 'Гомдол модераторуудад амжилттай илгээгдлээ.',
      listingCreatedNotice: 'Зар хадгалагдаж шалгалтад илгээгдлээ. "Миний зарууд" хэсгээс засах, түр хаах, устгах боломжтой.',
      listingUpdatedNotice: 'Зарын мэдээлэл амжилттай шинэчлэгдлээ.',
      requestCreatedNotice: 'Хүсэлт илгээгдлээ. "Миний хүсэлт ба Санал" хэсгээс удирдана уу.',
      requestUpdatedNotice: 'Хүсэлт амжилттай шинэчлэгдлээ.',
      restrictedBannerTitle: 'Зарын эрх хязгаарлагдсан байна',
      accountSafetyTitle: 'Account худалдааны аюулгүй байдал ба Журам',
      accountSafetyDesc: 'Account худалдаалах нь тухайн тоглоомын үйлчилгээний нөхцөлтэй (ToS) зөрчилдөж болзошгүйг анхаарна уу. Зөвшөөрөгдөөгүй шилжүүлэг, луйвраас сэргийлж баталгаатай шалгалт хийнэ үү.',
      accountSafetyNoCreds: 'ХАТУУ ХОРИГЛОНО: Нууц үг, OTP, 2FA, сэргээх код (recovery code) зэрэг нэвтрэх мэдээллийг платформ дээр бичиж хадгалахыг хориглоно.',
      filterGame: 'Тоглоом',
      filterServer: 'Server / Region',
      filterMaxPrice: 'Дээд үнэ',
      filterLevelRank: 'Level / Rank',
      sortLabel: 'Эрэмбэлэх',
      sortNewest: 'Шинэ зар',
      sortLowestPrice: 'Хямд үнэ',
      allGames: 'Бүх тоглоом',
      allServers: 'Бүх сервер',
      noListingsTitle: 'Тохирох зар олдсонгүй',
      noListingsDesc: 'Шүүлтүүрээ өөрчлөх эсвэл шинэ зар нэмнэ үү.',
      noRequestsTitle: 'Тохирох хүсэлт олдсонгүй',
      noRequestsDesc: 'Шинэ хүсэлт үүсгэх эсвэл шүүлтүүрийг цэвэрлэнэ үү.',
      categories: {
        account: 'Тоглоомын аккаунт',
        item: 'Game item',
        currency: 'Тоглоомын валют',
        service: 'Тоглоомын үйлчилгээ',
        other: 'Бусад',
      },
      requestCategories: {
        account_search: 'Тоглоомын аккаунт хайх',
        item_buy: 'Item худалдаж авах',
        currency_buy: 'Тоглоомын валют авах',
        service_order: 'Үйлчилгээ захиалах',
        other: 'Бусад хүсэлт',
      },
      moderationStatuses: {
        pending: 'Шалгагдаж буй',
        approved: 'Баталгаажсан',
        rejected: 'Татгалзсан',
        flagged: 'Луйврын сэжигтэй',
      },
      saleStatuses: {
        available: 'Зарах боломжтой',
        reserved: 'Захиалгатай',
        sold: 'Зарагдсан',
      },
      adminMarketTitle: 'Marketplace Удирдлага',
      adminMarketSubtitle: 'Шинэ зар, account зар, хүсэлт, гомдол шалгах болон хэрэглэгчийн зарын эрхийг хязгаарлах.',
      adminTabListings: 'Бүх зарууд',
      adminTabAccounts: 'Account зар',
      adminTabRequests: 'Хүсэлтүүд',
      adminTabReports: 'Гомдлууд',
      adminTabRestrictions: 'Эрх хязгаарлах',
      approveBtn: 'Батлах',
      rejectBtn: 'Татгалзах',
      flagBtn: 'Сэжигтэй тэмдэглэх',
      featureBtn: 'Онцлох',
      unfeatureBtn: 'Онцлохоос хасах',
      hideBtn: 'Нуух',
      showBtn: 'Ил болгох',
      resolveFlagBtn: 'Сэжигтэй болгож хаах',
      dismissReportBtn: 'Хэрэгсэхгүй болгох',
      restrictUserBtn: 'Эрх хязгаарлах',
      unrestrictUserBtn: 'Хязгаарлалт цуцлах',
      restrictUserIdPlaceholder: 'Хэрэглэгчийн ID (Жнь: user-temuulen)',
      restrictUsernamePlaceholder: 'Хэрэглэгчийн нэр',
      restrictReasonPlaceholder: 'Хязгаарлах шалтгаан...',
    },
    news: {
      title: 'Мэдээ ба Шинэчлэл',
      subtitle: 'Хувилбарын задлан, тэнцвэрийн өөрчлөлт болон нийгэмлэгийн зар.',
      allCategories: 'Бүх мэдээ',
    },
    search: {
      title: 'Хайлт ба Шүүлтүүр',
      subtitle: 'Тоглоом, Genshin билд, мэдээ, хэлэлцүүлэг болон зах зээлээс нэг дор хайх.',
      scopeAll: 'Бүгд',
      scopeGames: 'Тоглоом',
      scopeBuilds: 'Genshin Билд',
      scopeNews: 'Мэдээ',
      scopeCommunity: 'Нийгэмлэг',
      scopeMarket: 'Зах зээл',
      resultsCount: 'илэрц олдлоо',
    },
    achievements: {
      title: 'Амжилтын систем',
      subtitle: 'Билд бүтээлт, нийгэмлэгийн оролцоо болон ур чадварын ахицаа хянах.',
      all: 'Бүгд',
      unlocked: 'Нээсэн',
      inProgress: 'Явцтай',
      locked: 'Хаалттай',
      progressLabel: 'Ахиц',
    },
    friends: {
      title: 'Найзуудын систем',
      subtitle: 'Багийн холбоос, ирсэн хүсэлт болон тоглоомын төлөвийг удирдах.',
      allFriends: 'Бүх найзууд',
      onlineNow: 'Одоо онлайн',
      requests: 'Хүсэлтүүд',
      addFriend: 'Найз нэмэх',
      accept: 'Зөвшөөрөх',
      decline: 'Татгалзах',
      mutual: 'дундын найз',
    },
    notifications: {
      title: 'Мэдэгдлүүд',
      subtitle: 'Билд шалгалтын хариу, найзын хүсэлт болон системийн мэдээлэл.',
      all: 'Бүгд',
      unread: 'Уншаагүй',
    },
    admin: {
      title: 'Админ ба Хяналтын самбар',
      subtitle: 'Эрхээр хамгаалагдсан билд шалгах дараалал, модератор удирдлага болон аудитын түүх.',
      restrictedTitle: 'Эрхээр хязгаарлагдсан хэсэг',
      restrictedDesc: 'Энэхүү самбарт зөвхөн Модератор болон Админ хандана. Хажуугийн цэс эсвэл гар утасны цэснээс эрхийн төлөвийг сольж шалгана уу.',
      switchRoleHint: 'Одоогийн харах эрх:',
      moderatorMgmt: 'Модератор удирдлага',
      adminOnlyBadge: 'Зөвхөн Админ',
      appointMod: 'Модератор томилох',
      removeMod: 'Хасах',
      modEmailPlaceholder: 'moderator@example.com',
      modUsernamePlaceholder: 'Нэр / Хаяг',
      reviewQueue: 'Билд хянах дараалал',
      auditHistory: 'Аудитын түүх',
      actor: 'Үйлдэл хийгч',
      action: 'Үйлдэл',
      target: 'Объект',
      timestamp: 'Огноо',
      note: 'Тайлбар',
      approvePublish: 'Нийтлэх',
      requestChanges: 'Засвар хүсэх',
      markInReview: 'Хянаж эхлэх',
      rejectBuild: 'Татгалзах',
      markOutdated: 'Хуучирсан болгох',
    },
    mongolAi: {
      title: 'Mongol AI — Тоглоомын туслах',
      subtitle: 'Тоглоомын мэдээлэл, Genshin/HSR/ZZZ билд зөвлөгөө авах болон Marketplace зар, хүсэлт хайхад туслах монгол хэлний ухаалаг туслах.',
      openButton: 'Mongol AI туслах',
      floatingLabel: 'Mongol AI',
      newChat: 'Шинэ яриа',
      historyTitle: 'Хадгалсан ярианы түүх',
      guestHistoryNotice: 'Guest горим: ярианы түүх түр хадгалагдана. Түүхээ хадгалахын тулд нэвтэрнэ үү.',
      guestQuotaLabel: 'Guest өдрийн үлдсэн эрх',
      loggedInHistorySaved: 'Нэвтэрсэн хэрэглэгчийн ярианы түүх хадгалагдана.',
      groundedNotice: 'Зөвхөн LOREVERSE баталгаатай мэдлэгийн сан болон бодит Marketplace өгөгдөлд тулгуурлан хариулна. Мэдээлэл олдохгүй бол зохиож хариулахгүй.',
      inputPlaceholder: 'Тоглоом, билд зөвлөгөө эсвэл Marketplace зар, хүсэлтээ асууна уу...',
      sendBtn: 'Илгээх',
      sending: 'Хайж байна...',
      sourcesTitle: 'Ашигласан эх сурвалж',
      emptyWelcome: 'Genshin Impact, Honkai: Star Rail, Zenless Zone Zero зэрэг тоглоом, билд болон Marketplace зар/хүсэлтийн талаар Mongol AI-аас асуугаарай.',
      signInToSave: 'Түүх хадгалахаар нэвтрэх',
      modeEdge: 'lore-ai Edge Function',
      modeLocal: 'Баталгаажсан дотоод сан',
      attachBtn: 'Файл / Зураг хавсаргах',
      attachmentHint: '.txt, .md, .json, код файл болон PNG/JPG/WebP зураг дэмжинэ',
      removeAttachment: 'Хавсралт устгах',
      memoryActive: 'Ярианы санах ой идэвхтэй',
      prompts: {
        genshin: 'Genshin Impact Arlecchino билд ба багийн зөвлөгөө өгнө үү',
        hsrZzz: 'Honkai: Star Rail ба Zenless Zone Zero баг бүрдүүлэлтийн зөвлөгөө',
        marketListings: 'Идэвхтэй Genshin Impact аккаунт заруудыг харуулаач',
        marketRequests: 'Одоо ямар хэрэглэгчийн хүсэлтүүд нээлттэй байна вэ?',
      },
    },
    adminHub: {
      sections: {
        overview: 'Overview',
        adminAi: 'Admin AI',
        users: 'Users',
        gameMgmt: 'Game Management',
        marketplaceListings: 'Marketplace Listings',
        requestsMgmt: 'Requests Management',
        accountSales: 'Game Account Sales',
        reportsModeration: 'Reports & Moderation',
        aiStats: 'AI Statistics',
        settings: 'Settings',
      },
      kpiTotalUsers: 'Нийт хэрэглэгч',
      kpiActiveUsers: 'Идэвхтэй хэрэглэгч (7х)',
      kpiTotalGames: 'Нийт тоглоом',
      kpiTotalListings: 'Нийт зар',
      kpiPendingListings: 'Баталгаажуулах зар',
      kpiTotalRequests: 'Нийт хүсэлт',
      kpiNewRequests: 'Шинэ хүсэлт (өнөөдөр)',
      kpiAccountSales: 'Account худалдах зар',
      kpiOpenReports: 'Нээлттэй гомдол',
      kpiAiCalls: 'AI хэрэглээ',
      kpiSystemAlerts: 'Системийн анхааруулга',
      adminAiTitle: 'Admin AI Туслах (admin-ai)',
      adminAiSubtitle: 'Бодит database өгөгдөл дээр суурилан статистик, зар, хүсэлт, гомдол, алдааг тайлбарлана. Зөвшөөрөлгүй үйлдэл хийхгүй.',
      adminAiReadOnlyNotice: 'Зөвхөн унших горим · Админ эрх болон бодит өгөгдлийн сангийн тайлан',
      adminAiPlaceholder: 'Өнөөдрийн шинэ зар, батлах зар, гомдол эсвэл системийн алдааг асууна уу...',
      adminAiAskBtn: 'Admin AI-аас асуух',
      adminAiPrompts: {
        todayListings: 'Өнөөдөр хэдэн шинэ зар орсон бэ?',
        pendingListings: 'Батлах шаардлагатай хэдэн зар байна?',
        requestsCount: 'Хэдэн хэрэглэгч хүсэлт илгээсэн бэ?',
        accountSalesCount: 'Account худалдах зар хэд байна?',
        topGame: 'Аль тоглоомын зар хамгийн их байна?',
        mostReported: 'Ямар зар гомдол ихтэй байна?',
        recentErrors: 'Сүүлийн үед ямар алдаа гарсан бэ?',
      },
      filterAll: 'Бүгд',
      filterNewToday: 'Шинэ зар (Өнөөдөр)',
      filterPending: 'Баталгаажуулах',
      filterReported: 'Гомдолтой',
      colRequestId: 'Хүсэлтийн ID',
      colRequester: 'Хэрэглэгч',
      colGame: 'Тоглоом',
      colType: 'Төрөл',
      colTitle: 'Гарчиг',
      colDescription: 'Тайлбар',
      colBudget: 'Төсөв',
      colImage: 'Зураг',
      colContact: 'Холбоо барих',
      colCreatedAt: 'Үүсгэсэн',
      colStatus: 'Төлөв',
      colActions: 'Үйлдэл',
      colServer: 'Server / Region',
      colLevel: 'Level',
      colRank: 'Rank',
      colCharSkinItem: 'Character / Skin / Item',
      colSeller: 'Худалдагч',
      colSaleStatus: 'Худалдах төлөв',
      closeRequestBtn: 'Хаах',
      zoomImageBtn: 'Зураг томруулах',
      noCredentialsNotice: 'Аюулгүй байдлын журам: Нууц үг, OTP, recovery code болон access token-ийг хадгалах ба админд харуулахыг хориглоно.',
      aiStatsTitle: 'AI хэрэглээ ба Quota статистик',
      aiStatsSubtitle: 'lore-ai болон admin-ai дуудалт, guest quota хязгаар ба алдааны бүртгэл.',
      systemAlertsTitle: 'Системийн алдаа ба Анхааруулга',
      resolveAlertBtn: 'Шийдвэрлэсэн',
      rbacMatrixTitle: 'Эрх ба Зөвшөөрлийн бүтэц (RBAC)',
      rbacMatrixSubtitle: 'UI шалгалт, Supabase RLS болон Edge Function сервер талд давхар хамгаалагдсан.',
      dataSourceLabel: 'Өгөгдлийн эх сурвалж',
    },
    statuses: {
      Draft: 'Ноорог',
      'Pending Review': 'Хүлээгдэж буй',
      'In Review': 'Хянаж байгаа',
      Published: 'Нийтлэгдсэн',
      'Changes Requested': 'Засвар шаардсан',
      Rejected: 'Татгалзсан',
      Outdated: 'Хуучирсан',
    },
    auth: {
      signIn: 'Нэвтрэх',
      signUp: 'Бүртгүүлэх',
      googleSignIn: 'Google-ээр нэвтрэх',
      googleShort: 'Google',
      signOut: 'Гарах',
      signingOut: 'Гарч байна...',
      account: 'Бүртгэл',
      modalSignInTitle: 'LOREVERSE-д нэвтрэх',
      modalSignUpTitle: 'Шинэ бүртгэл үүсгэх',
      emailLabel: 'Имэйл хаяг',
      emailPlaceholder: 'name@example.com',
      passwordLabel: 'Нууц үг',
      passwordPlaceholder: 'Нууц үг (дор хаяж 6 тэмдэгт)',
      confirmPasswordLabel: 'Нууц үг давтах',
      confirmPasswordPlaceholder: 'Нууц үгээ дахин оруулна уу',
      showPassword: 'Нууц үг харуулах',
      hidePassword: 'Нууц үг нуух',
      orContinueWith: 'эсвэл',
      signingIn: 'Нэвтэрч байна...',
      signingUp: 'Бүртгэж байна...',
      googleLoading: 'Google руу шилжиж байна...',
      noAccountPrompt: 'Бүртгэлгүй юу?',
      hasAccountPrompt: 'Аль хэдийн бүртгэлтэй юу?',
      emailVerifyTitle: 'Имэйл хаягаа шалгана уу',
      emailVerifyDesc:
        'Таны имэйл хаяг руу баталгаажуулах холбоос илгээлээ. Нэвтрэхээсээ өмнө имэйлээ баталгаажуулна уу.',
      signedInBannerTitle: 'Баталгаажсан бүртгэл',
      signedOutBannerTitle: 'Хэрэглэгчийн бүртгэлээр нэвтрэх',
      signedOutBannerDesc:
        'Имэйл эсвэл Google хаягаараа нэвтэрч профайл болон сессээ хадгалаарай.',
      providerLabel: 'Нэвтрэлтийн төрөл',
      notConfiguredTitle: 'Supabase Auth тохируулагдаагүй байна',
      notConfiguredDesc:
        'Шууд нэвтрэлт ажиллуулахын тулд VITE_SUPABASE_URL болон VITE_SUPABASE_ANON_KEY хувьсагчдыг орчны тохиргоонд нэмнэ үү.',
      validation: {
        emailRequired: 'Имэйл хаягаа оруулна уу.',
        emailInvalid: 'Зөв имэйл хаяг оруулна уу.',
        passwordRequired: 'Нууц үгээ оруулна уу.',
        passwordMinLength: 'Нууц үг дор хаяж 6 тэмдэгт байх ёстой.',
        passwordMismatch: 'Нууц үг хоорондоо таарахгүй байна.',
      },
    },
    connectedAccounts: {
      sectionTitle: 'Холбосон бүртгэлүүд (Connected Accounts)',
      sectionSubtitle:
        'Таны LOREVERSE профайлтай холбогдсон гадаад бүртгэлүүдийг энд удирдана. Таны XP, ранк, амжилт болон хадгалсан тоглоомууд хэвээр хадгалагдана.',
      privacyProtectedNote:
        'Хувийн Steam мэдээлэл болон токенууд таны зөвшөөрөлгүйгээр бусад хэрэглэгчдэд харагдахгүй.',
      googleTitle: 'Google',
      googleConnectedBadge: 'Холбогдсон',
      googleNotConnectedBadge: 'Холбогдоогүй',
      googleSignedInDesc: 'Баталгаажсан Google OAuth бүртгэлээр нэвтэрсэн байна.',
      googleLinkDesc:
        'Одоогийн LOREVERSE бүртгэлээ алдахгүйгээр Google аккаунтаа нэмэлтээр холбоно уу (давхар хэрэглэгч үүсгэхгүй).',
      googleLinkBtn: 'Google аккаунт холбох',
      googleLinking: 'Google-тэй холбож байна...',
      googlePrimaryNote: 'Үндсэн нэвтрэлтийн бүртгэл (шууд салгах боломжгүй)',
      googleSignInRequired: 'Холбогдсон бүртгэлүүдээ удирдахын тулд имэйл эсвэл Google-ээр нэвтэрнэ үү.',
      steamTitle: 'Steam',
      futureTitle: 'Удахгүй нэмэгдэх холболтууд (Future Integrations)',
      futureDesc: 'Дараагийн шинэчлэлтээр нэмэгдэх тоглоомын платформууд.',
      comingSoonBadge: 'Тун удахгүй',
      discordLabel: 'Discord',
      twitchLabel: 'Twitch',
      statusConnected: 'Холбогдсон',
      statusNotConnected: 'Холбогдоогүй',
    },
    steam: {
      cardTitle: 'Steam Аккаунт',
      cardSubtitle: 'Албан ёсны Steam OpenID 2.0 баталгаажуулалт ба тоглоомын сан синк.',
      notSignedInDesc: 'Steam аккаунтаа холбохын тулд эхлээд LOREVERSE аккаунтаараа нэвтэрнэ үү.',
      notConnectedMessage: 'Steam аккаунт холбоогүй байна.',
      notConnectedHint:
        'Гараар Steam ID оруулах эсвэл нууц үг өгөх шаардлагагүй — албан ёсны Steam хуудсаар баталгаажуулна.',
      connectButton: 'Steam аккаунт холбох',
      connectingButton: 'Steam рүү шилжүүлж байна...',
      loadingText: 'Steam холболтын төлөв шалгаж байна...',
      errorTitle: 'Steam мэдээлэл ачаалахад алдаа гарлаа',
      retryButton: 'Дахин оролдох',
      refreshButton: 'Steam өгөгдөл шинэчлэх',
      syncingButton: 'Шинэчилж байна...',
      syncProfileButton: 'Профайл шинэчлэх',
      disconnectButton: 'Steam холболт салгах',
      disconnectingButton: 'Салгаж байна...',
      disconnectConfirmTitle: 'Steam аккаунтыг салгах уу?',
      disconnectConfirmDesc:
        'Steam холболт болон синк хийгдсэн мэдээлэл устах ч таны LOREVERSE бүртгэл, XP, ранк болон хадгалсан тоглоом хэвээр үлдэнэ.',
      disconnectConfirmAccept: 'Тийм, салгах',
      disconnectConfirmCancel: 'Болих',
      verifiedBadge: 'OpenID Баталгаажсан',
      steamIdLabel: 'SteamID64',
      profileUrlLabel: 'Steam Профайл',
      openProfileLink: 'Steam профайл нээх',
      totalGamesLabel: 'Нийт тоглоом',
      totalPlaytimeLabel: 'Нийт тоглосон цаг',
      lastSyncedLabel: 'Сүүлд синк хийсэн',
      neverSynced: 'Хараахан синк хийгдээгүй',
      unavailableValue: 'Нууцлагдсан / Боломжгүй',
      recentlyPlayedTitle: 'Сүүлд тоглосон тоглоомууд',
      recentlyPlayedEmpty: 'Сүүлийн 2 долоо хоногт нээлттэй тоглосон мэдээлэл алга байна.',
      twoWeeksLabel: '2 долоо хоногт',
      totalHoursLabel: 'Нийт',
      privacyToggleLabel: 'Нийтийн профайл дээр баталгаажсан Steam тэмдэг харуулах',
      privacyToggleDesc:
        'Анхдагчаар хаалттай байна. Хаалттай үед бусад хэрэглэгчид таны Steam мэдээллийг харахгүй.',
      privateProfileNotice:
        'Таны Steam тоглоомын сан эсвэл профайл Steam дээр нууцлагдсан байна. Аккаунтын холболт хэвийн хадгалагдах бөгөөд байхгүй тоо баримтыг зохиож харуулахгүй.',
      apiUnconfiguredNotice:
        'Серверт STEAM_API_KEY тохируулагдаагүй тул тоглоомын сан синк түр хаалттай байна. Steam OpenID холболт тусдаа хэвийн ажиллана.',
      syncSuccess: 'Steam профайл болон тоглоомын мэдээлэл амжилттай шинэчлэгдлээ.',
      disconnectSuccess: 'Steam аккаунтын холболт аюулгүй салгагдлаа.',
      popupBlockedNotice:
        'Шинэ цонх хаагдсан тул энэ цонхонд Steam баталгаажуулалтыг үргэлжлүүлж байна.',
      publicNoticeBanner: 'Эзэмшигч зөвшөөрөөгүй бол хувийн Steam мэдээлэл нууцлагдана.',
    },
    seasonal: {
      badgeLabel: 'Өвлийн Баяр',
      heroKicker: 'Шинэ Жилийн Баяр · Winter Festival',
      heroTitle: 'Өвлийн баярын ертөнцөд тавтай морил',
      heroSubtitle:
        'Тоглоом, адал явдал, шинэ боломжууд таныг хүлээж байна.',
      heroExploreGames: 'Тоглоомууд үзэх',
      heroDiscoverEvents: 'Өвлийн эвентүүд',
      festivalKicker: 'Баярын Эвент',
      festivalTitle: 'Winter Festival Хэсэг',
      featuredGamesTitle: 'Өвлийн Онцлох Тоглоомууд',
      challengesTitle: 'Шинэ Жилийн Тоглоомын Сорилт',
      challengesEmpty:
        'Одоогоор админаас баталгаажсан баярын сорилт нэмэгдээгүй байна.',
      marketplaceTitle: 'Баярын Зах Зээл',
      marketplaceDesc:
        'Шинэ жилийн ангилал болон баталгаажсан тоглоомын заруудыг нэг дороос үзнэ үү.',
      marketplaceCta: 'Зах зээл үзэх',
      scheduleActiveWindow: 'Эвентийн хугацаа',
      scheduleEndsAt: 'Дуусах хугацаа',
      scheduleNoEndDate: 'Дуусах огноо тохируулаагүй байна',
      scheduleManagedByAdmin: 'Эвентийн хугацаа ба мэдээллийг Админ самбараас удирдана',
      settingsBtn: 'Баярын тохиргоо',
      settingsTitle: 'Зул сар ба Шинэ жилийн Theme Тохиргоо',
      settingsSubtitle:
        'Өвлийн өнгө аяс болон цасны эффектийг тохируулна уу. Сонголт энэ төхөөрөмжид хадгалагдана.',
      themeToggleLabel: 'Seasonal Theme',
      snowToggleLabel: 'Цасны эффект',
      intensityLabel: 'Animation эрчим',
      intensityOff: 'Унтраах',
      intensityGentle: 'Зөөлөн',
      intensityFestive: 'Баярын',
      deviceScopeLabel: 'Идэвхтэй төхөөрөмж',
      deviceAll: 'Desktop ба Mobile',
      deviceDesktop: 'Зөвхөн Desktop',
      deviceMobile: 'Зөвхөн Mobile',
      reducedMotionNotice:
        'Таны төхөөрөмжид "Reduce Motion" асаалттай тул цасны хөдөлгөөн автоматаар зогссон.',
      campaignInactiveNotice:
        'Одоогоор баярын theme Админ тохиргоогоор унтарсан эсвэл хугацаа нь дууссан байна.',
      statusOn: 'АСААЛТТАЙ',
      statusOff: 'УНТРААЛТТАЙ',
      challengeOpen: 'Нээлттэй',
      challengeUpcoming: 'Удахгүй',
      challengeEnded: 'Дууссан',
      authBannerTitle: 'Winter Festival · Нэвтэрч билд болон зах зээлийн мэдээллээ хадгалаарай',
      aiGreetingHint: 'Шинэ жилийн уур амьсгал идэвхтэй — Mongol AI-аас өвлийн билд, тоглоом, зарын талаар асуугаарай.',
      adminTitle: 'Шинэ Жилийн Эвент ба Theme Удирдлага',
      adminSubtitle:
        'Зул сар, Шинэ жилийн theme-ийг гараар асааж унтраах, эхлэх/дуусах огноо тохируулах болон Winter Festival мэдээллийг удирдах хэсэг.',
      adminEnableTheme: 'Seasonal Theme Идэвхжүүлэх',
      adminAutoSchedule: 'Огноогоор автоматаар асаах / унтраах',
      adminStartDate: 'Эвент эхлэх огноо',
      adminEndDate: 'Эвент дуусах огноо',
      adminEventTitleEn: 'Эвентийн гарчиг (EN)',
      adminEventTitleMn: 'Эвентийн гарчиг (MN)',
      adminEventSubEn: 'Тайлбар (EN)',
      adminEventSubMn: 'Тайлбар (MN)',
      adminBannerNoteEn: 'Баталгаажсан зарлал (EN, заавал биш)',
      adminBannerNoteMn: 'Баталгаажсан зарлал (MN, заавал биш)',
      adminFeaturedGames: 'Онцлох Өвлийн Тоглоомууд',
      adminMarketCategory: 'Зах зээлийн онцлох ангилал',
      adminChallengesLabel: 'Баярын сорилтууд',
      adminAddChallenge: 'Сорилт нэмэх',
      adminChallengeTitleEn: 'Сорилтын нэр (EN)',
      adminChallengeTitleMn: 'Сорилтын нэр (MN)',
      adminChallengeGame: 'Тоглоом',
      adminChallengeGoalEn: 'Зорилго (EN)',
      adminChallengeGoalMn: 'Зорилго (MN)',
      adminResetDefault: 'Анхны загвар сэргээх',
      adminSavedToast: 'Баярын эвентийн тохиргоо хадгалагдлаа',
      adminScheduleStatusActive: 'Одоо идэвхтэй',
      adminScheduleStatusInactive: 'Идэвхгүй / Хугацаанаас гадуур',
    },
  },
};
