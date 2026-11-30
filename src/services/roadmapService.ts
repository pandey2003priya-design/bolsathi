import type {
  MatchResult,
  OpportunityCategory,
  RoadmapGoalTrack,
  RoadmapMilestone,
  StudentProfile,
} from '../shared/types.ts';

export interface PersonalizedRoadmap {
  effectiveGoal: Exclude<RoadmapGoalTrack, 'auto'>;
  headline: string;
  profileSummaryLine: string;
  milestones: RoadmapMilestone[];
}

export function resolveGoalTrack(
  selectedGoal: RoadmapGoalTrack,
  profile: StudentProfile,
): Exclude<RoadmapGoalTrack, 'auto'> {
  if (selectedGoal !== 'auto') return selectedGoal;
  const prefs = profile.opportunityPreference.value;
  if (prefs && prefs.length > 0) return prefs[0];
  return 'internship';
}

function formatQualLabel(profile: StudentProfile): string {
  const qual = profile.qualification.value;
  const field = profile.field.value;
  if (qual && field) return `${field} (${qual.toUpperCase()})`;
  if (qual) return qual.toUpperCase();
  if (field) return field;
  return 'Student Profile';
}

export function buildPersonalizedRoadmap(
  profile: StudentProfile,
  selectedGoal: RoadmapGoalTrack,
  matchResults: MatchResult[],
): PersonalizedRoadmap {
  const effectiveGoal = resolveGoalTrack(selectedGoal, profile);
  const qualLabel = formatQualLabel(profile);
  const locationLabel =
    profile.location.value ?? profile.state.value ?? 'Pan-India';

  const unconfirmedFields = [
    profile.qualification,
    profile.field,
    profile.location,
    profile.state,
    profile.age,
    profile.familyIncomeINR,
  ].filter((f) => f.value !== undefined && !f.confirmed).length;

  const missingBasics =
    !profile.qualification.value ||
    (!profile.location.value && !profile.state.value) ||
    profile.age.value === undefined;

  const matchedCount = matchResults.filter(
    (m) => m.classification === 'Matched',
  ).length;
  const topMatch =
    matchResults.find((m) => m.classification === 'Matched')?.opportunity ??
    matchResults[0]?.opportunity;

  const goalNames: Record<OpportunityCategory, string> = {
    internship: 'Paid Internship Track',
    apprenticeship: 'NATS / NAPS Apprenticeship Track',
    job: 'Entry-Level Career Track',
    scholarship: 'Merit & Income Scholarship Track',
  };

  const docFocus =
    effectiveGoal === 'scholarship'
      ? 'Family income certificate, Aadhaar-linked bank passbook check, bonafide letter, and latest marksheet'
      : effectiveGoal === 'apprenticeship'
        ? 'NATS / NAPS registration ID, ITI/Diploma marksheet, and 1-page resume'
        : '1-page skills resume, college ID / marksheet, and 1 mini-project summary';

  const docFocusTip =
    effectiveGoal === 'scholarship'
      ? {
          proTip:
            'Pro-Tip: Verify your bank account is Aadhaar-seeded (NPCI DBT enabled) and your income certificate matches the current financial year.',
          resourceLabel: 'National Scholarship Portal (NSP)',
          resourceUrl: 'https://scholarships.gov.in/',
        }
      : effectiveGoal === 'apprenticeship'
        ? {
            proTip:
              'Pro-Tip: Register once on NATS (Diploma/Graduates) or NAPS (ITI/10th/12th) to get your 16-digit enrolment ID before applying.',
            resourceLabel: 'NATS Official Portal',
            resourceUrl: 'https://nats.education.gov.in/',
          }
        : {
            proTip:
              'Pro-Tip: Keep your resume to 1 page and highlight 1–2 practical lab projects or tools rather than long paragraphs.',
            resourceLabel: 'AICTE Internship Portal',
            resourceUrl: 'https://internship.aicte-india.org/',
          };

  const step3Title =
    effectiveGoal === 'scholarship'
      ? 'Apply Before Verified Portal Deadlines'
      : effectiveGoal === 'apprenticeship'
        ? 'Submit Official NATS / NAPS Applications'
        : 'Apply & Track Every Submission Safely';

  const step4Title =
    effectiveGoal === 'scholarship'
      ? 'Track Verification & Renewal Readiness'
      : 'Ace Skill & HR Interviews in Your Language';

  const step4Tasks =
    effectiveGoal === 'scholarship'
      ? [
          {
            label:
              'Record portal application ID in My Applications (never share OTP/PIN)',
            proTip:
              'Pro-Tip: Save a screenshot of your final NSP/State acknowledgement number. Never share OTPs or pay "verification charges".',
            resourceLabel: 'Open My Applications',
            resourceScreen: 'applications' as const,
          },
          {
            label:
              'Verify institute-level document forwarding before closing date',
            proTip:
              'Pro-Tip: Many scholarship applications pause at the college nodal officer step — confirm with your college scholarship desk 7 days early.',
            resourceLabel: 'Check NSP Guidelines',
            resourceUrl: 'https://scholarships.gov.in/',
          },
          {
            label: 'Set local calendar reminder 5 days before deadline',
            proTip:
              'Pro-Tip: Use the .ics Reminder button in My Applications so your phone alerts you even when offline.',
            resourceLabel: 'Set Reminder in My Apps',
            resourceScreen: 'applications' as const,
          },
        ]
      : [
          {
            label: 'Practice 3 role-specific answers aloud in Interview & Privacy',
            proTip:
              'Pro-Tip: Speak clearly using Situation → Action → Result. Interviewers value honesty and problem-solving over perfect English.',
            resourceLabel: 'Start Interview Coach',
            resourceScreen: 'interview' as const,
          },
          {
            label:
              'Prepare a 30-second intro covering qualification + 1 practical task',
            proTip:
              'Pro-Tip: Formula: "I am pursuing/completed [Qualification] in [Field], built/worked on [1 project], and want to contribute in [Role]."',
            resourceLabel: 'Practice Intro Question',
            resourceScreen: 'interview' as const,
          },
          {
            label:
              'Confirm zero fees: real employers never ask for registration deposits',
            proTip:
              'Pro-Tip: Legitimate internships, NATS/NAPS apprenticeships, and government jobs never charge security, uniform, or interview fees.',
            resourceLabel: 'NCS Official Job Portal',
            resourceUrl: 'https://www.ncs.gov.in/',
          },
        ];

  const milestones: RoadmapMilestone[] = [
    {
      id: 'rm-step-1',
      stepNumber: '01',
      timeframe: 'Today · 5 min',
      title: 'Confirm Eligibility Profile',
      description:
        unconfirmedFields > 0
          ? `${unconfirmedFields} speech-extracted field(s) need quick confirmation so eligibility checks stay accurate.`
          : missingBasics
            ? 'Add qualification, city/state, and age to unlock deterministic matching.'
            : `Your ${qualLabel} profile in ${locationLabel} is confirmed for matching.`,
      tasks: [
        {
          label: 'Verify qualification, field/stream, and state',
          proTip:
            'Pro-Tip: State domicile and exact stream (e.g., Diploma CS vs B.Tech) unlock state-reserved apprenticeships and scholarships.',
          resourceLabel: 'Edit Profile Fields',
          resourceScreen: 'profile',
        },
        {
          label:
            effectiveGoal === 'scholarship'
              ? 'Confirm annual family income (in ₹) accurately'
              : 'Confirm stipend preference (Paid / Any) and city',
          proTip:
            effectiveGoal === 'scholarship'
              ? 'Pro-Tip: Voice tools sometimes confuse "2 lakh" and "20 lakh". Match the exact figure printed on your official Income Certificate.'
              : 'Pro-Tip: If nearby city listings are limited, try toggling "Remote" or nearby NCR/metro hubs in Profile.',
          resourceLabel: 'Verify in Profile',
          resourceScreen: 'profile',
        },
      ],
      targetScreen: 'profile',
      actionLabel: 'Review Profile',
    },
    {
      id: 'rm-step-2',
      stepNumber: '02',
      timeframe: 'Day 1–2',
      title: 'Prepare Verified Document Kit',
      description: `Gather standard student documents needed for ${goalNames[effectiveGoal]} without paying agents.`,
      tasks: [
        {
          label: docFocus,
          ...docFocusTip,
        },
        {
          label:
            'Keep clear PDF/photo copies (< 500 KB) for low-bandwidth portal uploads',
          proTip:
            'Pro-Tip: Government portals reject large phone photos. Compress scans to 150–400 KB PDFs so uploads succeed on 3G/4G.',
          resourceLabel: 'Open Document Checklist',
          resourceScreen: 'applications',
        },
      ],
      targetScreen: 'applications',
      actionLabel: 'Open Checklist',
    },
    {
      id: 'rm-step-3',
      stepNumber: '03',
      timeframe: 'This Week',
      title: step3Title,
      description: topMatch
        ? `${matchedCount} matched listing(s) ready — starting with "${topMatch.title}" (deadline ${topMatch.deadline}).`
        : 'Review Matched vs Information Needed listings and confirm draft before submitting.',
      tasks: [
        {
          label: 'Inspect satisfied vs unmet eligibility criteria on each card',
          proTip:
            'Pro-Tip: Focus on "Matched" listings first, then fill missing age/income fields to turn "Information Needed" cards into matches.',
          resourceLabel: 'Review Top Match',
          resourceScreen: 'discover',
        },
        {
          label: 'Use voice "Apply karo" or Confirm button after full readback',
          proTip:
            'Pro-Tip: Always check the official domain (*.gov.in or verified company site) during readback before confirming any submission.',
          resourceLabel: 'Apprenticeship India Portal',
          resourceUrl: 'https://www.apprenticeshipindia.gov.in/',
        },
      ],
      targetScreen: topMatch ? 'apply' : 'discover',
      actionLabel: topMatch ? 'Review Top Draft' : 'Explore Matches',
    },
    {
      id: 'rm-step-4',
      stepNumber: '04',
      timeframe: 'Week 2–4',
      title: step4Title,
      description:
        'Build confidence with one-question-at-a-time practice and keep all deadlines tracked locally.',
      tasks: step4Tasks,
      targetScreen: 'interview',
      actionLabel: 'Practice Now',
    },
  ];

  return {
    effectiveGoal,
    headline: `${goalNames[effectiveGoal]} for ${qualLabel}`,
    profileSummaryLine: `${qualLabel} · ${locationLabel} · ${matchedCount} active match${matchedCount === 1 ? '' : 'es'}`,
    milestones,
  };
}
