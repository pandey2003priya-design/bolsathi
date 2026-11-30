export type OpportunityCategory =
  | 'job'
  | 'internship'
  | 'apprenticeship'
  | 'scholarship';

export type SupportedLanguage = 'hi' | 'hinglish' | 'en' | 'mr' | 'ta';

export type AppScreen =
  | 'home'
  | 'profile'
  | 'discover'
  | 'apply'
  | 'applications'
  | 'interview';

export type QualificationType =
  | '10th'
  | '12th'
  | 'iti'
  | 'diploma'
  | 'btech'
  | 'bca'
  | 'graduate'
  | 'postgraduate';

export interface ProfileField<T> {
  value?: T;
  confirmed: boolean;
  confidence?: number;
  source?: 'speech' | 'manual' | 'demo';
  misheardFlag?: boolean;
}

export interface StudentProfile {
  qualification: ProfileField<QualificationType | string>;
  field: ProfileField<string>;
  location: ProfileField<string>;
  state: ProfileField<string>;
  age: ProfileField<number>;
  studyYear: ProfileField<string>;
  familyIncomeINR: ProfileField<number>;
  opportunityPreference: ProfileField<OpportunityCategory[]>;
  stipendPreference: ProfileField<'paid' | 'any'>;
}

export interface DemoOpportunity {
  id: string;
  title: string;
  provider: string;
  category: OpportunityCategory;
  benefit: string;
  isPaid: boolean;
  deadline: string; // YYYY-MM-DD
  eligibilitySummary: string;
  acceptedQualifications: string[];
  acceptedFields: string[];
  maxIncomeINR: number | null;
  states: string[];
  locations: string[];
  ageMin: number;
  ageMax: number;
  sourceDomain: string;
  officialUrl: string;
  is_demo: boolean;
  submissionMode: 'sandbox' | 'external';
  requiredDocuments: string[];
  interviewQuestions: string[];
}

export type MatchClassification =
  | 'Matched'
  | 'Not Matched'
  | 'Information Needed';

export interface MatchResult {
  opportunity: DemoOpportunity;
  classification: MatchClassification;
  satisfiedCriteria: string[];
  unmetCriteria: string[];
  unknownCriteria: string[];
  score: number;
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: SupportedLanguage;
  timestamp: string;
}

export interface UserApplicationRecord {
  opportunityId: string;
  userEnteredStatus?: string;
  updatedAt?: string;
  checkedDocs: string[];
  notes?: string;
  sandboxReceiptId?: string;
}

export interface PrivacyConsentState {
  consentGiven: boolean;
  guardianConsentGiven: boolean;
  consentUpdatedAt?: string;
}

export type RoadmapGoalTrack =
  | 'auto'
  | 'internship'
  | 'apprenticeship'
  | 'job'
  | 'scholarship';

export interface RoadmapTaskItem {
  label: string;
  proTip: string;
  resourceLabel?: string;
  resourceUrl?: string;
  resourceScreen?: AppScreen;
}

export interface RoadmapMilestone {
  id: string;
  stepNumber: string;
  timeframe: string;
  title: string;
  description: string;
  tasks: RoadmapTaskItem[];
  targetScreen?: AppScreen;
  actionLabel?: string;
}
