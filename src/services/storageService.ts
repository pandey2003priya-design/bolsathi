import type {
  PrivacyConsentState,
  RoadmapGoalTrack,
  StudentProfile,
  UserApplicationRecord,
} from '../shared/types.ts';
import { createEmptyProfile } from './extractor.ts';

const CONSENT_KEY = 'bolsaathi_consent_v1';
const PROFILE_KEY = 'bolsaathi_profile_v1';
const APPLICATIONS_KEY = 'bolsaathi_applications_v1';
const ROADMAP_TASKS_KEY = 'bolsaathi_roadmap_tasks_v1';
const ROADMAP_GOAL_KEY = 'bolsaathi_roadmap_goal_v1';

export const STATUS_UNAVAILABLE_FALLBACK =
  'Status unavailable – check official portal.';

export const GUARDIAN_CONSENT_PLACEHOLDER =
  'Placeholder – needs legal review.';

export function defaultConsentState(): PrivacyConsentState {
  return {
    consentGiven: false,
    guardianConsentGiven: false,
  };
}

export function isStoragePermitted(
  consent: PrivacyConsentState,
  profile: StudentProfile,
): { permitted: boolean; reason?: string } {
  if (!consent.consentGiven) {
    return {
      permitted: false,
      reason:
        'Please grant explicit storage consent before saving your profile or applications locally.',
    };
  }
  const age = profile.age.value;
  if (typeof age === 'number' && age < 18 && !consent.guardianConsentGiven) {
    return {
      permitted: false,
      reason: `Student age is under 18 (${age}). Guardian consent is required before saving (${GUARDIAN_CONSENT_PLACEHOLDER}).`,
    };
  }
  return { permitted: true };
}

export function loadConsentState(): PrivacyConsentState {
  if (typeof window === 'undefined') return defaultConsentState();
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return defaultConsentState();
    const parsed = JSON.parse(raw) as PrivacyConsentState;
    return {
      consentGiven: Boolean(parsed?.consentGiven),
      guardianConsentGiven: Boolean(parsed?.guardianConsentGiven),
      consentUpdatedAt: parsed?.consentUpdatedAt,
    };
  } catch {
    return defaultConsentState();
  }
}

export function saveConsentState(consent: PrivacyConsentState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedProfile(): StudentProfile {
  if (typeof window === 'undefined') return createEmptyProfile();
  try {
    const consent = loadConsentState();
    if (!consent.consentGiven) return createEmptyProfile();
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return createEmptyProfile();
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return {
      ...createEmptyProfile(),
      ...parsed,
    };
  } catch {
    return createEmptyProfile();
  }
}

export function saveProfileIfConsented(
  profile: StudentProfile,
  consent: PrivacyConsentState,
): { saved: boolean; reason?: string } {
  const check = isStoragePermitted(consent, profile);
  if (!check.permitted) {
    return { saved: false, reason: check.reason };
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      return { saved: false, reason: 'Device local storage is full.' };
    }
  }
  return { saved: true };
}

export function loadSavedApplications(): Record<string, UserApplicationRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const consent = loadConsentState();
    if (!consent.consentGiven) return {};
    const raw = window.localStorage.getItem(APPLICATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, UserApplicationRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveApplicationsIfConsented(
  records: Record<string, UserApplicationRecord>,
  consent: PrivacyConsentState,
  profile: StudentProfile,
): { saved: boolean; reason?: string } {
  const check = isStoragePermitted(consent, profile);
  if (!check.permitted) {
    return { saved: false, reason: check.reason };
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(records));
    } catch {
      return { saved: false, reason: 'Device local storage is full.' };
    }
  }
  return { saved: true };
}

export function loadRoadmapTasks(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ROADMAP_TASKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveRoadmapTasks(
  tasks: Record<string, boolean>,
  consent: PrivacyConsentState,
  profile: StudentProfile,
): boolean {
  if (!isStoragePermitted(consent, profile).permitted) return false;
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(ROADMAP_TASKS_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}

export function loadRoadmapGoal(): RoadmapGoalTrack {
  if (typeof window === 'undefined') return 'auto';
  const raw = window.localStorage.getItem(ROADMAP_GOAL_KEY);
  if (
    raw === 'internship' ||
    raw === 'apprenticeship' ||
    raw === 'job' ||
    raw === 'scholarship'
  ) {
    return raw;
  }
  return 'auto';
}

export function saveRoadmapGoal(
  goal: RoadmapGoalTrack,
  consent: PrivacyConsentState,
  profile: StudentProfile,
): void {
  if (!isStoragePermitted(consent, profile).permitted) return;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ROADMAP_GOAL_KEY, goal);
  } catch {
    // Ignore quota errors
  }
}

export function getStatusDisplay(record?: UserApplicationRecord): string {
  const entered = record?.userEnteredStatus?.trim();
  return entered ? entered : STATUS_UNAVAILABLE_FALLBACK;
}

export function exportAllUserData(
  consent: PrivacyConsentState,
  profile: StudentProfile,
  applications: Record<string, UserApplicationRecord>,
  roadmapTasks: Record<string, boolean>,
): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNote:
        'BolSaathi stores zero raw audio and never collects Aadhaar, PAN, or bank details.',
      consent,
      profile,
      applications,
      roadmapProgress: roadmapTasks,
    },
    null,
    2,
  );
}

export function deleteAllUserData(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(CONSENT_KEY);
  window.localStorage.removeItem(PROFILE_KEY);
  window.localStorage.removeItem(APPLICATIONS_KEY);
  window.localStorage.removeItem(ROADMAP_TASKS_KEY);
  window.localStorage.removeItem(ROADMAP_GOAL_KEY);
}
