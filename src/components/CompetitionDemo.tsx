import { useState } from 'react';
import { createDemoScenario } from '../data/mockData';
import { useLanguageCopy } from '../logic/languageContext';
import type { ResolvedLocation } from '../logic/location';

const COPY = {
  en: {
    title: 'Try a sample relay',
    intro: 'Follow a donation through four roles or see why a listing is blocked. These examples use sample data.',
    normal: 'Follow a donation',
    blocked: 'See a blocked listing',
    close: 'Close example',
    donor: (portions: number, minutes: number) =>
      `A café offers ${portions} portions of vegetable rice and curry. The Safe-Until Clock starts with ${minutes} minutes left.`,
    volunteer: (minutes: number) => `A volunteer checks the seal, food condition and clock before a ${minutes}-minute trip.`,
    hub: 'The hub checks the seal, food condition and clock again before confirming portions.',
    neighbour: 'A neighbour collects a meal using a four-digit Plate Pass.',
    unsafe: 'The safety rule blocks the raw fish tray before it can be offered to a volunteer.',
  },
  si: {
    title: 'ආදර්ශ ආහාර බෙදාදීමක් බලන්න',
    intro: 'භූමිකා හතර හරහා ආහාර පරිත්‍යාගයක් අනුගමනය කරන්න, නැත්නම් පරිත්‍යාගයක් අවහිර වන්නේ ඇයිදැයි බලන්න. මෙහි භාවිත වන්නේ ආදර්ශ දත්තයි.',
    normal: 'පරිත්‍යාගයක් අනුගමනය කරන්න',
    blocked: 'අවහිර කළ පරිත්‍යාගයක් බලන්න',
    close: 'උදාහරණය වසන්න',
    donor: (portions: number, minutes: number) =>
      `ආපනශාලාවක් එළවළු බත් සහ ව්‍යංජන කොටස් ${portions}ක් ලබා දෙයි. ආරක්ෂිත කාලය අවසන් වීමට මිනිත්තු ${minutes}ක් ඉතිරිව ඇත.`,
    volunteer: (minutes: number) => `ස්වේච්ඡා සේවකයා මිනිත්තු ${minutes}ක ගමනට පෙර මුද්‍රාව, ආහාරයේ තත්ත්වය සහ ඉතිරි කාලය පරීක්ෂා කරයි.`,
    hub: 'කොටස් තහවුරු කිරීමට පෙර මධ්‍යස්ථානය මුද්‍රාව, ආහාරයේ තත්ත්වය සහ ඉතිරි කාලය යළි පරීක්ෂා කරයි.',
    neighbour: 'අසල්වැසියෙක් ඉලක්කම් හතරක Plate Pass කේතයකින් ආහාර වේල ලබා ගනී.',
    unsafe: 'අමු මාළු ස්වේච්ඡා සේවකයෙකුට පැවරීමට පෙර ආරක්ෂක නීතිය මඟින් අවහිර කරයි.',
  },
  ta: {
    title: 'மாதிரி உணவுப் பரிமாற்றத்தைப் பாருங்கள்',
    intro: 'நான்கு பாத்திரங்கள் வழியாக ஒரு நன்கொடையைப் பின்தொடருங்கள் அல்லது அது ஏன் தடுக்கப்படுகிறது என்பதைப் பாருங்கள். இவை மாதிரித் தரவைப் பயன்படுத்துகின்றன.',
    normal: 'நன்கொடையைப் பின்தொடருங்கள்',
    blocked: 'தடுக்கப்பட்ட நன்கொடையைப் பாருங்கள்',
    close: 'உதாரணத்தை மூடு',
    donor: (portions: number, minutes: number) =>
      `ஒரு உணவகம் ${portions} காய்கறிச் சாதம் மற்றும் கறிப் பகுதிகளை வழங்குகிறது. பாதுகாப்புக் காலத்தில் ${minutes} நிமிடங்கள் மீதமுள்ளன.`,
    volunteer: (minutes: number) => `தன்னார்வலர் ${minutes} நிமிடப் பயணத்திற்கு முன் முத்திரை, உணவின் நிலை மற்றும் மீதமுள்ள நேரத்தைச் சரிபார்க்கிறார்.`,
    hub: 'பகுதிகளை உறுதிசெய்யும் முன் மையம் முத்திரை, உணவின் நிலை மற்றும் மீதமுள்ள நேரத்தை மீண்டும் சரிபார்க்கிறது.',
    neighbour: 'அண்டைவர் நான்கு இலக்க Plate Pass குறியீட்டைப் பயன்படுத்தி உணவைப் பெறுகிறார்.',
    unsafe: 'பச்சை மீன் தட்டு தன்னார்வலருக்கு வழங்கப்படும் முன்பே பாதுகாப்பு விதியால் தடுக்கப்படுகிறது.',
  },
};

type DemoCase = 'normal' | 'unsafe_listing';

export function CompetitionDemo({ location }: { location: ResolvedLocation }) {
  const { language, copy } = useLanguageCopy();
  const labels = COPY[language];
  const [example, setExample] = useState<{
    kind: DemoCase;
    donation: ReturnType<typeof createDemoScenario>['donation'];
  } | null>(null);

  function selectExample(kind: DemoCase) {
    setExample({ kind, donation: createDemoScenario(kind, location).donation });
  }

  const descriptions = example?.kind === 'normal'
    ? [
        [copy.roles.names.donor, labels.donor(example.donation.portionsPosted, example.donation.minutesRemaining)],
        [copy.roles.names.volunteer, labels.volunteer(example.donation.legEtaMinutes)],
        [copy.roles.names.hub, labels.hub],
        [copy.roles.names.neighbour, labels.neighbour],
      ]
    : [];

  return (
    <section aria-labelledby="competition-demo-heading" className="rounded-2xl border border-[#15693b]/20 bg-[#fdfbf7] p-4 sm:p-5">
      <h2 id="competition-demo-heading" className="font-display text-lg font-semibold text-[#1f1b16]">
        {labels.title}
      </h2>
      <p className="mt-1 text-sm text-[#5e554a]">{labels.intro}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={example?.kind === 'normal'} aria-controls="competition-demo-result"
          onClick={() => selectExample('normal')}
          className="pr-btn min-h-11 rounded-xl bg-[#15693b] px-4 text-sm font-semibold text-white hover:bg-[#115530]">
          {labels.normal}
        </button>
        <button type="button" aria-pressed={example?.kind === 'unsafe_listing'} aria-controls="competition-demo-result"
          onClick={() => selectExample('unsafe_listing')}
          className="pr-btn min-h-11 rounded-xl border border-[#15693b]/35 px-4 text-sm font-semibold text-[#15693b] hover:bg-[#15693b]/10">
          {labels.blocked}
        </button>
        {example && (
          <button type="button" onClick={() => setExample(null)}
            className="pr-btn min-h-11 rounded-xl px-3 text-sm font-medium text-[#5e554a] underline">
            {labels.close}
          </button>
        )}
      </div>
      <div id="competition-demo-result" aria-live="polite">
        {example?.kind === 'normal' && (
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {descriptions.map(([role, description]) => (
              <li key={role} className="rounded-xl bg-[#f0f5ef] p-3 text-sm text-[#1f1b16]">
                <strong className="block text-[#15693b]">{role}</strong>
                <p className="mt-1">{description}</p>
              </li>
            ))}
          </ol>
        )}
        {example?.donation.stage === 'blocked_unsafe' && (
          <p className="mt-4 rounded-xl bg-[#fef2f2] p-3 text-sm text-[#7f1d1d]">{labels.unsafe}</p>
        )}
      </div>
    </section>
  );
}
