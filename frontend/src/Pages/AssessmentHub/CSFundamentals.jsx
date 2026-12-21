import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { QuizStage, ResultStage, LoadingStage } from './components/QuizStages';
import { TestSetup, QuestionCount, Choice } from './components/TestSetup';
import { timedSummary } from './components/setup';
import { savePracticeResult } from '../Services/practiceResultService';
import { API_URL } from '../../config';




/** CS fundamentals: questions served by the EduPath API. */
const SCREEN = {
  label: 'CS fundamentals',
  title: 'CS fundamentals',
  intro: 'Data structures, algorithms, operating systems, networks and databases: what interviews keep coming back to.',
  about: [
    ['One minute per question', 'The test hands itself in when the time runs out.'],
    ['Change your mind freely', 'Go back and change any answer until you submit.'],
    ['Never leave a blank', 'An unanswered question counts as wrong, so guess.'],
  ],
  difficulties: [
    { value: 'Easy', label: 'Easy' },
    { value: 'Medium', label: 'Medium' },
    { value: 'Hard', label: 'Hard' },
  ],
};

const CSFundamentals = () => {
  const navigate = useNavigate();

  // Quiz stages: 'configure', 'quiz', 'result'
  const [stage, setStage] = useState('configure');

  // Quiz configuration
  const [quizConfig, setQuizConfig] = useState({
    difficulty: 'Easy',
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
  const fetchQuestions = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = sessionStorage.getItem('token');

      const response = await fetch(
        `${API_URL}/api/cs/questions?difficulty=${quizConfig.difficulty}&limit=${quizConfig.questionCount}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch questions');
      }

      const data = await response.json();

      if (!data.success || !data.data || data.data.length === 0) {
        throw new Error('No questions received');
      }

      setQuestions(data.data);
      setAnswers(new Array(data.data.length).fill(null));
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
    const success = await fetchQuestions();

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
      } else if (userAnswer === question.correctAnswer) {
        correct++;
      } else {
        wrong++;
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

    const reviewData = questions.map((question, index) => ({
      question: question.question,
      isCorrect: answers[index] === question.correctAnswer,
      answer: question.options[question.correctAnswer],
    }));
    savePracticeResult({
      type: 'cs-fundamentals',
      difficulty: quizConfig.difficulty,
      review: reviewData,
      ...resultData,
    }).catch((err) => console.error('Failed to save CS fundamentals result:', err));
  }, [questions, answers, startTime, quizConfig.difficulty]);

  const handleTimeUp = useCallback(() => {
    calculateResult();
  }, [calculateResult]);

  /**
   * Counting down and reacting to zero are two effects, for the reasons set
   * out at the same point in AptitudeTest.jsx: calling handleTimeUp from
   * inside the setTimer updater let a timed-out attempt be scored and saved
   * twice, and depending on `timer` rebuilt the interval every tick, which
   * made the clock run slow.
   */
  useEffect(() => {
    if (stage !== 'quiz') return;

    const interval = setInterval(() => {
      setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [stage]);

  useEffect(() => {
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

  // This used to compare against question.answer, a field this shape
  // doesn't have — the real correct answer is options[correctAnswer] — so
  // every row showed as wrong regardless of what was actually picked, even
  // though the score above (compared correctly) was right.
  const review = questions.map((question, i) => ({
    question: question.question,
    isCorrect: answers[i] === question.correctAnswer,
    answer: question.options[question.correctAnswer],
  }));

  if (stage === 'configure') {
    return (
      <TestSetup
        art="cs"
        title={SCREEN.title}
        intro={SCREEN.intro}
        about={SCREEN.about}
        resultsPath="/assessment-hub/cs-fundamentals/results"
        summary={timedSummary(quizConfig.questionCount)}
        marks={quizConfig.questionCount}
        error={error}
        loading={loading}
        loadingLabel="Loading questions…"
        onStart={handleStartQuiz}
      >
        <Choice
          label="Difficulty"
          options={SCREEN.difficulties}
          value={quizConfig.difficulty}
          onChange={(difficulty) => setQuizConfig({ ...quizConfig, difficulty })}
        />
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
        onDone={() => navigate('/assessment-hub/cs-fundamentals/results')}
      />
    );
  }

  return <LoadingStage label={loading ? 'Loading questions' : 'Loading'} />;
};

export default CSFundamentals;
