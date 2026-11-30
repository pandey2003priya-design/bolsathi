import type { DemoOpportunity, StudentProfile } from '../shared/types.ts';
import { retryWithExponentialBackoff } from './retry.ts';

export interface SubmissionResult {
  success: boolean;
  sandboxReceiptId?: string;
  label: string;
  message: string;
  submittedAt: string;
}

export interface SubmissionAdapter {
  readonly mode: 'sandbox' | 'external';
  readonly label: string;
  submit(
    opportunity: DemoOpportunity,
    profile: StudentProfile,
    explicitConfirmed: boolean,
  ): Promise<SubmissionResult>;
}

export class MockSubmissionAdapter implements SubmissionAdapter {
  readonly mode = 'sandbox' as const;
  readonly label = 'SANDBOX – no real application sent.';

  async submit(
    opportunity: DemoOpportunity,
    _profile: StudentProfile,
    explicitConfirmed: boolean,
  ): Promise<SubmissionResult> {
    if (!explicitConfirmed) {
      throw new Error(
        'Explicit confirmation (spoken Yes/Confirm or button tap) is required before sandbox submission.',
      );
    }

    return retryWithExponentialBackoff(async () => {
      const receiptId = `SBX-${opportunity.id.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
      return {
        success: true,
        sandboxReceiptId: receiptId,
        label: this.label,
        message: `Sandbox application recorded (${receiptId}). SANDBOX – no real application sent.`,
        submittedAt: new Date().toISOString(),
      };
    });
  }
}

export const EXTERNAL_REDIRECT_NOTICE =
  "I can't submit this directly. I'll open the official page and guide you step by step.";

export const mockSubmissionAdapter = new MockSubmissionAdapter();
