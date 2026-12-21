/**
 * Marks a quiz against the questions the server holds.
 *
 * A blank arrives as null, or as nothing at all past the end of the list. Both
 * are wrong answers with no choice recorded — not choice 0, and not an error.
 */
export const markAnswers = (questions, answers, fallbackDifficulty) => {
  const detailedResults = questions.map((question, index) => {
    const picked = Number.isInteger(answers[index]) ? answers[index] : undefined;
    const isCorrect = picked !== undefined && picked === question.correctAnswer;

    return {
      questionIndex: index,
      question: question.question,
      selectedOptionIndex: picked,
      correctOptionIndex: question.correctAnswer,
      userAnswer: question.options[picked]?.text ?? 'Not answered',
      correctAnswer: question.options[question.correctAnswer].text,
      isCorrect,
      marksAwarded: isCorrect ? 1 : 0,
      timeSpent: 0, // Can be calculated if we track timing
      explanation: question.explanation,
      tags: question.tags,
      // Sessions written before questions carried their own level fall back
      // to the one the learner picked, which is what they all were then.
      difficulty: question.difficulty || fallbackDifficulty,
    };
  });

  return {
    detailedResults,
    correctAnswers: detailedResults.filter((result) => result.isCorrect).length,
  };
};
