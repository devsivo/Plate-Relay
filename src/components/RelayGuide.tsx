import { ArrowRight } from 'lucide-react';
import { relayGuide } from '../data/relayGuide';
import { useLanguageCopy } from '../logic/languageContext';
import type { MealOption, nextStep } from '../logic/relayTasks';

type OperationalRole = 'donor' | 'volunteer' | 'hub' | 'neighbour';

const ROLE_ORDER: OperationalRole[] = ['donor', 'volunteer', 'hub', 'neighbour'];

export function ActionStatusBanner({
  tone = 'action',
  badge,
  title,
  subtitle,
}: {
  tone?: 'action' | 'waiting' | 'done';
  badge?: string;
  title: string;
  subtitle?: string;
}) {
  const toneClasses =
    tone === 'done'
      ? 'border-[#15693b]/25 bg-[#eaf5ec] text-[#124b2b]'
      : tone === 'waiting'
      ? 'border-[#d6cfc2] bg-[#faf7f0] text-[#3a332b]'
      : 'border-[#15693b]/30 bg-white text-[#172B21] shadow-[0_6px_20px_-10px_rgba(21,105,59,0.22)]';

  const badgeClasses =
    tone === 'done'
      ? 'bg-[#15693b] text-white'
      : tone === 'waiting'
      ? 'bg-[#e7e0d3] text-[#4a4137]'
      : 'bg-[#F08A24] text-white';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 ${toneClasses}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {badge && (
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badgeClasses}`}>
              {badge}
            </span>
          )}
          <p className="text-sm sm:text-base font-bold leading-snug">{title}</p>
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm opacity-85 mt-0.5 leading-snug">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

export function WorkspaceRoleSwitcher({
  currentRole,
  taskCounts,
  nextTarget,
  onSelectRole,
}: {
  currentRole: OperationalRole;
  taskCounts: Record<OperationalRole, number>;
  nextTarget?: OperationalRole;
  onSelectRole: (role: OperationalRole) => void;
}) {
  const { copy, translate } = useLanguageCopy();
  return (
    <nav
      aria-label={translate('Switch role in relay')}
      className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#e3decb] bg-white/85 px-3 py-2 shadow-[0_2px_10px_rgba(23,43,33,0.03)]"
    >
      <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#5b695e] px-1.5">
        {translate('Relay steps')}:
      </span>
      <div className="flex flex-wrap items-center gap-1.5 flex-1">
        {ROLE_ORDER.map((role, index) => {
          const isCurrent = role === currentRole;
          const isNext = !isCurrent && nextTarget === role;
          const count = taskCounts[role] || 0;
          return (
            <button
              key={role}
              type="button"
              onClick={() => onSelectRole(role)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isCurrent
                  ? 'bg-[#195E38] text-white shadow-sm'
                  : isNext
                  ? 'border border-[#F08A24]/60 bg-[#fff7ed] text-[#9a3412] hover:bg-[#ffedd5]'
                  : 'border border-[#e5dfd0] bg-[#faf7f0] text-[#35473c] hover:bg-[#edf3ea]'
              }`}
            >
              <span
                className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                  isCurrent ? 'bg-white/20 text-white' : 'bg-[#e6ece3] text-[#195E38]'
                }`}
              >
                {index + 1}
              </span>
              <span>{copy.home.cards[role].title}</span>
              {count > 0 && (
                <span
                  className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums ${
                    isCurrent
                      ? 'bg-white text-[#195E38]'
                      : isNext
                      ? 'bg-[#F08A24] text-white'
                      : 'bg-[#195E38]/15 text-[#195E38]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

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
    <aside data-relay-guide tabIndex={-1} className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-[#b9d4bc] bg-[#eef7ec] px-4 py-2.5 text-sm text-[#164a31] shadow-[0_2px_10px_rgba(22,74,49,0.05)]">
      <div className="min-w-0 flex-auto basis-64 flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 rounded-full bg-[#164a31] px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white">
          {guide.demo}
        </span>
        <p className="leading-relaxed font-medium">{guide[step.message]}</p>
      </div>
      <button type="button" onClick={onOpen}
        className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full bg-[#164a31] hover:bg-[#113925] px-4 py-1.5 text-left text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer">
        <span>{copy.home.cards[step.target].title}</span>
        <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
      </button>
    </aside>
  );
}
