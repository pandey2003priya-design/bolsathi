import type {
  DemoOpportunity,
  StudentProfile,
  SupportedLanguage,
} from '../shared/types.ts';

export interface InterviewQuestionItem {
  id: string;
  question: string;
  focusHint: string;
}

export interface InterviewFeedback {
  clarity: string;
  relevance: string;
  structure: string;
  encouragement: string;
}

export function buildInterviewQuestions(
  profile: StudentProfile,
  opportunity?: DemoOpportunity | null,
): InterviewQuestionItem[] {
  const items: InterviewQuestionItem[] = [];

  if (opportunity?.interviewQuestions?.length) {
    opportunity.interviewQuestions.forEach((q, idx) => {
      items.push({
        id: `opp-${opportunity.id}-${idx}`,
        question: q,
        focusHint: `Tailor your answer to ${opportunity.title}.`,
      });
    });
  }

  const field = profile.field.value ?? 'your field';
  const qual = profile.qualification.value ?? 'your studies';

  items.push(
    {
      id: 'core-intro',
      question: `Introduce yourself in 3–4 short sentences, mentioning your ${qual} in ${field} and why you are interested in this role.`,
      focusHint: 'Cover: Current study -> Key skill/lab work -> Goal.',
    },
    {
      id: 'core-project',
      question: `Describe one practical problem, lab task, or team project you solved during ${qual}. What steps did you take?`,
      focusHint: 'Use Situation -> Action -> Result.',
    },
    {
      id: 'core-availability',
      question:
        'How will you manage travel, deadlines, and learning new tools on the job in the first 30 days?',
      focusHint: 'Mention punctuality, willingness to learn, and practical planning.',
    },
  );

  return items;
}

export function evaluateInterviewAnswer(
  answer: string,
  question: InterviewQuestionItem,
  language: SupportedLanguage,
): InterviewFeedback {
  const clean = answer.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const sentences = clean ? clean.split(/[।.!?\n]+/).filter((s) => s.trim()).length : 0;
  const lower = clean.toLowerCase();

  // Clarity (never criticize accent or grammar)
  let clarity = '';
  if (words < 12) {
    clarity =
      'Try adding 1–2 more details (around 25–60 words) so the interviewer clearly understands your experience.';
  } else if (words > 120) {
    clarity =
      'Good energy! Breaking your answer into 3 short points makes it even easier to follow.';
  } else {
    clarity =
      'Clear and comfortable length — easy for an interviewer to listen to and follow.';
  }

  // Relevance
  const hasActionOrSkill =
    /\b(built|created|learned|fixed|tested|project|lab|team|diploma|btech|iti|computer|code|circuit|excel|python|html|support|help|banaya|kiya|sikha|kaam)\b/i.test(
      lower,
    ) || question.question.toLowerCase().split(' ').some((w) => w.length > 5 && lower.includes(w));

  const relevance = hasActionOrSkill
    ? 'Relevant — you connected your skills or hands-on work directly to the question.'
    : 'Include one specific tool, subject, or practical example from your studies to make it strongly relevant.';

  // Structure
  const hasSequence =
    sentences >= 2 ||
    /\b(first|then|after|because|result|finally|isliye|pehle|phir|baad)\b/i.test(
      lower,
    );

  const structure = hasSequence
    ? 'Well-structured — your answer moves logically from context to action.'
    : 'Organize in 3 quick steps: (1) What the task was, (2) What you did, (3) What you learned.';

  const encouragement =
    language === 'hi'
      ? 'बहुत अच्छा प्रयास! आप हिंदी, हिंग्लिश या इंग्लिश—किसी भी सहज भाषा में आत्मविश्वास से बोल सकते हैं।'
      : 'Great effort! Speak naturally in whichever language you feel most confident — interviewers care about clarity and honesty, not fancy grammar.';

  return {
    clarity,
    relevance,
    structure,
    encouragement,
  };
}
