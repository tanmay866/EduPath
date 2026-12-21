import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { QuizStage, ResultStage, LoadingStage } from './components/QuizStages';
import { TestSetup, QuestionCount } from './components/TestSetup';
import { timedSummary } from './components/setup';
import { savePracticeResult } from '../Services/practiceResultService';


/**
 * Aptitude test: logical reasoning drawn from a public question bank. The
 * bank has one level and takes no difficulty, so none is offered.
 */
const SCREEN = {
  label: 'Aptitude',
  title: 'Aptitude test',
  intro: 'Logic and number questions, against the clock. It checks how you think, not what you have memorised.',
  about: [
    ['One minute per question', 'The test hands itself in when the time runs out.'],
    ['Change your mind freely', 'Go back and change any answer until you submit.'],
    ['Never leave a blank', 'An unanswered question counts as wrong, so guess.'],
  ],
};

const AptitudeTest = () => {
  const navigate = useNavigate();

  // Quiz stages: 'configure', 'quiz', 'result'
  const [stage, setStage] = useState('configure');

  // Quiz configuration
  const [quizConfig, setQuizConfig] = useState({
    questionCount: 5
  });

  // Quiz state
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Timer state
  const [timer, setTimer] = useState(0);
  const [startTime, setStartTime] = useState(null);

  // Result state
  const [result, setResult] = useState(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Authentication check
  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/signin');
    }
  }, [navigate]);

  // Fetch questions from API
  const fetchQuestions = async (count) => {
    setLoading(true);
    setError(null);

    try {
      const fetchedQuestions = [];

      for (let i = 0; i < count; i++) {
        const response = await fetch('https://aptitude-gold.vercel.app/Random');
        if (!response.ok) {
          throw new Error('Failed to fetch question');
        }
        const data = await response.json();
        fetchedQuestions.push({
          id: i,
          question: data.question,
          options: data.options,
          answer: data.answer
        });
      }

      setQuestions(fetchedQuestions);
      setAnswers(new Array(count).fill(null));
      return true;
    } catch (err) {
      console.error('Error fetching questions:', err);
      setError('We could not load the questions. Check your connection and try again.');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Handle starting the quiz
  const handleStartQuiz = async () => {
    setLoading(true);
    const success = await fetchQuestions(quizConfig.questionCount);

    if (success) {
      setTimer(quizConfig.questionCount * 60); // 1 minute per question
      setStartTime(Date.now());
      setStage('quiz');
    }
    setLoading(false);
  };

  // Handle answer selection
  const handleSelectOption = (optionIndex) => {
    setSelectedAnswer(optionIndex);
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = optionIndex;
    setAnswers(newAnswers);
  };

  // Handle next question
  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(answers[currentQuestionIndex + 1]);
    }
  };

  // Handle previous question
  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setSelectedAnswer(answers[currentQuestionIndex - 1]);
    }
  };

  // Handle submit
  const handleSubmit = () => {
    calculateResult();
  };

  // Calculate result
  const calculateResult = useCallback(() => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    questions.forEach((question, index) => {
      const userAnswer = answers[index];
      if (userAnswer === null) {
        unanswered++;
      } else {
        const selectedOption = question.options[userAnswer];
        if (selectedOption === question.answer) {
          correct++;
        } else {
          wrong++;
        }
      }
    });

    const total = questions.length;
    const percentage = Math.round((correct / total) * 100);
    const timeTaken = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;

    const resultData = { total, correct, wrong, unanswered, percentage, timeTaken };
    setResult(resultData);
    // Still open if the clock ran out while it was asking.
    setShowSubmitModal(false);
    setStage('result');

    // Fire-and-forget: the result is already on screen regardless of
    // whether this save succeeds, so it shouldn't block or fail the stage
    // transition — only console-log if it doesn't land.
    const reviewData = questions.map((question, index) => {
      const userAnswer = answers[index];
      const chosenText = userAnswer === null || userAnswer === undefined ? null : question.options[userAnswer];
      return { question: question.question, isCorrect: chosenText === question.answer, answer: question.answer };
    });
    savePracticeResult({
      type: 'aptitude',
      review: reviewData,
      ...resultData,
    }).catch((err) => console.error('Failed to save aptitude result:', err));
  }, [questions, answers, startTime]);

  const handleTimeUp = useCallback(() => {
    calculateResult();
  }, [calculateResult]);

  /**
   * The clock. Counting down and reacting to zero are deliberately two
   * effects.
   *
   * They used to be one, which called handleTimeUp from inside the setTimer
   * updater. React is free to run an updater more than once — StrictMode does
   * it on purpose — and each run scored the attempt and posted it, so a test
   * that ran out of time could be saved twice. An updater has to be a pure
   * function of the previous value; ending the test is not that.
   *
   * Dropping `timer` from the interval's dependencies also stops it being
   * torn down and rebuilt on every tick. Each rebuild restarted the one
   * second window, so the clock lost a little time on every step and a
   * "twenty minute" test ran longer than twenty minutes.
   */
  useEffect(() => {
    if (stage !== 'quiz') return;

    const interval = setInterval(() => {
      setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [stage]);

  useEffect(() => {
    // calculateResult moves the stage to 'result', so this cannot re-fire.
    if (stage === 'quiz' && timer === 0) handleTimeUp();
  }, [stage, timer, handleTimeUp]);

  // Handle restart
  const handleRestart = () => {
    setStage('configure');
    setQuestions([]);
    setAnswers([]);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setResult(null);
    setTimer(0);
    setStartTime(null);
  };

  // Format timer
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };


  const answeredCount = answers.filter((a) => a !== null && a !== undefined).length;

  const review = questions.map((question, i) => {
    const chosen = answers[i];
    const chosenText = chosen === null || chosen === undefined ? null : question.options[chosen];
    return {
      question: question.question,
      isCorrect: chosenText === question.answer,
      answer: question.answer,
    };
  });

  if (stage === 'configure') {
    return (
      <TestSetup
        art="aptitude"
        title={SCREEN.title}
        intro={SCREEN.intro}
        about={SCREEN.about}
        resultsPath="/assessment-hub/aptitude/results"
        summary={timedSummary(quizConfig.questionCount)}
        marks={quizConfig.questionCount}
        error={error}
        loading={loading}
        loadingLabel="Loading questions…"
        onStart={handleStartQuiz}
      >
        <QuestionCount
          hint="More questions take longer and give a steadier score."
          value={quizConfig.questionCount}
          onChange={(questionCount) => setQuizConfig({ ...quizConfig, questionCount })}
        />
      </TestSetup>
    );
  }

  if (stage === 'quiz' && questions.length > 0) {
    return (
      <QuizStage
        label={SCREEN.label}
        question={questions[currentQuestionIndex]}
        index={currentQuestionIndex}
        total={questions.length}
        selected={selectedAnswer}
        onSelect={handleSelectOption}
        clock={formatTime(timer)}
        answers={answers}
        answeredCount={answeredCount}
        onPrevious={handlePrevious}
        onNext={handleNext}
        onSubmit={() => setShowSubmitModal(true)}
        showSubmitModal={showSubmitModal}
        onConfirmSubmit={() => { setShowSubmitModal(false); handleSubmit(); }}
        onCancelSubmit={() => setShowSubmitModal(false)}
        onQuestionSelect={(i) => { setCurrentQuestionIndex(i); setSelectedAnswer(answers[i]); }}
      />
    );
  }

  if (stage === 'result' && result) {
    return (
      <ResultStage
        label={SCREEN.label}
        result={result}
        review={review}
        formatTime={formatTime}
        onRetry={handleRestart}
        onDone={() => navigate('/assessment-hub/aptitude/results')}
      />
    );
  }

  return <LoadingStage label={loading ? 'Loading questions' : 'Loading'} />;
};

export default AptitudeTest;
