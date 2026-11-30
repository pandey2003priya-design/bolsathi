import type { SupportedLanguage } from '../shared/types.ts';

export const INITIAL_GREETING =
  'नमस्ते! मैं BolSaathi हूँ। मैं जॉब, इंटर्नशिप, अप्रेंटिसशिप और स्कॉलरशिप ढूँढने में मदद कर सकता हूँ। आप क्या ढूँढ रहे हैं?';

export const FAILURE_RECOVERY_MESSAGE =
  'आसपास के शोर की वजह से मैं साफ़ नहीं सुन पा रहा। कृपया दोबारा बोलें, माइक के पास आएँ, या टाइप करें।';

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  hi: 'हिन्दी (Hindi)',
  hinglish: 'Hinglish',
  en: 'English (India)',
  mr: 'मराठी (Marathi)',
  ta: 'தமிழ் (Tamil)',
};

export interface SpeechResultPayload {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionCallbacks {
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal?: (payload: SpeechResultPayload) => void;
  onEnd?: () => void;
  onError?: (friendlyMessage: string, errorCode: string, failureCount: number) => void;
}

export interface SpeechListenOptions {
  silentNoSpeech?: boolean;
}

export interface SpeechProvider {
  readonly name: string;
  isSupported(): boolean;
  startListening(
    language: SupportedLanguage,
    callbacks: SpeechRecognitionCallbacks,
    options?: SpeechListenOptions,
  ): void;
  stopListening(): void;
  getConsecutiveFailures(): number;
  resetFailures(): void;
}

export interface VoiceAvailability {
  available: boolean;
  matchedVoiceName?: string;
  notice?: string;
}

export type PlaybackSpeed = 0.75 | 1 | 1.5;

export const PLAYBACK_SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.5];

export interface TTSProvider {
  readonly name: string;
  isSupported(): boolean;
  setRate(rate: PlaybackSpeed): void;
  getRate(): PlaybackSpeed;
  checkVoiceAvailability(language: SupportedLanguage): VoiceAvailability;
  speak(
    text: string,
    language: SupportedLanguage,
    onStateChange?: (speaking: boolean) => void,
  ): void;
  stop(): void;
  replay(
    language?: SupportedLanguage,
    onStateChange?: (speaking: boolean) => void,
  ): void;
  getLastSpokenText(): string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function mapLanguageToLocale(language: SupportedLanguage): string {
  switch (language) {
    case 'hi':
    case 'hinglish':
      return 'hi-IN';
    case 'mr':
      return 'mr-IN';
    case 'ta':
      return 'ta-IN';
    case 'en':
    default:
      return 'en-IN';
  }
}

function mapRecognitionError(
  code: string,
  language: SupportedLanguage,
  failureCount: number,
): string {
  if (failureCount >= 2) {
    return FAILURE_RECOVERY_MESSAGE;
  }
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    return language === 'hi'
      ? 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग में माइक चालू करें या नीचे टाइप करें।'
      : 'Microphone access is off. Please allow the mic in browser settings or type below.';
  }
  if (code === 'audio-capture') {
    return language === 'hi'
      ? 'डिवाइस पर माइक्रोफ़ोन नहीं मिला। आप नीचे टाइप करके आसानी से बात कर सकते हैं।'
      : 'No microphone was found on this device. You can type your request below instead.';
  }
  if (code === 'network') {
    return language === 'hi'
      ? 'वॉइस पहचान के लिए नेटवर्क धीमा है। आप नीचे लिखकर भी सर्च कर सकते हैं।'
      : 'Network is unstable for voice input. You can type directly below without waiting.';
  }
  if (code === 'no-speech') {
    return language === 'hi'
      ? 'आवाज़ साफ़ नहीं मिली। कृपया माइक के पास आकर दोबारा बोलें या टाइप करें।'
      : 'No speech was captured. Please tap the mic again and speak close to the mic, or type below.';
  }
  return language === 'hi'
    ? 'माइक से आवाज़ लेने में दिक्कत आई। कृपया दोबारा कोशिश करें या टाइप करें।'
    : 'Voice input could not capture audio. Please try again or type below.';
}

export class BrowserWebSpeechProvider implements SpeechProvider {
  readonly name = 'Web Speech API (Browser)';
  private recognition: SpeechRecognitionInstance | null = null;
  private latestTranscript = '';
  private latestConfidence: number | undefined;
  private deliveredFinal = false;
  private consecutiveFailures = 0;

