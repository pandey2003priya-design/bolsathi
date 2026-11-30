import type {
  OpportunityCategory,
  QualificationType,
  StudentProfile,
  SupportedLanguage,
} from '../shared/types.ts';

export interface ExtractionOutput {
  updatedProfile: StudentProfile;
  detectedLanguage: SupportedLanguage;
  intent:
    | 'search'
    | 'apply'
    | 'confirm_yes'
    | 'confirm_no'
    | 'correction'
    | 'general';
  readbackSummary: string;
  nextMissingQuestion: string | null;
  extractedKeys: string[];
  sensitiveDataWarning: string | null;
}

export interface Extractor {
  readonly name: string;
  extract(
    utterance: string,
    currentProfile: StudentProfile,
    speechConfidence?: number,
  ): ExtractionOutput;
}

export function createEmptyProfile(): StudentProfile {
  return {
    qualification: { confirmed: false },
    field: { confirmed: false },
    location: { confirmed: false },
    state: { confirmed: false },
    age: { confirmed: false },
    studyYear: { confirmed: false },
    familyIncomeINR: { confirmed: false },
    opportunityPreference: { confirmed: false },
    stipendPreference: { confirmed: false },
  };
}

export function detectMixedLanguage(text: string): SupportedLanguage {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (
    /[\u0900-\u097F]/.test(text) &&
    /(माझं|माझी|माझा|आहे|मला|हवी|पाहिजे|शिष्यवृत्ती|नोकरी|शिकत|वय|शिक्षण|मध्ये)/.test(text)
  ) {
    return 'mr';
  }
  if (/[\u0900-\u097F]/.test(text)) return 'hi';

  const lower = text.toLowerCase();
  if (
    /\b(ahe|maza|mazi|mala|shikshan|naukri|maharashtra)\b/.test(lower)
  ) {
    return 'mr';
  }
  if (/\b(naan|ennoda|velai|padikiren|tamil)\b/.test(lower)) {
    return 'ta';
  }
  if (
    /\b(maine|mera|meri|mujhe|mein|kar|kiya|hai|hoon|dhundho|chahiye|nahi|karo|haan|sahi|kitna|kya|aur|ke liye|rupay|lakh)\b/.test(
      lower,
    )
  ) {
    return 'hinglish';
  }
  return 'en';
}

const CITY_TO_STATE: Record<string, string> = {
  'delhi ncr': 'Delhi',
  'new delhi': 'Delhi',
  delhi: 'Delhi',
  noida: 'Uttar Pradesh',
  lucknow: 'Uttar Pradesh',
  varanasi: 'Uttar Pradesh',
  ghaziabad: 'Uttar Pradesh',
  gurugram: 'Haryana',
  gurgaon: 'Haryana',
  faridabad: 'Haryana',
  pune: 'Maharashtra',
  mumbai: 'Maharashtra',
  nagpur: 'Maharashtra',
  nashik: 'Maharashtra',
  aurangabad: 'Maharashtra',
  chennai: 'Tamil Nadu',
  coimbatore: 'Tamil Nadu',
  madurai: 'Tamil Nadu',
  bengaluru: 'Karnataka',
  bangalore: 'Karnataka',
  patna: 'Bihar',
  jaipur: 'Rajasthan',
};

const EXPLICIT_STATES = [
  'Delhi',
  'Maharashtra',
  'Tamil Nadu',
  'Uttar Pradesh',
  'Karnataka',
  'Haryana',
  'Bihar',
  'Rajasthan',
];

function parseQualification(text: string): QualificationType | undefined {
  const lower = text.toLowerCase();
  if (/\b(diploma|polytechnic|डिप्लोमा)\b/.test(lower)) return 'diploma';
  if (/\b(b\.?tech|b\.?e\.?|engineering|बीटेक)\b/.test(lower)) return 'btech';
  if (/\b(bca|b\.?c\.?a\.?)\b/.test(lower)) return 'bca';
  if (/\b(iti|i\.t\.i|आईटीआई)\b/.test(lower)) return 'iti';
  if (/\b(mca|m\.?tech|post\s*grad|master|pg)\b/.test(lower))
    return 'postgraduate';
  if (/\b(12th|12वीं|twelfth|inter|intermediate)\b/.test(lower)) return '12th';
  if (/\b(10th|10वीं|tenth|matric)\b/.test(lower)) return '10th';
  if (/\b(graduate|graduation|b\.?sc|b\.?com|b\.?a\.?|degree|ग्रेजुएट)\b/.test(lower))
    return 'graduate';
  return undefined;
}

