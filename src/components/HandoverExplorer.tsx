import { useState } from 'react';
import { ClockCounterClockwise } from '@phosphor-icons/react';
import type { HandoverLogEntry, RelayDonation } from '../types';
import { useLanguageCopy } from '../logic/languageContext';

type ActorRole = HandoverLogEntry['actorRole'];

const roleColors: Record<ActorRole, string> = {
  Donor: 'bg-amber-100 text-amber-950',
  Volunteer: 'bg-sky-100 text-sky-950',
  'Hub Steward': 'bg-emerald-100 text-emerald-950',
  Neighbour: 'bg-violet-100 text-violet-950',
  'System Rule': 'bg-stone-200 text-stone-800',
};

function displayAction(action: string) {
  if (action.startsWith('Handed out to ')) return 'Supplied meal at Hub';
  return action.replace(/ \(#\d{4}\)$/u, '');
}

function displayDetail(detail: string) {
  return detail
    .replace(/ \((?:private code|first) #(?:\d{4}|undefined)\)/gu, '')
    .replace(/^Old code \d{4} released \((.+)\)\.$/u, '$1.');
}

interface HandoverExplorerProps {
  donations: RelayDonation[];
  activeDonation: RelayDonation | null;
}

export function HandoverExplorer({ donations, activeDonation }: HandoverExplorerProps) {
  const { copy, translate } = useLanguageCopy();
  const labels = copy.communityExtra;
  const [batchId, setBatchId] = useState('');
  const [role, setRole] = useState<ActorRole | null>(null);
  const batch = donations.find((donation) => donation.id === batchId) ?? activeDonation;
  const entries = batch?.handoverLog ?? [];
  const roleLabels: Record<ActorRole, string> = {
    Donor: copy.roles.names.donor,
    Volunteer: copy.roles.names.volunteer,
    'Hub Steward': copy.roles.names.hub,
    Neighbour: copy.roles.names.neighbour,
    'System Rule': labels.handoverSystemRole,
  };
  const counts = new Map<ActorRole, number>();
  for (const entry of entries) {
    counts.set(entry.actorRole, (counts.get(entry.actorRole) ?? 0) + 1);
  }
  const activeRole = role && counts.has(role) ? role : null;
  const visibleEntries = activeRole ? entries.filter((entry) => entry.actorRole === activeRole) : entries;
  const filterClass =
    'rounded-full border border-white/20 px-3 py-2 text-xs font-medium transition-colors hover:bg-white/15 aria-pressed:bg-white aria-pressed:text-[#1f1b16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300';

  return (
    <section aria-labelledby="handover-log-title" className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7]">
      <div className="space-y-4 bg-gradient-to-br from-[#172520] to-[#234639] p-5 text-[#fdfbf7]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="handover-log-title" className="flex items-center gap-2 text-base font-semibold !text-[#fdfbf7]">
            <ClockCounterClockwise className="size-5 text-emerald-300" aria-hidden="true" />
            {labels.handoverLogTitle}
          </h2>
          <span className="text-xs font-medium text-emerald-200">{labels.timestampedTag}</span>
        </div>
        {batch && (
          <label className="block space-y-1 text-xs font-medium">
            <span>{labels.handoverBatchLabel}</span>
            <select
              className="block w-full rounded-lg border border-white/25 bg-[#172520] px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
              value={batch.id}
              onChange={(event) => {
                setBatchId(event.target.value);
                setRole(null);
              }}
            >
              {donations.map((donation) => (
                <option key={donation.id} value={donation.id}>
                  {donation.title} · {donation.donorName} · {donation.cookedAtLabel}
                </option>
              ))}
            </select>
          </label>
        )}
        {entries.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={filterClass} aria-pressed={!activeRole} onClick={() => setRole(null)}>
              {labels.handoverAllRoles} · {entries.length}
            </button>
            {Array.from(counts, ([actorRole, count]) => (
              <button key={actorRole} type="button" className={filterClass} aria-pressed={activeRole === actorRole} onClick={() => setRole(actorRole)}>
                {roleLabels[actorRole]} · {count}
              </button>
            ))}
          </div>
        )}
      </div>

      {visibleEntries.length === 0 ? (
        <p className="p-5 text-sm text-[#5e554a]">{labels.noHandoverEvents}</p>
      ) : (
        <ol className="m-5 ml-6 space-y-4 border-l border-[#1f1b16]/15 pl-5">
          {visibleEntries.map((entry, index) => (
            <li key={entry.id} className="relative space-y-1">
              <span aria-hidden="true" className={`absolute -left-[26px] top-2 size-2.5 rounded-full ring-4 ring-[#fdfbf7] ${index === visibleEntries.length - 1 ? 'bg-[#15693b]' : 'bg-[#a4b7aa]'}`} />
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${roleColors[entry.actorRole]}`}>
                  {translate(roleLabels[entry.actorRole])}
                </span>
                <span className="font-mono text-xs text-[#5e554a]">{entry.timestamp}</span>
              </div>
              <p className="text-sm font-semibold text-[#1f1b16]">{translate(displayAction(entry.action))}</p>
              <p className="text-xs leading-relaxed text-[#5e554a]">{translate(displayDetail(entry.detail))}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
