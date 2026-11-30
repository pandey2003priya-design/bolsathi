import type {
  DemoOpportunity,
  MatchClassification,
  MatchResult,
  OpportunityCategory,
  StudentProfile,
} from '../shared/types.ts';

export function isVerifiedGovOpportunity(opp: DemoOpportunity): boolean {
  if (opp.is_demo !== false) return false;
  try {
    const hostname = new URL(opp.officialUrl).hostname.toLowerCase();
    return hostname === 'gov.in' || hostname.endsWith('.gov.in');
  } catch {
    return false;
  }
}

function normalizeQual(raw?: string): string | undefined {
  if (!raw) return undefined;
  const val = raw.toLowerCase().trim();
  if (val.includes('diploma')) return 'diploma';
  if (val.includes('btech') || val.includes('b.tech') || val.includes('b.e'))
    return 'btech';
  if (val.includes('iti')) return 'iti';
  if (val.includes('bca')) return 'bca';
  if (val.includes('post') || val.includes('mca') || val.includes('mtech'))
    return 'postgraduate';
  if (val.includes('12')) return '12th';
  if (val.includes('10')) return '10th';
  if (val.includes('grad')) return 'graduate';
  return val;
}

export function matchDemoOpportunities(
  opportunities: DemoOpportunity[],
  profile: StudentProfile,
  categoryFilter?: OpportunityCategory[],
): MatchResult[] {
  const activePrefs =
    categoryFilter && categoryFilter.length > 0
      ? categoryFilter
      : profile.opportunityPreference.value &&
          profile.opportunityPreference.value.length > 0
        ? profile.opportunityPreference.value
        : (['internship', 'apprenticeship', 'job', 'scholarship'] as OpportunityCategory[]);

  const filtered = opportunities.filter((o) => activePrefs.includes(o.category));
  const userQual = normalizeQual(profile.qualification.value);
  const userField = profile.field.value?.toLowerCase().trim();
  const userLocation = profile.location.value?.toLowerCase().trim();
  const userState = profile.state.value?.toLowerCase().trim();
  const userAge = profile.age.value;
  const userIncome = profile.familyIncomeINR.value;
  const wantsPaidOnly = profile.stipendPreference.value === 'paid';

  const results: MatchResult[] = filtered.map((opp) => {
    const satisfiedCriteria: string[] = [];
    const unmetCriteria: string[] = [];
    const unknownCriteria: string[] = [];
    let score = 50;

    // 1. Qualification
    if (userQual) {
      if (opp.acceptedQualifications.includes(userQual)) {
        satisfiedCriteria.push(`Qualification (${profile.qualification.value}) accepted`);
        score += 20;
      } else {
        unmetCriteria.push(
          `Requires ${opp.acceptedQualifications.join(' / ')} (yours: ${profile.qualification.value})`,
        );
        score -= 35;
      }
    } else {
      unknownCriteria.push('Qualification not yet provided');
    }

    // 2. Field
    if (userField) {
      const fieldHit = opp.acceptedFields.some(
        (f) => f === 'any' || userField.includes(f) || f.includes(userField),
      );
      if (fieldHit) {
        satisfiedCriteria.push(`Field (${profile.field.value}) aligns`);
        score += 12;
      } else {
        unmetCriteria.push(
          `Targets ${opp.acceptedFields.join(', ')} (yours: ${profile.field.value})`,
        );
        score -= 20;
      }
    } else if (!opp.acceptedFields.includes('any')) {
      unknownCriteria.push('Field/stream not yet confirmed');
    }

    // 3. State / Location
    const isPanIndia = opp.states.some((s) => s.toLowerCase() === 'pan-india');
    if (userLocation || userState) {
      const locHit =
        isPanIndia ||
        opp.locations.some(
          (l) =>
            (userLocation &&
              (l.toLowerCase().includes(userLocation) ||
                userLocation.includes(l.toLowerCase()))) ||
            (userState && l.toLowerCase().includes(userState)),
        ) ||
        (userState &&
          opp.states.some((s) => s.toLowerCase() === userState));

      if (locHit) {
        satisfiedCriteria.push(
          isPanIndia
            ? 'Available Pan-India / Remote'
            : `Location matches ${profile.location.value ?? profile.state.value}`,
        );
        score += 15;
      } else {
        unmetCriteria.push(
          `Available in ${opp.locations.slice(0, 2).join(', ')} (${opp.states.join('/')})`,
        );
        score -= 22;
      }
    } else if (!isPanIndia) {
      unknownCriteria.push(`State/Location check needed (${opp.states.join(', ')})`);
    }

    // 4. Family Income cap
    if (opp.maxIncomeINR !== null) {
      if (userIncome !== undefined) {
        if (userIncome <= opp.maxIncomeINR) {
          satisfiedCriteria.push(
            `Family income ₹${(userIncome / 100000).toFixed(1)}L ≤ ₹${(opp.maxIncomeINR / 100000).toFixed(1)}L limit`,
          );
          score += 20;
        } else {
          unmetCriteria.push(
            `Income exceeds ₹${(opp.maxIncomeINR / 100000).toFixed(1)}L cap (yours: ₹${(userIncome / 100000).toFixed(1)}L)`,
          );
          score -= 40;
        }
      } else {
        unknownCriteria.push(
          `Family income needed (cap ≤ ₹${(opp.maxIncomeINR / 100000).toFixed(1)}L/yr)`,
        );
      }
    }

    // 5. Age range
    if (userAge !== undefined) {
      if (userAge >= opp.ageMin && userAge <= opp.ageMax) {
        satisfiedCriteria.push(`Age ${userAge} within ${opp.ageMin}–${opp.ageMax} range`);
        score += 8;
      } else {
        unmetCriteria.push(
          `Age requirement is ${opp.ageMin}–${opp.ageMax} years (yours: ${userAge})`,
        );
        score -= 30;
      }
    } else {
      unknownCriteria.push(`Age check needed (${opp.ageMin}–${opp.ageMax} yrs)`);
    }

    // 6. Paid stipend preference
    if (wantsPaidOnly) {
      if (opp.isPaid) {
        satisfiedCriteria.push('Paid stipend / salary');
        score += 6;
      } else {
        unmetCriteria.push('Listed as unpaid');
        score -= 25;
      }
    }

    // Deterministic classification
    let classification: MatchClassification;
    if (unmetCriteria.length > 0) {
      classification = 'Not Matched';
    } else if (unknownCriteria.length > 0 && satisfiedCriteria.length < 2) {
      classification = 'Information Needed';
    } else if (
      opp.maxIncomeINR !== null &&
      userIncome === undefined
    ) {
      classification = 'Information Needed';
    } else if (satisfiedCriteria.length >= 2 && unknownCriteria.length <= 1) {
      classification = 'Matched';
    } else {
      classification = 'Information Needed';
    }

    return {
      opportunity: opp,
      classification,
      satisfiedCriteria,
      unmetCriteria,
      unknownCriteria,
      score: Math.max(0, Math.min(100, score)),
    };
  });

  const orderRank: Record<MatchClassification, number> = {
    Matched: 0,
    'Information Needed': 1,
    'Not Matched': 2,
  };

  return results.sort((a, b) => {
    const rankDiff = orderRank[a.classification] - orderRank[b.classification];
    if (rankDiff !== 0) return rankDiff;
    return b.score - a.score;
  });
}
