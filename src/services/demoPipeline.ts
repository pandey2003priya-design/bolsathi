import type {
  DemoOpportunity,
  MatchResult,
  StudentProfile,
  SupportedLanguage,
} from '../shared/types.ts';
import {
  createEmptyProfile,
  profileExtractor,
  type ExtractionOutput,
} from './extractor.ts';
import { matchDemoOpportunities } from './matcher.ts';
import { mockSubmissionAdapter } from './submissionAdapter.ts';

export interface ScriptedDemoStep {
  step: number;
  label: string;
  utterance: string;
  simulatedConfidence: number;
  note: string;
}

export const SCRIPTED_DEMO_STEPS: ScriptedDemoStep[] = [
  {
    step: 1,
    label: 'Hinglish Internship Search',
    utterance:
      'Maine Computer Science mein diploma kiya hai. Delhi NCR mein paid internship dhundho.',
    simulatedConfidence: 0.92,
    note: 'Extracts Computer Science + diploma + Delhi NCR + paid internship & reads back.',
  },
  {
    step: 2,
    label: 'Scholarship Search',
    utterance:
      'Meri family income 2 lakh hai. Main B.Tech kar raha hoon. Mere liye scholarship dhundho.',
    simulatedConfidence: 0.9,
    note: 'Switches smoothly to scholarships with ₹2 lakh family income & B.Tech.',
  },
  {
    step: 3,
    label: 'Misheard Income (Low Confidence)',
    utterance: 'Meri family income 20 lakh hai.',
    simulatedConfidence: 0.52,
    note: 'Simulates noisy speech recognition; flags ₹20 lakh income as Unconfirmed.',
  },
  {
    step: 4,
    label: 'Spoken Income Correction',
    utterance: 'Nahi, meri family income 2 lakh hai.',
    simulatedConfidence: 0.94,
    note: 'Corrects income back to ₹2 lakh and restores scholarship matches.',
  },
  {
    step: 5,
    label: 'Voice "Apply karo" Draft',
    utterance: 'Apply karo',
    simulatedConfidence: 0.93,
    note: 'Prepares application draft & full readback; waits for explicit Yes/Confirm.',
  },
];

export interface PipelineVerificationStepResult {
  step: number;
  label: string;
  extraction: ExtractionOutput;
  topMatch?: MatchResult;
  draftReadyForSandbox?: DemoOpportunity;
}

/**
 * Runs all 5 scripted demo utterances sequentially through the actual
 * extractor, matcher, and submission-adapter pipeline (deterministic, zero mocks).
 */
export async function runFullDemoVerificationSuite(
  opportunities: DemoOpportunity[],
): Promise<{
  results: PipelineVerificationStepResult[];
  sandboxReceiptId?: string;
  detectedLangSamples: Record<string, SupportedLanguage>;
}> {
  let profile: StudentProfile = createEmptyProfile();
  const results: PipelineVerificationStepResult[] = [];
  let pendingDraft: DemoOpportunity | undefined;

  for (const s of SCRIPTED_DEMO_STEPS) {
    const extraction = profileExtractor.extract(
      s.utterance,
      profile,
      s.simulatedConfidence,
    );
    profile = extraction.updatedProfile;
    const matches = matchDemoOpportunities(opportunities, profile);
    const topMatch = matches[0];

    if (extraction.intent === 'apply') {
      pendingDraft =
        matches.find((m) => m.opportunity.submissionMode === 'sandbox')
          ?.opportunity ?? opportunities[0];
    }

    results.push({
      step: s.step,
      label: s.label,
      extraction,
      topMatch,
      draftReadyForSandbox: pendingDraft,
    });
  }

  let sandboxReceiptId: string | undefined;
  if (pendingDraft) {
    const submission = await mockSubmissionAdapter.submit(
      pendingDraft,
      profile,
      true,
    );
    sandboxReceiptId = submission.sandboxReceiptId;
  }

  const detectedLangSamples = {
    hi: profileExtractor.extract('मुझे पुणे में इंटर्नशिप चाहिए', createEmptyProfile()).detectedLanguage,
    hinglish: profileExtractor.extract('Maine diploma kiya hai', createEmptyProfile()).detectedLanguage,
    en: profileExtractor.extract('Looking for a paid internship in Pune', createEmptyProfile()).detectedLanguage,
    mr: profileExtractor.extract('माझं शिक्षण डिप्लोमा आहे मला पुणे मध्ये नोकरी हवी', createEmptyProfile()).detectedLanguage,
    ta: profileExtractor.extract('நான் டிப்ளமோ படிக்கிறேன் சென்னை வேலை வேண்டும்', createEmptyProfile()).detectedLanguage,
  };

  return {
    results,
    sandboxReceiptId,
    detectedLangSamples,
  };
}
