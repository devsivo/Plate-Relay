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
