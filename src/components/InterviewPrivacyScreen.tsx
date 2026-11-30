import {
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  ShieldCheck,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import {
  buildInterviewQuestions,
  evaluateInterviewAnswer,
  type InterviewFeedback,
} from '../services/interviewService.ts';
import { GUARDIAN_CONSENT_PLACEHOLDER } from '../services/storageService.ts';
import { speechProvider, ttsProvider } from '../services/voiceService.ts';
import type {
  DemoOpportunity,
  PrivacyConsentState,
  StudentProfile,
  SupportedLanguage,
  UserApplicationRecord,
} from '../shared/types.ts';

interface InterviewPrivacyScreenProps {
  profile: StudentProfile;
  language: SupportedLanguage;
  selectedOpportunity: DemoOpportunity | null;
  consent: PrivacyConsentState;
  onUpdateConsent: (next: PrivacyConsentState) => void;
  onExportData: () => string;
  onDeleteAllData: () => void;
  applications: Record<string, UserApplicationRecord>;
}

export function InterviewPrivacyScreen({
  profile,
  language,
  selectedOpportunity,
  consent,
  onUpdateConsent,
  onExportData,
  onDeleteAllData,
  applications,
}: InterviewPrivacyScreenProps) {
  const questions = buildInterviewQuestions(profile, selectedOpportunity);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isRecordingAnswer, setIsRecordingAnswer] = useState(false);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const [showDataInspector, setShowDataInspector] = useState(false);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);

  const currentQuestion = questions[questionIndex % questions.length];
  const isUnder18 =
    typeof profile.age.value === 'number' && profile.age.value < 18;

  const handleListenAnswer = () => {
    if (isRecordingAnswer) {
      speechProvider.stopListening();
      setIsRecordingAnswer(false);
      return;
    }
    speechProvider.startListening(language, {
      onStart: () => setIsRecordingAnswer(true),
      onInterim: (t) => setAnswerText(t),
      onFinal: ({ transcript }) => {
        setAnswerText(transcript);
        setIsRecordingAnswer(false);
      },
      onError: () => setIsRecordingAnswer(false),
      onEnd: () => setIsRecordingAnswer(false),
    });
  };

  const handleEvaluate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    const res = evaluateInterviewAnswer(answerText, currentQuestion, language);
    setFeedback(res);
  };

  const handleDownloadExport = () => {
    const json = onExportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bolsaathi-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setPrivacyNotice('Exported your saved profile and applications as JSON.');
  };

  const handleDeleteAll = () => {
    onDeleteAllData();
    setPrivacyNotice('All saved BolSaathi local data and consent flags have been deleted.');
  };

  return (
    <div className="space-y-6">
      {/* One-Question-at-a-Time Interview Practice */}
      <section
        aria-labelledby="interview-heading"
        className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
              <MessageSquare className="h-4 w-4 text-orange-600" aria-hidden="true" />
              <span>One-Question-at-a-Time Practice</span>
            </div>
            <h1
              id="interview-heading"
              className="mt-1 font-display text-xl font-extrabold text-slate-900"
            >
              Interview Confidence Coach
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              {selectedOpportunity
                ? `Practicing for: ${selectedOpportunity.title}`
                : 'General student interview practice tailored to your profile.'}
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
            Question {(questionIndex % questions.length) + 1} of {questions.length}
          </span>
        </div>

        <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-base font-bold text-slate-900">
              {currentQuestion.question}
            </p>
            <button
              type="button"
              onClick={() => ttsProvider.speak(currentQuestion.question, language)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-50 whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Hear Question</span>
            </button>
          </div>
          <p className="mt-2 text-xs font-medium text-blue-900">
            Hint: {currentQuestion.focusHint}
          </p>
        </div>

        <form onSubmit={handleEvaluate} className="mt-4 space-y-3">
          <label
            htmlFor="interview-answer"
            className="block text-xs font-bold text-slate-700"
          >
            Your Practice Answer (speak or type in Hindi, Hinglish, English, Marathi, or Tamil)
          </label>
          <textarea
            id="interview-answer"
            rows={3}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Speak your answer or type 2–4 sentences here..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm"
          />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={handleListenAnswer}
                className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition sm:w-auto ${
                  isRecordingAnswer
                    ? 'bg-orange-600'
                    : 'bg-blue-700 hover:bg-blue-800'
                }`}
              >
                {isRecordingAnswer ? (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isRecordingAnswer ? 'Stop Mic' : 'Speak Answer'}
                </span>
              </button>

              <button
                type="submit"
                disabled={!answerText.trim()}
                className="min-h-[46px] w-full rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700 disabled:bg-slate-300 sm:w-auto"
              >
                Get Clarity, Relevance & Structure Feedback
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => {
                  setQuestionIndex(
                    (prev) => (prev - 1 + questions.length) % questions.length,
                  );
                  setAnswerText('');
                  setFeedback(null);
                }}
                aria-label="Previous question"
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuestionIndex((prev) => (prev + 1) % questions.length);
                  setAnswerText('');
                  setFeedback(null);
                }}
                aria-label="Next question"
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        {feedback && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <h2 className="font-display text-sm font-extrabold text-slate-900">
              Supportive Feedback
            </h2>
            <dl className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                <dt className="font-bold text-blue-700">Clarity</dt>
                <dd className="mt-1 text-slate-700">{feedback.clarity}</dd>
              </div>
              <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                <dt className="font-bold text-blue-700">Relevance</dt>
                <dd className="mt-1 text-slate-700">{feedback.relevance}</dd>
              </div>
              <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                <dt className="font-bold text-blue-700">Structure</dt>
                <dd className="mt-1 text-slate-700">{feedback.structure}</dd>
              </div>
            </dl>
            <p className="mt-3 font-medium text-slate-800">
              {feedback.encouragement}
            </p>
          </div>
        )}
      </section>

      {/* Consent & Privacy Data Controls */}
      <section
        aria-labelledby="privacy-heading"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
          <Lock className="h-4 w-4 text-orange-600" aria-hidden="true" />
          <span>Consent & Local-Only Privacy</span>
        </div>
        <h2
          id="privacy-heading"
          className="mt-1 font-display text-xl font-extrabold text-slate-900"
        >
          Your Data Controls
        </h2>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          BolSaathi runs 100% locally in your browser. Zero raw audio is recorded or uploaded, and we never ask for Aadhaar, PAN, or bank details.
        </p>

        {/* Explicit Consent Switches */}
        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={consent.consentGiven}
              onChange={(e) =>
                onUpdateConsent({
                  ...consent,
                  consentGiven: e.target.checked,
                  consentUpdatedAt: new Date().toISOString(),
                })
              }
              className="mt-1 h-5 w-5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <div className="text-xs">
              <span className="block font-bold text-slate-900">
                Explicit Consent to Save Locally (localStorage)
              </span>
              <span className="mt-0.5 block text-slate-600">
                Allow BolSaathi to save your profile, application checklists, and roadmap progress inside this browser only. Turn off anytime to keep everything session-only.
              </span>
            </div>
          </label>

          <label
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
              isUnder18 && !consent.guardianConsentGiven
                ? 'border-orange-300 bg-orange-50'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              checked={consent.guardianConsentGiven}
              onChange={(e) =>
                onUpdateConsent({
                  ...consent,
                  guardianConsentGiven: e.target.checked,
                  consentUpdatedAt: new Date().toISOString(),
                })
              }
              className="mt-1 h-5 w-5 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <div className="text-xs">
              <span className="block font-bold text-slate-900">
                Guardian Consent (Required if age &lt; 18) ·{' '}
                <span className="text-orange-700">
                  {GUARDIAN_CONSENT_PLACEHOLDER}
                </span>
              </span>
              <span className="mt-0.5 block text-slate-600">
                {isUnder18
                  ? `Your profile age is ${profile.age.value} (< 18). Parent/guardian consent must be checked before saving.`
                  : 'Required only when student age is under 18 years.'}
              </span>
            </div>
          </label>
        </div>

        {/* View / Export / Delete */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={() => setShowDataInspector((v) => !v)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>{showDataInspector ? 'Hide Saved Data' : 'View Saved Data'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadExport}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export Data (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteAll}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete All Data</span>
          </button>
        </div>

        {privacyNotice && (
          <p
            role="status"
            className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-900"
          >
            {privacyNotice}
          </p>
        )}

        {showDataInspector && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Local Browser Snapshot ({Object.keys(applications).length} application record(s))
            </p>
            <pre className="max-h-72 overflow-auto font-mono text-[11px] leading-relaxed">
              {onExportData()}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
