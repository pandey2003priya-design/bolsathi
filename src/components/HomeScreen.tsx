import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Gauge,
  Languages,
  Mic,
  MicOff,
  Play,
  Radio,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import {
  SCRIPTED_DEMO_STEPS,
  type ScriptedDemoStep,
} from '../services/demoPipeline.ts';
import {
  FAILURE_RECOVERY_MESSAGE,
  LANGUAGE_LABELS,
  PLAYBACK_SPEEDS,
  type PlaybackSpeed,
  ttsProvider,
} from '../services/voiceService.ts';
import type {
  AppScreen,
  ConversationMessage,
  SupportedLanguage,
} from '../shared/types.ts';

interface HomeScreenProps {
  messages: ConversationMessage[];
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  isListening: boolean;
  isSpeaking: boolean;
  autoVoice: boolean;
  autoVoiceBlocked: boolean;
  onToggleAutoVoice: () => void;
  speechSupported: boolean;
  recognitionFailures: number;
  voiceError: string | null;
  liveTranscript: string;
  onChangeLiveTranscript: (val: string) => void;
  onToggleListening: () => void;
  onSubmitTranscript: (text: string, confidence?: number) => void;
  onReplayLast: () => void;
  onStopSpeaking: () => void;
  playbackSpeed: PlaybackSpeed;
  onChangePlaybackSpeed: (speed: PlaybackSpeed) => void;
  pendingReadback: string | null;
  pendingQuestion: string | null;
  sensitiveWarning: string | null;
  onConfirmReadback: (accepted: boolean) => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onRunDemoStep: (step: ScriptedDemoStep) => void;
  onRunAllDemoSteps: () => void;
  onDemoExternalRedirect: () => void;
  onNavigate: (screen: AppScreen) => void;
}

const WAVE_BAR_HEIGHTS = [38, 72, 95, 56, 86, 44, 92, 64, 78, 48, 88, 52];

