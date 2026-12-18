import { ArrowRight } from 'lucide-react';
import { relayGuide } from '../data/relayGuide';
import { useLanguageCopy } from '../logic/languageContext';
import type { MealOption, nextStep } from '../logic/relayTasks';

export function MealSwitcher({ options, value, onSelect }: {
  options: MealOption[];
  value: string;
  onSelect: (id: string) => void;
}) {
  const { copy, language } = useLanguageCopy();
  if (options.length < 2) return null;
  return (
    <label className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold">
      {copy.neighbourExtra.chooseMeal}
      <select
        value={value}
        onChange={e => onSelect(e.target.value)}
        className="min-h-11 min-w-0 max-w-full flex-auto rounded-xl border border-[#9fb8a7] bg-white px-3 text-base"
      >
        {options.map(({ donation, status }) => (
          <option key={donation.id} value={donation.id}>
            #{donation.id.split('-').pop()} · {donation.title} · {relayGuide[language][status]} · {donation.hubName}
          </option>
        ))}
      </select>
    </label>
  );
}

type Step = NonNullable<ReturnType<typeof nextStep>> | { message: 'start'; target: 'donor' };

export function RelayGuide({ step, onOpen }: { step: Step; onOpen: () => void }) {
  const { copy, language } = useLanguageCopy();
  const guide = relayGuide[language];
  return (
    <aside data-relay-guide tabIndex={-1} className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border border-[#cbdccf] bg-[#eff7ed] px-4 py-2 text-sm text-[#164a31]">
      <p className="min-w-0 flex-auto basis-64 leading-relaxed">{guide[step.message]}</p>
      <button type="button" onClick={onOpen}
        className="inline-flex min-h-11 max-w-full items-center gap-2 text-left font-semibold underline underline-offset-4">
        {guide.demo} · {copy.home.cards[step.target].title}
        <ArrowRight size={18} className="shrink-0" aria-hidden="true" />
      </button>
    </aside>
  );
}