function parseField(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/computer\s*science|\bcs\b|कंप्यूटर\s*साइंस/.test(lower))
    return 'Computer Science';
  if (/\bit\b|information\s*tech/.test(lower)) return 'IT';
  if (/electronics|\bece\b|इलेक्ट्रॉनिक्स/.test(lower)) return 'Electronics';
  if (/electrical|इलेक्ट्रिकल/.test(lower)) return 'Electrical';
  if (/mechanical|मैकेनिकल/.test(lower)) return 'Mechanical';
  if (/copa/.test(lower)) return 'COPA';
  if (/data\s*analytics|data\s*science/.test(lower)) return 'Data Analytics';
  if (/commerce|b\.?com/.test(lower)) return 'Commerce';
  return undefined;
}

function parseLocationAndState(text: string): {
  location?: string;
  state?: string;
  explicitStateMentioned: boolean;
} {
  const lower = text.toLowerCase();

  let matchedState: string | undefined;
  let explicitStateMentioned = false;
  for (const st of EXPLICIT_STATES) {
    if (lower.includes(st.toLowerCase())) {
      matchedState = st;
      explicitStateMentioned = true;
      break;
    }
  }

  // Check multi-word cities first
  const cityEntries = Object.entries(CITY_TO_STATE).sort(
    (a, b) => b[0].length - a[0].length,
  );
  for (const [cityKey, inferredState] of cityEntries) {
    if (lower.includes(cityKey)) {
      const formattedCity =
        cityKey === 'delhi ncr'
          ? 'Delhi NCR'
          : cityKey === 'new delhi'
            ? 'New Delhi'
            : cityKey.charAt(0).toUpperCase() + cityKey.slice(1);
      return {
        location: formattedCity,
        state: matchedState ?? inferredState,
        explicitStateMentioned,
      };
    }
  }

  if (/\b(remote|work from home|घर से)\b/.test(lower)) {
    return {
      location: 'Remote',
      state: matchedState,
      explicitStateMentioned,
    };
  }

  return {
    location: undefined,
    state: matchedState,
    explicitStateMentioned,
  };
}

function parseIncomeINR(text: string): number | undefined {
  const lower = text.toLowerCase().replace(/,/g, '');
  const lakhMatch = lower.match(
    /(\d+(?:\.\d+)?)\s*(?:lakh|lac|lpa|लाख)/,
  );
  if (lakhMatch && lakhMatch[1]) {
    const val = Number(lakhMatch[1]);
    if (!Number.isNaN(val) && val >= 0 && val <= 100) {
      return Math.round(val * 100000);
    }
  }
  const thousandMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand|हज़ार)/);
  if (thousandMatch && thousandMatch[1]) {
    const val = Number(thousandMatch[1]);
    if (!Number.isNaN(val) && val > 0 && val <= 999) {
      return Math.round(val * 1000);
    }
  }
  const rupeeMatch = lower.match(
    /(?:income|aay|आय|rs|₹)\s*(?:is|hai|:)?\s*(\d{5,7})/,
  );
  if (rupeeMatch && rupeeMatch[1]) {
    const val = Number(rupeeMatch[1]);
    if (!Number.isNaN(val)) return val;
  }
  return undefined;
}

function parseAge(text: string): number | undefined {
  const lower = text.toLowerCase();
  const m =
    lower.match(/(?:age|umr|उम्र|वय)\s*(?:is|hai|:)?\s*(\d{2})/) ||
    lower.match(/(\d{2})\s*(?:years old|saal|वर्ष|yrs)/);
  if (m && m[1]) {
    const age = Number(m[1]);
    if (age >= 14 && age <= 45) return age;
  }
  return undefined;
}

function parseStudyYear(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/\b(final year|last year|pass\s*out|completed|kiya hai|passed)\b/.test(lower)) {
    return 'Completed / Final Year';
  }
  const yrMatch = lower.match(/\b(1st|2nd|3rd|4th|first|second|third|fourth)\s*(?:year|yr|sem)\b/);
  if (yrMatch) {
    return yrMatch[0];
  }
  return undefined;
}

function parseCategories(text: string): OpportunityCategory[] {
  const lower = text.toLowerCase();
  const cats: OpportunityCategory[] = [];
  if (/\b(internship|intern|इंटर्नशिप)\b/.test(lower)) cats.push('internship');
  if (/\b(apprenticeship|apprentice|nats|naps|अप्रेंटिसशिप)\b/.test(lower))
    cats.push('apprenticeship');
  if (/\b(job|jobs|naukri|vacancy|fresher job|जॉब|नौकरी)\b/.test(lower))
    cats.push('job');
  if (/\b(scholarship|scholarships|छात्रवृत्ति|स्कॉलरशिप|शिष्यवृत्ती)\b/.test(lower))
    cats.push('scholarship');
  return cats;
}

