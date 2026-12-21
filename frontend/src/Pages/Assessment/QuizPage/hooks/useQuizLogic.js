import { useRef } from 'react';
import { toast } from '../../../../design/toast';
import { submitQuiz } from "../../../Services/assessmentService";

export const useQuizLogic = ({
  assessment,
  questions,
  answers,
  setAnswers,
  currentQuestionIndex,
  markedForReview,
  setMarkedForReview,
  quizStarted,
  setShowSubmitModal,
  navigate,
}) => {
  // One request at a time, and one automatic hand-in: the clock's effect runs
  // again on every render while it reads zero.
  const submittingRef = useRef(false);
  const timedOutRef = useRef(false);

  const handleSelectOption = (questionIndex, optionIndex) => {
    if (!setAnswers) return;
    const updatedAnswers = [...(answers || [])];

    const existingIndex = updatedAnswers.findIndex((a) => a.questionIndex === questionIndex);

    if (existingIndex !== -1) {
      updatedAnswers[existingIndex] = { questionIndex, selectedOptionIndex: optionIndex };
    } else {
      updatedAnswers.push({ questionIndex, selectedOptionIndex: optionIndex });
    }

    setAnswers(updatedAnswers);
  };

  const selectedAnswer = answers && answers.find((a) => a.questionIndex === currentQuestionIndex);

  const handleMarkForReview = () => {
    if (!setMarkedForReview || currentQuestionIndex === undefined) return;
    if (markedForReview && markedForReview.includes(currentQuestionIndex)) {
      setMarkedForReview(markedForReview.filter((idx) => idx !== currentQuestionIndex));
    } else {
      setMarkedForReview([...(markedForReview || []), currentQuestionIndex]);
    }
  };

  const isMarked = currentQuestionIndex !== undefined && markedForReview && markedForReview.includes(currentQuestionIndex);

  const handleSubmitQuizClick = () => {
    setShowSubmitModal(true);
  };

  const submitQuizToAPI = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      const sessionId = assessment.sessionId || localStorage.getItem('sessionId');
      const startTime = localStorage.getItem('startTime');
      const timeTaken = startTime ? Math.floor((Date.now() - parseInt(startTime)) / 1000) : 0;

      // Convert answers to array of option indices
      const answersArray = questions.map((question, index) => {
        const userAnswer = answers.find((a) => a.questionIndex === index);
        return userAnswer ? userAnswer.selectedOptionIndex : null;
      });

      const payload = {
        sessionId: sessionId,
        answers: answersArray,
        timeTaken: timeTaken
      };

      const response = await submitQuiz(payload);
      const resultData = response.data?.data;

      if (resultData && resultData.resultId) {
        // Clear localStorage
        localStorage.removeItem('sessionId');
        localStorage.removeItem('startTime');

        toast.success("Assessment submitted successfully!");
        
        // Navigate to result page
        navigate(`/assessment/result/${resultData.resultId}`);
      }
    } catch (error) {
      console.error('Failed to submit quiz:', error);
      toast.error(error.response?.data?.message || 'Failed to submit quiz');
    } finally {
      submittingRef.current = false;
    }
  };

  const handleConfirmSubmit = async () => {
    setShowSubmitModal(false);

    if (!quizStarted) {
      toast.error("Please start the quiz first");
      return;
    }

    await submitQuizToAPI();
  };

  const handleTimeUp = async () => {
    if (!quizStarted || timedOutRef.current) return;
    timedOutRef.current = true;

    toast.warning("Time's up! Submitting your assessment...");
    
    await submitQuizToAPI();
  };

  const handleCancelSubmit = () => {
    setShowSubmitModal(false);
    toast.info("Submission cancelled");
  };

  const allAnswered = answers && questions && answers.length === questions.length;

  return {
    handleSelectOption,
    selectedAnswer,
    handleMarkForReview,
    isMarked,
    handleSubmitQuizClick,
    handleConfirmSubmit,
    handleTimeUp,
    handleCancelSubmit,
    allAnswered,
  };
};