  isSupported(): boolean {
    return getSpeechRecognitionCtor() !== null;
  }

  getConsecutiveFailures(): number {
    return this.consecutiveFailures;
  }

  resetFailures(): void {
    this.consecutiveFailures = 0;
  }

  startListening(
    language: SupportedLanguage,
    callbacks: SpeechRecognitionCallbacks,
    options?: SpeechListenOptions,
  ): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      this.consecutiveFailures += 1;
      const msg =
        this.consecutiveFailures >= 2
          ? FAILURE_RECOVERY_MESSAGE
          : 'Browser speech input is unavailable here. Please type your message in the box below.';
      callbacks.onError?.(msg, 'unsupported', this.consecutiveFailures);
      return;
    }

    this.stopListening();
    this.latestTranscript = '';
    this.latestConfidence = undefined;
    this.deliveredFinal = false;

    try {
      const rec = new Ctor();
      // Hindi / Hinglish automatically uses hi-IN which picks up mixed Hindi + English words in Chrome/Android
      rec.lang = mapLanguageToLocale(language);
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        callbacks.onStart?.();
      };

      rec.onresult = (event) => {
        let interim = '';
        let finalText = '';
        let confidenceSum = 0;
        let confidenceCount = 0;

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const alt = result?.[0];
          const text = alt?.transcript ?? '';
          const conf = alt?.confidence;
          if (typeof conf === 'number' && conf > 0) {
            confidenceSum += conf;
            confidenceCount += 1;
          }
          if (result.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }

        const avgConfidence =
          confidenceCount > 0 ? confidenceSum / confidenceCount : undefined;
        const combined = (finalText || interim).trim();
        if (combined) {
          this.latestTranscript = combined;
          this.latestConfidence = avgConfidence;
          callbacks.onInterim?.(combined);
        }

        if (finalText.trim()) {
          this.deliveredFinal = true;
          this.consecutiveFailures = 0;
          callbacks.onFinal?.({
            transcript: finalText.trim(),
            confidence: avgConfidence,
          });
        }
      };

      rec.onerror = (event) => {
        if (event.error === 'aborted') return;
        if (event.error === 'no-speech' && options?.silentNoSpeech) {
          callbacks.onError?.('', 'no-speech', this.consecutiveFailures);
          return;
        }
        this.consecutiveFailures += 1;
        callbacks.onError?.(
          mapRecognitionError(event.error, language, this.consecutiveFailures),
          event.error,
          this.consecutiveFailures,
        );
      };

      rec.onend = () => {
        if (!this.deliveredFinal && this.latestTranscript.trim()) {
          this.deliveredFinal = true;
          this.consecutiveFailures = 0;
          callbacks.onFinal?.({
            transcript: this.latestTranscript.trim(),
            confidence: this.latestConfidence,
          });
        }
        this.recognition = null;
        callbacks.onEnd?.();
      };

      this.recognition = rec;
      rec.start();
    } catch {
      this.consecutiveFailures += 1;
      callbacks.onError?.(
        this.consecutiveFailures >= 2
          ? FAILURE_RECOVERY_MESSAGE
          : 'Could not start voice listening. You can type your request below.',
        'start_failed',
        this.consecutiveFailures,
      );
    }
  }

  stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore if recognition already stopped
      }
      this.recognition = null;
    }
  }
}

function splitSpeechChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const sentences = cleaned.match(/[^।.!?\n]+[।.!?\n]?/g) ?? [cleaned];
  const chunks: string[] = [];
  let buffer = '';

  for (const s of sentences) {
    if ((buffer + ' ' + s).trim().length > 180 && buffer) {
      chunks.push(buffer.trim());
      buffer = s;
    } else {
      buffer = `${buffer} ${s}`.trim();
    }
  }
  if (buffer) chunks.push(buffer.trim());
  return chunks;
}

export class BrowserSpeechSynthesisProvider implements TTSProvider {
  readonly name = 'SpeechSynthesis API (Browser)';
  private lastText = INITIAL_GREETING;
  private lastLanguage: SupportedLanguage = 'hi';
  private activeStateCallback?: (speaking: boolean) => void;
  private utteranceQueueToken = 0;
  private speechRate: PlaybackSpeed = 1;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  setRate(rate: PlaybackSpeed): void {
    this.speechRate = rate;
  }

  getRate(): PlaybackSpeed {
    return this.speechRate;
  }

