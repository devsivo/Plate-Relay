import type { DietaryTag, FoodCategory, Language } from '../types';

export interface TranslationPack {
  appName: string;
  locationLabel: string;
  nav: {
    donor: string;
    volunteer: string;
    hub: string;
    neighbour: string;
    community: string;
    leaderboard: string;
  };
  common: {
    safeUntil: string;
    portions: string;
    noIdNeeded: string;
    onlyYouSeeThis: string;
    paperBackupNote: string;
    noPenaltyDecline: string;
    volunteerRecordedNote: string;
    noRankingsNote: string;
  };
  donor: {
    heading: string;
    subhead: string;
    repeatLast: string;
    photoLabel: string;
    aiCheckTitle: string;
    foodType: string;
    sourceType: string;
    portionsLabel: string;
    cookedAt: string;
    keptHotOrChilled: string;
    postBtn: string;
    blockedBtn: string;
    okToShareUntil: string;
  };
  volunteer: {
    heading: string;
    subhead: string;
    legLabel: string;
    deliverBy: string;
    pickupChecklistTitle: string;
    checkSealed: string;
    checkLooksNormal: string;
    checkWithinClock: string;
    acceptBtn: string;
    notNowBtn: string;
    completeHandoverBtn: string;
    forecastTitle: string;
  };
  hub: {
    heading: string;
    subhead: string;
    arrivingLabel: string;
    quickCheckTitle: string;
    receivedCount: string;
    confirmBtn: string;
    rejectBtn: string;
    handOutTitle: string;
    enterCodePlaceholder: string;
    goBtn: string;
    handedOutProgress: string;
    paperBackupBtn: string;
  };
  neighbour: {
    heading: string;
    readyNearYou: string;
    collectWindow: string;
    matchesYou: string;
    showCodeHint: string;
    onMyWayBtn: string;
    passItOnBtn: string;
    privacyFooter: string;
  };
  community: {
    heading: string;
    weeklyMission: string;
    thisWeekLabel: string;
    careBadges: string;
    volunteerPassport: string;
    verifiedHours: string;
    downloadLetter: string;
    donorStatement: string;
  };
}

export interface UiCopyPack {
  wholeNumberRange: string;
  header: {
    home: string;
    homeLinkLabel: string;
    primaryNavigation: string;
    pointsAndStreakRewards: string;
    about: string;
    leaderboard: string;
    impact: string;
    tagline: string;
    chooseLanguage: string;
    skipToMain: string;
    rolesLabel: string;
    far: string;
    outOfArea: string;
    preparing: string;
    hubCheckIn: string;
    waitingOutsider: string;
    pendingHub: string;
    waitingVolunteer: string;
    noVolunteersNote: string;
    onTheWay: string;
    atHub: string;
    readyForPickup: string;
    allPickedUp: string;
    hubPickup: string;
    notSafe: string;
    backToRoles: string;
    demo: string;
    exitDemo: string;
    settings: string;
    roleBtn: string;
    locating: string;
    changeLocation: string;
    pts: string;
    dayShort: string;
    demoScenariosLabel: string;
    returnToReal: string;
    scenarios: Record<'normal' | 'unsafe_listing' | 'no_volunteer' | 'hub_reject' | 'poor_connectivity', string>;
  };
  roles: {
    whoAreYou: string;
    pickYourRolePrefix: string;
    inAreaPrefix: string;
    
    guestSubtitle: string;
    personalSubtitle: string;
    signUpInBtn: string;
    myProfileBtn: string;
    yourRoleTag: string;
    newAlertSuffix: string;
    utilityPrompt: string;
    leaderboardBtn: string;
    badgesBtn: string;
    tryDemoBtn: string;
    displayBtn: string;
    hints: Record<'donor' | 'volunteer' | 'hub' | 'neighbour', string>;
    names: Record<'donor' | 'volunteer' | 'hub' | 'neighbour', string>;
  };
  home: {
    eyebrow: string;
    headlineLine1: string;
    headlineLine2Prefix: string;
    headlineAccent: string;
    description: string;
    getStarted: string;
    watchHowItWorks: string;
    together: string;
    forKinder: string;
    community: string;
    chooseRole: string;
    cards: Record<'donor' | 'volunteer' | 'hub' | 'neighbour', {
      title: string;
      subtitle: string;
      imageAlt: string;
    }>;
    mealsShared: string;
    peopleHelped: string;
    volunteerHours: string;
    smallGestures: string;
    bigImpact: string;
    viewImpact: string;
  };
  donorExtra: {
    stepsSubhead: string;
    shareAnotherBtn: string;
    trackingHeading: string;
    pendingHeading: string;
    trackingSubhead: string;
    pendingSubhead: string;
    sharedPrefix: string;
    mealsWord: string;
    fromPrefix: string;
    nextVolunteerBtn: string;
    deliveredPrefix: string;
    deliveredSuffix: string;
    step1Title: string;
    aiRequiredBadge: string;
    takePhotoBtn: string;
    orPickSample: string;
    checkingPhoto: string;
    photoHint: string;
    aiResultOk: string;
    aiResultNeedsCheck: string;
    aiResultBlocked: string;
    aiSafetyDisclaimer: string;
    step2Title: string;
    dishTitleLabel: string;
    dishPlaceholder: string;
    howManyMeals: string;
    timeLabel: Record<FoodCategory, string>;
    minutesAgo: string;
    elapsedError: string;
    foodLabels: string;
    moreDetailsBtn: string;
    lessDetailsBtn: string;
    kitchenLabel: string;
    areaHubLabel: string;
    submitShareBtn: string;
    blockedReasonNote: string;
    categories: Record<FoodCategory, string>;
    dietary: Record<DietaryTag, string>;
    oneHour: string;
  };
  volunteerExtra: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    shareInsteadBtn: string;
    tryDemoBtn: string;
    joinHelperBtn: string;
    yourNameLabel: string;
    yourNamePlaceholder: string;
    travelByLabel: string;
    etaLabel: string;
    etaHint: string;
    saveHelperBtn: string;
    outsideAreaTitle: string;
    switchLocationBtn: string;
    newRideAlert: string;
    rideAlertTitle: string;
    gotItBtn: string;
    waitingForHubNote: string;
    acceptRideBtn: string;
    declineRideBtn: string;
    stepPickupTitle: string;
    arrivedPickupBtn: string;
    startDropoffBtn: string;
    confirmDropoffBtn: string;
    outsiderAlertTitle: string;
    outsiderCardTitle: string;
    acceptHomeBtn: string;
    markHomeDeliveredBtn: string;
    extrasToggle: string;
    noForecasts: string;
    canHelpBtn: string;
    canHelpActive: string;
    readyLabel: string;
  };
  hubExtra: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    shareFoodBtn: string;
    tryDemoBtn: string;
    printListBtn: string;
    backupSheetTitle: string;
    printBtn: string;
    approveFirstNote: string;
    outsideAreaTitle: string;
    switchLocationBtn: string;
    blockedNotice: string;
    reserveHeading: string;
    reserveDoneHeading: string;
    reserveHint: string;
    mealsForHubLabel: string;
    forOutsidersLabel: string;
    confirmHubAllocationBtn: string;
    arrivalCheckTitle: string;
    mealsReceivedLabel: string;
    reservationShortage: string;
    approveAdjusted: string;
    confirmArrivalBtn: string;
    readyPrefix: string;
    rejectedPrefix: string;
    defaultRejectReason: string;
    rejectBtn: string;
    pickRejectReason: string;
    handOutHeading: string;
    handOutBtn: string;
    handedOutOf: string;
    goToCollectorBtn: string;
    viewBadgesBtn: string;
    rejectionReasons: string[];
  };
  neighbourExtra: {
    chooseMeal: string;
    changeArea: string;
    checkingAvailability: string;
    checkingAvailabilityBody: string;
    waitingForPickup: string;
    reservedTitle: string;
    waitingForPickupBody: string;
    reservationAdjusted: string;
    atHubForChecks: string;
    onTheWayToHub: string;
    readyForPickup: string;
    getDirections: string;
    previewMap: string;
    useLocation: string;
    viewTracking: string;
    pickupConnected: string;
    allPickedUp: string;
    beforeTime: string;
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    shareFoodBtn: string;
    tryDemoBtn: string;
    foodPrefsBtn: string;
    onlyShowWith: string;
    reviewTitle: string;
    mealsLeft: string;
    minLeft: string;
    fromLabel: string;
    pickupAt: string;
    takeAllBtn: string;
    takeSmallBtn: string;
    howManyMeals: string;
    reserveBtn: string;
    claimMealsBtn: string;
    reserveMultiple: string;
    secretCodeTitle: string;
    showCodeSub: string;
    mapRouteToHub: string;
    openGoogleMaps: string;
    needDeliveryBtn: string;
    areaNotePlaceholder: string;
    sendDeliveryReqBtn: string;
    onMyWayBtn: string;
    passItOnBtn: string;
    arrivedNote: string;
    collectedTitle: string;
    collectedBody: string;
  };
  communityExtra: {
    subtitleInArea: string;
    pts: string;
    streak: string;
    lv: string;
    ptsToReach: string;
    topRank: string;
    badgesLabel: string;
    todayLabel: string;
    streakOf7: string;
    nextGiftPrefix: string;
    allGiftsUnlocked: string;
    tabBadges: string;
    tabStreaks: string;
    tabActivity: string;
    filterAll: string;
    filterUnlocked: string;
    noBadgesYet: string;
    completeLessonBtn: string;
    unlockedLabel: string;
    daysNeededSuffix: string;
    rankMilestones: string;
    hubsServed: string;
    closeBtn: string;
    printBtn: string;
    viewBtn: string;
    verifiedHoursTitle: string;
    noConfirmedBatches: string;
    handoverBatchLabel: string;
    handoverAllRoles: string;
    handoverSystemRole: string;
    handoverLogTitle: string;
    timestampedTag: string;
    noHandoverEvents: string;
    sharesWord: string;
    platesWord: string;
  };
  leaderboardExtra: {
    liveStandings: string;
    heading: string;
    subtitle: string;
    badgesBtn: string;
    rankLabel: string;
    scoreLabel: string;
    streakLabel: string;
    earnPtsBtn: string;
    leadingMsg: string;
    passAheadPrefix: string;
    moveUpMsg: string;
    allHelpersHeading: string;
    allTab: string;
    guestsTab: string;
    membersTab: string;
    emptyFilter: string;
    youTag: string;
    guestTag: string;
    badgesWord: string;
    ptsWord: string;
  };
  widgets: {
    safeClock: string;
    expiredDoNotShare: string;
    minutesLeft: string;
    timeLeft: string;
    expiredLabel: string;
    trackerPending: string;
    startsAfterAccept: string;
    liveToPickup: string;
    atPickupAi: string;
    liveToHub: string;
    reachedHub: string;
    waitingVolunteer: string;
    openMaps: string;
    step1DrivePickup: string;
    step2AiCheck: string;
    step3DriveDropoff: string;
    verifiedBadge: string;
    rescanBadge: string;
    takeVerifyPhoto: string;
    checkingAi: string;
    badgeUnlockedLabel: string;
    streakGiftLabel: string;
  };
  modals: {
    close: string;
    save: string;
    done: string;
    settingsTitle: string;
    settingsSub: string;
    languageLabel: string;
    themeLabel: string;
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    biggerText: string;
    highContrast: string;
    lowDataMode: string;
    locationTitle: string;
    locationDesc: string;
    detectingLoc: string;
    useCurrentLoc: string;
    orTypeArea: string;
    areaPlaceholder: string;
    setBtn: string;
    quickSelect: string;
    authGuestTitle: string;
    authTabGuest: string;
    authTabSignup: string;
    authTabSignin: string;
    guestDisplayName: string;
    fullName: string;
    contactLabel: string;
    passwordLabel: string;
    usualRoleLabel: string;
    vehicleLabel: string;
    kitchenOrgLabel: string;
    saveGuestBtn: string;
    createAccountBtn: string;
    signInBtn: string;
    signOutBtn: string;
    newGuestBtn: string;
  };
  badges: Record<string, { name: string; description: string }>;
  streakGifts: Record<number, { title: string; giftName: string }>;
  tierTitles: Record<string, string>;
}

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  en: {
    appName: 'Plate Relay',
    locationLabel: 'University of Moratuwa, Katubedda',
    nav: {
      donor: 'Share Food',
      volunteer: 'Deliver Food',
      hub: 'Hub',
      neighbour: 'Collect Meal',
      community: 'Badges',
      leaderboard: 'Leaderboard',
    },
    common: {
      safeUntil: 'Safe until',
      portions: 'meals',
      noIdNeeded: 'Show your name at the Hub',
      onlyYouSeeThis: 'Your reservation is private',
      paperBackupNote: 'Paper backup sheet',
      noPenaltyDecline: 'No penalty for saying no',
      volunteerRecordedNote: 'Estimated hours only · no verified time records are implemented',
      noRankingsNote: 'Neighbourhood goals & points board',
    },
    donor: {
      heading: 'Share extra food',
      subhead: '3 easy steps: Take a photo · Check details · Share!',
      repeatLast: 'Repeat last',
      photoLabel: 'Food photo',
      aiCheckTitle: 'AI food check',
      foodType: 'Type of food',
      sourceType: 'Where it comes from',
      portionsLabel: 'Meals',
      cookedAt: 'Time since cooking',
      keptHotOrChilled: 'Kept hot (>60°C) or chilled (<5°C)',
      postBtn: 'Share food now',
      blockedBtn: 'Cannot share safely',
      okToShareUntil: 'Safe to share until',
    },
    volunteer: {
      heading: 'Deliver food nearby',
      subhead: 'Trips up to 45 minutes can be registered; only trips of 20 minutes or less qualify for matching.',
      legLabel: 'Trip',
      deliverBy: 'Deliver by',
      pickupChecklistTitle: 'Check these 3 things at pickup:',
      checkSealed: 'Box or bag sealed tight',
      checkLooksNormal: 'Looks and smells fresh',
      checkWithinClock: 'Still inside Safe Time',
      acceptBtn: 'Accept ride',
      notNowBtn: 'Not now',
      completeHandoverBtn: 'Delivered at Hub',
      forecastTitle: 'Expected food later',
    },
    hub: {
      heading: 'Hub helper desk',
      subhead: 'Check arriving food · Supply meals directly',
      arrivingLabel: 'Arriving',
      quickCheckTitle: 'Quick arrival check',
      receivedCount: 'Meals received',
      confirmBtn: 'Approve arrival',
      rejectBtn: 'Reject food',
      handOutTitle: 'Supply meals',
      enterCodePlaceholder: 'Select a reserved meal',
      goBtn: 'Hand out',
      handedOutProgress: 'Handed out',
      paperBackupBtn: 'Print paper list',
    },
    neighbour: {
      heading: 'Pick up a meal',
      readyNearYou: 'A meal is ready nearby',
      collectWindow: 'Pick up before',
      matchesYou: 'Matches your choices',
      showCodeHint: 'Show your name at the Hub',
      onMyWayBtn: "I'm on my way",
      passItOnBtn: "Can't make it: pass it on",
      privacyFooter: 'Your reservation is private',
    },
    community: {
      heading: 'Badges & Streaks',
      weeklyMission: 'Weekly goal',
      thisWeekLabel: 'This week',
      careBadges: 'Earned badges',
      volunteerPassport: 'Estimated volunteer hours',
      verifiedHours: 'hours',
      downloadLetter: 'CV summary',
      donorStatement: 'Kitchen summary',
    },
  },
  si: {
    appName: 'Plate Relay',
    locationLabel: 'මොරටුව විශ්වවිද්‍යාලය, කටුබැද්ද',
    nav: {
      donor: 'ආහාර දෙන්න',
      volunteer: 'ගෙන යන්න',
      hub: 'මධ්‍යස්ථානය',
      neighbour: 'ආහාර ගන්න',
      community: 'පදක්කම්',
      leaderboard: 'ලකුණු පුවරුව',
    },
    common: {
      safeUntil: 'හොඳින් ඇති වේලාව',
      portions: 'ආහාර වේල්',
      noIdNeeded: 'මෙම අංකය පෙන්වන්න · හැඳුනුම්පත් අවශ්‍ය නැත',
      onlyYouSeeThis: 'ඔබට පමණක් පෙනේ · පෞද්ගලික අංකය',
      paperBackupNote: 'කඩදාසි ලැයිස්තුව',
      noPenaltyDecline: 'බැහැ කියන්න බාධාවක් නැත',
      volunteerRecordedNote: 'ඇස්තමේන්තුගත පැය පමණි · තහවුරු කළ කාල වාර්තා ක්‍රියාත්මක කර නැත',
      noRankingsNote: 'අසල්වැසි ඉලක්ක සහ සජීවී ලකුණු',
    },
    donor: {
      heading: 'ඉතිරි ආහාර බෙදාගන්න',
      subhead: 'පහසු පියවර 3ක්: 1. ඡායාරූපයක් ගන්න · 2. විස්තර බලන්න · 3. බෙදන්න!',
      repeatLast: 'පෙර ආහාරයම',
      photoLabel: 'ආහාර ඡායාරූපය',
      aiCheckTitle: 'AI තත්ත්ව පරීක්ෂාව',
      foodType: 'ආහාර වර්ගය',
      sourceType: 'ලැබෙන තැන',
      portionsLabel: 'ආහාර වේල් ගණන',
      cookedAt: 'පිසූ වේලාව',
      keptHotOrChilled: 'උණුසුම්ව (>60°C) හෝ සිසිල්ව (<5°C) තබා ඇත',
      postBtn: 'දැන් ආහාර බෙදාගන්න',
      blockedBtn: 'ආරක්ෂිත නැත — බෙදිය නොහැක',
      okToShareUntil: 'බෙදීමට සුදුසු අවසන් වේලාව',
    },
    volunteer: {
      heading: 'අසල ආහාර ගෙන යන්න',
      subhead: 'මිනිත්තු 45 දක්වා ගමන් ලියාපදිංචි කළ හැකියි; ගැළපීම සඳහා මිනිත්තු 20ක් හෝ ඊට අඩු ගමන් පමණක් සුදුසුයි.',
      legLabel: 'ගමන',
      deliverBy: 'භාර දිය යුතු වේලාව',
      pickupChecklistTitle: 'ගැනීමේදී මේ 3 බලන්න:',
      checkSealed: 'පෙට්ටිය හොඳින් වසා ඇත',
      checkLooksNormal: 'පෙනුම හා සුවඳ හොඳයි',
      checkWithinClock: 'ආරක්ෂිත වේලාව තුළ ඇත',
      acceptBtn: 'ගමන භාරගන්න',
      notNowBtn: 'දැන් බැහැ',
      completeHandoverBtn: 'මධ්‍යස්ථානයට භාර දුන්නා',
      forecastTitle: 'පසුව ලැබිය හැකි ආහාර',
    },
    hub: {
      heading: 'මධ්‍යස්ථාන කවුළුව',
      subhead: 'එන ආහාර පරීක්ෂා කර කෙලින්ම බෙදා දෙන්න',
      arrivingLabel: 'ලැබෙමින් පවතී',
      quickCheckTitle: 'ඉක්මන් පරීක්ෂාව',
      receivedCount: 'ලැබුණු ආහාර ගණන',
      confirmBtn: 'ලැබුණු බව තහවුරු කරන්න',
      rejectBtn: 'ආපසු හරවන්න',
      handOutTitle: 'ආහාර බෙදා දෙන්න',
      enterCodePlaceholder: 'වෙන් කළ ආහාර වේල තෝරන්න',
      goBtn: 'දෙන්න',
      handedOutProgress: 'ලබා දුන් ගණන',
      paperBackupBtn: 'ලැයිස්තුව මුද්‍රණය කරන්න',
    },
    neighbour: {
      heading: 'ආහාර වේලක් ගන්න',
      readyNearYou: 'ඔබ අසල ආහාර සූදානම්',
      collectWindow: 'ලබා ගැනීමට පෙර',
      matchesYou: 'ඔබේ කැමැත්තට ගැළපේ',
      showCodeHint: 'Hub මධ්‍යස්ථානයේදී ඔබේ නම කියන්න',
      onMyWayBtn: 'මම එනවා',
      passItOnBtn: 'එන්න බැහැ: වෙන කෙනෙක්ට දෙන්න',
      privacyFooter: 'ඔබට පමණක් පෙනේ · රහසිගත අංකය',
    },
    community: {
      heading: 'පදක්කම් සහ දිනපතා පෙළ',
      weeklyMission: 'සතියේ ඉලක්කය',
      thisWeekLabel: 'මේ සතිය',
      careBadges: 'දිනූ පදක්කම්',
      volunteerPassport: 'ඇස්තමේන්තුගත ස්වේච්ඡා පැය',
      verifiedHours: 'පැය',
      downloadLetter: 'සාරාංශය බලන්න',
      donorStatement: 'ආහාර දුන් සාරාංශය',
    },
  },
  ta: {
    appName: 'Plate Relay',
    locationLabel: 'மொரட்டுவைப் பல்கலைக்கழகம், கட்டுபெத்த',
    nav: {
      donor: 'உணவு பகிர்க',
      volunteer: 'கொண்டு செல்க',
      hub: 'மையம்',
      neighbour: 'உணவு பெறுக',
      community: 'பதக்கங்கள்',
      leaderboard: 'தரவரிசை',
    },
    common: {
      safeUntil: 'பாதுகாப்பான நேரம்',
      portions: 'உணவுகள்',
      noIdNeeded: 'Hub மையத்தில் உங்கள் பெயரைக் கூறுங்கள்',
      onlyYouSeeThis: 'உங்களுக்கு மட்டுமே தெரியும் · ரகசிய எண்',
      paperBackupNote: 'காகிதப் பட்டியல்',
      noPenaltyDecline: 'மறுப்பதில் எந்தத் தவறும் இல்லை',
      volunteerRecordedNote: 'மதிப்பிடப்பட்ட நேரம் மட்டுமே · சரிபார்க்கப்பட்ட நேரப் பதிவுகள் இல்லை',
      noRankingsNote: 'அயலக இலக்குகள் & நேரடிப் புள்ளிகள்',
    },
    donor: {
      heading: 'மீதமுள்ள உணவைப் பகிரவும்',
      subhead: '3 எளிய படிகள்: 1. படம் எடுக்க · 2. சரிபார்க்க · 3. பகிர!',
      repeatLast: 'முந்தைய உணவைப் போடு',
      photoLabel: 'உணவுப் படம்',
      aiCheckTitle: 'AI உணவுச் சோதனை',
      foodType: 'உணவு வகை',
      sourceType: 'எங்கிருந்து வருகிறது',
      portionsLabel: 'உணவுப் பங்குகள்',
      cookedAt: 'சமைத்த நேரம்',
      keptHotOrChilled: 'சூடாக (>60°C) அல்லது குளிராக (<5°C) உள்ளது',
      postBtn: 'இப்போது பகிரவும்',
      blockedBtn: 'பாதுகாப்பில்லை — பகிர முடியாது',
      okToShareUntil: 'பகிர ஏற்ற இறுதி நேரம்',
    },
    volunteer: {
      heading: 'அருகில் உணவு கொண்டு செல்லுங்கள்',
      subhead: '45 நிமிடங்கள் வரை பயணங்களைப் பதிவு செய்யலாம்; பொருத்தத்திற்கு 20 நிமிடங்கள் அல்லது அதற்குக் குறைவான பயணங்கள் மட்டுமே தகுதி பெறும்.',
      legLabel: 'பயணம்',
      deliverBy: 'சேர்க்க வேண்டிய நேரம்',
      pickupChecklistTitle: 'எடுக்கும்போது இந்த 3ஐச் சரிபார்க்கவும்:',
      checkSealed: 'பெட்டி நன்றாக மூடப்பட்டுள்ளது',
      checkLooksNormal: 'பார்வையும் மணமும் நன்றாக உள்ளது',
      checkWithinClock: 'பாதுகாப்பு நேரத்திற்குள் உள்ளது',
      acceptBtn: 'பயணத்தை ஏற்றுக்கொள்',
      notNowBtn: 'இப்போது வேண்டாம்',
      completeHandoverBtn: 'மையத்தில் சேர்த்ததை உறுதிசெய்',
      forecastTitle: 'பிறகு வரும் உணவுகள்',
    },
    hub: {
      heading: 'மைய உதவி மேசை',
      subhead: 'வரும் உணவைச் சரிபார்த்து நேரடியாக வழங்குங்கள்',
      arrivingLabel: 'வருகிறது',
      quickCheckTitle: 'விரைவுச் சோதனை',
      receivedCount: 'வந்த உணவுகள்',
      confirmBtn: 'வருகையை ஏற்றுக்கொள்',
      rejectBtn: 'நிராகரி',
      handOutTitle: 'உணவு வழங்கவும்',
      enterCodePlaceholder: 'ஒதுக்கப்பட்ட உணவைத் தேர்ந்தெடுக்கவும்',
      goBtn: 'வழங்கு',
      handedOutProgress: 'வழங்கப்பட்டது',
      paperBackupBtn: 'பட்டியலை அச்சிடு',
    },
    neighbour: {
      heading: 'உணவு பெற்றுக்கொள்ளுங்கள்',
      readyNearYou: 'அருகில் உணவு தயாராக உள்ளது',
      collectWindow: 'எடுக்க வேண்டிய நேரம்',
      matchesYou: 'உங்கள் விருப்பத்திற்குப் பொருந்தும்',
      showCodeHint: 'Hub மையத்தில் உங்கள் பெயரைக் கூறுங்கள்',
      onMyWayBtn: 'நான் வருகிறேன்',
      passItOnBtn: 'வர முடியாது: வேறொருவருக்குத் தாருங்கள்',
      privacyFooter: 'உங்களுக்கு மட்டுமே தெரியும் · ரகசிய எண்',
    },
    community: {
      heading: 'பதக்கங்கள் & தொடர் நாட்கள்',
      weeklyMission: 'வார இலக்கு',
      thisWeekLabel: 'இந்த வாரம்',
      careBadges: 'பெற்ற பதக்கங்கள்',
      volunteerPassport: 'மதிப்பிடப்பட்ட தன்னார்வ நேரம்',
      verifiedHours: 'மணி',
      downloadLetter: 'சுருக்கம் பார்',
      donorStatement: 'சமையலறை சுருக்கம்',
    },
  },
};

