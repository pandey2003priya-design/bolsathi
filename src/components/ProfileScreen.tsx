import { AlertCircle, Check, Save, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type {
  AppScreen,
  OpportunityCategory,
  PrivacyConsentState,
  StudentProfile,
} from '../shared/types.ts';

interface ProfileScreenProps {
  profile: StudentProfile;
  consent: PrivacyConsentState;
  onUpdateProfile: (next: StudentProfile) => void;
  onSaveProfile: (profileToSave: StudentProfile) => {
    saved: boolean;
    reason?: string;
  };
  onNavigate: (screen: AppScreen) => void;
}

const QUALIFICATION_OPTIONS = [
  '10th',
  '12th',
  'iti',
  'diploma',
  'btech',
  'bca',
  'graduate',
  'postgraduate',
];

const CATEGORY_OPTIONS: { id: OpportunityCategory; label: string }[] = [
  { id: 'internship', label: 'Internship' },
  { id: 'apprenticeship', label: 'Apprenticeship' },
  { id: 'job', label: 'Job' },
  { id: 'scholarship', label: 'Scholarship' },
];

export function ProfileScreen({
  profile,
  consent,
  onUpdateProfile,
  onSaveProfile,
  onNavigate,
}: ProfileScreenProps) {
  const [saveNotice, setSaveNotice] = useState<{
    type: 'ok' | 'warn';
    text: string;
  } | null>(null);

  const confirmField = <K extends keyof StudentProfile>(key: K) => {
    const current = profile[key];
    onUpdateProfile({
      ...profile,
      [key]: {
        ...current,
        confirmed: true,
        misheardFlag: false,
        source: 'manual',
      },
    });
  };

  const setSimpleField = <K extends keyof StudentProfile>(
    key: K,
    value: StudentProfile[K]['value'],
  ) => {
    onUpdateProfile({
      ...profile,
      [key]: {
        value,
        confirmed: value !== undefined && value !== '',
        source: 'manual',
        misheardFlag: false,
      },
    });
  };

  const toggleCategory = (cat: OpportunityCategory) => {
    const current = profile.opportunityPreference.value ?? [];
    const next = current.includes(cat)
      ? current.filter((c) => c !== cat)
      : [...current, cat];
    setSimpleField('opportunityPreference', next);
  };

  const confirmAllVisible = () => {
    const next: StudentProfile = {
      qualification: { ...profile.qualification, confirmed: Boolean(profile.qualification.value), misheardFlag: false },
      field: { ...profile.field, confirmed: Boolean(profile.field.value), misheardFlag: false },
      location: { ...profile.location, confirmed: Boolean(profile.location.value), misheardFlag: false },
      state: { ...profile.state, confirmed: Boolean(profile.state.value), misheardFlag: false },
      age: { ...profile.age, confirmed: profile.age.value !== undefined, misheardFlag: false },
      studyYear: { ...profile.studyYear, confirmed: Boolean(profile.studyYear.value), misheardFlag: false },
      familyIncomeINR: {
        ...profile.familyIncomeINR,
        confirmed: profile.familyIncomeINR.value !== undefined,
        misheardFlag: false,
      },
      opportunityPreference: {
        ...profile.opportunityPreference,
        confirmed: (profile.opportunityPreference.value?.length ?? 0) > 0,
      },
      stipendPreference: {
        ...profile.stipendPreference,
        confirmed: Boolean(profile.stipendPreference.value),
      },
    };
    onUpdateProfile(next);
    const res = onSaveProfile(next);
    setSaveNotice(
      res.saved
        ? { type: 'ok', text: 'All fields confirmed and saved locally.' }
        : {
            type: 'warn',
            text:
              res.reason ??
              'Confirmed in current session. Grant consent in Privacy to store locally.',
          },
    );
  };

  const handleSave = () => {
    const res = onSaveProfile(profile);
    if (res.saved) {
      setSaveNotice({
        type: 'ok',
        text: 'Profile saved locally on your device.',
      });
    } else {
      setSaveNotice({
        type: 'warn',
        text: res.reason ?? 'Consent is required before saving locally.',
      });
    }
  };

  const fieldCardClass = (confirmed: boolean, hasValue: boolean, misheard?: boolean) =>
    `rounded-2xl border p-3.5 transition ${
      misheard
        ? 'border-red-300 bg-red-50/70'
        : hasValue && !confirmed
          ? 'border-orange-300 bg-orange-50/70'
          : 'border-slate-200 bg-white'
    }`;

  const renderStatusHeader = (
    label: string,
    hasValue: boolean,
    confirmed: boolean,
    misheard: boolean | undefined,
    onConfirm: () => void,
  ) => (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-bold text-slate-800">{label}</span>
      {hasValue && !confirmed ? (
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-orange-700"
        >
          <AlertCircle className="h-3 w-3" aria-hidden="true" />
          <span>{misheard ? 'Verify Misheard · Confirm' : 'Unconfirmed · Confirm'}</span>
        </button>
      ) : hasValue && confirmed ? (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          Confirmed
        </span>
      ) : (
        <span className="text-[11px] font-medium text-slate-400">Not set</span>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-extrabold text-slate-900">
              Student Eligibility Profile
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Orange cards highlight speech-extracted or uncertain fields that still need your confirmation. BolSaathi never guesses missing income, age, qualification, or state.
            </p>
          </div>
          <button
            type="button"
            onClick={confirmAllVisible}
            className="min-h-[44px] rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0"
          >
            Confirm & Review All
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Qualification */}
          <div
            className={fieldCardClass(
              profile.qualification.confirmed,
              Boolean(profile.qualification.value),
            )}
          >
            {renderStatusHeader(
              'Qualification',
              Boolean(profile.qualification.value),
              profile.qualification.confirmed,
              profile.qualification.misheardFlag,
              () => confirmField('qualification'),
            )}
            <select
              aria-label="Qualification"
              value={profile.qualification.value ?? ''}
              onChange={(e) =>
                setSimpleField('qualification', e.target.value || undefined)
              }
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm"
            >
              <option value="">Select qualification...</option>
              {QUALIFICATION_OPTIONS.map((q) => (
                <option key={q} value={q}>
                  {q.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Field / Stream */}
          <div
            className={fieldCardClass(
              profile.field.confirmed,
              Boolean(profile.field.value),
            )}
          >
            {renderStatusHeader(
              'Field / Stream',
              Boolean(profile.field.value),
              profile.field.confirmed,
              profile.field.misheardFlag,
              () => confirmField('field'),
            )}
            <input
              type="text"
              aria-label="Field or Stream"
              value={profile.field.value ?? ''}
              onChange={(e) =>
                setSimpleField('field', e.target.value || undefined)
              }
              placeholder="e.g., Computer Science, Electrical, Commerce"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm"
            />
          </div>

          {/* City / Location */}
          <div
            className={fieldCardClass(
              profile.location.confirmed,
              Boolean(profile.location.value),
            )}
          >
            {renderStatusHeader(
              'Preferred City / Location',
              Boolean(profile.location.value),
              profile.location.confirmed,
              profile.location.misheardFlag,
              () => confirmField('location'),
            )}
            <input
              type="text"
              aria-label="Preferred Location"
              value={profile.location.value ?? ''}
              onChange={(e) =>
                setSimpleField('location', e.target.value || undefined)
              }
              placeholder="e.g., Delhi NCR, Pune, Chennai, Remote"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm"
            />
          </div>

          {/* State */}
          <div
            className={fieldCardClass(
              profile.state.confirmed,
              Boolean(profile.state.value),
            )}
          >
            {renderStatusHeader(
              'State / UT',
              Boolean(profile.state.value),
              profile.state.confirmed,
              profile.state.misheardFlag,
              () => confirmField('state'),
            )}
            <input
              type="text"
              aria-label="State"
              value={profile.state.value ?? ''}
              onChange={(e) =>
                setSimpleField('state', e.target.value || undefined)
              }
              placeholder="e.g., Delhi, Maharashtra, Tamil Nadu, Uttar Pradesh"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm"
            />
          </div>

          {/* Age */}
          <div
            className={fieldCardClass(
              profile.age.confirmed,
              profile.age.value !== undefined,
            )}
          >
            {renderStatusHeader(
              'Age (Years)',
              profile.age.value !== undefined,
              profile.age.confirmed,
              profile.age.misheardFlag,
              () => confirmField('age'),
            )}
            <input
              type="number"
              min={14}
              max={45}
              aria-label="Age"
              value={profile.age.value ?? ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined;
                setSimpleField(
                  'age',
                  val !== undefined && !Number.isNaN(val) ? val : undefined,
                );
              }}
              placeholder="e.g., 19"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-base text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none sm:text-sm"
            />
          </div>

          {/* Study Year */}
          <div
            className={fieldCardClass(
              profile.studyYear.confirmed,
              Boolean(profile.studyYear.value),
            )}
          >
            {renderStatusHeader(
              'Study Year / Status',
              Boolean(profile.studyYear.value),
              profile.studyYear.confirmed,
              profile.studyYear.misheardFlag,
              () => confirmField('studyYear'),
            )}
            <input
              type="text"
              aria-label="Study Year"
              value={profile.studyYear.value ?? ''}
              onChange={(e) =>
                setSimpleField('studyYear', e.target.value || undefined)
              }
              placeholder="e.g., 2nd Year, Final Year, Completed"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none sm:text-sm"
            />
          </div>

          {/* Annual Family Income */}
          <div
            className={fieldCardClass(
              profile.familyIncomeINR.confirmed,
              profile.familyIncomeINR.value !== undefined,
              profile.familyIncomeINR.misheardFlag,
            )}
          >
            {renderStatusHeader(
              'Annual Family Income (INR ₹)',
              profile.familyIncomeINR.value !== undefined,
              profile.familyIncomeINR.confirmed,
              profile.familyIncomeINR.misheardFlag,
              () => confirmField('familyIncomeINR'),
            )}
            <input
              type="number"
              min={0}
              step={10000}
              aria-label="Annual Family Income in Rupees"
              value={profile.familyIncomeINR.value ?? ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined;
                setSimpleField(
                  'familyIncomeINR',
                  val !== undefined && !Number.isNaN(val) ? val : undefined,
                );
              }}
              placeholder="e.g., 200000 for ₹2 lakh"
              className="mt-2 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-base text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none sm:text-sm"
            />
            {profile.familyIncomeINR.value !== undefined && (
              <p className="mt-1 font-mono text-[11px] text-slate-600 tabular-nums">
                ≈ ₹{(profile.familyIncomeINR.value / 100000).toFixed(1)} lakh/year
              </p>
            )}
          </div>

          {/* Stipend Preference */}
          <div
            className={fieldCardClass(
              profile.stipendPreference.confirmed,
              Boolean(profile.stipendPreference.value),
            )}
          >
            {renderStatusHeader(
              'Stipend / Salary Preference',
              Boolean(profile.stipendPreference.value),
              profile.stipendPreference.confirmed,
              profile.stipendPreference.misheardFlag,
              () => confirmField('stipendPreference'),
            )}
            <div className="mt-2 flex gap-2">
              {(['paid', 'any'] as const).map((pref) => {
                const active = profile.stipendPreference.value === pref;
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setSimpleField('stipendPreference', pref)}
                    className={`min-h-[44px] flex-1 rounded-xl border text-xs font-bold transition ${
                      active
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    {pref === 'paid' ? 'Paid Only' : 'Any (Paid / Unpaid)'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Opportunity Preference */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              Opportunity Preferences
            </span>
            <span className="text-[11px] text-slate-500">
              Select one or more categories
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((cat) => {
              const active =
                profile.opportunityPreference.value?.includes(cat.id) ?? false;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save Actions & Consent Notice */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>
              Local Storage Consent:{' '}
              <strong className="text-slate-900">
                {consent.consentGiven ? 'Granted' : 'Not granted yet'}
              </strong>
            </span>
            {!consent.consentGiven && (
              <button
                type="button"
                onClick={() => onNavigate('interview')}
                className="font-bold text-blue-700 underline"
              >
                Manage Consent
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-800 sm:w-auto"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Save Profile Locally</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="min-h-[46px] w-full rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-orange-700 sm:w-auto"
            >
              View Matches →
            </button>
          </div>
        </div>

        {saveNotice && (
          <div
            role="status"
            className={`mt-3 rounded-xl border p-3 text-xs font-semibold ${
              saveNotice.type === 'ok'
                ? 'border-blue-200 bg-blue-50 text-blue-900'
                : 'border-orange-300 bg-orange-50 text-orange-950'
            }`}
          >
            {saveNotice.text}{' '}
            {saveNotice.type === 'warn' && (
              <button
                type="button"
                onClick={() => onNavigate('interview')}
                className="ml-1 underline"
              >
                Open Privacy & Consent →
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