  private findPreferredVoice(
    language: SupportedLanguage,
  ): { exact: SpeechSynthesisVoice | null; fallback: SpeechSynthesisVoice | null } {
    if (!this.isSupported()) return { exact: null, fallback: null };
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return { exact: null, fallback: null };

    const findByPrefix = (prefix: string) =>
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ?? null;

    if (language === 'hi') {
      const exact = findByPrefix('hi-in') ?? findByPrefix('hi');
      const fallback = findByPrefix('en-in') ?? findByPrefix('en');
      return { exact, fallback };
    }
    if (language === 'mr') {
      const exact = findByPrefix('mr-in') ?? findByPrefix('mr');
      const fallback = findByPrefix('hi-in') ?? findByPrefix('en-in');
      return { exact, fallback };
    }
    if (language === 'ta') {
      const exact = findByPrefix('ta-in') ?? findByPrefix('ta');
      const fallback = findByPrefix('en-in') ?? findByPrefix('en');
      return { exact, fallback };
    }
    if (language === 'hinglish') {
      const exact =
        findByPrefix('hi-in') ?? findByPrefix('en-in') ?? findByPrefix('hi');
      const fallback = findByPrefix('en');
      return { exact, fallback };
    }

    const exact = findByPrefix('en-in') ?? findByPrefix('en-gb') ?? findByPrefix('en');
    return { exact, fallback: voices[0] ?? null };
  }

  checkVoiceAvailability(language: SupportedLanguage): VoiceAvailability {
    if (!this.isSupported()) {
      return {
        available: false,
        notice:
          'Audio playback (SpeechSynthesis) is unavailable in this browser. Responses remain readable on screen.',
      };
    }

    const voices = window.speechSynthesis.getVoices();
    // Some browsers populate getVoices asynchronously on first paint
    if (voices.length === 0) {
      return {
        available: true,
        notice: undefined,
      };
    }

    const { exact, fallback } = this.findPreferredVoice(language);
    if (exact) {
      return {
        available: true,
        matchedVoiceName: `${exact.name} (${exact.lang})`,
      };
    }

    const langLabel = LANGUAGE_LABELS[language];
    return {
      available: false,
      matchedVoiceName: fallback ? `${fallback.name} (${fallback.lang})` : undefined,
      notice: `A native ${langLabel} voice pack is not installed on this browser/device. BolSaathi will still display full ${langLabel} text on screen${fallback ? ` and fall back to ${fallback.lang} audio` : ''}.`,
    };
  }

  speak(
    text: string,
    language: SupportedLanguage,
    onStateChange?: (speaking: boolean) => void,
  ): void {
    this.lastText = text;
    this.lastLanguage = language;
    this.activeStateCallback = onStateChange;

    if (!this.isSupported() || !text.trim()) {
      onStateChange?.(false);
      return;
    }

    this.utteranceQueueToken += 1;
    const token = this.utteranceQueueToken;
    window.speechSynthesis.cancel();

    const chunks = splitSpeechChunks(text);
    if (chunks.length === 0) {
      onStateChange?.(false);
      return;
    }

    const { exact, fallback } = this.findPreferredVoice(language);
    const chosenVoice = exact ?? fallback;
    onStateChange?.(true);

    chunks.forEach((chunk, idx) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = mapLanguageToLocale(language);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.rate = this.speechRate;
      utterance.pitch = 1.0;

      if (idx === chunks.length - 1) {
        utterance.onend = () => {
          if (this.utteranceQueueToken === token) {
            onStateChange?.(false);
          }
        };
        utterance.onerror = () => {
          if (this.utteranceQueueToken === token) {
            onStateChange?.(false);
          }
        };
      }
      window.speechSynthesis.speak(utterance);
    });
  }

  stop(): void {
    this.utteranceQueueToken += 1;
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
    this.activeStateCallback?.(false);
  }

  replay(
    language?: SupportedLanguage,
    onStateChange?: (speaking: boolean) => void,
  ): void {
    if (!this.lastText) return;
    this.speak(
      this.lastText,
      language ?? this.lastLanguage,
      onStateChange ?? this.activeStateCallback,
    );
  }

  getLastSpokenText(): string {
    return this.lastText;
  }
}

export const speechProvider: SpeechProvider = new BrowserWebSpeechProvider();
export const ttsProvider: TTSProvider = new BrowserSpeechSynthesisProvider();
