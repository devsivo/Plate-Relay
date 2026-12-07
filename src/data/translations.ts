import type { Language } from '../types';

export interface TranslationPack {
  appName: string;
  locationLabel: string;
  nav: {
    donor: string;
    volunteer: string;
    hub: string;
    neighbour: string;
    community: string;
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
    smsPreviewTitle: string;
    smsHint: string;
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

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  en: {
    appName: 'Plate Relay',
    locationLabel: 'Colombo 03',
    nav: {
      donor: 'Post food',
      volunteer: 'Volunteer',
      hub: 'Hub',
      neighbour: 'Plate Pass',
      community: 'Community',
    },
    common: {
      safeUntil: 'OK until',
      portions: 'portions',
      noIdNeeded: 'Show this code · No ID needed',
      onlyYouSeeThis: 'Only you see this · No public list',
      paperBackupNote: 'Paper backup sheet',
      noPenaltyDecline: 'No penalty for declining',
      volunteerRecordedNote: 'Volunteer-recorded hours · Not an official certificate',
      noRankingsNote: 'Shared neighbourhood goals · No individual rankings',
    },
    donor: {
      heading: 'Post surplus food',
      subhead: 'Share batch details so fixed safety rules set the clock',
      repeatLast: 'Repeat last',
      photoLabel: 'Batch photo',
      aiCheckTitle: 'Photo check',
      foodType: 'Category',
      sourceType: 'Source',
      portionsLabel: 'Portions',
      cookedAt: 'Cooked ago',
      keptHotOrChilled: 'Kept hot (>60°C) or chilled (<5°C)',
      postBtn: 'Post surplus',
      blockedBtn: 'Cannot be shared',
      okToShareUntil: 'OK to share until',
    },
    volunteer: {
      heading: 'Relay offer',
      subhead: 'Short legs of 20 minutes or less',
      legLabel: 'Leg',
      deliverBy: 'Deliver by',
      pickupChecklistTitle: 'At pickup, check all three',
      checkSealed: 'Container sealed and covered',
      checkLooksNormal: 'Looks and smells normal',
      checkWithinClock: 'Inside the Safe-Until Clock',
      acceptBtn: 'Accept leg',
      notNowBtn: 'Not now',
      completeHandoverBtn: 'Confirm drop-off at Hub',
      forecastTitle: 'Likely surplus nearby',
    },
    hub: {
      heading: 'Hub check-in',
      subhead: 'Verify arriving food and hand out by private code',
      arrivingLabel: 'Arriving',
      quickCheckTitle: 'Quick arrival check',
      receivedCount: 'Received portions',
      confirmBtn: 'Confirm arrival',
      rejectBtn: 'Reject',
      handOutTitle: 'Hand out by Plate Pass',
      enterCodePlaceholder: '4-digit code',
      goBtn: 'Hand out',
      handedOutProgress: 'Handed out',
      paperBackupBtn: 'Paper sheet',
    },
    neighbour: {
      heading: 'Your Plate Pass',
      readyNearYou: 'A plate is ready near you',
      collectWindow: 'Collect',
      matchesYou: 'Matches',
      showCodeHint: 'Show this code · No ID needed',
      onMyWayBtn: "I'm on my way",
      passItOnBtn: "Can't come: pass it on",
      privacyFooter: 'Only you see this · No public list',
      smsPreviewTitle: 'SMS alert (basic phone)',
      smsHint: 'No app · no data · no ID',
    },
    community: {
      heading: 'Our neighbourhood',
      weeklyMission: 'Weekly mission',
      thisWeekLabel: 'This week',
      careBadges: 'Care badges',
      volunteerPassport: 'Volunteer Passport',
      verifiedHours: 'verified hours',
      downloadLetter: 'CV letter',
      donorStatement: 'Donor monthly summary',
    },
  },
  si: {
    appName: 'Plate Relay',
    locationLabel: 'කොළඹ 03',
    nav: {
      donor: 'ආහාර පළ කරන්න',
      volunteer: 'ස්වේච්ඡා',
      hub: 'මධ්‍යස්ථානය',
      neighbour: 'Plate Pass',
      community: 'ප්‍රජාව',
    },
    common: {
      safeUntil: 'සුදුසු අවසන් වේලාව',
      portions: 'කොටස්',
      noIdNeeded: 'මෙම කේතය පෙන්වන්න · හැඳුනුම්පතක් අවශ්‍ය නොවේ',
      onlyYouSeeThis: 'ඔබට පමණක් පෙනේ · ප්‍රසිද්ධ ලැයිස්තු නැත',
      paperBackupNote: 'කඩදාසි උපස්ථ පත්‍රය',
      noPenaltyDecline: 'ප්‍රතික්ෂේප කිරීමෙන් දඬුවමක් නැත',
      volunteerRecordedNote: 'ස්වේච්ඡා පැය සටහන · නිල සහතිකයක් නොවේ',
      noRankingsNote: 'පොදු ප්‍රජා ඉලක්ක · පුද්ගල ශ්‍රේණිගත කිරීම් නොමැත',
    },
    donor: {
      heading: 'ඉතිරි ආහාර පළ කරන්න',
      subhead: 'තත්පර කිහිපයකින් පළ කරන්න — ස්ථාවර නීති වේලාව තීරණය කරයි',
      repeatLast: 'පෙර පළ කිරීම',
      photoLabel: 'ආහාර ඡායාරූපය',
      aiCheckTitle: 'ඡායාරූප පරීක්ෂාව',
      foodType: 'වර්ගය',
      sourceType: 'ස්ථානය',
      portionsLabel: 'කොටස්',
      cookedAt: 'පිසූ කාලය',
      keptHotOrChilled: 'උණුසුම්ව (>60°C) හෝ ශීතලෙන් (<5°C) තබා ඇත',
      postBtn: 'පළ කරන්න',
      blockedBtn: 'බෙදාගත නොහැක',
      okToShareUntil: 'බෙදාගැනීමට සුදුසු වේලාව',
    },
    volunteer: {
      heading: 'ගමන් වාර ඇරයුම',
      subhead: 'මිනිත්තු 20ට අඩු කෙටි ගමන්',
      legLabel: 'වාරය',
      deliverBy: 'භාර දිය යුතු වේලාව',
      pickupChecklistTitle: 'ලබා ගැනීමේදී තුනම පරීක්ෂා කරන්න',
      checkSealed: 'භාජනය හොඳින් වසා මුද්‍රා තබා ඇත',
      checkLooksNormal: 'පෙනුම සහ සුවඳ සාමාන්‍යයි',
      checkWithinClock: 'ආරක්ෂිත කාලසීමාව තුළ පවතී',
      acceptBtn: 'භාරගන්න',
      notNowBtn: 'දැන් නොවේ',
      completeHandoverBtn: 'මධ්‍යස්ථානයට භාරදීම තහවුරු කරන්න',
      forecastTitle: 'අසල ඇති විය හැකි අතිරික්තය',
    },
    hub: {
      heading: 'මධ්‍යස්ථාන පරීක්ෂාව',
      subhead: 'ආහාර පරීක්ෂා කර කේතය අනුව ලබා දෙන්න',
      arrivingLabel: 'පැමිණෙන',
      quickCheckTitle: 'පැමිණි ආහාර පරීක්ෂාව',
      receivedCount: 'ලැබුණු කොටස්',
      confirmBtn: 'තහවුරු කරන්න',
      rejectBtn: 'ප්‍රතික්ෂේප කරන්න',
      handOutTitle: 'Plate Pass කේතයෙන් ලබා දෙන්න',
      enterCodePlaceholder: 'අංක 4 කේතය',
      goBtn: 'ලබා දෙන්න',
      handedOutProgress: 'ලබා දුන් ගණන',
      paperBackupBtn: 'කඩදාසි පත්‍රය',
    },
    neighbour: {
      heading: 'ඔබේ Plate Pass',
      readyNearYou: 'ඔබ අසල ආහාර වේලක් සූදානම්',
      collectWindow: 'ලබා ගන්නා වේලාව',
      matchesYou: 'ගැළපේ',
      showCodeHint: 'මෙම කේතය පෙන්වන්න · හැඳුනුම්පතක් අවශ්‍ය නොවේ',
      onMyWayBtn: 'මම දැන් එනවා',
      passItOnBtn: 'එන්න බැහැ: වෙන අයෙකුට දෙන්න',
      privacyFooter: 'මෙය ඔබට පමණක් පෙනේ · ප්‍රසිද්ධ ලැයිස්තු නැත',
      smsPreviewTitle: 'SMS පණිවිඩය (සාමාන්‍ය දුරකථන)',
      smsHint: 'ඇප් නැත · ඩේටා නැත · හැඳුනුම්පත් නැත',
    },
    community: {
      heading: 'අපේ අසල්වැසි ප්‍රජාව',
      weeklyMission: 'සතිපතා ඉලක්කය',
      thisWeekLabel: 'මෙම සතිය',
      careBadges: 'සැලකිලි පදක්කම්',
      volunteerPassport: 'ස්වේච්ඡා ගමන් බලපත්‍රය',
      verifiedHours: 'තහවුරු කළ පැය',
      downloadLetter: 'CV ලිපිය',
      donorStatement: 'දායක මාසික සාරාංශය',
    },
  },
  ta: {
    appName: 'Plate Relay',
    locationLabel: 'கொழும்பு 03',
    nav: {
      donor: 'உணவு பதிவிடு',
      volunteer: 'தன்னார்வலர்',
      hub: 'மையம்',
      neighbour: 'Plate Pass',
      community: 'சமூகம்',
    },
    common: {
      safeUntil: 'ஏற்ற இறுதி நேரம்',
      portions: 'பங்குகள்',
      noIdNeeded: 'இந்தக் குறியீட்டைக் காட்டுங்கள் · அடையாள அட்டை தேவையில்லை',
      onlyYouSeeThis: 'நீங்கள் மட்டுமே பார்க்கலாம் · பொதுப் பட்டியல் இல்லை',
      paperBackupNote: 'காகித மாற்றுப் படிவம்',
      noPenaltyDecline: 'மறுப்பதால் எந்தத் தண்டனையும் இல்லை',
      volunteerRecordedNote: 'தன்னார்வ மணிநேரப் பதிவு · அதிகாரப்பூர்வ சான்றிதழ் அல்ல',
      noRankingsNote: 'பொது அயலக இலக்குகள் · தனிநபர் தரவரிசை இல்லை',
    },
    donor: {
      heading: 'மீதமுள்ள உணவைப் பதிவிடவும்',
      subhead: 'சில நொடிகளில் பதிவிடலாம் — நிலையான விதிகள் நேரத்தைக் கணக்கிடும்',
      repeatLast: 'முந்தைய பதிவு',
      photoLabel: 'உணவுப் படம்',
      aiCheckTitle: 'படச் சோதனை',
      foodType: 'வகை',
      sourceType: 'இடம்',
      portionsLabel: 'பங்குகள்',
      cookedAt: 'சமைத்த நேரம்',
      keptHotOrChilled: 'சூடாக (>60°C) அல்லது குளிரூட்டப்பட்டு (<5°C) உள்ளது',
      postBtn: 'பதிவிடு',
      blockedBtn: 'பகிர முடியாது',
      okToShareUntil: 'பகிர ஏற்ற நேரம்',
    },
    volunteer: {
      heading: 'பயண அழைப்பு',
      subhead: '20 நிமிடங்களுக்கு உட்பட்ட குறுகிய பயணம்',
      legLabel: 'பகுதி',
      deliverBy: 'சேர்க்க வேண்டிய நேரம்',
      pickupChecklistTitle: 'எடுக்கும்போது மூன்றையும் சரிபார்க்கவும்',
      checkSealed: 'பாத்திரம் மூடி முத்திரையிடப்பட்டுள்ளது',
      checkLooksNormal: 'பார்வையும் மணமும் இயல்பாக உள்ளது',
      checkWithinClock: 'பாதுகாப்பு நேரத்திற்குள் உள்ளது',
      acceptBtn: 'ஏற்றுக்கொள்',
      notNowBtn: 'இப்போது வேண்டாம்',
      completeHandoverBtn: 'மையத்தில் ஒப்படைப்பை உறுதிசெய்',
      forecastTitle: 'அருகில் எதிர்பார்க்கப்படும் உணவு',
    },
    hub: {
      heading: 'மைய சரிபார்ப்பு',
      subhead: 'உணவைச் சரிபார்த்து குறியீடு மூலம் வழங்கவும்',
      arrivingLabel: 'வருகிறது',
      quickCheckTitle: 'வருகைச் சோதனை',
      receivedCount: 'பெற்ற பங்குகள்',
      confirmBtn: 'உறுதிசெய்',
      rejectBtn: 'நிராகரி',
      handOutTitle: 'Plate Pass மூலம் வழங்கவும்',
      enterCodePlaceholder: '4 இலக்கக் குறியீடு',
      goBtn: 'வழங்கு',
      handedOutProgress: 'வழங்கப்பட்டவை',
      paperBackupBtn: 'காகிதப் படிவம்',
    },
    neighbour: {
      heading: 'உங்கள் Plate Pass',
      readyNearYou: 'உங்கள் அருகில் உணவு தயார்',
      collectWindow: 'பெறும் நேரம்',
      matchesYou: 'பொருந்தும்',
      showCodeHint: 'இந்தக் குறியீட்டைக் காட்டுங்கள் · அடையாள அட்டை தேவையில்லை',
      onMyWayBtn: 'நான் வருகிறேன்',
      passItOnBtn: 'வர முடியாது: அயலவருக்கு மாற்று',
      privacyFooter: 'நீங்கள் மட்டுமே பார்க்கலாம் · பொதுப் பட்டியல் இல்லை',
      smsPreviewTitle: 'SMS செய்தி (சாதாரண தொலைபேசி)',
      smsHint: 'செயலி இல்லை · டேட்டா இல்லை · அடையாள அட்டை இல்லை',
    },
    community: {
      heading: 'எங்கள் அயலகம்',
      weeklyMission: 'வாராந்திர இலக்கு',
      thisWeekLabel: 'இந்த வாரம்',
      careBadges: 'அக்கறைப் பதக்கங்கள்',
      volunteerPassport: 'தன்னார்வலர் கடவுச்சீட்டு',
      verifiedHours: 'உறுதிசெய்யப்பட்ட மணிநேரம்',
      downloadLetter: 'CV கடிதம்',
      donorStatement: 'கொடையாளர் மாதாந்திர சுருக்கம்',
    },
  },
};