function getNextMissingQuestion(
  profile: StudentProfile,
  lang: SupportedLanguage,
): string | null {
  const cats = profile.opportunityPreference.value ?? [];
  const wantsScholarship = cats.includes('scholarship');

  if (!profile.qualification.value) {
    return lang === 'hi'
      ? 'आपकी पढ़ाई या क्वालिफिकेशन क्या है (जैसे 12वीं, ITI, Diploma, या B.Tech)?'
      : lang === 'mr'
        ? 'तुमचे शिक्षण काय आहे (उदा. 12वी, ITI, Diploma, किंवा B.Tech)?'
        : lang === 'ta'
          ? 'உங்கள் கல்வித் தகுதி என்ன (Diploma, B.Tech, ITI, 12th)?'
          : 'Aapki current qualification kya hai (jaise Diploma, B.Tech, ITI, ya 12th)?';
  }

  if (wantsScholarship && profile.familyIncomeINR.value === undefined) {
    return lang === 'hi'
      ? 'स्कॉलरशिप जांचने के लिए आपके परिवार की सालाना आय (Family Income) कितनी है?'
      : lang === 'mr'
        ? 'शिष्यवृत्ती तपासण्यासाठी तुमच्या कुटुंबाचे वार्षिक उत्पन्न किती आहे?'
        : lang === 'ta'
          ? 'உதவித்தொகை சரிபார்க்க உங்கள் குடும்ப ஆண்டு வருமானம் எவ்வளவு?'
          : 'Scholarship eligibility check karne ke liye aapki annual family income kitni hai?';
  }

  if (!profile.state.value && !profile.location.value) {
    return lang === 'hi'
      ? 'आप किस शहर या राज्य में अवसर ढूँढ रहे हैं?'
      : lang === 'mr'
        ? 'तुम्ही कोणत्या शहरात किंवा राज्यात संधी शोधत आहात?'
        : lang === 'ta'
          ? 'நீங்கள் எந்த நகரம் அல்லது மாநிலத்தில் வாய்ப்பு தேடுகிறீர்கள்?'
          : 'Aap kis city ya state mein opportunities dhundh rahe hain?';
  }

  if (profile.age.value === undefined) {
    return lang === 'hi'
      ? 'आपकी उम्र (Age) कितने वर्ष है? इससे सटीक पात्रता जांचने में मदद मिलेगी।'
      : 'Aapki age kitni hai? Isse exact eligibility verify karne mein madad milegi.';
  }

  return null;
}

export class RegexProfileExtractor implements Extractor {
  readonly name = 'RegexProfileExtractor (Local Offline)';

