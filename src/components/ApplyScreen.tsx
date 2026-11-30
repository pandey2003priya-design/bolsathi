import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Mic,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  EXTERNAL_REDIRECT_NOTICE,
  mockSubmissionAdapter,
  type SubmissionResult,
} from '../services/submissionAdapter.ts';
import { ttsProvider } from '../services/voiceService.ts';
import type {
  AppScreen,
  DemoOpportunity,
  StudentProfile,
  SupportedLanguage,
} from '../shared/types.ts';

interface ApplyScreenProps {
  opportunity: DemoOpportunity | null;
  profile: StudentProfile;
  language: SupportedLanguage;
  onSubmissionConfirmed: (
    opp: DemoOpportunity,
    result: SubmissionResult,
  ) => void;
  onCancelDraft: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function ApplyScreen({
  opportunity,
  profile,
  language,
  onSubmissionConfirmed,
  onCancelDraft,
  onNavigate,
}: ApplyScreenProps) {
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] =
    useState<SubmissionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [spokenConfirmText, setSpokenConfirmText] = useState('');

  if (!opportunity) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <FileText className="mx-auto h-10 w-10 text-blue-700" aria-hidden="true" />
        <h1 className="mt-3 font-display text-xl font-extrabold text-slate-900">
          No Application Draft Active
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Say &ldquo;Apply karo&rdquo; on Home or select an opportunity from Discover to review the full readback before confirming.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('discover')}
          className="mt-4 min-h-[44px] rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          Browse Opportunities
        </button>
      </section>
    );
  }

  const isSandbox = opportunity.submissionMode === 'sandbox';

  const readbackScript = isSandbox
    ? `Application draft readback: ${opportunity.title} at ${opportunity.provider}. Benefit: ${opportunity.benefit}. Deadline: ${opportunity.deadline}. Your profile: ${profile.qualification.value ?? 'Qualification not set'} ${profile.field.value ?? ''}, location ${profile.location.value ?? profile.state.value ?? 'not set'}. SANDBOX – no real application sent. Say Yes or tap Confirm Submission to proceed, or Cancel.`
    : `${EXTERNAL_REDIRECT_NOTICE} Opportunity: ${opportunity.title} on ${opportunity.sourceDomain}. Required documents: ${opportunity.requiredDocuments.join(', ')}.`;

  const handleConfirmSandbox = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await mockSubmissionAdapter.submit(opportunity, profile, true);
      setSubmissionResult(res);
      onSubmissionConfirmed(opportunity, res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete sandbox submission.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoicePhraseConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = spokenConfirmText.trim().toLowerCase();
    if (/^(yes|haan|han|confirm|sahi hai|हाँ)$/i.test(cleaned)) {
      void handleConfirmSandbox();
      setSpokenConfirmText('');
    } else if (/^(no|nahi|cancel|नहीं)$/i.test(cleaned)) {
      onCancelDraft();
      setSpokenConfirmText('');
    } else {
      setErrorMsg(
        'Please say or type "Yes" / "Haan" / "Confirm" to submit, or "Cancel" to stop.',
      );
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="font-mono text-xs font-bold uppercase text-orange-700">
              {isSandbox
                ? mockSubmissionAdapter.label
                : 'External Official Portal Flow'}
            </span>
            <h1 className="mt-1 font-display text-xl font-extrabold text-slate-900">
              {opportunity.title}
            </h1>
            <p className="text-xs font-semibold text-slate-600">
              {opportunity.provider} · Source: {opportunity.sourceDomain} · Deadline:{' '}
              <span className="font-mono tabular-nums">{opportunity.deadline}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => ttsProvider.speak(readbackScript, language)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>Read Full Draft Aloud</span>
          </button>
        </div>

        {/* Full Draft Readback Box */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Full Consequential Details Readback
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Opportunity</dt>
              <dd className="font-bold text-slate-900">{opportunity.title}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Benefit / Stipend</dt>
              <dd className="font-mono font-bold text-slate-900 tabular-nums">
                {opportunity.benefit}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Qualification & Field</dt>
              <dd className="font-bold text-slate-900">
                {profile.qualification.value ?? 'Not provided'}{' '}
                {profile.field.value ? `· ${profile.field.value}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Location / State</dt>
              <dd className="font-bold text-slate-900">
                {profile.location.value ?? 'Not set'}{' '}
                {profile.state.value ? `(${profile.state.value})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Family Income</dt>
              <dd className="font-mono font-bold text-slate-900 tabular-nums">
                {profile.familyIncomeINR.value !== undefined
                  ? `₹${profile.familyIncomeINR.value.toLocaleString('en-IN')}/yr`
                  : 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Fee Check</dt>
              <dd className="font-bold text-orange-800">
                ₹0 — Real jobs and scholarships never ask you to pay.
              </dd>
            </div>
          </dl>
        </div>

        {/* Required Documents Checklist Preview */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Documents Needed
          </h2>
          <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
            {opportunity.requiredDocuments.map((doc) => (
              <li key={doc} className="flex items-center gap-2">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0 text-blue-700"
                  aria-hidden="true"
                />
                <span>{doc}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Branch: Sandbox vs External Official Redirect */}
        {isSandbox ? (
          <div className="mt-5 rounded-2xl border border-blue-300 bg-blue-50/70 p-4">
            {!submissionResult ? (
              <>
                <p className="text-sm font-bold text-slate-900">
                  Explicit Confirmation Required
                </p>
                <p className="mt-1 text-xs text-slate-700">
                  Review every detail above. Confirming sends only to the local demo sandbox ({mockSubmissionAdapter.label}).
                </p>

                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmSandbox}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-800 disabled:bg-slate-400 sm:w-auto"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {submitting ? 'Submitting to Sandbox...' : 'Confirm Submission'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onCancelDraft}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 sm:w-auto"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>

                {/* Spoken/Typed Yes Confirmation Shortcut */}
                <form
                  onSubmit={handleVoicePhraseConfirm}
                  className="mt-4 flex flex-col gap-2 border-t border-blue-200 pt-3 sm:flex-row"
                >
                  <label htmlFor="confirm-phrase" className="sr-only">
                    Type Yes, Haan, or Cancel
                  </label>
                  <input
                    id="confirm-phrase"
                    type="text"
                    value={spokenConfirmText}
                    onChange={(e) => setSpokenConfirmText(e.target.value)}
                    placeholder='Or say/type "Yes" / "Haan" / "Cancel"'
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 sm:text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 text-xs font-bold text-white hover:bg-orange-700"
                  >
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirm Command</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-extrabold text-blue-900">
                  {submissionResult.message}
                </p>
                <p className="font-mono text-xs text-slate-700 tabular-nums">
                  Receipt: {submissionResult.sandboxReceiptId}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('applications')}
                  className="mt-2 min-h-[44px] rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  Open My Applications →
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-orange-300 bg-orange-50 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-orange-700"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-extrabold text-orange-950">
                  {EXTERNAL_REDIRECT_NOTICE}
                </p>
                <ol className="mt-2 space-y-1 text-xs text-orange-900">
                  <li>1. Keep your required documents ready from the checklist above.</li>
                  <li>2. Tap the official link below to open {opportunity.sourceDomain} in a new tab.</li>
                  <li>3. Never pay any agent or fee, then update your status in My Applications.</li>
                </ol>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
              <a
                href={opportunity.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700 sm:w-auto"
              >
                <span className="truncate">Open Official Portal ({opportunity.sourceDomain})</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onCancelDraft}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 sm:w-auto"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <p role="alert" className="mt-3 text-xs font-bold text-red-700">
            {errorMsg}
          </p>
        )}
      </section>
    </div>
  );
}
