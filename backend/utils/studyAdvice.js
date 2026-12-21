/** What the study-advice service is told, and what is kept of its answer. */

const MAX_QUESTIONS = 8;
const MAX_QUESTION_LENGTH = 300;
const MAX_ADVICE = 4;
const MAX_ADVICE_LENGTH = 500;

/** The questions answered wrongly, so the advice can be about those ideas. */
export const missedQuestions = (results) =>
  results
    .filter((result) => !result.isCorrect && result.question)
    .slice(0, MAX_QUESTIONS)
    .map((result) => result.question.slice(0, MAX_QUESTION_LENGTH));

/** The sentences worth saving with a result; empty when there are none. */
export const toStudyAdvice = (analysis) =>
  [...new Set(
    (analysis?.recommendations || [])
      .filter((line) => typeof line === 'string' && line.trim())
      .map((line) => line.trim().slice(0, MAX_ADVICE_LENGTH))
  )].slice(0, MAX_ADVICE);