export const UI_COPY: Record<Language, UiCopyPack> = {
  en: {
    wholeNumberRange: 'Enter a whole number from {min} to {max}.',
    header: {
      home: "Home",
      homeLinkLabel: "Plate Relay home — return to role selection",
      primaryNavigation: "Primary navigation",
      pointsAndStreakRewards: "Points and streak rewards",
      about: "About",
      leaderboard: "Leaderboard",
      impact: "Impact",
      tagline: "Share · Care · Nourish",
      chooseLanguage: "Choose language",
      skipToMain: "Skip to main content",
      rolesLabel: "Roles",
      far: "Far",
      outOfArea: "out of area",
      preparing: "Preparing",
      hubCheckIn: "Hub check-in",
      waitingOutsider: "Waiting outsider",
      pendingHub: "Pending Hub",
      waitingVolunteer: "Waiting volunteer",
      noVolunteersNote: "No volunteers are available right now. The delivery request remains open.",
      onTheWay: "On the way",
      atHub: "At Hub",
      readyForPickup: "Ready for pickup",
      allPickedUp: "All picked up",
      hubPickup: "Hub pickup",
      notSafe: "Not safe",
      backToRoles: 'Back to role selection',
      demo: 'Demo',
      exitDemo: 'Exit Demo',
      settings: 'Settings',
      roleBtn: 'Change role',
      locating: 'Locating…',
      changeLocation: 'Change area',
      pts: 'pts',
      dayShort: 'd',
      demoScenariosLabel: 'DEMO SCENARIOS:',
      returnToReal: 'Return to real app',
      scenarios: {
        normal: '1. Normal flow',
        unsafe_listing: '2. Unsafe blocked',
        no_volunteer: '3. No helper',
        hub_reject: '4. Hub rejects',
        poor_connectivity: '5. Offline / SMS',
      },
    },
    roles: {
      whoAreYou: 'Who are you today',
      pickYourRolePrefix: 'Hi',
      inAreaPrefix: 'in',
     
      
      
      guestSubtitle: 'Guest ID · Save anytime',
      personalSubtitle: 'Saved account',
      signUpInBtn: 'Sign up / Sign in',
      myProfileBtn: 'My profile',
      yourRoleTag: 'Your role',
      newAlertSuffix: 'new',
      utilityPrompt: 'Check scores, collect streak gifts, or adjust display:',
      leaderboardBtn: 'Leaderboard',
      badgesBtn: 'Badges & Streaks',
      tryDemoBtn: 'Try Demo',
      displayBtn: 'Display',
      hints: {
        donor: 'Share food & track helper',
        volunteer: 'Short trips with Maps',
        hub: 'Check in & supply plates',
        neighbour: 'Reserve & pick up meal',
      },
      names: {
        donor: 'Food Sharer',
        volunteer: 'Delivery Helper',
        hub: 'Hub Helper',
        neighbour: 'Meal Collector',
      },
    },
    home: {
      "eyebrow": "A Zero Food Waste Community",
      "headlineLine1": "Good Food Deserves",
      "headlineLine2Prefix": "a Second",
      "headlineAccent": "Chance",
      "description": "Share surplus food, help those in need, and build a hunger-free community together.",
      "getStarted": "Get Started",
      "watchHowItWorks": "Watch How It Works",
      "together": "Together",
      "forKinder": "for a kinder",
      "community": "community",
      "chooseRole": "Choose your role",
      "cards": {
        "donor": {
          "title": "Share Food",
          "subtitle": "Donate your surplus food",
          "imageAlt": "A hand offering a neatly packed meal box"
        },
        "volunteer": {
          "title": "Deliver Food",
          "subtitle": "Be a volunteer",
          "imageAlt": "A volunteer delivering food on a scooter"
        },
        "hub": {
          "title": "Help at a Hub",
          "subtitle": "Verify & distribute",
          "imageAlt": "A community food distribution hub"
        },
        "neighbour": {
          "title": "Find a Meal",
          "subtitle": "Get food near you",
          "imageAlt": "A bowl of freshly prepared vegetable curry"
        }
      },
      "mealsShared": "Meals Shared",
      "peopleHelped": "People Helped",
      "volunteerHours": "Volunteer Hours",
      "smallGestures": "Small gestures.",
      "bigImpact": "Big impact.",
      "viewImpact": "View Community Impact"
    },
    donorExtra: {
      stepsSubhead: '3 easy steps: 1. Take a photo · 2. Check details · 3. Share!',
      shareAnotherBtn: '+ Share another meal',
      trackingHeading: 'Food shared · Live tracking',
      pendingHeading: 'Food shared · Waiting for acceptance',
      trackingSubhead: 'Hub & helper accepted — follow delivery live below.',
      pendingSubhead: 'Alerts sent! Live map opens once Hub and helper accept.',
      sharedPrefix: 'Shared',
      mealsWord: 'meals',
      fromPrefix: 'From',
      nextVolunteerBtn: 'Next: Open Deliver view →',
      deliveredPrefix: 'was delivered to',
      deliveredSuffix: '! Ready for your next share.',
      step1Title: 'Take or pick a food photo',
      aiRequiredBadge: 'AI check required',
      takePhotoBtn: 'Take or upload food photo',
      orPickSample: 'Or tap a quick example photo:',
      checkingPhoto: 'Checking food photo with AI…',
      photoHint: 'Take a clear photo of the whole batch.',
      aiResultOk: 'No obvious visual issue detected — not a safety clearance',
      aiResultNeedsCheck: 'Needs an in-person food-safety review before sharing',
      aiResultBlocked: 'Visual warning: do not share without an in-person review',
      aiSafetyDisclaimer: 'A photo cannot establish food safety. Verify preparation time, storage temperature and handling, and have the Hub Steward inspect the food.',
      step2Title: 'Check food details',
      dishTitleLabel: 'What food is it?',
      dishPlaceholder: 'e.g. Chicken fried rice',
      howManyMeals: 'How many meals?',
      timeLabel: {
        unselected: 'Select a food type first.',
        cooked: 'How long ago was it cooked?',
        bakery: 'How long ago was it baked?',
        packaged: 'How long ago was it packed?',
        produce: 'How long ago was it set aside?',
      },
      minutesAgo: 'minutes ago',
      elapsedError: 'Enter whole minutes. Use 0 for just now.',
      foodLabels: 'Food labels',
      moreDetailsBtn: 'More food details and storage',
      lessDetailsBtn: 'Hide extra options',
      kitchenLabel: 'Your name or kitchen',
      areaHubLabel: 'Drop-off Hub',
      submitShareBtn: 'Share food now',
      blockedReasonNote: 'Check safety boxes or wait for photo check first.',
      categories: {
        unselected: 'Select food type',
        cooked: 'Cooked meal',
        bakery: 'Bread & buns',
        packaged: 'Packed / Dry',
        produce: 'Fresh fruit / veg',
      },
      dietary: {
        Veg: 'Veg',
        'Non-Veg': 'Non-Veg',
        Halal: 'Halal',
        'No Beef': 'No Beef',
        'No Pork': 'No Pork',
        'Dairy-Free': 'Dairy-Free',
      },
      oneHour: '1 hour',
    },
    volunteerExtra: {
      title: 'Deliver food nearby',
      subtitle: 'Trips up to 45 minutes can be registered; only trips of 20 minutes or less qualify for matching.',
      emptyTitle: 'No food needs delivery right now',
      emptyBody: 'When someone shares extra food nearby, a ride alert will appear right here.',
      shareInsteadBtn: 'Share food instead',
      tryDemoBtn: 'Try Demo',
      joinHelperBtn: 'Join as helper',
      yourNameLabel: 'Your name',
      yourNamePlaceholder: 'e.g. Dilshan',
      travelByLabel: 'How you travel',
      etaLabel: 'Trip time in minutes',
      etaHint: 'Only trips of 20 minutes or less qualify for matching.',
      saveHelperBtn: 'Add helper',
      outsideAreaTitle: 'Ride alert is outside your nearby area',
      switchLocationBtn: 'Switch neighbourhood',
      newRideAlert: 'New pickup alert nearby!',
      rideAlertTitle: 'Ready for pickup & Hub drop-off',
      gotItBtn: 'Got it',
      waitingForHubNote: 'Hub is checking how many meals they need first…',
      acceptRideBtn: 'Accept delivery',
      declineRideBtn: 'Not now',
      stepPickupTitle: 'Verify these 3 checks at pickup:',
      arrivedPickupBtn: 'I arrived at pickup point',
      startDropoffBtn: 'Start drive to Hub',
      confirmDropoffBtn: 'Confirm handed to Hub',
      outsiderAlertTitle: 'Home delivery request!',
      outsiderCardTitle: 'Optional Home Delivery · Hub → Collector',
      acceptHomeBtn: 'Accept home delivery',
      markHomeDeliveredBtn: 'Delivered to collector',
      extrasToggle: 'More details · Helpers & expected meals',
      noForecasts: 'No scheduled pickups yet.',
      canHelpBtn: 'I can help',
      canHelpActive: 'I can help ✓',
      readyLabel: 'Ready',
    },
    hubExtra: {
      title: 'Hub helper desk',
      subtitle: 'Step 1: Check arriving food · Step 2: Supply meals directly',
      emptyTitle: 'No food arriving at the Hub yet',
      emptyBody: 'When food is shared and brought here, you can approve it and supply meals directly.',
      shareFoodBtn: 'Share food',
      tryDemoBtn: 'Try Demo',
      printListBtn: 'Print paper list',
      backupSheetTitle: 'Paper Backup Sheet',
      printBtn: 'Print',
      approveFirstNote: 'Approve arriving food first to start supplying meals.',
      outsideAreaTitle: 'This food share is outside your Hub area',
      switchLocationBtn: 'Switch Hub location',
      blockedNotice: 'No food coming — this share did not pass safety checks.',
      reserveHeading: 'Check in meals needed for Hub first',
      reserveDoneHeading: 'Hub meals reserved',
      reserveHint: 'Enter how many meals the hub needs. Enter 0 to offer them all to neighbours.',
      mealsForHubLabel: 'Meals needed for Hub',
      forOutsidersLabel: 'Open for neighbours',
      confirmHubAllocationBtn: 'Confirm Hub meals',
      arrivalCheckTitle: 'Check food on arrival',
      mealsReceivedLabel: 'Meals received',
      reservationShortage: 'The hub received {received} of {reserved} reserved meals. Approval adjusts reservations in booking order.',
      approveAdjusted: 'Approve and adjust reservations',
      confirmArrivalBtn: 'Approve arrival',
      readyPrefix: 'Food accepted ·',
      rejectedPrefix: 'Food rejected:',
      defaultRejectReason: 'No rejection reason provided.',
      rejectBtn: 'Reject',
      pickRejectReason: 'Pick reason why food was rejected:',
      handOutHeading: 'Step 2 · Supply meals',
      handOutBtn: 'Hand out',
      handedOutOf: 'handed out',
      goToCollectorBtn: 'Open Collect Meal view',
      viewBadgesBtn: 'View Badges',
      rejectionReasons: [
        'Box or bag was open or leaking',
        'Food smelled bad or felt unsafe',
        'Past Safe-Until Clock time',
        'Wrong or unsafe item inside',
      ],
    },
    neighbourExtra: {
      chooseMeal: 'Choose a meal',
      changeArea: 'Change area',
      checkingAvailability: 'The hub is checking availability',
      checkingAvailabilityBody: 'Meals you can reserve will appear here.',
      waitingForPickup: 'Pickup isn’t ready yet',
      reservedTitle: 'Your meal is reserved',
      waitingForPickupBody: 'Wait for this screen to show “Ready for pickup” before you leave.',
      atHubForChecks: 'The food is at the hub for safety checks.',
      onTheWayToHub: 'A volunteer is bringing the food to the hub.',
      reservationAdjusted: 'Fewer meals arrived than expected. Your reservation changed from {requested} to {approved} meals.',
      readyForPickup: 'Ready for pickup',
      getDirections: 'Get directions',
      previewMap: 'Preview the pickup route',
      useLocation: 'Use my location',
      viewTracking: 'Track the meal',
      pickupConnected: 'The hub knows you’re on your way.',
      allPickedUp: 'All meals have been collected',
      beforeTime: 'Pick up by',
      title: 'Pick up a meal',
      subtitle: 'Pick up directly at the Hub — no code or ID needed',
      emptyTitle: 'No meal ready near you right now',
      emptyBody: 'When someone shares food nearby, open meals will appear here.',
      shareFoodBtn: 'Share food',
      tryDemoBtn: 'Try Demo',
      foodPrefsBtn: 'Food preferences',
      onlyShowWith: 'Only show meals with:',
      reviewTitle: 'Review meal details to claim',
      mealsLeft: 'left',
      minLeft: 'min left',
      fromLabel: 'From',
      pickupAt: 'Pick up at',
      takeAllBtn: 'Claim all available',
      takeSmallBtn: 'Claim fewer meals',
      howManyMeals: 'How many meals?',
      reserveBtn: 'Reserve meals',
      claimMealsBtn: 'Reserve 1 meal',
      reserveMultiple: 'Reserve {count} meals',
      secretCodeTitle: 'Reserved meal pass',
      showCodeSub: 'Ask at the pickup desk. You don’t need an ID.',
      mapRouteToHub: 'Google Maps route to Hub',
      openGoogleMaps: 'Open Google Maps',
      needDeliveryBtn: 'Cannot travel? Ask for home delivery',
      areaNotePlaceholder: 'Street / landmark note (e.g. Near clock tower)',
      sendDeliveryReqBtn: 'Send delivery request to helpers',
      onMyWayBtn: "I'm at the Hub now",
      passItOnBtn: 'Give up reservation',
      arrivedNote: 'Helper notified! Hand your code at the Hub desk.',
      collectedTitle: 'Meal collected!',
      collectedBody: 'Hope you enjoy your meal. You can pick up more when shared nearby.',
    },
    communityExtra: {
      subtitleInArea: 'Community rewards and activity in',
      pts: 'pts',
      streak: 'streak',
      lv: 'LV',
      ptsToReach: 'pts to reach',
      topRank: 'Top rank reached',
      badgesLabel: 'badges',
      todayLabel: 'Today',
      streakOf7: 'Streak:',
      nextGiftPrefix: 'Next gift:',
      allGiftsUnlocked: 'All 7-day gifts unlocked',
      tabBadges: 'Badges',
      tabStreaks: 'Streaks & Gifts',
      tabActivity: 'Activity & Logs',
      filterAll: 'All',
      filterUnlocked: 'Unlocked',
      noBadgesYet: 'No badges unlocked yet — share, deliver, check in, or collect a meal to earn one!',
      completeLessonBtn: 'Complete safety lesson',
      unlockedLabel: 'Unlocked',
      daysNeededSuffix: 'more days needed',
      rankMilestones: 'Rank Milestones',
      hubsServed: 'hubs served',
      closeBtn: 'Close',
      printBtn: 'Print',
      viewBtn: 'View',
      verifiedHoursTitle: 'Estimated Volunteer Hours · Not Verified',
      noConfirmedBatches: 'No confirmed batches yet in this session.',
      handoverBatchLabel: 'Donation batch',
      handoverAllRoles: 'All roles',
      handoverSystemRole: 'System',
      handoverLogTitle: 'Handover log',
      timestampedTag: 'Time-stamped',
      noHandoverEvents: 'No handover events recorded yet.',
      sharesWord: 'shares',
      platesWord: 'plates across',
    },
    leaderboardExtra: {
      liveStandings: 'LIVE STANDINGS',
      heading: 'Points Leaderboard',
      subtitle: 'Earn points for safe food shares, deliveries, Hub checks, and daily streaks.',
      badgesBtn: 'Badges & Streaks',
      rankLabel: 'Rank',
      scoreLabel: 'Score',
      streakLabel: 'Streak',
      earnPtsBtn: 'Earn +10 pts',
      leadingMsg: 'You are #1 on the community board right now!',
      passAheadPrefix: 'more pts to pass',
      moveUpMsg: 'Complete a food share or delivery to move up.',
      allHelpersHeading: 'All Community Helpers',
      allTab: 'All',
      guestsTab: 'Guests',
      membersTab: 'Members',
      emptyFilter: 'No helpers match this filter yet.',
      youTag: 'You',
      guestTag: 'Guest',
      badgesWord: 'badges',
      ptsWord: 'pts',
    },
    widgets: {
      safeClock: 'Safe Time',
      expiredDoNotShare: 'Time expired — do not share',
      minutesLeft: 'm left',
      timeLeft: '{time} left',
      expiredLabel: 'Expired',
      trackerPending: 'Live Tracker Waiting',
      startsAfterAccept: 'Starts after Hub & helper accept',
      liveToPickup: 'Live · Going to pickup point',
      atPickupAi: 'At pickup · Checking food with AI',
      liveToHub: 'Live · Bringing food to Hub',
      reachedHub: 'Food arrived at the Hub!',
      waitingVolunteer: 'Helper found · Waiting to start',
      openMaps: 'Open Google Maps',
      step1DrivePickup: '1. Go to Pickup',
      step2AiCheck: '2. AI Check',
      step3DriveDropoff: '3. Go to Hub',
      verifiedBadge: 'Verified ✓',
      rescanBadge: 'Check again',
      takeVerifyPhoto: 'Take pickup photo for AI check',
      checkingAi: 'Checking food quality with AI…',
      badgeUnlockedLabel: 'Badge unlocked:',
      streakGiftLabel: 'Streak Gift:',
    },
    modals: {
      close: 'Close',
      save: 'Save',
      done: 'Done',
      settingsTitle: 'Display & Language',
      settingsSub: 'Make text easier to read or choose your language',
      languageLabel: 'Language',
      themeLabel: 'Theme',
      themeAuto: 'Auto',
      themeLight: 'Light',
      themeDark: 'Dark',
      biggerText: 'Bigger text',
      highContrast: 'High contrast colours',
      lowDataMode: 'Low data mode (save data)',
      locationTitle: 'Your neighbourhood',
      locationDesc: 'Used only to match nearby kitchens and helpers. Never shared publicly.',
      detectingLoc: 'Finding your area…',
      useCurrentLoc: 'Use my current location',
      orTypeArea: 'Or type your area or street',
      areaPlaceholder: 'Area or street name',
      setBtn: 'Set',
      quickSelect: 'Quick select',
      authGuestTitle: 'My Account',
      authTabGuest: 'Guest',
      authTabSignup: 'Create account',
      authTabSignin: 'Sign in',
      guestDisplayName: 'Guest display name',
      fullName: 'Full name',
      contactLabel: 'Email or phone number',
      passwordLabel: 'Password',
      usualRoleLabel: 'Usual role',
      vehicleLabel: 'How you travel',
      kitchenOrgLabel: 'Kitchen or group name (optional)',
      saveGuestBtn: 'Save my guest profile',
      createAccountBtn: 'Create account',
      signInBtn: 'Sign in',
      signOutBtn: 'Sign out to guest',
      newGuestBtn: '+ New Guest ID',
    },
    badges: {
      'first-donation': {
        name: 'First Meal Shared',
        description: 'Shared your first safe batch of extra food.',
      },
      'first-delivery': {
        name: 'First Delivery Hero',
        description: 'Picked up food and delivered it safely to a Hub.',
      },
      'first-hub-check': {
        name: 'First Hub Check-in',
        description: 'Checked arriving meals and managed reservations.',
      },
      'first-receive': {
        name: 'First Meal Claimed',
        description: 'Reserved and collected a meal at the Hub.',
      },
      'streak-day-1': {
        name: 'Day 1 Starter',
        description: 'Started your active daily kindness streak.',
      },
      'streak-2': {
        name: '2-Day Flame',
        description: 'Helped 2 days in a row — unlocked Coffee Treat!',
      },
      'streak-3': {
        name: '3-Day Streak Gift',
        description: 'Helped 3 days in a row — unlocked Meal Voucher!',
      },
      'streak-7': {
        name: 'Weekly Legend',
        description: '7 straight days helping neighbours!',
      },
      'cold-chain': {
        name: 'Food Safety Guardian',
        description: 'Delivered food well inside its safe temperature window.',
      },
      'food-handling': {
        name: 'Safe Handling Star',
        description: 'Completed the quick food safety hygiene check.',
      },
    },
    streakGifts: {
      1: { title: 'Day 1 Kickoff', giftName: 'Starter Badge & +5 pts' },
      2: { title: '2-Day Flame', giftName: 'Partner Tea / Coffee Treat' },
      3: { title: '3-Day Streak', giftName: 'Free Community Meal Pass' },
      7: { title: '7-Day Champion', giftName: 'Gold Gift Hamper & Pin' },
    },
    tierTitles: {
      'Helper Seed': 'Helper Seed',
      'Kind Neighbour': 'Kind Neighbour',
      'Relay Runner': 'Relay Runner',
      'Hub Champion': 'Hub Champion',
      'Area Legend': 'Area Legend',
    },
  },
  si: {
    wholeNumberRange: '{min} සිට {max} දක්වා පූර්ණ සංඛ්‍යාවක් ඇතුළත් කරන්න.',
    header: {
      home: "මුල් පිටුව",
      homeLinkLabel: "Plate Relay මුල් පිටුව — භූමිකා තේරීමට ආපසු යන්න",
      primaryNavigation: "ප්‍රධාන සංචාලනය",
      pointsAndStreakRewards: "ලකුණු සහ අඛණ්ඩ දින ත්‍යාග",
      about: "අප ගැන",
      leaderboard: "ලකුණු පුවරුව",
      impact: "බලපෑම",
      tagline: "බෙදාගන්න · සලකන්න · පෝෂණය කරන්න",
      chooseLanguage: "භාෂාව තෝරන්න",
      skipToMain: "ප්‍රධාන අන්තර්ගතයට යන්න",
      rolesLabel: "භූමිකා",
      far: "දුරයි",
      outOfArea: "ප්‍රදේශයෙන් පිටත",
      preparing: "සූදානම් කරමින්",
      hubCheckIn: "මධ්‍යස්ථාන පරීක්ෂාව",
      waitingOutsider: "අනෙක් අය බලා සිටී",
      pendingHub: "මධ්‍යස්ථානයේ අනුමැතිය බලාපොරොත්තුවෙන්",
      waitingVolunteer: "ස්වේච්ඡා සේවකයා බලාපොරොත්තුවෙන්",
      noVolunteersNote: "දැනට ස්වේච්ඡා සේවකයන් නොමැත. බෙදාහැරීමේ ඉල්ලීම තවමත් විවෘතයි.",
      onTheWay: "ගමන් කරමින්",
      atHub: "මධ්‍යස්ථානයේ",
      readyForPickup: "ලබාගැනීමට සූදානම්",
      allPickedUp: "සියල්ල ලබාගෙන ඇත",
      hubPickup: "මධ්‍යස්ථානයෙන් ලබාගන්න",
      notSafe: "ආරක්ෂිත නොවේ",
      backToRoles: 'භූමිකා තේරීමට ආපසු යන්න',
      demo: 'නිදර්ශනය',
      exitDemo: 'නිදර්ශනය වසන්න',
      settings: 'සැකසුම්',
      roleBtn: 'භූමිකාව මාරු කරන්න',
      locating: 'සොයමින්…',
      changeLocation: 'ප්‍රදේශය වෙනස් කරන්න',
      pts: 'ලකුණු',
      dayShort: 'දි',
      demoScenariosLabel: 'නිදර්ශන අවස්ථා:',
      returnToReal: 'සැබෑ යෙදුමට ආපසු යන්න',
      scenarios: {
        normal: '1. සාමාන්‍ය ක්‍රියාවලිය',
        unsafe_listing: '2. ආරක්ෂිත නොවන ආහාර',
        no_volunteer: '3. උදව්කරුවෙකු නැත',
        hub_reject: '4. මධ්‍යස්ථානය ප්‍රතික්ෂේප කළා',
        poor_connectivity: '5. SMS / නොබැඳි ක්‍රමය',
      },
    },
    roles: {
      whoAreYou: 'අද ඔබ කවුද',
      pickYourRolePrefix: 'ආයුබෝවන්',
      inAreaPrefix: '·',
     
     
     
      guestSubtitle: 'ආගන්තුක ගිණුම · ඕනෑම වේලාවක සුරකින්න',
      personalSubtitle: 'ඔබේ පෞද්ගලික ගිණුම',
      signUpInBtn: 'ලියාපදිංචි වන්න / ඇතුළු වන්න',
      myProfileBtn: 'මගේ ගිණුම',
      yourRoleTag: 'ඔබේ භූමිකාව',
      newAlertSuffix: 'අලුත්',
      utilityPrompt: 'ලකුණු පුවරුව බලන්න, තෑගි දිනාගන්න, හෝ තිර සැකසුම් වෙනස් කරන්න:',
      leaderboardBtn: 'ලකුණු පුවරුව',
      badgesBtn: 'පදක්කම් සහ තෑගි',
      tryDemoBtn: 'නිදර්ශනය බලන්න',
      displayBtn: 'තිරය',
      hints: {
        donor: 'ආහාර දී ගමන බලන්න',
        volunteer: 'සිතියම සමඟ කෙටි ගමන්',
        hub: 'ආහාර පරීක්ෂා කර බෙදන්න',
        neighbour: 'වේල වෙන් කර ලබාගන්න',
      },
      names: {
        donor: 'ආහාර දායක',
        volunteer: 'බෙදාහැරීමේ සහායක',
        hub: 'මධ්‍යස්ථාන සහායක',
        neighbour: 'ආහාර ලබන්නා',
      },
    },
    home: {
      "eyebrow": "ආහාර නාස්තියෙන් තොර ප්‍රජාවක්",
      "headlineLine1": "හොඳ ආහාරයට හිමිවිය යුතුයි",
      "headlineLine2Prefix": "තවත්",
      "headlineAccent": "අවස්ථාවක්",
      "description": "අතිරික්ත ආහාර බෙදාගනිමින්, අවශ්‍යතා ඇති අයට උදව් කරමින්, කුසගින්නෙන් තොර ප්‍රජාවක් ගොඩනගමු.",
      "getStarted": "ආරම්භ කරන්න",
      "watchHowItWorks": "ක්‍රියා කරන ආකාරය බලන්න",
      "together": "එක්ව",
      "forKinder": "කරුණාවන්ත",
      "community": "ප්‍රජාවක්",
      "chooseRole": "ඔබේ භූමිකාව තෝරන්න",
      "cards": {
        "donor": {
          "title": "ආහාර බෙදාගන්න",
          "subtitle": "අතිරික්ත ආහාර පරිත්‍යාග කරන්න",
          "imageAlt": "පිළිවෙළට ඇසුරුම් කළ ආහාර පෙට්ටියක් පිරිනමන අතක්"
        },
        "volunteer": {
          "title": "ආහාර බෙදාහරින්න",
          "subtitle": "ස්වේච්ඡා සේවකයෙකු වන්න",
          "imageAlt": "ස්කූටරයකින් ආහාර බෙදාහරින ස්වේච්ඡා සේවකයෙක්"
        },
        "hub": {
          "title": "මධ්‍යස්ථානයට උදව් කරන්න",
          "subtitle": "පරීක්ෂා කර බෙදාහරින්න",
          "imageAlt": "ප්‍රජා ආහාර බෙදාහැරීමේ මධ්‍යස්ථානයක්"
        },
        "neighbour": {
          "title": "ආහාරයක් සොයන්න",
          "subtitle": "ඔබ අසලින් ආහාර ලබාගන්න",
          "imageAlt": "නැවුම් එළවළු ව්‍යංජනයක් සහිත බඳුනක්"
        }
      },
      "mealsShared": "බෙදාදුන් ආහාර",
      "peopleHelped": "උදව් ලැබූ පුද්ගලයින්",
      "volunteerHours": "ස්වේච්ඡා පැය",
      "smallGestures": "කුඩා ක්‍රියාවන්.",
      "bigImpact": "විශාල බලපෑමක්.",
      "viewImpact": "ප්‍රජා බලපෑම බලන්න"
    },
    donorExtra: {
      stepsSubhead: 'පහසු පියවර 3ක්: 1. ඡායාරූපයක් ගන්න · 2. විස්තර බලන්න · 3. බෙදන්න!',
      shareAnotherBtn: '+ තවත් ආහාරයක් බෙදන්න',
      trackingHeading: 'ආහාර බෙදා හැරියා · සජීවීව බලන්න',
      pendingHeading: 'ආහාර පළ කළා · පිළිගැනීම බලාපොරොත්තුවෙන්',
      trackingSubhead: 'මධ්‍යස්ථානය සහ සහායකයා භාරගත්තා — සජීවීව පහතින් බලන්න.',
      pendingSubhead: 'දැනුම්දීම් යැව්වා! දෙපාර්ශවය පිළිගත් පසු සිතියම ආරම්භ වේ.',
      sharedPrefix: 'බෙදාගත් ආහාර',
      mealsWord: 'වේල්',
      fromPrefix: 'ලබාදුන්නේ',
      nextVolunteerBtn: 'ඊළඟ: ගෙන යන අයගේ පිටුව බලන්න →',
      deliveredPrefix: 'ආහාර',
      deliveredSuffix: 'වෙත සාර්ථකව භාර දුන්නා! තවත් ආහාරයක් බෙදීමට සූදානම්.',
      step1Title: 'ආහාර ඡායාරූපයක් ගන්න හෝ තෝරන්න',
      aiRequiredBadge: 'AI පරීක්ෂාව අවශ්‍යයි',
      takePhotoBtn: 'ආහාර ඡායාරූපය ගන්න / උඩුගත කරන්න',
      orPickSample: 'නැතිනම් උදාහරණ ඡායාරූපයක් තෝරන්න:',
      checkingPhoto: 'AI මගින් ආහාර ඡායාරූපය පරීක්ෂා කරමින්…',
      photoHint: 'සියලුම ආහාර පෙනෙන සේ පැහැදිලි ඡායාරූපයක් ගන්න.',
      aiResultOk: 'ඡායාරූපයේ පැහැදිලි දෘශ්‍ය ගැටලුවක් නොපෙනේ — මෙය ආරක්ෂිත බව තහවුරු කිරීමක් නොවේ',
      aiResultNeedsCheck: 'බෙදාගැනීමට පෙර ආහාරය සජීවීව පරීක්ෂා කළ යුතුය',
      aiResultBlocked: 'දෘශ්‍ය අනතුරු ඇඟවීමක්: සජීවී පරීක්ෂාවකින් තොරව බෙදා නොගන්න',
      aiSafetyDisclaimer: 'ඡායාරූපයකින් ආහාරයේ ආරක්ෂාව තහවුරු කළ නොහැක. සකස් කළ වේලාව, ගබඩා උෂ්ණත්වය සහ හැසිරවීම පරීක්ෂා කර මධ්‍යස්ථාන භාරකරු ලවා ආහාරය පරීක්ෂා කරවන්න.',
      step2Title: 'ආහාර විස්තර පරීක්ෂා කරන්න',
      dishTitleLabel: 'ආහාරයේ නම කුමක්ද?',
      dishPlaceholder: 'උදා: චිකන් ෆ්‍රයිඩ් රයිස්',
      howManyMeals: 'ආහාර වේල් කීයක්ද?',
      timeLabel: {
        unselected: 'පළමුව ආහාර වර්ගය තෝරන්න.',
        cooked: 'පිස අවසන් කර මිනිත්තු කීයක් ගත වීද?',
        bakery: 'බේක් කර මිනිත්තු කීයක් ගත වීද?',
        packaged: 'ඇසුරුම් කර මිනිත්තු කීයක් ගත වීද?',
        produce: 'වෙන් කර තබා මිනිත්තු කීයක් ගත වීද?',
      },
      minutesAgo: 'මිනිත්තු',
      elapsedError: 'ගත වූ මිනිත්තු ගණන පූර්ණ සංඛ්‍යාවකින් ඇතුළත් කරන්න. දැන් නම් 0 යොදන්න.',
      foodLabels: 'ආහාර ලේබල',
      moreDetailsBtn: 'ආහාර හා ගබඩා කිරීම පිළිබඳ වැඩි විස්තර',
      lessDetailsBtn: 'වැඩි විස්තර සඟවන්න',
      kitchenLabel: 'ඔබේ නම හෝ ස්ථානය',
      areaHubLabel: 'භාරදෙන මධ්‍යස්ථානය',
      submitShareBtn: 'දැන් ආහාර බෙදාගන්න',
      blockedReasonNote: 'පළමුව ඡායාරූප පරීක්ෂාව සහ ආරක්ෂිත කොටු සම්පූර්ණ කරන්න.',
      categories: {
        unselected: 'ආහාර වර්ගය තෝරන්න',
        cooked: 'පිසූ ආහාර',
        bakery: 'පාන් සහ බනිස්',
        packaged: 'ඇසුරුම් කළ ආහාර',
        produce: 'අලුත් පළතුරු / එළවළු',
      },
      dietary: {
        Veg: 'නිර්මාංශ',
        'Non-Veg': 'මාංශ සහිත',
        Halal: 'හලාල්',
        'No Beef': 'ගව මස් නැත',
        'No Pork': 'ඌරු මස් නැත',
        'Dairy-Free': 'කිරි නැත',
      },
      oneHour: 'පැය 1',
    },
    volunteerExtra: {
      title: 'අසල ආහාර ගෙන යන්න',
      subtitle: 'මිනිත්තු 45 දක්වා ගමන් ලියාපදිංචි කළ හැකියි; ගැළපීම සඳහා මිනිත්තු 20ක් හෝ ඊට අඩු ගමන් පමණක් සුදුසුයි.',
      emptyTitle: 'දැන් ගෙන යාමට ආහාර නැත',
      emptyBody: 'කෙනෙකු ආහාර බෙදාගත් විගස ඔබට පණිවිඩයක් මෙතැන පෙනෙනු ඇත.',
      shareInsteadBtn: 'ඒ වෙනුවට ආහාර දෙන්න',
      tryDemoBtn: 'නිදර්ශනය බලන්න',
      joinHelperBtn: 'සහායකයෙකු ලෙස එක්වන්න',
      yourNameLabel: 'ඔබේ නම',
      yourNamePlaceholder: 'උදා: දිල්ෂාන්',
      travelByLabel: 'ගමන් කරන වාහනය',
      etaLabel: 'ගමන් කාලය (මිනිත්තු)',
      etaHint: 'ගැළපීම සඳහා සලකා බලන්නේ මිනිත්තු 20ක් හෝ ඊට අඩු ගමන් පමණි.',
      saveHelperBtn: 'එක් කරන්න',
      outsideAreaTitle: 'මෙම ගමන ඔබේ අසල ප්‍රදේශයෙන් පිටතයි',
      switchLocationBtn: 'ප්‍රදේශය මාරු කරන්න',
      newRideAlert: 'අසල අලුත් ගමන් ඇරයුමක්!',
      rideAlertTitle: 'ආහාර ගෙන මධ්‍යස්ථානයට යාමට සූදානම්',
      gotItBtn: 'තේරුණා',
      waitingForHubNote: 'මධ්‍යස්ථානය ඔවුන්ට අවශ්‍ය ප්‍රමාණය තහවුරු කරන තුරු රැඳී සිටින්න…',
      acceptRideBtn: 'ගමන භාරගන්න',
      declineRideBtn: 'දැන් බැහැ',
      stepPickupTitle: 'ලබා ගැනීමේදී මේ 3 පරීක්ෂා කරන්න:',
      arrivedPickupBtn: 'මම ආහාර ගන්නා තැනට ආවා',
      startDropoffBtn: 'මධ්‍යස්ථානයට යාම අරඹන්න',
      confirmDropoffBtn: 'මධ්‍යස්ථානයට භාර දුන්නා',
      outsiderAlertTitle: 'නිවසටම ගෙන යාමේ ඉල්ලීමක්!',
      outsiderCardTitle: 'නිවසට බෙදාහැරීම · මධ්‍යස්ථානය → ලබන්නා',
      acceptHomeBtn: 'නිවසට ගෙන යාම භාරගන්න',
      markHomeDeliveredBtn: 'ලබන්නාට භාර දුන්නා',
      extrasToggle: 'තව විස්තර · සහායකයන් සහ ඉදිරි ආහාර',
      noForecasts: 'තවම කාලසටහන්ගත ආහාර නැත.',
      canHelpBtn: 'මට උදව් කළ හැකියි',
      canHelpActive: 'මට උදව් කළ හැකියි ✓',
      readyLabel: 'සූදානම්',
    },
    hubExtra: {
      title: 'මධ්‍යස්ථාන කවුළුව',
      subtitle: 'පියවර 1: එන ආහාර බලන්න · පියවර 2: කෙලින්ම බෙදා දෙන්න',
      emptyTitle: 'තවම මධ්‍යස්ථානයට ආහාර එන්නේ නැත',
      emptyBody: 'ආහාර ගෙන ආ විට මෙතැනින් පරීක්ෂා කර කෙලින්ම බෙදා දීමට හැක.',
      shareFoodBtn: 'ආහාර බෙදන්න',
      tryDemoBtn: 'නිදර්ශනය බලන්න',
      printListBtn: 'කඩදාසි ලැයිස්තුව මුද්‍රණය කරන්න',
      backupSheetTitle: 'කඩදාසි උපස්ථ පත්‍රය',
      printBtn: 'මුද්‍රණය',
      approveFirstNote: 'ආහාර බෙදා දීම ඇරඹීමට පළමුව ආහාර අනුමත කරන්න.',
      outsideAreaTitle: 'මෙම ආහාර බෙදීම ඔබේ මධ්‍යස්ථාන ප්‍රදේශයෙන් පිටතයි',
      switchLocationBtn: 'මධ්‍යස්ථානය වෙනස් කරන්න',
      blockedNotice: 'ආහාර නොපැමිණේ — ආරක්ෂිත පරීක්ෂාව අසමත් විය.',
      reserveHeading: 'පළමුව මධ්‍යස්ථානයට අවශ්‍ය වේල් ගණන වෙන් කරන්න',
      reserveDoneHeading: 'මධ්‍යස්ථාන කොටස් වෙන් කළා',
      reserveHint: 'මධ්‍යස්ථානයට අවශ්‍ය ගණන තෝරන්න. සියල්ල අසල්වැසියන්ට දීමට 0 ඇතුළත් කරන්න.',
      mealsForHubLabel: 'මධ්‍යස්ථානයට අවශ්‍ය වේල්',
      forOutsidersLabel: 'අසල්වැසියන්ට ඉතිරි වේල්',
      confirmHubAllocationBtn: 'වෙන් කිරීම තහවුරු කරන්න',
      arrivalCheckTitle: 'පැමිණි ආහාර පරීක්ෂා කරන්න',
      mealsReceivedLabel: 'ලැබුණු ආහාර ගණන',
      reservationShortage: 'වෙන් කළ ආහාර වේල් {reserved} සඳහා ලැබී ඇත්තේ {received} යි. අනුමත කළ විට වෙන් කිරීම් කළ පිළිවෙළට ඒවා සකස් කෙරේ.',
      approveAdjusted: 'අනුමත කර වෙන් කිරීම් සකස් කරන්න',
      confirmArrivalBtn: 'පැමිණීම අනුමත කරන්න',
      readyPrefix: 'ආහාර පිළිගත්තා ·',
      rejectedPrefix: 'ආහාර ප්‍රතික්ෂේප කළා:',
      defaultRejectReason: 'ප්‍රතික්ෂේප කිරීමට හේතුවක් සඳහන් කර නැත.',
      rejectBtn: 'ප්‍රතික්ෂේප කරන්න',
      pickRejectReason: 'ආපසු හැරවීමට හේතුව තෝරන්න:',
      handOutHeading: 'පියවර 2 · ආහාර බෙදා දෙන්න',
      handOutBtn: 'දෙන්න',
      handedOutOf: 'ලබා දුන්නා',
      goToCollectorBtn: 'ආහාර ගන්නා පිටුව බලන්න',
      viewBadgesBtn: 'පදක්කම් බලන්න',
      rejectionReasons: [
        'පෙට්ටිය හෝ බෑගය විවෘතව තිබුණා / කාන්දු වුණා',
        'ආහාරයේ නරක සුවඳක් හෝ අනාරක්ෂිත බවක් දැනුණා',
        'ආරක්ෂිත කාලසීමාව ඉකුත් වී ඇත',
        'වැරදි හෝ නුසුදුසු ආහාරයකි',
      ],
    },
    neighbourExtra: {
      chooseMeal: 'ආහාර වේලක් තෝරන්න',
      changeArea: 'ප්‍රදේශය වෙනස් කරන්න',
      checkingAvailability: 'මධ්‍යස්ථානය ලබාගත හැකි ආහාර පරීක්ෂා කරයි',
      checkingAvailabilityBody: 'වෙන් කරගත හැකි ආහාර වේල් මෙහි පෙන්වයි.',
      waitingForPickup: 'ආහාර ලබාගැනීමට තවම සූදානම් නැත',
      reservedTitle: 'ඔබේ ආහාර වේල වෙන් කර ඇත',
      waitingForPickupBody: 'පිටත් වීමට පෙර “ලබාගැනීමට සූදානම්” යනුවෙන් මෙහි පෙන්වන තුරු රැඳී සිටින්න.',
      atHubForChecks: 'ආරක්ෂාව පරීක්ෂා කිරීමට ආහාර මධ්‍යස්ථානයේ ඇත.',
      onTheWayToHub: 'ස්වේච්ඡා සේවකයෙක් ආහාර මධ්‍යස්ථානයට ගෙන එයි.',
      reservationAdjusted: 'බලාපොරොත්තු වූවාට වඩා අඩු ආහාර ප්‍රමාණයක් ලැබිණි. ඔබේ වෙන් කිරීම ආහාර වේල් {requested} සිට {approved} දක්වා වෙනස් විය.',
      readyForPickup: 'ලබාගැනීමට සූදානම්',
      getDirections: 'මාර්ගය බලන්න',
      previewMap: 'ලබාගැනීමේ මාර්ගය බලන්න',
      useLocation: 'මගේ ස්ථානය භාවිත කරන්න',
      viewTracking: 'ආහාරය තිබෙන තැන බලන්න',
      pickupConnected: 'ඔබ පැමිණෙන බව මධ්‍යස්ථානයට දැනුම් දී ඇත.',
      allPickedUp: 'සියලු ආහාර වේල් ලබාගෙන ඇත',
      beforeTime: 'මෙම වේලාවට පෙර ලබාගන්න',
      title: 'ආහාර වේලක් ගන්න',
      subtitle: 'මධ්‍යස්ථානයෙන් කෙලින්ම ලබාගන්න — කේත හෝ හැඳුනුම්පත් අවශ්‍ය නැත',
      emptyTitle: 'දැන් ඔබ අසල ආහාර සූදානම් නැත',
      emptyBody: 'අසල කෙනෙකු ආහාර බෙදාගත් විට ලබාගත හැකි වේල් මෙතැන පෙනේ.',
      shareFoodBtn: 'ආහාර බෙදන්න',
      tryDemoBtn: 'නිදර්ශනය බලන්න',
      foodPrefsBtn: 'ආහාර කැමැත්ත',
      onlyShowWith: 'පෙන්වන්න:',
      reviewTitle: 'ලබා ගැනීමට විස්තර පරීක්ෂා කරන්න',
      mealsLeft: 'ඉතිරි',
      minLeft: 'මිනි. ඉතිරි',
      fromLabel: 'දායකයා',
      pickupAt: 'ගන්නා තැන',
      takeAllBtn: 'සියල්ලම වෙන් කරන්න',
      takeSmallBtn: 'සුළු ප්‍රමාණයක් ගන්න',
      howManyMeals: 'වේල් කීයක්ද?',
      reserveBtn: 'ආහාර වෙන් කරන්න',
      claimMealsBtn: 'ආහාර වේලක් වෙන් කරන්න',
      reserveMultiple: 'ආහාර වේල් {count}ක් වෙන් කරන්න',
      secretCodeTitle: 'වෙන් කළ ආහාර පත්‍රය',
      showCodeSub: 'ආහාර ලබාදෙන කවුන්ටරයෙන් අසන්න. හැඳුනුම්පතක් අවශ්‍ය නැත.',
      mapRouteToHub: 'මධ්‍යස්ථානයට Google Maps මග',
      openGoogleMaps: 'Google Maps අරින්න',
      needDeliveryBtn: 'එන්න අපහසුද? නිවසට ගෙන්වා ගන්න',
      areaNotePlaceholder: 'පාර හෝ සලකුණක් (උදා: ඔරලෝසු කණුව අසල)',
      sendDeliveryReqBtn: 'නිවසට ගෙන ඒමට ඉල්ලන්න',
      onMyWayBtn: 'මම මධ්‍යස්ථානයට ආවා',
      passItOnBtn: 'යන්න බැහැ: වෙන කෙනෙක්ට දෙන්න',
      arrivedNote: 'සහායකයාට දැනුම් දුන්නා! මධ්‍යස්ථානයේදී ඔබේ කේතය පෙන්වන්න.',
      collectedTitle: 'ආහාර ලබාගත්තා!',
      collectedBody: 'රසවත් ආහාර වේලක්! අලුත් ආහාර ලැබුණු විට නැවත පෙනේ.',
    },
    communityExtra: {
      subtitleInArea: 'ප්‍රජා ත්‍යාග සහ ක්‍රියාකාරකම් —',
      pts: 'ලකුණු',
      streak: 'පෙළ',
      lv: 'මට්ටම',
      ptsToReach: 'තව ලකුණු — ඊළඟට:',
      topRank: 'ඉහළම මට්ටම ලබාගත්තා',
      badgesLabel: 'පදක්කම්',
      todayLabel: 'අද',
      streakOf7: 'දින පෙළ:',
      nextGiftPrefix: 'ඊළඟ තෑග්ග:',
      allGiftsUnlocked: 'දින 7 තෑගි සියල්ලම විවෘතයි',
      tabBadges: 'පදක්කම්',
      tabStreaks: 'දිනපතා තෑගි',
      tabActivity: 'වාර්තා හා ඉලක්ක',
      filterAll: 'සියල්ල',
      filterUnlocked: 'දිනූ ඒවා',
      noBadgesYet: 'තවම පදක්කම් දිනා නැත — ආහාර බෙදා හෝ උදව් කර පළමු පදක්කම ලබාගන්න!',
      completeLessonBtn: 'ආරක්ෂිත පාඩම සම්පූර්ණ කරන්න',
      unlockedLabel: 'විවෘතයි',
      daysNeededSuffix: 'දිනක් තව අවශ්‍යයි',
      rankMilestones: 'මට්ටම් ඉලක්ක',
      hubsServed: 'මධ්‍යස්ථානවලට උදව් කළා',
      closeBtn: 'වසන්න',
      printBtn: 'මුද්‍රණය',
      viewBtn: 'බලන්න',
      verifiedHoursTitle: 'ඇස්තමේන්තුගත ස්වේච්ඡා පැය · තහවුරු කර නැත',
      noConfirmedBatches: 'මෙම වාරයේ තවම තහවුරු කළ ආහාර නැත.',
      handoverBatchLabel: 'ආහාර පරිත්‍යාග කාණ්ඩය',
      handoverAllRoles: 'සියලු භූමිකා',
      handoverSystemRole: 'පද්ධතිය',
      handoverLogTitle: 'භාරදීම් සටහන',
      timestampedTag: 'වේලාව සටහන් කළා',
      noHandoverEvents: 'තවම භාරදීම් සටහන් නැත.',
      sharesWord: 'වතාවක්',
      platesWord: 'වේල් බෙදුවා —',
    },
    leaderboardExtra: {
      liveStandings: 'සජීවී ලකුණු පුවරුව',
      heading: 'ප්‍රජා ලකුණු පුවරුව',
      subtitle: 'ආහාර බෙදීම්, ගෙනයාම්, පරීක්ෂා සහ දිනපතා උදව්වලට ලකුණු ලැබේ.',
      badgesBtn: 'පදක්කම් සහ තෑගි',
      rankLabel: 'ස්ථානය',
      scoreLabel: 'ලකුණු',
      streakLabel: 'දින පෙළ',
      earnPtsBtn: '+10 ලකුණු ගන්න',
      leadingMsg: 'ඔබ දැන් ප්‍රජා පුවරුවේ #1 ස්ථානයේ සිටී!',
      passAheadPrefix: 'ලකුණු තව ගත්තොත් ඉදිරියෙන් සිටින අය පසු කළ හැක:',
      moveUpMsg: 'ඉහළට යාමට ආහාරයක් බෙදන්න හෝ ගෙන යන්න.',
      allHelpersHeading: 'සියලුම උදව්කරුවන්',
      allTab: 'සියල්ල',
      guestsTab: 'ආගන්තුකයන්',
      membersTab: 'සාමාජිකයන්',
      emptyFilter: 'මෙම පෙරහනට ගැළපෙන අය නැත.',
      youTag: 'ඔබ',
      guestTag: 'ආගන්තුක',
      badgesWord: 'පදක්කම්',
      ptsWord: 'ලකුණු',
    },
    widgets: {
      safeClock: 'ආරක්ෂිත කාලය',
      expiredDoNotShare: 'කාලය අවසන් — බෙදන්න එපා',
      minutesLeft: 'මිනි. ඉතිරි',
      timeLeft: '{time} ඉතිරි',
      expiredLabel: 'කාලය අවසන්',
      trackerPending: 'සජීවී සිතියම රැඳී සිටී',
      startsAfterAccept: 'මධ්‍යස්ථානය හා සහායකයා පිළිගත් පසු අරඹයි',
      liveToPickup: 'සජීවී · ආහාර ගන්නා තැනට යමින්',
      atPickupAi: 'ගන්නා තැන · AI පරීක්ෂාව',
      liveToHub: 'සජීවී · මධ්‍යස්ථානයට ගෙන යමින්',
      reachedHub: 'ආහාර මධ්‍යස්ථානයට ළඟා වුණා!',
      waitingVolunteer: 'සහායකයා සූදානම් · ගමන අරඹන තුරු රැඳී සිටී',
      openMaps: 'Google Maps අරින්න',
      step1DrivePickup: '1. ගැනීමට යන්න',
      step2AiCheck: '2. AI පරීක්ෂාව',
      step3DriveDropoff: '3. මධ්‍යස්ථානයට යන්න',
      verifiedBadge: 'තහවුරුයි ✓',
      rescanBadge: 'නැවත බලන්න',
      takeVerifyPhoto: 'AI පරීක්ෂාවට ඡායාරූපයක් ගන්න',
      checkingAi: 'AI මගින් ආහාර පරීක්ෂා කරමින්…',
      badgeUnlockedLabel: 'පදක්කමක් ලැබුණා:',
      streakGiftLabel: 'දිනපතා තෑග්ග:',
    },
    modals: {
      close: 'වසන්න',
      save: 'සුරකින්න',
      done: 'හරි',
      settingsTitle: 'තිරය සහ භාෂාව',
      settingsSub: 'කියවීම පහසු කරගන්න හෝ ඔබේ භාෂාව තෝරන්න',
      languageLabel: 'භාෂාව',
      themeLabel: 'වර්ණ තේමාව',
      themeAuto: 'ස්වයං',
      themeLight: 'ආලෝක',
      themeDark: 'අඳුරු',
      biggerText: 'විශාල අකුරු',
      highContrast: 'වැඩි පැහැදිලි වර්ණ',
      lowDataMode: 'අඩු ඩේටා ක්‍රමය (ඩේටා ඉතිරි කරයි)',
      locationTitle: 'ඔබේ ප්‍රදේශය',
      locationDesc: 'අසල ඇති මධ්‍යස්ථාන සහ උදව්කරුවන් සම්බන්ධ කිරීමට පමණක් භාවිතා වේ.',
      detectingLoc: 'ඔබ සිටින තැන සොයමින්…',
      useCurrentLoc: 'මගේ දැන් සිටින ස්ථානය ගන්න',
      orTypeArea: 'නැතිනම් ඔබේ ප්‍රදේශය ටයිප් කරන්න',
      areaPlaceholder: 'ප්‍රදේශය හෝ පාරේ නම',
      setBtn: 'තබන්න',
      quickSelect: 'ඉක්මන් තේරීම',
      authGuestTitle: 'මගේ ගිණුම',
      authTabGuest: 'ආගන්තුක',
      authTabSignup: 'අලුත් ගිණුමක්',
      authTabSignin: 'ඇතුළු වන්න',
      guestDisplayName: 'ආගන්තුක නම',
      fullName: 'සම්පූර්ණ නම',
      contactLabel: 'විද්‍යුත් තැපෑල හෝ දුරකථන අංකය',
      passwordLabel: 'මුරපදය',
      usualRoleLabel: 'පුරුදු භූමිකාව',
      vehicleLabel: 'ගමන් කරන ආකාරය',
      kitchenOrgLabel: 'මුළුතැන්ගෙය / ආයතනය (අවශ්‍ය නම්)',
      saveGuestBtn: 'ආගන්තුක විස්තර සුරකින්න',
      createAccountBtn: 'ගිණුම සාදන්න',
      signInBtn: 'ඇතුළු වන්න',
      signOutBtn: 'ඉවත් වී ආගන්තුක ලෙස සිටින්න',
      newGuestBtn: '+ අලුත් ආගන්තුකයෙක්',
    },
    badges: {
      'first-donation': {
        name: 'පළමු ආහාර බෙදීම',
        description: 'ඔබේ පළමු ආරක්ෂිත ආහාර වේල බෙදාගත්තා.',
      },
      'first-delivery': {
        name: 'පළමු ගෙනයාමේ වීරයා',
        description: 'ආහාර ගෙන මධ්‍යස්ථානයට ආරක්ෂිතව භාර දුන්නා.',
      },
      'first-hub-check': {
        name: 'පළමු මධ්‍යස්ථාන පරීක්ෂාව',
        description: 'ලැබුණු ආහාර පරීක්ෂා කර කේත විවෘත කළා.',
      },
      'first-receive': {
        name: 'පළමු ආහාර ලබාගැනීම',
        description: 'රහස් කේතය භාවිතයෙන් ආහාර වේලක් ලබාගත්තා.',
      },
      'streak-day-1': {
        name: 'පළමු දින ආරම්භය',
        description: 'ඔබේ දිනපතා යහපත් ක්‍රියා පෙළ ඇරඹුවා.',
      },
      'streak-2': {
        name: 'දින 2 ගිනිසිළුව',
        description: 'දින 2ක් එක දිගට උදව් කළා — තේ/කෝපි තෑග්ග විවෘතයි!',
      },
      'streak-3': {
        name: 'දින 3 තෑග්ග',
        description: 'දින 3ක් එක දිගට උදව් කළා — ආහාර වවුචරය විවෘතයි!',
      },
      'streak-7': {
        name: 'සතියේ විශිෂ්ටයා',
        description: 'දින 7ක් එක දිගට අසල්වැසියන්ට උදව් කළා!',
      },
      'cold-chain': {
        name: 'ආහාර ආරක්ෂකයා',
        description: 'සුදුසු උෂ්ණත්වය සහ කාලය තුළ ආහාර ගෙන ගියා.',
      },
      'food-handling': {
        name: 'පිරිසිදු සේවා තරුව',
        description: 'ආහාර සුරක්ෂිතතා කෙටි පාඩම සම්පූර්ණ කළා.',
      },
    },
    streakGifts: {
      1: { title: 'දින 1 ආරම්භය', giftName: 'ආරම්භක පදක්කම සහ +5 ලකුණු' },
      2: { title: 'දින 2 ගිනිසිළුව', giftName: 'හවුල්කාර තේ / කෝපි තෑග්ග' },
      3: { title: 'දින 3 පෙළ', giftName: 'නොමිලේ ප්‍රජා ආහාර වවුචරය' },
      7: { title: 'දින 7 ශූරයා', giftName: 'රන් තෑගි මල්ල සහ පදක්කම' },
    },
    tierTitles: {
      'Helper Seed': 'නවක උදව්කරු',
      'Kind Neighbour': 'කාරුණික අසල්වැසියා',
      'Relay Runner': 'ආහාර ගෙනයන්නා',
      'Hub Champion': 'මධ්‍යස්ථාන ශූරයා',
      'Area Legend': 'ප්‍රදේශයේ තරුව',
    },
  },
  ta: {
    wholeNumberRange: '{min} முதல் {max} வரை ஒரு முழு எண்ணை உள்ளிடவும்.',
    header: {
      home: "முகப்பு",
      homeLinkLabel: "Plate Relay முகப்பு — பங்கு தேர்வுக்குத் திரும்பு",
      primaryNavigation: "முதன்மை வழிசெலுத்தல்",
      pointsAndStreakRewards: "புள்ளிகள் மற்றும் தொடர் நாள் வெகுமதிகள்",
      about: "எங்களைப் பற்றி",
      leaderboard: "தரவரிசை",
      impact: "தாக்கம்",
      tagline: "பகிர் · அக்கறை · ஊட்டம்",
      chooseLanguage: "மொழியைத் தேர்ந்தெடுக்கவும்",
      skipToMain: "முக்கிய உள்ளடக்கத்திற்குச் செல்லவும்",
      rolesLabel: "பணிகள்",
      far: "தொலைவில்",
      outOfArea: "பகுதிக்கு வெளியே",
      preparing: "தயாராகிறது",
      hubCheckIn: "மையச் சரிபார்ப்பு",
      waitingOutsider: "பிற பெறுநருக்காகக் காத்திருக்கிறது",
      pendingHub: "மைய ஒப்புதலுக்காகக் காத்திருக்கிறது",
      waitingVolunteer: "தன்னார்வலருக்காகக் காத்திருக்கிறது",
      noVolunteersNote: "தற்போது தன்னார்வலர்கள் இல்லை. விநியோகக் கோரிக்கை தொடர்ந்து திறந்திருக்கும்.",
      onTheWay: "வழியில்",
      atHub: "மையத்தில்",
      readyForPickup: "பெறத் தயாராக உள்ளது",
      allPickedUp: "அனைத்தும் பெறப்பட்டன",
      hubPickup: "மையத்தில் பெறுக",
      notSafe: "பாதுகாப்பற்றது",
      backToRoles: 'பணித் தேர்வுக்குத் திரும்பு',
      demo: 'மாதிரி',
      exitDemo: 'மாதிரியை மூடு',
      settings: 'அமைப்புகள்',
      roleBtn: 'பணியை மாற்று',
      locating: 'தேடுகிறது…',
      changeLocation: 'பகுதியை மாற்று',
      pts: 'புள்ளி',
      dayShort: 'நா',
      demoScenariosLabel: 'மாதிரி காட்சிகள்:',
      returnToReal: 'உண்மையான செயலிக்குத் திரும்பு',
      scenarios: {
        normal: '1. சாதாரண நடைமுறை',
        unsafe_listing: '2. பாதுகாப்பற்ற உணவு',
        no_volunteer: '3. உதவியாளர் இல்லை',
        hub_reject: '4. மையம் நிராகரிப்பு',
        poor_connectivity: '5. SMS / இணையம் இன்றி',
      },
    },
    roles: {
      whoAreYou: 'இன்று நீங்கள் யார்',
      pickYourRolePrefix: 'வணக்கம்',
      inAreaPrefix: '·',
    
    
     
      guestSubtitle: 'விருந்தினர் கணக்கு · எப்போதும் சேமிக்கலாம்',
      personalSubtitle: 'உங்கள் தனிப்பட்ட கணக்கு',
      signUpInBtn: 'பதிவு செய் / உள்நுழை',
      myProfileBtn: 'என் கணக்கு',
      yourRoleTag: 'உங்கள் பணி',
      newAlertSuffix: 'புதியது',
      utilityPrompt: 'புள்ளிகளைப் பார்க்க, பரிசுகளைப் பெற, அல்லது திரையை மாற்ற:',
      leaderboardBtn: 'தரவரிசை',
      badgesBtn: 'பதக்கங்கள் & பரிசுகள்',
      tryDemoBtn: 'மாதிரி பார்',
      displayBtn: 'திரை',
      hints: {
        donor: 'உணவு பகிர்ந்து நேரத்தைக் காண்க',
        volunteer: 'Google Maps உடன் குறுகிய பயணம்',
        hub: 'சரிபார்த்து நேரடியாக வழங்கு',
        neighbour: 'உணவை ஒதுக்கிப் பெறுக',
      },
      names: {
        donor: 'உணவு பகிர்பவர்',
        volunteer: 'பயண உதவியாளர்',
        hub: 'மைய உதவியாளர்',
        neighbour: 'உணவு பெறுபவர்',
      },
    },
    home: {
      "eyebrow": "உணவு வீணாவதைத் தடுக்கும் சமூகம்",
      "headlineLine1": "நல்ல உணவுக்கு",
      "headlineLine2Prefix": "மீண்டும் ஒரு",
      "headlineAccent": "வாய்ப்பு தேவை",
      "description": "மீதமுள்ள உணவைப் பகிர்ந்து, தேவைப்படுவோருக்கு உதவி செய்து, பசியற்ற சமூகத்தை உருவாக்குவோம்.",
      "getStarted": "தொடங்குங்கள்",
      "watchHowItWorks": "எப்படிச் செயல்படுகிறது",
      "together": "ஒன்றிணைந்து",
      "forKinder": "கருணையுள்ள",
      "community": "சமூகத்திற்காக",
      "chooseRole": "உங்கள் பணியைத் தேர்ந்தெடுக்கவும்",
      "cards": {
        "donor": {
          "title": "உணவைப் பகிர்",
          "subtitle": "மீதமுள்ள உணவை நன்கொடையளி",
          "imageAlt": "ஒழுங்காகப் பொதி செய்யப்பட்ட உணவுப் பெட்டியை வழங்கும் கை"
        },
        "volunteer": {
          "title": "உணவை வழங்கு",
          "subtitle": "தன்னார்வலராக இருங்கள்",
          "imageAlt": "ஸ்கூட்டரில் உணவு வழங்கும் தன்னார்வலர்"
        },
        "hub": {
          "title": "மையத்தில் உதவு",
          "subtitle": "சரிபார்த்து விநியோகி",
          "imageAlt": "சமூக உணவு விநியோக மையம்"
        },
        "neighbour": {
          "title": "உணவைத் தேடு",
          "subtitle": "அருகிலுள்ள உணவைப் பெறு",
          "imageAlt": "புதிய காய்கறிக் கறியுடன் கூடிய கிண்ணம்"
        }
      },
      "mealsShared": "பகிரப்பட்ட உணவுகள்",
      "peopleHelped": "உதவி பெற்றவர்கள்",
      "volunteerHours": "தன்னார்வ நேரம்",
      "smallGestures": "சிறிய செயல்கள்.",
      "bigImpact": "பெரிய தாக்கம்.",
      "viewImpact": "சமூகத் தாக்கத்தைப் பார்"
    },
    donorExtra: {
      stepsSubhead: '3 எளிய படிகள்: 1. படம் எடுக்க · 2. விவரம் பார்க்க · 3. பகிர!',
      shareAnotherBtn: '+ மற்றொரு உணவைப் பகிர்',
      trackingHeading: 'உணவு பகிரப்பட்டது · நேரலை கண்காணிப்பு',
      pendingHeading: 'உணவு பகிரப்பட்டது · ஏற்புக்காக காத்திருக்கிறது',
      trackingSubhead: 'மையமும் உதவியாளரும் ஏற்றனர் — கீழே நேரலையில் பார்க்கலாம்.',
      pendingSubhead: 'தகவல் அனுப்பப்பட்டது! இருவரும் ஏற்றதும் நேரலை வரைபடம் தொடங்கும்.',
      sharedPrefix: 'பகிர்ந்தவை',
      mealsWord: 'உணவுகள்',
      fromPrefix: 'வழங்கியவர்',
      nextVolunteerBtn: 'அடுத்து: கொண்டு செல்வோர் பக்கம் →',
      deliveredPrefix: 'உணவு',
      deliveredSuffix: 'மையத்தில் சேர்க்கப்பட்டது! அடுத்த உணவைப் பகிரலாம்.',
      step1Title: 'உணவின் படம் எடுக்கவும் அல்லது தேர்ந்தெடுக்கவும்',
      aiRequiredBadge: 'AI சோதனை தேவை',
      takePhotoBtn: 'உணவுப் படம் எடு / பதிவேற்று',
      orPickSample: 'அல்லது ஒரு மாதிரிப் படத்தைத் தட்டவும்:',
      checkingPhoto: 'AI மூலம் உணவுப் படம் சோதிக்கப்படுகிறது…',
      photoHint: 'உணவு முழுவதும் தெரியும்படி தெளிவான படம் எடுக்கவும்.',
      aiResultOk: 'படத்தில் வெளிப்படையான காட்சி குறைபாடு தெரியவில்லை — இது பாதுகாப்புச் சான்று அல்ல',
      aiResultNeedsCheck: 'பகிர்வதற்கு முன் உணவை நேரில் பரிசோதிக்க வேண்டும்',
      aiResultBlocked: 'காட்சி எச்சரிக்கை: நேரடி ஆய்வின்றி பகிர வேண்டாம்',
      aiSafetyDisclaimer: 'ஒரு புகைப்படம் உணவின் பாதுகாப்பை உறுதிப்படுத்த முடியாது. தயாரிப்பு நேரம், சேமிப்பு வெப்பநிலை மற்றும் கையாளுதலைச் சரிபார்த்து, மையப் பொறுப்பாளர் நேரில் பரிசோதிக்க வேண்டும்.',
      step2Title: 'உணவு விவரங்களைச் சரிபார்க்கவும்',
      dishTitleLabel: 'இது என்ன உணவு?',
      dishPlaceholder: 'எ.கா. சிக்கன் பிரைட் ரைஸ்',
      howManyMeals: 'எத்தனை உணவுகள்?',
      timeLabel: {
        unselected: 'முதலில் உணவு வகையைத் தேர்ந்தெடுக்கவும்.',
        cooked: 'சமைத்து எவ்வளவு நேரம் ஆனது?',
        bakery: 'சுட்டு எவ்வளவு நேரம் ஆனது?',
        packaged: 'பொதி செய்து எவ்வளவு நேரம் ஆனது?',
        produce: 'தனியாக எடுத்து வைத்து எவ்வளவு நேரம் ஆனது?',
      },
      minutesAgo: 'நிமிடங்களுக்கு முன்',
      elapsedError: 'நிமிடங்களை முழு எண்ணாக உள்ளிடவும். இப்போதுதான் என்றால் 0 என உள்ளிடவும்.',
      foodLabels: 'உணவுக் குறிப்புகள்',
      moreDetailsBtn: 'உணவு மற்றும் சேமிப்பு விவரங்கள்',
      lessDetailsBtn: 'கூடுதல் விவரங்களை மறை',
      kitchenLabel: 'உங்கள் பெயர் அல்லது சமையலறை',
      areaHubLabel: 'சேர்க்கும் மையம்',
      submitShareBtn: 'இப்போது உணவைப் பகிரவும்',
      blockedReasonNote: 'முதலில் படச் சோதனையையும் பாதுகாப்பு பெட்டிகளையும் முடிக்கவும்.',
      categories: {
        unselected: 'உணவு வகையைத் தேர்ந்தெடுக்கவும்',
        cooked: 'சமைத்த உணவு',
        bakery: 'ரொட்டி & பன்',
        packaged: 'அடைத்த உணவு',
        produce: 'பழம் / காய்கறி',
      },
      dietary: {
        Veg: 'சைவம்',
        'Non-Veg': 'அசைவம்',
        Halal: 'ஹலால்',
        'No Beef': 'மாட்டிறைச்சி இல்லை',
        'No Pork': 'பன்றி இறைச்சி இல்லை',
        'Dairy-Free': 'பால் பொருட்கள் இல்லை',
      },
      oneHour: '1 மணி நேரம்',
    },
    volunteerExtra: {
      title: 'அருகில் உணவு கொண்டு செல்லுங்கள்',
      subtitle: '45 நிமிடங்கள் வரை பயணங்களைப் பதிவு செய்யலாம்; பொருத்தத்திற்கு 20 நிமிடங்கள் அல்லது அதற்குக் குறைவான பயணங்கள் மட்டுமே தகுதி பெறும்.',
      emptyTitle: 'இப்போது கொண்டு செல்ல உணவு இல்லை',
      emptyBody: 'அருகில் யாராவது உணவு பகிரும்போது உடனே இங்கே தகவல் வரும்.',
      shareInsteadBtn: 'அதற்கு பதில் உணவு பகிர்க',
      tryDemoBtn: 'மாதிரி பார்',
      joinHelperBtn: 'உதவியாளராகச் சேர',
      yourNameLabel: 'உங்கள் பெயர்',
      yourNamePlaceholder: 'எ.கா. தில்ஷான்',
      travelByLabel: 'பயண வாகனம்',
      etaLabel: 'பயண நேரம் (நிமிடங்கள்)',
      etaHint: '20 நிமிடங்கள் அல்லது அதற்குக் குறைவான பயணங்கள் மட்டுமே பொருத்தப்படும்.',
      saveHelperBtn: 'சேர்',
      outsideAreaTitle: 'இந்த உணவு உங்கள் அருகிலுள்ள பகுதிக்கு வெளியே உள்ளது',
      switchLocationBtn: 'பகுதியை மாற்று',
      newRideAlert: 'அருகில் புதிய உணவுப் பயணம்!',
      rideAlertTitle: 'உணவை எடுத்து மையத்தில் சேர்க்கத் தயார்',
      gotItBtn: 'புரிந்தது',
      waitingForHubNote: 'மையம் தனக்குத் தேவையான உணவுகளை முதலில் தேர்வு செய்யும் வரை காத்திருக்கவும்…',
      acceptRideBtn: 'பயணத்தை ஏற்றுக்கொள்',
      declineRideBtn: 'இப்போது வேண்டாம்',
      stepPickupTitle: 'எடுக்கும்போது இந்த 3ஐச் சரிபார்க்கவும்:',
      arrivedPickupBtn: 'நான் உணவு எடுக்கும் இடத்திற்கு வந்துவிட்டேன்',
      startDropoffBtn: 'மையத்திற்குப் பயணம் தொடங்கு',
      confirmDropoffBtn: 'மையத்தில் ஒப்படைத்ததை உறுதிசெய்',
      outsiderAlertTitle: 'வீட்டு விநியோக வேண்டுகோள்!',
      outsiderCardTitle: 'விருப்ப வீட்டு விநியோகம் · மையம் → பெறுபவர்',
      acceptHomeBtn: 'வீட்டு விநியோகத்தை ஏற்றுக்கொள்',
      markHomeDeliveredBtn: 'பெறுபவரிடம் வழங்கப்பட்டது',
      extrasToggle: 'மேலும் விவரம் · உதவியாளர்கள் & வரும் உணவுகள்',
      noForecasts: 'திட்டமிட்ட உணவுகள் இன்னும் இல்லை.',
      canHelpBtn: 'நான் உதவ முடியும்',
      canHelpActive: 'நான் உதவ முடியும் ✓',
      readyLabel: 'தயார்',
    },
    hubExtra: {
      title: 'மைய உதவி மேசை',
      subtitle: 'படி 1: வரும் உணவைச் சரிபார் · படி 2: நேரடியாக வழங்கு',
      emptyTitle: 'மையத்திற்கு இன்னும் உணவு வரவில்லை',
      emptyBody: 'உணவு கொண்டு வரப்பட்டதும் இங்கே சரிபார்த்து நேரடியாக வழங்கலாம்.',
      shareFoodBtn: 'உணவு பகிர்',
      tryDemoBtn: 'மாதிரி பார்',
      printListBtn: 'காகிதப் பட்டியலை அச்சிடு',
      backupSheetTitle: 'காகித மாற்றுப் பட்டியல்',
      printBtn: 'அச்சிடு',
      approveFirstNote: 'உணவை வழங்க முதலில் வந்த உணவை ஏற்றுக்கொள்ளவும்.',
      outsideAreaTitle: 'இந்த உணவு உங்கள் மையப் பகுதிக்கு வெளியே உள்ளது',
      switchLocationBtn: 'மையத்தை மாற்று',
      blockedNotice: 'உணவு வரவில்லை — பாதுகாப்புச் சோதனையில் தேறவில்லை.',
      reserveHeading: 'முதலில் மையத்திற்குத் தேவையான உணவுகளை ஒதுக்கவும்',
      reserveDoneHeading: 'மைய உணவுகள் ஒதுக்கப்பட்டன',
      reserveHint: 'மையத்திற்குத் தேவையான உணவு எண்ணிக்கையை உள்ளிடுங்கள். அனைத்தையும் அயலவர்களுக்கு வழங்க 0 என இடுங்கள்.',
      mealsForHubLabel: 'மையத்திற்குத் தேவையானவை',
      forOutsidersLabel: 'அயலவருக்கு மீதமுள்ளவை',
      confirmHubAllocationBtn: 'மையப் பங்கை உறுதிசெய்',
      arrivalCheckTitle: 'வந்த உணவைச் சரிபார்க்கவும்',
      mealsReceivedLabel: 'வந்த உணவுகள்',
      reservationShortage: 'முன்பதிவு செய்த {reserved} உணவுகளில் {received} உணவுகள் கிடைத்துள்ளன. ஒப்புதல் அளிக்கும்போது முன்பதிவு வரிசையில் அளவுகள் சரிசெய்யப்படும்.',
      approveAdjusted: 'ஒப்புதல் அளித்து முன்பதிவுகளைச் சரிசெய்',
      confirmArrivalBtn: 'வருகையை ஏற்றுக்கொள்',
      readyPrefix: 'உணவு ஏற்கப்பட்டது ·',
      rejectedPrefix: 'உணவு நிராகரிக்கப்பட்டது:',
      defaultRejectReason: 'நிராகரிப்புக்கான காரணம் வழங்கப்படவில்லை.',
      rejectBtn: 'நிராகரி',
      pickRejectReason: 'நிராகரித்த காரணத்தைத் தேர்ந்தெடுக்கவும்:',
      handOutHeading: 'படி 2 · உணவு வழங்கவும்',
      handOutBtn: 'வழங்கு',
      handedOutOf: 'வழங்கப்பட்டது',
      goToCollectorBtn: 'உணவு பெறுவோர் பக்கம் செல்',
      viewBadgesBtn: 'பதக்கங்கள் பார்',
      rejectionReasons: [
        'பெட்டி அல்லது பை திறந்திருந்தது / ஒழுகியது',
        'உணவு கெட்ட மணம் அல்லது பாதுகாப்பற்றதாக இருந்தது',
        'பாதுகாப்பான நேரம் முடிந்துவிட்டது',
        'தவறான அல்லது பாதுகாப்பற்ற பொருள்',
      ],
    },
    neighbourExtra: {
      chooseMeal: 'ஒரு உணவைத் தேர்ந்தெடுங்கள்',
      changeArea: 'பகுதியை மாற்றுங்கள்',
      checkingAvailability: 'கிடைக்கும் உணவை மையம் சரிபார்க்கிறது',
      checkingAvailabilityBody: 'முன்பதிவு செய்யக்கூடிய உணவுகள் இங்கே தெரியும்.',
      waitingForPickup: 'உணவைப் பெற இன்னும் தயாராகவில்லை',
      reservedTitle: 'உங்கள் உணவு முன்பதிவு செய்யப்பட்டுள்ளது',
      waitingForPickupBody: 'புறப்படுவதற்கு முன் “பெறத் தயார்” என்று இங்கே காட்டப்படும் வரை காத்திருங்கள்.',
      atHubForChecks: 'பாதுகாப்புச் சோதனைக்காக உணவு மையத்தில் உள்ளது.',
      onTheWayToHub: 'தன்னார்வலர் உணவை மையத்திற்குக் கொண்டு வருகிறார்.',
      reservationAdjusted: 'எதிர்பார்த்ததை விடக் குறைவான உணவுகள் வந்துள்ளன. உங்கள் முன்பதிவு {requested} உணவுகளிலிருந்து {approved} ஆக மாறியுள்ளது.',
      readyForPickup: 'பெறத் தயார்',
      getDirections: 'வழியைப் பாருங்கள்',
      previewMap: 'மையத்திற்குச் செல்லும் வழியைப் பாருங்கள்',
      useLocation: 'எனது இருப்பிடத்தைப் பயன்படுத்துங்கள்',
      viewTracking: 'உணவு எங்கே உள்ளது என்று பாருங்கள்',
      pickupConnected: 'நீங்கள் வருவது மையத்திற்குத் தெரிவிக்கப்பட்டது.',
      allPickedUp: 'அனைத்து உணவுகளும் பெறப்பட்டன',
      beforeTime: 'இந்த நேரத்திற்கு முன் பெறுங்கள்',
      title: 'உணவு பெற்றுக்கொள்ளுங்கள்',
      subtitle: 'மையத்தில் நேரடியாகப் பெறுங்கள் — எண் அல்லது அட்டை தேவையில்லை',
      emptyTitle: 'இப்போது உங்கள் அருகில் உணவு இல்லை',
      emptyBody: 'அருகில் உணவு பகிரப்பட்டதும் இங்கே தெரியும்.',
      shareFoodBtn: 'உணவு பகிர்',
      tryDemoBtn: 'மாதிரி பார்',
      foodPrefsBtn: 'உணவு விருப்பம்',
      onlyShowWith: 'இவை உள்ள உணவுகளை மட்டும் காட்டு:',
      reviewTitle: 'உணவு விவரங்களைப் பார்த்துப் பெறவும்',
      mealsLeft: 'மீதம்',
      minLeft: 'நிமி. மீதம்',
      fromLabel: 'வழங்கியவர்',
      pickupAt: 'எடுக்கும் இடம்',
      takeAllBtn: 'கிடைக்கும் அனைத்தையும் கேள்',
      takeSmallBtn: 'குறைந்த பங்கு கேள்',
      howManyMeals: 'எத்தனை உணவுகள்?',
      reserveBtn: 'உணவை முன்பதிவு செய்யுங்கள்',
      claimMealsBtn: 'ஒரு உணவை முன்பதிவு செய்யுங்கள்',
      reserveMultiple: '{count} உணவுகளை முன்பதிவு செய்யுங்கள்',
      secretCodeTitle: 'உங்கள் உணவுப் பதிவு',
      showCodeSub: 'உணவு வழங்கும் இடத்தில் கேளுங்கள். அடையாள அட்டை தேவையில்லை.',
      mapRouteToHub: 'மையத்திற்கு Google Maps வழி',
      openGoogleMaps: 'Google Maps திற',
      needDeliveryBtn: 'வர முடியாதா? வீட்டு விநியோகம் கேள்',
      areaNotePlaceholder: 'தெரு / அடையாளம் (எ.கா. மணிக்கூட்டு கோபுரம் அருகில்)',
      sendDeliveryReqBtn: 'உதவியாளர்களுக்கு வீட்டு விநியோக வேண்டுகோள் அனுப்பு',
      onMyWayBtn: 'நான் மையத்திற்கு வந்துவிட்டேன்',
      passItOnBtn: 'வர முடியாது: வேறொருவருக்குக் கொடுங்கள்',
      arrivedNote: 'உதவியாளருக்கு தகவல் அனுப்பப்பட்டது! உங்கள் எண்ணை மையத்தில் காட்டுங்கள்.',
      collectedTitle: 'உணவு பெறப்பட்டது!',
      collectedBody: 'நல்ல உணவு! மீண்டும் அருகில் உணவு பகிரப்படும்போது இங்கே தெரியும்.',
    },
    communityExtra: {
      subtitleInArea: 'சமூக வெகுமதிகள் மற்றும் செயல்பாடுகள் —',
      pts: 'புள்ளி',
      streak: 'தொடர்',
      lv: 'நிலை',
      ptsToReach: 'புள்ளிகள் தேவை →',
      topRank: 'உயர்ந்த நிலையை அடைந்தீர்கள்',
      badgesLabel: 'பதக்கங்கள்',
      todayLabel: 'இன்று',
      streakOf7: 'தொடர் நாட்கள்:',
      nextGiftPrefix: 'அடுத்த பரிசு:',
      allGiftsUnlocked: '7 நாள் பரிசுகளும் திறந்தன',
      tabBadges: 'பதக்கங்கள்',
      tabStreaks: 'பரிசுகள் & தொடர்',
      tabActivity: 'செயல் & பதிவுகள்',
      filterAll: 'அனைத்தும்',
      filterUnlocked: 'பெற்றவை',
      noBadgesYet: 'இன்னும் பதக்கங்கள் இல்லை — உணவு பகிர்ந்து அல்லது உதவி முதல் பதக்கத்தைப் பெறுங்கள்!',
      completeLessonBtn: 'பாதுகாப்புப் பாடத்தை முடிக்க',
      unlockedLabel: 'திறந்தது',
      daysNeededSuffix: 'நாட்கள் மேலும் தேவை',
      rankMilestones: 'நிலை இலக்குகள்',
      hubsServed: 'மையங்களுக்கு உதவியது',
      closeBtn: 'மூடு',
      printBtn: 'அச்சிடு',
      viewBtn: 'பார்',
      verifiedHoursTitle: 'மதிப்பிடப்பட்ட தன்னார்வ நேரம் · சரிபார்க்கப்படவில்லை',
      noConfirmedBatches: 'இந்த அமர்வில் உறுதிசெய்யப்பட்ட உணவு இன்னும் இல்லை.',
      handoverBatchLabel: 'உணவு நன்கொடைத் தொகுதி',
      handoverAllRoles: 'அனைத்துப் பாத்திரங்களும்',
      handoverSystemRole: 'அமைப்பு',
      handoverLogTitle: 'ஒப்படைப்புப் பதிவு',
      timestampedTag: 'நேரக் குறிப்புடன்',
      noHandoverEvents: 'இன்னும் ஒப்படைப்புப் பதிவுகள் இல்லை.',
      sharesWord: 'முறை',
      platesWord: 'உணவுகள் பகிரப்பட்டன —',
    },
    leaderboardExtra: {
      liveStandings: 'நேரடித் தரவரிசை',
      heading: 'புள்ளிகள் தரவரிசைப் பட்டியல்',
      subtitle: 'பாதுகாப்பான உணவு பகிர்வு, பயணம், மைய சரிபார்ப்பு & தினசரி உதவிக்கு புள்ளிகள் கிடைக்கும்.',
      badgesBtn: 'பதக்கங்கள் & பரிசுகள்',
      rankLabel: 'நிலை',
      scoreLabel: 'புள்ளிகள்',
      streakLabel: 'தொடர்',
      earnPtsBtn: '+10 புள்ளிகள் பெறுக',
      leadingMsg: 'இப்போது நீங்கள் பட்டியலில் #1 இடத்தில் உள்ளீர்கள்!',
      passAheadPrefix: 'புள்ளிகள் பெற்றால் முன்னிலையில் உள்ளவரை முந்தலாம்:',
      moveUpMsg: 'மேலே செல்ல உணவுப் பகிர்வு அல்லது பயணம் செய்யவும்.',
      allHelpersHeading: 'அனைத்து உதவியாளர்களும்',
      allTab: 'அனைத்தும்',
      guestsTab: 'விருந்தினர்',
      membersTab: 'உறுப்பினர்கள்',
      emptyFilter: 'இந்த வகையில் இன்னும் யாரும் இல்லை.',
      youTag: 'நீங்கள்',
      guestTag: 'விருந்தினர்',
      badgesWord: 'பதக்கங்கள்',
      ptsWord: 'புள்ளிகள்',
    },
    widgets: {
      safeClock: 'பாதுகாப்பு நேரம்',
      expiredDoNotShare: 'நேரம் முடிந்தது — பகிர வேண்டாம்',
      minutesLeft: 'நிமி. மீதம்',
      timeLeft: 'மீதம் {time}',
      expiredLabel: 'நேரம் முடிந்தது',
      trackerPending: 'நேரலை கண்காணிப்பு காத்திருக்கிறது',
      startsAfterAccept: 'மையமும் உதவியாளரும் ஏற்ற பின் தொடங்கும்',
      liveToPickup: 'நேரலை · உணவு எடுக்கும் இடத்திற்குச் செல்கிறது',
      atPickupAi: 'எடுக்கும் இடத்தில் · AI உணவுச் சோதனை',
      liveToHub: 'நேரலை · மையத்திற்கு உணவு கொண்டு செல்கிறது',
      reachedHub: 'உணவு மையத்தை அடைந்தது!',
      waitingVolunteer: 'உதவியாளர் தயார் · புறப்படக் காத்திருக்கிறது',
      openMaps: 'Google Maps திற',
      step1DrivePickup: '1. எடுக்கும் இடம்',
      step2AiCheck: '2. AI சோதனை',
      step3DriveDropoff: '3. மையத்திற்கு செல்',
      verifiedBadge: 'உறுதியானது ✓',
      rescanBadge: 'மீண்டும் பார்',
      takeVerifyPhoto: 'AI சோதனைக்கு படம் எடுக்கவும்',
      checkingAi: 'AI மூலம் உணவு சோதிக்கப்படுகிறது…',
      badgeUnlockedLabel: 'புதிய பதக்கம்:',
      streakGiftLabel: 'தொடர் பரிசு:',
    },
    modals: {
      close: 'மூடு',
      save: 'சேமி',
      done: 'முடிந்தது',
      settingsTitle: 'திரை & மொழி',
      settingsSub: 'படிக்க எளிதாக்கவும் அல்லது உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
      languageLabel: 'மொழி',
      themeLabel: 'நிறத் தீம்',
      themeAuto: 'தானியங்கி',
      themeLight: 'வெளிச்சம்',
      themeDark: 'இருள்',
      biggerText: 'பெரிய எழுத்து',
      highContrast: 'அதிகத் தெளிவு நிறம்',
      lowDataMode: 'குறைந்த டேட்டா (டேட்டா சேமிப்பு)',
      locationTitle: 'உங்கள் பகுதி',
      locationDesc: 'அருகிலுள்ள சமையலறைகளையும் உதவியாளர்களையும் இணைக்க மட்டுமே பயன்படும்.',
      detectingLoc: 'உங்கள் இடம் கண்டறியப்படுகிறது…',
      useCurrentLoc: 'எனது தற்போதைய இடத்தைப் பயன்படுத்து',
      orTypeArea: 'அல்லது உங்கள் பகுதியைத் தட்டச்சு செய்யவும்',
      areaPlaceholder: 'பகுதி அல்லது தெருப் பெயர்',
      setBtn: 'அமை',
      quickSelect: 'விரைவுத் தேர்வு',
      authGuestTitle: 'என் கணக்கு',
      authTabGuest: 'விருந்தினர்',
      authTabSignup: 'புதிய கணக்கு',
      authTabSignin: 'உள்நுழைக',
      guestDisplayName: 'விருந்தினர் பெயர்',
      fullName: 'முழுப் பெயர்',
      contactLabel: 'மின்னஞ்சல் அல்லது தொலைபேசி எண்',
      passwordLabel: 'கடவுச்சொல்',
      usualRoleLabel: 'வழக்கமான பணி',
      vehicleLabel: 'பயண வாகனம்',
      kitchenOrgLabel: 'சமையலறை / குழு பெயர் (விருப்பம்)',
      saveGuestBtn: 'விருந்தினர் விவரம் சேமி',
      createAccountBtn: 'கணக்கை உருவாக்கு',
      signInBtn: 'உள்நுழைக',
      signOutBtn: 'வெளியேறி விருந்தினராகத் தொடர்',
      newGuestBtn: '+ புதிய விருந்தினர்',
    },
    badges: {
      'first-donation': {
        name: 'முதல் உணவு பகிர்வு',
        description: 'பாதுகாப்பான முதல் உணவைப் பகிர்ந்துள்ளீர்கள்.',
      },
      'first-delivery': {
        name: 'முதல் பயண நாயகன்',
        description: 'உணவைப் பாதுகாப்பாக மையத்தில் சேர்த்துள்ளீர்கள்.',
      },
      'first-hub-check': {
        name: 'முதல் மையச் சரிபார்ப்பு',
        description: 'வந்த உணவைச் சரிபார்த்து எண்களைத் திறந்துள்ளீர்கள்.',
      },
      'first-receive': {
        name: 'முதல் உணவு பெறுகை',
        description: 'ரகசிய எண் மூலம் உணவைப் பெற்றுள்ளீர்கள்.',
      },
      'streak-day-1': {
        name: 'முதல் நாள் தொடக்கம்',
        description: 'தினசரி நல்ல உதவிப் பயணத்தைத் தொடங்கியுள்ளீர்கள்.',
      },
      'streak-2': {
        name: '2 நாள் சுடர்',
        description: 'தொடர்ந்து 2 நாட்கள் உதவினீர்கள் — தேநீர்/காபி பரிசு திறந்தது!',
      },
      'streak-3': {
        name: '3 நாள் பரிசு',
        description: 'தொடர்ந்து 3 நாட்கள் உதவினீர்கள் — உணவு வவுச்சர் திறந்தது!',
      },
      'streak-7': {
        name: 'வார நாயகன்',
        description: 'தொடர்ந்து 7 நாட்கள் அயலவருக்கு உதவினீர்கள்!',
      },
      'cold-chain': {
        name: 'உணவுப் பாதுகாப்பு காவலர்',
        description: 'சரியான வெப்பம் மற்றும் நேரத்தில் உணவு கொண்டு சென்றீர்கள்.',
      },
      'food-handling': {
        name: 'தூய்மை நட்சத்திரம்',
        description: 'எளிய உணவுப் பாதுகாப்புப் பாடத்தை முடித்துள்ளீர்கள்.',
      },
    },
    streakGifts: {
      1: { title: 'நாள் 1 தொடக்கம்', giftName: 'தொடக்கப் பதக்கம் & +5 புள்ளிகள்' },
      2: { title: '2 நாள் சுடர்', giftName: 'கூட்டாளர் தேநீர் / காபி பரிசு' },
      3: { title: '3 நாள் தொடர்', giftName: 'இலவச சமூக உணவு வவுச்சர்' },
      7: { title: '7 நாள் வெற்றியாளர்', giftName: 'தங்கப் பரிசுக் கூடை & முத்திரை' },
    },
    tierTitles: {
      'Helper Seed': 'புதிய உதவியாளர்',
      'Kind Neighbour': 'அன்பான அயலவர்',
      'Relay Runner': 'உணவுத் தூதுவர்',
      'Hub Champion': 'மைய நாயகன்',
      'Area Legend': 'பகுதி நட்சத்திரம்',
    },
  },
};
