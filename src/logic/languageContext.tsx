import React, { createContext, useContext } from 'react';
import type { Language } from '../types';
import { TRANSLATIONS, UI_COPY, type TranslationPack, type UiCopyPack } from '../data/translations';

interface LanguageContextValue {
  language: Language;
  t: TranslationPack;
  copy: UiCopyPack;
  translate: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  t: TRANSLATIONS.en,
  copy: UI_COPY.en,
  translate: (text: string) => text,
});

export const LanguageProvider: React.FC<{
  language: Language;
  children: React.ReactNode;
}> = ({ language, children }) => {
  const inline: Record<string, { si: string; ta: string }> = {
    'Food Expired': { si: 'ආහාර කල් ඉකුත් වී ඇත', ta: 'உணவு காலாவதியாகிவிட்டது' },
    'Helper delivering food': { si: 'ආහාර බෙදාහරින සහායකයා', ta: 'உணவை வழங்கும் உதவியாளர்' },
    'Live GPS location shared': { si: 'සජීවී GPS ස්ථානය බෙදාගෙන ඇත', ta: 'நேரடி GPS இடம் பகிரப்பட்டது' },
    'Person receiving meal': { si: 'ආහාරය ලබාගන්නා පුද්ගලයා', ta: 'உணவைப் பெறுபவர்' },
    'Delivery destination': { si: 'බෙදාහැරීමේ ගමනාන්තය', ta: 'விநியோக இலக்கு' },
    'Food handover': { si: 'ආහාර භාරදීම', ta: 'உணவு ஒப்படைப்பு' },
    'Handed over': { si: 'භාර දී ඇත', ta: 'ஒப்படைக்கப்பட்டது' },
    'Handed over ✓': { si: 'භාර දී ඇත ✓', ta: 'ஒப்படைக்கப்பட்டது ✓' },
    'Upload or take a food photo': { si: 'ආහාර ඡායාරූපයක් උඩුගත කරන්න හෝ ගන්න', ta: 'உணவுப் புகைப்படத்தை பதிவேற்றவும் அல்லது எடுக்கவும்' },
    'AI is checking your photo…': { si: 'AI ඔබගේ ඡායාරූபத்தை පරීක්ෂා කරයි…', ta: 'AI உங்கள் புகைப்படத்தைச் சரிபார்க்கிறது…' },
    'Photo ready': { si: 'ඡායාරූපය සූදානම්', ta: 'புகைப்படம் தயார்' },
    'Remove photo': { si: 'ඡායාරූපය ඉවත් කරන්න', ta: 'புகைப்படத்தை அகற்று' },
    'Not food': { si: 'ආහාර නොවේ', ta: 'உணவு அல்ல' },
    'More details': { si: 'තවත් විස්තර', ta: 'மேலும் விவரங்கள்' },
    'Kept hot or chilled': { si: 'උණුසුම්ව හෝ සිසිල්ව තබා ඇත', ta: 'சூடாக அல்லது குளிராக வைக்கப்பட்டது' },
    'Cooked meal': { si: 'පිසූ ආහාර', ta: 'சமைத்த உணவு' },
    'Bread & buns': { si: 'පාන් සහ බනිස්', ta: 'ரொட்டி மற்றும் பன்ஸ்' },
    'Sealed pack': { si: 'මුද්‍රා කළ පැකට්ටුව', ta: 'மூடப்பட்ட பொதி' },
    'Fruits & veg': { si: 'පළතුරු සහ එළවළු', ta: 'பழங்கள் மற்றும் காய்கறிகள்' },
    'Café': { si: 'කැෆේ', ta: 'கஃபே' },
    'Bakery': { si: 'බේකරිය', ta: 'பேக்கரி' },
    'Hotel': { si: 'හෝටලය', ta: 'ஹோட்டல்' },
    'Home': { si: 'නිවස', ta: 'வீடு' },
    'Safety trained': { si: 'ආහාර සුරක්ෂිතතා පුහුණුව ලැබූ', ta: 'உணவு பாதுகாப்புப் பயிற்சி பெற்றவர்' },
    'This surplus food was posted at': { si: 'මෙම අතිරික්ත ආහාරය පළ කළේ', ta: 'இந்த மீதமான உணவு பகிரப்பட்டது' },
    'Optional Home Delivery · Hub → Outsider': { si: 'විකල්ප නිවාස බෙදාහැරීම · මධ්‍යස්ථානය → අසල්වැසියා', ta: 'விருப்ப வீட்டு விநியோகம் · மையம் → அண்டைவர்' },
    'Accept Home Delivery': { si: 'නිවසට බෙදාහැරීම භාරගන්න', ta: 'வீட்டு விநியோகத்தை ஏற்கவும்' },
    'Deny': { si: 'ප්‍රතික්ෂේප කරන්න', ta: 'மறுக்கவும்' },
    'Delivered safely to outsider doorstep!': { si: 'අසල්වැසියාගේ නිවසට ආරක්ෂිතව භාර දී ඇත!', ta: 'அண்டைவரின் வீட்டிற்கு பாதுகாப்பாக வழங்கப்பட்டது!' },
    'Containers are properly sealed and leak-free': { si: 'බහාලුම් හොඳින් වසා ඇති අතර කාන්දු නොවේ', ta: 'கொள்கலன்கள் நன்றாக மூடப்பட்டு கசிவில்லாமல் உள்ளன' },
    'Food looks and smells fresh and safe': { si: 'ආහාරයේ පෙනුම සහ සුවඳ සාමාන්‍යයි', ta: 'உணவு தோற்றத்திலும் மணத்திலும் இயல்பாக உள்ளது' },
    'Within safe time window': { si: 'ආරක්ෂිත කාල සීමාව තුළ', ta: 'பாதுகாப்பான நேர வரம்பிற்குள்' },
    'Outside safe time window': { si: 'ආරක්ෂිත කාල සීමාව ඉක්මවා ඇත', ta: 'பாதுகாப்பான நேர வரம்பை கடந்தது' },
    'Safe time window has passed': { si: 'ආරක්ෂිත කාල සීමාව අවසන් වී ඇත', ta: 'பாதுகாப்பான நேர வரம்பு முடிந்துவிட்டது' },
    'Pickup point': { si: 'ආහාර ලබාගන්නා ස්ථානය', ta: 'பெறும் இடம்' },
    'Estimated route': { si: 'ඇස්තමේන්තුගත මාර්ගය', ta: 'மதிப்பிடப்பட்ட பாதை' },
    'GPS status': { si: 'GPS තත්ත්වය', ta: 'GPS நிலை' },
    'Live phone GPS on': { si: 'දුරකථනයේ සජීවී GPS සක්‍රියයි', ta: 'தொலைபேசி நேரடி GPS இயக்கத்தில் உள்ளது' },
    'Route tracker active': { si: 'මාර්ග ලුහුබැඳීම සක්‍රියයි', ta: 'பாதை கண்காணிப்பு செயலில் உள்ளது' },
    'Use Live Phone GPS': { si: 'දුරකථනයේ සජීවී GPS භාවිතා කරන්න', ta: 'தொலைபேசி நேரடி GPS-ஐப் பயன்படுத்தவும்' },
    'Arrived at Donor Location': { si: 'ආහාර දායකයාගේ ස්ථානයට පැමිණ ඇත', ta: 'உணவு வழங்குநரின் இடத்தை அடைந்துவிட்டேன்' },
    'Complete Hub Drop-off': { si: 'මධ්‍යස්ථානයට භාරදීම සම්පූර්ණ කරන්න', ta: 'மையத்தில் ஒப்படைப்பை முடிக்கவும்' },
    'Delivery details': { si: 'බෙදාහැරීමේ විස්තර', ta: 'விநியோக விவரங்கள்' },
    'Pickup area': { si: 'ලබාගන්නා ප්‍රදේශය', ta: 'பெறும் பகுதி' },
    'Destination hub': { si: 'ගමනාන්ත මධ්‍යස්ථානය', ta: 'இலக்கு மையம்' },
    'This food was not safe to share, so no trip is needed.': { si: 'මෙම ආහාරය බෙදාගැනීමට සුදුසු නොවන නිසා ගමනක් අවශ්‍ය නැත.', ta: 'இந்த உணவு பகிர்வதற்கு பாதுகாப்பானதல்ல; எனவே பயணம் தேவையில்லை.' },
    'No special dietary tags listed': { si: 'විශේෂ ආහාර සීමා සඳහන් කර නැත', ta: 'சிறப்பு உணவுக் குறிச்சொற்கள் எதுவும் இல்லை' },
    'Accept Pickup & Delivery': { si: 'ලබාගැනීම සහ බෙදාහැරීම භාරගන්න', ta: 'பெறுதல் மற்றும் விநியோகத்தை ஏற்கவும்' },
    'Decline': { si: 'ප්‍රතික්ෂேප කරන්න', ta: 'நிராகரிக்கவும்' },
    'No meal available right now': { si: 'දැනට ආහාර වේලක් නොමැත', ta: 'இப்போது உணவு கிடைக்கவில்லை' },
    'Your meals have been delivered to your doorstep!': { si: 'ඔබගේ ආහාර වේල් ඔබගේ නිවසටම භාර දී ඇත!', ta: 'உங்கள் உணவு உங்கள் வீட்டிற்கே வழங்கப்பட்டுள்ளது!' },
    'Plate passes': { si: 'ආහාර ලබාගැනීමේ කේත', ta: 'உணவு பெறும் அனுமதிச் சீட்டுகள்' },
    'Collected ✓': { si: 'ලබාගෙන ඇත ✓', ta: 'பெறப்பட்டது ✓' },
    'Give meal': { si: 'ආහාරය ලබා දෙන්න', ta: 'உணவை வழங்கவும்' },
    'Walk-in or unreserved meals left:': { si: 'වෙන්කර නොගත් ඉතිරි ආහාර:', ta: 'முன்பதிவு செய்யாத மீதமுள்ள உணவுகள்:' },
    'STEP 1 · ARRIVED AT HUB': { si: 'පියවර 1 · මධ්‍යස්ථානයට පැමිණ ඇත', ta: 'படி 1 · மையத்தை அடைந்தது' },
    'STEP 2 · HAND OUT BY CODE': { si: 'පියවර 2 · කේතය මගින් ලබා දෙන්න', ta: 'படி 2 · குறியீட்டின் மூலம் வழங்கவும்' },
    'Outsiders notified · Waiting for delivery': { si: 'අසල්වැසියන්ට දැනුම් දී ඇත · බෙදාහැරීම බලාපොරොත්තුවෙන්', ta: 'அண்டைவர்களுக்கு அறிவிக்கப்பட்டது · விநியோகத்திற்காக காத்திருக்கிறது' },
    'Waiting for the volunteer to reach the hub.': { si: 'ස්වේච්ඡා සේවකයා මධ්‍යස්ථානයට පැමිණෙන තෙක් රැඳී සිටින්න.', ta: 'தன்னார்வலர் மையத்தை அடையும் வரை காத்திருக்கவும்.' },
    'Waiting for arrival…': { si: 'පැමිණෙන තෙක් බලා සිටී…', ta: 'வருகைக்காக காத்திருக்கிறது…' },
    'Decrease Hub own meals': { si: 'මධ්‍යස්ථානයේ ආහාර ගණන අඩු කරන්න', ta: 'மையத்திற்கான உணவு எண்ணிக்கையைக் குறைக்கவும்' },
    'Increase Hub own meals': { si: 'මධ්‍යස්ථානයේ ආහාර ගණන වැඩි කරන්න', ta: 'மையத்திற்கான உணவு எண்ணிக்கையை அதிகரிக்கவும்' },
    'Decrease received meals': { si: 'ලැබුණු ආහාර ගණන අඩු කරන්න', ta: 'பெறப்பட்ட உணவு எண்ணிக்கையைக் குறைக்கவும்' },
    'Increase received meals': { si: 'ලැබුණු ආහාර ගණන වැඩි කරන්න', ta: 'பெறப்பட்ட உணவு எண்ணிக்கையை அதிகரிக்கவும்' },
    'Confirm arrival': { si: 'පැමිණීම තහවුරු කරන්න', ta: 'வருகையை உறுதிப்படுத்தவும்' },
    'Waiting for arrival…': { si: 'පැමිණීම බලාපොරොත්තුවෙන්…', ta: 'வருகைக்காக காத்திருக்கிறது…' },
    'STEP 2 · HAND OUT BY CODE': { si: 'පියවර 2 · කේතයෙන් ලබා දෙන්න', ta: 'படி 2 · குறியீட்டின் மூலம் வழங்கவும்' },
    'Walk-in or unreserved meals left:': { si: 'වෙන් නොකළ ඉතිරි ආහාර:', ta: 'முன்பதிவு செய்யாத மீதமுள்ள உணவுகள்:' },
    'Keep going to unlock your next reward!': { si: 'ඊළඟ ත්‍යාගය ලබාගැනීමට ඉදිරියට යන්න!', ta: 'அடுத்த வெகுமதியைப் பெற தொடர்ந்து செயல்படுங்கள்!' },
    'Every day counts. Your next check-in moves you forward!': { si: 'සෑම දවසක්ම වැදගත්. ඊළඟ පැමිණීම ඔබව ඉදිරියට ගෙන යයි!', ta: 'ஒவ்வொரு நாளும் முக்கியம். அடுத்த வருகை உங்களை முன்னேற்றும்!' },
    'Filter badges': { si: 'පදක්කම් පෙරහන් කරන්න', ta: 'பதக்கங்களை வடிகட்டவும்' },
    'Achievement badges': { si: 'ජයග්‍රහණ පදක්කම්', ta: 'சாதனைப் பதக்கங்கள்' },
    'Locked': { si: 'අගුළු දමා ඇත', ta: 'பூட்டப்பட்டுள்ளது' },
    'Streak gifts': { si: 'අඛණ්ඩ දින ත්‍යාග', ta: 'தொடர் நாள் பரிசுகள்' },
    'Badges and streaks sections': { si: 'පදක්කම් සහ අඛණ්ඩ දින කොටස්', ta: 'பதக்கங்கள் மற்றும் தொடர் நாட்கள் பகுதிகள்' },
    'No special dietary tags listed': { si: 'විශේෂ ආහාර සීමා නැත', ta: 'சிறப்பு உணவுக் குறிச்சொற்கள் இல்லை' },
    'Google Maps route from Hub to Outsider': { si: 'මධ්‍යස්ථානයේ සිට අසල්වැසියා දක්වා Google Maps මාර්ගය', ta: 'மையத்திலிருந்து அண்டைவருக்கான Google Maps பாதை' },
    'Open Google Maps': { si: 'Google Maps විවෘත කරන්න', ta: 'Google Maps-ஐ திறக்கவும்' },
    'Open Google Maps route': { si: 'Google Maps මාර්ගය විවෘත කරන්න', ta: 'Google Maps பாதையைத் திறக்கவும்' },
    'Food looks and smells fresh and safe': { si: 'ආහාරයේ පෙනුම සහ සුවඳ සාමාන්‍යයි', ta: 'உணவு தோற்றத்திலும் மணத்திலும் இயல்பாக உள்ளது' },
    'Estimated route · GPS not shared': { si: 'ඇස්තමේන්තුගත මාර්ගය · GPS බෙදාගෙන නැත', ta: 'மதிப்பிடப்பட்ட பாதை · GPS பகிரப்படவில்லை' },
    'Volunteer live location': { si: 'ස්වේච්ඡා සේවකයාගේ සජීවී ස්ථානය', ta: 'தன்னார்வலரின் நேரடி இடம்' },
    'Distance left': { si: 'ඉතිරි දුර', ta: 'மீதமுள்ள தூரம்' },
    'Estimated arrival': { si: 'ඇස්තමේන්තුගත පැමිණීම', ta: 'மதிப்பிடப்பட்ட வருகை' },
    'Last update': { si: 'අවසන් යාවත්කාලීනය', ta: 'கடைசி புதுப்பிப்பு' },
    'Share Phone GPS': { si: 'දුරකථන GPS බෙදාගන්න', ta: 'தொலைபேசி GPS-ஐப் பகிரவும்' },
    'Live GPS On': { si: 'සජීවී GPS සක්‍රියයි', ta: 'நேரடி GPS இயக்கத்தில் உள்ளது' },
    'Showing the estimated route until the volunteer device provides GPS.': { si: 'ස්වේච්ඡා සේවකයාගේ දුරකථනය GPS ලබාදෙන තෙක් ඇස්තමේන්තුගත මාර්ගය පෙන්වයි.', ta: 'தன்னார்வலரின் சாதனம் GPS வழங்கும் வரை மதிப்பிடப்பட்ட பாதை காட்டப்படும்.' },
    'Live GPS is unavailable; route estimate is shown': { si: 'සජීවී GPS නොමැත; ඇස්තමේන්තුගත මාර්ගය පෙන්වයි', ta: 'நேரடி GPS கிடைக்கவில்லை; மதிப்பிடப்பட்ட பாதை காட்டப்படுகிறது' },
    '1. Hub Allocation': { si: '1. මධ්‍යස්ථාන වෙන්කිරීම', ta: '1. மைய ஒதுக்கீடு' },
    '2. Outsiders (Receiver)': { si: '2. අසල්වැසියන් (ලබන්නා)', ta: '2. அண்டைவர்கள் (பெறுநர்)' },
    '3. Nearby Volunteer': { si: '3. අසල ස්වේච්ඡා සේවකයා', ta: '3. அருகிலுள்ள தன்னார்வலர்' },
    'Volunteer accepted · awaiting pickup': { si: 'ස්වේච්ඡා සේවකයා භාරගෙන ඇත · ලබාගැනීම බලාපොරොත්තුවෙන්', ta: 'தன்னார்வலர் ஏற்றுக்கொண்டார் · பெறுவதற்காக காத்திருக்கிறது' },
    'Arrived!': { si: 'පැමිණ ඇත!', ta: 'வந்துவிட்டார்!' },
    'Hub helper picking up': { si: 'මධ්‍යස්ථාන සහායකයා ලබාගනිමින් සිටී', ta: 'மைய உதவியாளர் பெற்றுக்கொள்கிறார்' },
    'Volunteer route to': { si: 'ස්වේච්ඡා සේවකයාගේ මාර්ගය:', ta: 'தன்னார்வலரின் பாதை:' },
    'Reading & Data': { si: 'කියවීම සහ දත්ත', ta: 'வாசிப்பு மற்றும் தரவு' },
    'Language': { si: 'භාෂාව', ta: 'மொழி' },
    'Guest': { si: 'අමුත්තා', ta: 'விருந்தினர்' },
    'Member': { si: 'සාමාජිකයා', ta: 'உறுப்பினர்' },
    'Scooter': { si: 'ස්කූටරය', ta: 'ஸ்கூட்டர்' },
    'Bicycle': { si: 'බයිසිකලය', ta: 'மிதிவண்டி' },
    'Car': { si: 'මෝටර් රථය', ta: 'கார்' },
    'Walking': { si: 'පයින්', ta: 'நடந்து' },
    'Food delivery progress': { si: 'ආහාර බෙදාහැරීමේ ප්‍රගතිය', ta: 'உணவு விநியோக முன்னேற்றம்' },
    'AI check failed': { si: 'AI පරීක්ෂාව අසාර්ථක විය', ta: 'AI சரிபார்ப்பு தோல்வியடைந்தது' },
    'On-site check: scan the collected containers with AI to auto-verify seal, food quality, and Safe-Until Clock.': { si: 'ස්ථානයේදී එකතු කළ බහාලුම් AI මගින් පරීක්ෂා කර මුද්‍රාව, දෘශ්‍ය තත්ත්වය සහ කාල සීමාව පරීක්ෂා කරන්න.', ta: 'சேகரிக்கப்பட்ட கொள்கலன்களின் மூடல், தோற்றத் தரம் மற்றும் பாதுகாப்பு நேரத்தை AI மூலம் சரிபார்க்கவும்.' },
    '1. Normal flow': { si: '1. සාමාන්‍ය ක්‍රියාවලිය', ta: '1. இயல்பான செயல்முறை' },
    '2. Unsafe blocked': { si: '2. අනාරක්ෂිත ආහාර අවහිර කිරීම', ta: '2. பாதுகாப்பற்ற உணவு தடுக்கப்பட்டது' },
    '3. No helper': { si: '3. සහායකයෙකු නැත', ta: '3. உதவியாளர் இல்லை' },
    '4. Hub rejects': { si: '4. මධ්‍යස්ථානය ප්‍රතික්ෂේප කරයි', ta: '4. மையம் நிராகரிக்கிறது' },
    '5. Offline / SMS': { si: '5. නොබැඳි / SMS', ta: '5. ஆஃப்லைன் / SMS' },
  };
  const translate = (text: string) => language === 'en' ? text : inline[text]?.[language] ?? text;
  const value: LanguageContextValue = {
    language,
    t: TRANSLATIONS[language],
    copy: UI_COPY[language],
    translate,
  };
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguageCopy(): LanguageContextValue {
  return useContext(LanguageContext);
}
