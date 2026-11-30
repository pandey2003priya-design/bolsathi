import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { isVerifiedGovOpportunity } from '../services/matcher.ts';
import type { DemoOpportunity, MatchResult } from '../shared/types.ts';

interface OpportunityCardProps {
  result: MatchResult;
  isSaved: boolean;
  onSelectForApply: (opp: DemoOpportunity) => void;
  onToggleSave: (opp: DemoOpportunity) => void;
  onPracticeInterview: (opp: DemoOpportunity) => void;
}

export function OpportunityCard({
  result,
  isSaved,
  onSelectForApply,
  onToggleSave,
  onPracticeInterview,
}: OpportunityCardProps) {
  const { opportunity: opp, classification, satisfiedCriteria, unmetCriteria, unknownCriteria } =
    result;
  const verifiedGov = isVerifiedGovOpportunity(opp);

  const statusTone =
    classification === 'Matched'
      ? 'border-blue-200 bg-blue-50 text-blue-900'
      : classification === 'Information Needed'
        ? 'border-orange-200 bg-orange-50 text-orange-900'
        : 'border-slate-200 bg-slate-100 text-slate-700';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 sm:p-5">
      <div>
        {/* Demo Warning & Strict Verified Guard */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          {opp.is_demo && (
            <span className="font-mono text-[11px] font-bold uppercase tracking-wide text-orange-700">
              DEMO DATA – not a live opportunity.
            </span>
          )}
          <div className="flex items-center gap-2">
            {verifiedGov && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified
              </span>
            )}
            <span
              className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${statusTone}`}
            >
              {classification}
            </span>
          </div>
        </div>

        {/* Title & Provider */}
        <h3 className="mt-3 font-display text-base font-extrabold text-slate-900 sm:text-lg">
          {opp.title}
        </h3>
        <p className="mt-0.5 text-xs font-semibold text-slate-600">
          {opp.provider}
        </p>

        {/* Zero-Pill Structured Metadata Line */}
        <p className="mt-2 text-xs font-medium text-slate-700">
          <span className="uppercase font-bold text-blue-700">{opp.category}</span>
          {' · '}
          <span className="font-mono tabular-nums">{opp.benefit}</span>
          {' · '}
          <span>
            Deadline:{' '}
            <strong className="font-mono tabular-nums">{opp.deadline}</strong>
          </span>
          {' · '}
          <span className="text-slate-500">Source: {opp.sourceDomain}</span>
        </p>

        {/* Eligibility Summary */}
        <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
          <strong>Eligibility:</strong> {opp.eligibilitySummary}
        </p>

        {/* Deterministic Matching Explanation */}
        <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
          {satisfiedCriteria.map((item) => (
            <div key={item} className="flex items-start gap-1.5 text-slate-800">
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
          {unmetCriteria.map((item) => (
            <div key={item} className="flex items-start gap-1.5 text-red-800">
              <XCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
          {unknownCriteria.map((item) => (
            <div key={item} className="flex items-start gap-1.5 text-orange-900">
              <HelpCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-600"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Large Touch Actions */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={() => onSelectForApply(opp)}
          className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-800 sm:flex-1"
        >
          <span>
            {opp.submissionMode === 'sandbox'
              ? 'Prepare Draft (Apply)'
              : 'Official Portal Guide'}
          </span>
          {opp.submissionMode === 'external' && (
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleSave(opp)}
          aria-pressed={isSaved}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
            isSaved
              ? 'border-blue-700 bg-blue-50 text-blue-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={() => onPracticeInterview(opp)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-900 transition hover:bg-orange-100"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>Interview</span>
        </button>
      </div>
    </article>
  );
}