export function HomeScreen({
  messages,
  language,
  onChangeLanguage,
  isListening,
  isSpeaking,
  autoVoice,
  autoVoiceBlocked,
  onToggleAutoVoice,
  speechSupported,
  recognitionFailures,
  voiceError,
  liveTranscript,
  onChangeLiveTranscript,
  onToggleListening,
  onSubmitTranscript,
  onReplayLast,
  onStopSpeaking,
  playbackSpeed,
  onChangePlaybackSpeed,
  pendingReadback,
  pendingQuestion,
  sensitiveWarning,
  onConfirmReadback,
  demoMode,
  onToggleDemoMode,
  onRunDemoStep,
  onRunAllDemoSteps,
  onDemoExternalRedirect,
  onNavigate,
}: HomeScreenProps) {
  const [textInput, setTextInput] = useState('');
  const voiceAvailability = ttsProvider.checkVoiceAvailability(language);

  const handleTranscriptProcess = () => {
    if (!liveTranscript.trim()) return;
    onSubmitTranscript(liveTranscript.trim(), undefined);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSubmitTranscript(textInput.trim(), 1.0);
    setTextInput('');
  };

  return (
    <div className="space-y-5">
      {/* Voice Hero Card */}
      <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
              BolSaathi Voice Assistant
            </h1>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Speak naturally in Hindi, Hinglish, English, Marathi, or Tamil — mixed speech works automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <label className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <Languages className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
              <span className="sr-only">Preferred language</span>
              <select
                value={language}
                onChange={(e) =>
                  onChangeLanguage(e.target.value as SupportedLanguage)
                }
                aria-label="Language selection"
                className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none sm:text-xs"
              >
                {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onToggleAutoVoice}
              aria-pressed={autoVoice}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
                autoVoice
                  ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50'
              }`}
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto-Voice {autoVoice ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDemoMode}
              aria-pressed={demoMode}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
                demoMode
                  ? 'border-orange-500 bg-orange-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo Mode {demoMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Missing Language Voice Pack Notice */}
        {voiceAvailability.notice && (
          <div
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>{voiceAvailability.notice}</span>
          </div>
        )}

        {/* Microphone + Animated Waveform */}
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50/70 to-white px-4 py-6 text-center">
          <button
            type="button"
            onClick={onToggleListening}
            aria-label={
              isListening ? 'Stop voice listening' : 'Tap microphone to speak'
            }
            className={`relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-lg transition-transform active:scale-95 focus:outline-none focus:ring-4 ${
              isListening
                ? 'bg-orange-600 ring-4 ring-orange-200'
                : 'bg-blue-700 hover:bg-blue-800 ring-4 ring-blue-100'
            }`}
          >
            {isListening ? (
              <MicOff className="h-10 w-10" aria-hidden="true" />
            ) : (
              <Mic className="h-10 w-10" aria-hidden="true" />
            )}
          </button>

          <p className="mt-3 text-sm font-bold text-slate-900">
            {!speechSupported
              ? 'Browser voice input unavailable — type or use Demo Mode below'
              : isSpeaking
                ? 'BolSaathi is speaking aloud… Auto-Voice resumes right after'
                : isListening
                  ? 'Auto-Voice connected — just speak naturally (no need to tap)'
                  : autoVoice && autoVoiceBlocked
                    ? 'Tap anywhere once or allow mic to start hands-free Auto-Voice'
                    : autoVoice
                      ? 'Auto-Voice connecting… speak anytime in your own words'
                      : 'Auto-Voice paused — tap mic or turn Auto-Voice ON to speak'}
          </p>

          {/* Animated Waveform */}
          <div
            aria-hidden="true"
            className="mt-4 flex h-10 items-center justify-center gap-1.5"
          >
            {WAVE_BAR_HEIGHTS.map((height, idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-full transition-colors ${
                  isListening || isSpeaking
                    ? 'waveform-bar bg-orange-500'
                    : 'bg-blue-200'
                }`}
                style={{
                  height: `${isListening || isSpeaking ? height : 26}%`,
                  animationDelay: `${idx * 70}ms`,
                }}
              />
            ))}
          </div>

          {/* Replay, Speed & Stop Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onReplayLast}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-blue-800 transition hover:bg-blue-50"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Replay Voice</span>
            </button>

            <div
              role="group"
              aria-label="Voice playback speed"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
            >
              <span className="inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-slate-600">
                <Gauge className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Speed</span>
              </span>
              {PLAYBACK_SPEEDS.map((speed) => {
                const active = playbackSpeed === speed;
                return (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onChangePlaybackSpeed(speed)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums transition ${
                      active
                        ? 'bg-blue-700 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-blue-50 hover:text-blue-800'
                    }`}
                  >
                    {speed}x
                  </button>
                );
              })}
            </div>

            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop Audio</span>
              </button>
            )}
          </div>
        </div>

        {/* Speech Failure Notice (strict 2-failure message) */}
        {(voiceError || recognitionFailures >= 2) && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-orange-300 bg-orange-50 p-3.5 text-sm font-medium text-orange-950"
          >
            {recognitionFailures >= 2 ? FAILURE_RECOVERY_MESSAGE : voiceError}
          </div>
        )}

        {/* Sensitive Data Warning */}
        {sensitiveWarning && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-900"
          >
            {sensitiveWarning}
          </div>
        )}

        {/* Live Editable Transcript Box */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="editable-transcript"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
            >
              <Edit3 className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              <span>Live Editable Transcript (edit any misheard words before processing)</span>
            </label>
          </div>
          <textarea
            id="editable-transcript"
            rows={2}
            value={liveTranscript}
            onChange={(e) => onChangeLiveTranscript(e.target.value)}
            placeholder="Your spoken words appear here. You can fix spelling/numbers before tapping Process..."
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:text-sm"
          />
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] text-slate-500">
              Tip: If mic confidence is low, critical fields stay marked Unconfirmed until you approve.
            </span>
            <button
              type="button"
              onClick={handleTranscriptProcess}
              disabled={!liveTranscript.trim()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Process Transcript</span>
            </button>
          </div>
        </div>

        {/* Readback Confirmation Card */}
        {pendingReadback && (
          <div className="mt-4 rounded-2xl border border-blue-300 bg-blue-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-800">
              Confirm What I Heard
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {pendingReadback}
            </p>
            {pendingQuestion && (
              <p className="mt-1.5 text-xs font-medium text-blue-900">
                Follow-up: {pendingQuestion}
              </p>
            )}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => onConfirmReadback(true)}
                className="min-h-[44px] w-full rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 sm:w-auto"
              >
                Haan, Sahi Hai (View Matches)
              </button>
              <button
                type="button"
                onClick={() => onConfirmReadback(false)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 sm:w-auto"
              >
                Edit in Profile
              </button>
            </div>
          </div>
        )}

        {/* Type Fallback Bar */}
        <form onSubmit={handleTextSubmit} className="mt-4 flex gap-2">
          <label htmlFor="text-fallback-input" className="sr-only">
            Type your career or scholarship question
          </label>
          <input
            id="text-fallback-input"
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Type in Hindi, Hinglish, English, Marathi, or Tamil..."
            className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={!textInput.trim()}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </section>

      {/* Interactive Scripted Demo Drawer */}
      {demoMode && (
        <section
          aria-labelledby="demo-panel-title"
          className="rounded-2xl border border-orange-300 bg-orange-50/70 p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="demo-panel-title"
                className="font-display text-base font-extrabold text-slate-900"
              >
                Interactive 5-Step Voice Pipeline Demo
              </h2>
              <p className="text-xs text-slate-700">
                Runs scripted utterances through the actual regex extractor, deterministic matcher, and sandbox adapter.
              </p>
            </div>
            <button
              type="button"
              onClick={onRunAllDemoSteps}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Run Full 5-Step Flow</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {SCRIPTED_DEMO_STEPS.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => onRunDemoStep(s)}
                className="flex flex-col items-start rounded-xl border border-orange-200 bg-white p-3 text-left transition hover:border-blue-400 hover:bg-blue-50/40"
              >
                <span className="font-mono text-[11px] font-bold text-orange-700">
                  Step {s.step} · {s.label} · conf {s.simulatedConfidence}
                </span>
                <span className="mt-1 text-xs font-semibold text-slate-900">
                  &ldquo;{s.utterance}&rdquo;
                </span>
                <span className="mt-1 text-[11px] text-slate-600">{s.note}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onDemoExternalRedirect}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              Test External Portal Redirect
            </button>
            <button
              type="button"
              onClick={() => onNavigate('interview')}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              Test Interview Question
            </button>
          </div>
        </section>
      )}

      {/* Conversation History */}
      <section
        aria-label="Conversation history"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-slate-700">
            Conversation Transcript
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            Go to Matches & Roadmap →
          </button>
        </div>

        <div className="mt-3 space-y-3">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[80%] ${
                    isUser
                      ? 'bg-blue-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-900'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-3 text-[11px] opacity-80">
                    <span className="font-bold">
                      {isUser ? 'You' : 'BolSaathi'} · {LANGUAGE_LABELS[msg.language]}
                    </span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  </div>
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