  extract(
    utterance: string,
    currentProfile: StudentProfile,
    speechConfidence?: number,
  ): ExtractionOutput {
    const trimmed = utterance.trim();
    const lower = trimmed.toLowerCase();
    const detectedLanguage = detectMixedLanguage(trimmed);

    // Privacy guard: warn if user shares sensitive IDs
    let sensitiveDataWarning: string | null = null;
    if (
      /\b\d{4}\s?\d{4}\s?\d{4}\b/.test(trimmed) ||
      /\b[A-Z]{5}\d{4}[A-Z]\b/i.test(trimmed) ||
      /\b(aadhaar|aadhar|pan card|account number|bank account|ifsc)\b/i.test(
        lower,
      )
    ) {
      sensitiveDataWarning =
        'Privacy alert: BolSaathi never needs or stores Aadhaar, PAN, or bank account details. Keep sensitive numbers private.';
    }

    const updated: StudentProfile = {
      qualification: { ...currentProfile.qualification },
      field: { ...currentProfile.field },
      location: { ...currentProfile.location },
      state: { ...currentProfile.state },
      age: { ...currentProfile.age },
      studyYear: { ...currentProfile.studyYear },
      familyIncomeINR: { ...currentProfile.familyIncomeINR },
      opportunityPreference: { ...currentProfile.opportunityPreference },
      stipendPreference: { ...currentProfile.stipendPreference },
    };

    // High confidence only when speechConfidence is explicitly >= 0.78;
    // when missing or low, mark critical fields unconfirmed as required!
    const isHighConfidence =
      typeof speechConfidence === 'number' && speechConfidence >= 0.78;

    const extractedKeys: string[] = [];

    // Detect intents
    const isApply =
      /\b(apply karo|apply now|submit karo|apply for|आवेदन करो|अप्लाई करो)\b/i.test(
        lower,
      );
    const isConfirmYes =
      /^(yes|haan|han|sahi hai|confirm|ok|ji haan|हाँ|सही है)$/i.test(
        trimmed,
      );
    const isConfirmNo = /^(no|nahi|galat|cancel|नहीं)$/i.test(trimmed);
    const isCorrection = /\b(nahi|not|actually|correction|galat|बदलो)\b/i.test(
      lower,
    );

    const qual = parseQualification(trimmed);
    if (qual) {
      updated.qualification = {
        value: qual,
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
      extractedKeys.push(
        updated.field.value ? `${updated.field.value} ${qual}` : qual,
      );
    }

    const field = parseField(trimmed);
    if (field) {
      updated.field = {
        value: field,
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
      if (!qual) extractedKeys.push(field);
    }

    const { location, state, explicitStateMentioned } =
      parseLocationAndState(trimmed);
    if (location) {
      updated.location = {
        value: location,
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
      extractedKeys.push(location);
    }
    if (state) {
      // Only mark state confirmed if explicitly mentioned AND high confidence
      updated.state = {
        value: state,
        confirmed: explicitStateMentioned && isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
      if (!location) extractedKeys.push(state);
    }

    const income = parseIncomeINR(trimmed);
    if (income !== undefined) {
      // Mark income unconfirmed if low/missing confidence or suspiciously high (> 15L in student scholarship context)
      const incomeSuspicious = income >= 1500000;
      updated.familyIncomeINR = {
        value: income,
        confirmed: isHighConfidence && !incomeSuspicious,
        confidence: speechConfidence,
        source: 'speech',
        misheardFlag: incomeSuspicious,
      };
      const lakhLabel =
        income >= 100000
          ? `₹${(income / 100000).toFixed(income % 100000 === 0 ? 0 : 1)} lakh income`
          : `₹${income.toLocaleString('en-IN')} income`;
      extractedKeys.push(lakhLabel);
    }

    const age = parseAge(trimmed);
    if (age !== undefined) {
      updated.age = {
        value: age,
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
      extractedKeys.push(`Age ${age}`);
    }

    const studyYear = parseStudyYear(trimmed);
    if (studyYear) {
      updated.studyYear = {
        value: studyYear,
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
    }

    const cats = parseCategories(trimmed);
    const wantsPaid = /\b(paid|stipend|salary|पेड|वेतन)\b/i.test(lower);
    if (wantsPaid) {
      updated.stipendPreference = {
        value: 'paid',
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
    }

    if (cats.length > 0) {
      updated.opportunityPreference = {
        value: cats,
        confirmed: isHighConfidence,
        confidence: speechConfidence,
        source: 'speech',
      };
      const catLabel = cats.join(' & ');
      extractedKeys.push(wantsPaid ? `paid ${catLabel}` : catLabel);
    }

    // Build exact readback phrase
    let readbackSummary = '';
    if (updated.field.value && updated.qualification.value && updated.location.value && cats.length > 0) {
      const paidPrefix = updated.stipendPreference.value === 'paid' ? 'paid ' : '';
      readbackSummary = `Maine suna: ${updated.field.value} ${updated.qualification.value}, ${updated.location.value}, ${paidPrefix}${cats.join(' & ')}. Sahi hai?`;
    } else if (extractedKeys.length > 0) {
      readbackSummary = `Maine suna: ${extractedKeys.join(', ')}. Sahi hai?`;
    } else {
      readbackSummary =
        detectedLanguage === 'hi'
          ? 'मैंने आपका संदेश नोट किया। आप प्रोफ़ाइल या विकल्प चुन सकते हैं।'
          : 'Maine aapka message note kiya. Niche matched options aur questions dekhein.';
    }

    const intent: ExtractionOutput['intent'] = isApply
      ? 'apply'
      : isConfirmYes
        ? 'confirm_yes'
        : isConfirmNo
          ? 'confirm_no'
          : isCorrection
            ? 'correction'
            : cats.length > 0 || extractedKeys.length > 0
              ? 'search'
              : 'general';

    const nextMissingQuestion = getNextMissingQuestion(updated, detectedLanguage);

    return {
      updatedProfile: updated,
      detectedLanguage,
      intent,
      readbackSummary,
      nextMissingQuestion,
      extractedKeys,
      sensitiveDataWarning,
    };
  }
}

/**
 * Placeholder for future server/on-device LLM integration.
 * Note: Future LLMs may extract fields and phrase explanations,
 * but cannot invent opportunities or override deterministic eligibility rules.
 */
export class FutureLLMExtractorPlaceholder implements Extractor {
  readonly name = 'FutureLLMExtractorPlaceholder (Delegates to Regex)';
  private fallback = new RegexProfileExtractor();

  extract(
    utterance: string,
    currentProfile: StudentProfile,
    speechConfidence?: number,
  ): ExtractionOutput {
    return this.fallback.extract(utterance, currentProfile, speechConfidence);
  }
}

export const profileExtractor: Extractor = new RegexProfileExtractor();
