import {
  BellRing,
  CalendarPlus,
  CheckSquare,
  ExternalLink,
  Square,
  Trash2,
} from 'lucide-react';
import { getStatusDisplay } from '../services/storageService.ts';
import type {
  AppScreen,
  DemoOpportunity,
  PrivacyConsentState,
  UserApplicationRecord,
} from '../shared/types.ts';

interface MyApplicationsScreenProps {
  opportunities: DemoOpportunity[];
  records: Record<string, UserApplicationRecord>;
  consent: PrivacyConsentState;
  onUpdateStatus: (opportunityId: string, statusText: string) => void;
  onToggleDocument: (opportunityId: string, docName: string) => void;
  onRemoveApplication: (opportunityId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

function daysUntilDeadline(deadlineIso: string): number {
  const target = new Date(`${deadlineIso}T23:59:59`);
  const now = new Date();
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function downloadReminderICS(opp: DemoOpportunity) {
  const cleanDate = opp.deadline.replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BolSaathi//Local Deadline Reminder//EN',
    'BEGIN:VEVENT',
    `UID:bolsaathi-${opp.id}@local`,
    `DTSTART;VALUE=DATE:${cleanDate}`,
    `SUMMARY:Deadline: ${opp.title} (${opp.provider})`,
    `DESCRIPTION:Check official portal ${opp.officialUrl}. Real jobs and scholarships never ask you to pay.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bolsaathi-reminder-${opp.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

const PRESET_USER_STATUSES = [
  '',
  'Draft Saved',
  'Applied on Official Portal',
  'Sandbox Application Recorded',
  'Documents Ready',
  'Interview Scheduled',
];

export function MyApplicationsScreen({
  opportunities,
  records,
  consent,
  onUpdateStatus,
  onToggleDocument,
  onRemoveApplication,
  onNavigate,
}: MyApplicationsScreenProps) {
  const savedItems = Object.values(records)
    .map((rec) => ({
      record: rec,
      opportunity: opportunities.find((o) => o.id === rec.opportunityId),
    }))
    .filter(
      (item): item is { record: UserApplicationRecord; opportunity: DemoOpportunity } =>
        Boolean(item.opportunity),
    )
    .sort((a, b) =>
      a.opportunity.deadline.localeCompare(b.opportunity.deadline),
    );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              My Applications & Deadlines
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Statuses reflect only what you record yourself. BolSaathi never invents live portal statuses.
            </p>
          </div>
          {!consent.consentGiven && (
            <button
              type="button"
              onClick={() => onNavigate('interview')}
              className="min-h-[40px] rounded-xl border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-900 hover:bg-orange-100"
            >
              Grant Consent to Persist Across Reloads
            </button>
          )}
        </div>

        {savedItems.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm font-bold text-slate-800">
              No saved or submitted opportunities yet.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Save opportunities from Discover or confirm an application draft in Apply to track deadlines and documents here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="mt-4 min-h-[44px] rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
            >
              Explore Opportunities
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {savedItems.map(({ record, opportunity }) => {
              const daysLeft = daysUntilDeadline(opportunity.deadline);
              const displayedStatus = getStatusDisplay(record);
              const docsCompleted = record.checkedDocs.length;
              const totalDocs = opportunity.requiredDocuments.length;

              return (
                <article
                  key={opportunity.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <span className="font-mono text-[11px] font-bold uppercase text-orange-700">
                        DEMO DATA – not a live opportunity.
                      </span>
                      <h2 className="mt-1 font-display text-base font-extrabold text-slate-900 sm:text-lg">
                        {opportunity.title}
                      </h2>
                      <p className="text-xs font-medium text-slate-600">
                        {opportunity.provider} · {opportunity.sourceDomain}
                      </p>
                    </div>

                    {/* Local Deadline Reminder */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-bold tabular-nums ${
                          daysLeft <= 14
                            ? 'border-orange-300 bg-orange-50 text-orange-900'
                            : 'border-blue-200 bg-blue-50 text-blue-900'
                        }`}
                      >
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {daysLeft >= 0
                            ? `${daysLeft}d left (${opportunity.deadline})`
                            : `Closed (${opportunity.deadline})`}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => downloadReminderICS(opportunity)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reminder (.ics)</span>
                      </button>
                    </div>
                  </div>

                  {/* User-Entered Status Display & Editor */}
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3.5 md:grid-cols-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Recorded Status
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {displayedStatus}
                      </p>
                      {record.sandboxReceiptId && (
                        <p className="mt-0.5 font-mono text-[11px] text-blue-700 tabular-nums">
                          Sandbox Receipt: {record.sandboxReceiptId}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`status-${opportunity.id}`}
                        className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                      >
                        Update Your Own Status Note
                      </label>
                      <select
                        id={`status-${opportunity.id}`}
                        value={record.userEnteredStatus ?? ''}
                        onChange={(e) =>
                          onUpdateStatus(opportunity.id, e.target.value)
                        }
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 focus:border-blue-600 focus:outline-none sm:text-xs"
                      >
                        {PRESET_USER_STATUSES.map((opt) => (
                          <option key={opt || 'none'} value={opt}>
                            {opt || 'Clear (Show official portal fallback)'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Document Checklist */}
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Document Checklist</span>
                      <span className="font-mono text-blue-700 tabular-nums">
                        {docsCompleted}/{totalDocs} Ready
                      </span>
                    </div>
                    <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {opportunity.requiredDocuments.map((doc) => {
                        const checked = record.checkedDocs.includes(doc);
                        return (
                          <li key={doc}>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleDocument(opportunity.id, doc)
                              }
                              className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs transition hover:border-blue-300"
                            >
                              {checked ? (
                                <CheckSquare
                                  className="h-4 w-4 shrink-0 text-blue-700"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Square
                                  className="h-4 w-4 shrink-0 text-slate-400"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={
                                  checked
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-800'
                                }
                              >
                                {doc}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Actions */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={opportunity.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50"
                    >
                      <span>Check Official Portal</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onRemoveApplication(opportunity.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
