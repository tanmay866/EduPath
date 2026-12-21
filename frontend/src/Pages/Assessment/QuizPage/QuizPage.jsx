import { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuiz } from "../../Context/useQuiz";
import {
  fetchQuizTopics, startQuiz, getQuizSession, saveQuizProgress,
} from "../../Services/assessmentService";
import { useQuizLogic } from "./hooks/useQuizLogic";
import { toPositional, fromPositional } from "./answers";
import QuizLayout from "./components/QuizLayout";
import { Card, Button, Field, Loading, Empty } from "../../../design";
import { Page } from "../../AssessmentHub/components/QuizStages";
import { TestSetup, Choice, QuestionCount } from "../../AssessmentHub/components/TestSetup";
import { LEVELS, timedSummary } from "../../AssessmentHub/components/setup";

const EXPERIENCE = [
  { value: 'beginner', label: 'Up to 1 year' },
  { value: 'intermediate', label: '1 to 3 years' },
  { value: 'advanced', label: 'More than 3 years' },
];

const ABOUT = [
  ['Written for your level', 'Choosing a topic again rarely gives you the same questions.'],
  ['One minute per question', 'The clock starts with the test and does not pause.'],
  ['An explanation for every answer', 'You see the reasoning, right or wrong.'],
  ['The result shapes your plan', 'Skills you miss move up. Skills you know get shorter.'],
];

const QuizPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Check authentication on component mount
  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/signin');
      return;
    }
  }, [navigate]);

  // Quiz stages: 'configure', 'quiz'
  const [stage, setStage] = useState('configure');

  const [quizStarted, setQuizStarted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Set when an unfinished quiz was picked back up, so the learner is told
  // rather than silently dropped into questions they half remember.
  const [resumed, setResumed] = useState(false);

  // Topics for dropdown
  const [topics, setTopics] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [topicQuery, setTopicQuery] = useState('');

  // Quiz configuration
  const [quizConfig, setQuizConfig] = useState({
    topicId: '',
    topicName: '',
    topicIcon: '',
    difficulty: 'beginner',
    experienceLevel: 'beginner',
    questionCount: 10
  });

  const {
    assessment: contextAssessment,
    answers = [],
    setAnswers,
    currentQuestionIndex = 0,
    setCurrentQuestionIndex,
    timer = 0,
    setTimer,
    markedForReview = [],
    setMarkedForReview,
    setAssessment,
  } = useQuiz() || {};

  const loadTopics = useCallback(async () => {
    try {
      setLoadingTopics(true);
      const response = await fetchQuizTopics();
      const list = response.data?.data || [];
      setTopics(list);

      // Arriving from a roadmap skill: preselect the topic that covers it so
      // the learner is not asked to find it again in a list of 54.
      const wanted = location.state?.topicId;
      if (wanted) {
        const match = list.find((t) => String(t._id) === String(wanted));
        if (match) {
          setQuizConfig((prev) => ({
            ...prev,
            topicId: match._id,
            topicName: match.name,
            topicIcon: match.icon,
            // A retake from the review queue arrives with the setup of the
            // attempt that put the topic there. Without it the retake started
            // at the defaults, so somebody who struggled with an advanced
            // quiz was quietly handed a beginner one and the better score
            // meant nothing.
            ...(location.state?.difficulty ? { difficulty: location.state.difficulty } : {}),
            ...(location.state?.experienceLevel
              ? { experienceLevel: location.state.experienceLevel }
              : {}),
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load topics:', err);
      setError('Failed to load topics');
    } finally {
      setLoadingTopics(false);
    }
  }, [location.state]);

  // Load topics on mount, and again if the learner arrives here from a
  // different roadmap skill — the preselection above reads location.state, so
  // a function captured on first render would preselect the topic from the
  // journey before this one.
  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  // The catalogue went from 29 topics to 54 when every curriculum skill got
  // one of its own, and scanning that many options in a dropdown is not
  // reading, it is hunting. Narrowing happens above the list rather than
  // replacing it: the grouping by role is the useful default and a search
  // that discarded it would be a worse starting point.
  const topicMatches = (topic) => {
    const term = topicQuery.trim().toLowerCase();
    if (!term) return true;
    // The current choice always stays in the list. Filtering it out leaves a
    // select whose value matches no option, which reads as having lost it.
    if (topic._id === quizConfig.topicId) return true;
    return String(topic.name || '').toLowerCase().includes(term);
  };

  // The API marks which topics suit the user's target role; the split is kept
  // here so the select can group them without reordering the source list.
  const recommendedTopics = topics.filter((t) => t.recommended).filter(topicMatches);
  const otherTopics = topics.filter((t) => !t.recommended).filter(topicMatches);
  const matchCount = recommendedTopics.length + otherTopics.length;

  const handleTopicChange = (e) => {
    const selectedTopic = topics.find(t => t._id === e.target.value);
    if (selectedTopic) {
      setQuizConfig({
        ...quizConfig,
        topicId: selectedTopic._id,
        topicName: selectedTopic.name,
        topicIcon: selectedTopic.icon
      });
    }
  };

  const handleStartQuiz = async () => {
    try {
      setLoading(true);
      setError(null);

      const payload = {
        topicId: quizConfig.topicId,
        difficulty: quizConfig.difficulty,
        experienceLevel: quizConfig.experienceLevel,
        questionCount: quizConfig.questionCount
      };

      const response = await startQuiz(payload);
      const sessionData = response.data?.data;

      if (sessionData && sessionData.sessionId) {
        localStorage.setItem('sessionId', sessionData.sessionId);
        localStorage.setItem('startTime', Date.now());

        setAssessment({
          topicId: quizConfig.topicId,
          topicName: quizConfig.topicName,
          topicIcon: quizConfig.topicIcon,
          sessionId: sessionData.sessionId,
          questions: sessionData.questions,
          totalQuestions: sessionData.totalQuestions,
          difficulty: sessionData.difficulty,
          startedAt: sessionData.startedAt
        });

        setTimer(quizConfig.questionCount * 60);
        setStage('quiz');
        setQuizStarted(true);
      }
    } catch (err) {
      console.error('Failed to start quiz:', err);
      setError(err.response?.data?.message || 'Failed to start quiz. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Pick a quiz back up where it was left.
   *
   * The whole quiz lived in React state, so a refresh, a closed tab or a
   * phone locking itself lost every answer given and left the session
   * "ongoing" — the only way forward was to abandon it and start again on
   * fresh questions with the clock reset. Someone eight questions into ten
   * lost all eight.
   *
   * The id was already being written to localStorage on start; nothing ever
   * read it back. The server holds the answers, so this asks for them rather
   * than trusting anything kept on the device.
   */
  useEffect(() => {
    if (contextAssessment) return;

    const savedId = localStorage.getItem('sessionId');
    if (!savedId) return;

    let cancelled = false;

    getQuizSession(savedId)
      .then((response) => {
        const data = response.data?.data;
        if (cancelled || !data || data.status !== 'ongoing') {
          // Finished, abandoned or expired. Clear the pointer so the next
          // visit starts cleanly rather than retrying a dead session.
          if (!cancelled) localStorage.removeItem('sessionId');
          return;
        }

        setAssessment({
          topicId: data.topic?._id,
          topicName: data.topic?.name,
          topicIcon: data.topic?.icon,
          sessionId: data.sessionId,
          questions: data.questions,
          totalQuestions: data.totalQuestions,
          difficulty: data.difficulty,
          startedAt: data.startedAt,
        });

        const restored = fromPositional(data.savedAnswers || []);
        setAnswers?.(restored);
        setMarkedForReview?.(data.markedForReview || []);

        // The clock continues from where it was, not from the top — a quiz
        // resumed with a full timer would be a way to buy more time.
        const perQuestion = 60;
        const allowed = (data.totalQuestions || 0) * perQuestion;
        setTimer?.(Math.max(0, allowed - (data.timeElapsed || 0)));

        setStage('quiz');
        setQuizStarted(true);
        setResumed(restored.length > 0);
      })
      .catch(() => {
        // A session that cannot be read is not worth blocking the page for;
        // the learner falls back to starting a new one.
        localStorage.removeItem('sessionId');
      });

    return () => { cancelled = true; };
    // Only on mount: this is the "did I leave something running" check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const assessment = contextAssessment;
  const questions = assessment?.questions || [];
  const currentQuestion = questions[currentQuestionIndex];

  /**
   * Keep the server's copy current.
   *
   * Debounced because it fires on every answer, and a learner changing their
   * mind three times should cost one write rather than three. Failures are
   * swallowed on purpose: this is a safety net, and a toast about a failed
   * background save during a timed quiz would be worse than the risk it
   * warns about.
   */
  // Read out here rather than inside the effect, so it is a dependency the
  // effect actually declares. Buried in the callback it was a value read from
  // whichever render the timer happened to be created in.
  const sessionId = assessment?.sessionId;
  const totalQuestions = assessment?.totalQuestions || questions.length;

  useEffect(() => {
    if (stage !== 'quiz' || !sessionId) return undefined;

    const id = setTimeout(() => {
      saveQuizProgress(sessionId, {
        // The page holds objects; the API takes one slot per question. Sending
        // the page's own shape stored nothing at all, silently.
        answers: toPositional(answers, totalQuestions),
        markedForReview,
      }).catch(() => {});
    }, 800);

    return () => clearTimeout(id);
  }, [answers, markedForReview, stage, sessionId, totalQuestions]);

  const {
    handleSelectOption,
    selectedAnswer,
    handleMarkForReview,
    handleSubmitQuizClick,
    handleConfirmSubmit,
    handleTimeUp,
    handleCancelSubmit,
    allAnswered,
  } = useQuizLogic({
    assessment,
    questions,
    answers,
    setAnswers,
    currentQuestion,
    currentQuestionIndex,
    markedForReview,
    setMarkedForReview,
    quizStarted,
    setShowSubmitModal,
    navigate,
  });

  useEffect(() => {
    if (!quizStarted || stage !== 'quiz') return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [quizStarted, stage]);

  // Stage 1: setting it up
  if (stage === 'configure') {
    return (
      <TestSetup
        art="skill"
        title="Skill assessment"
        intro="Pick one topic and find out where you really stand in it."
        about={ABOUT}
        resultsPath="/assessment/result"
        summary={timedSummary(quizConfig.questionCount)}
        marks={quizConfig.questionCount}
        error={error}
        loading={loading}
        loadingLabel="Preparing questions…"
        disabled={!quizConfig.topicId}
        onStart={handleStartQuiz}
      >
        {loadingTopics ? <Loading label="Loading topics" /> : (
          /* Grouped, not filtered: the topics that matter for your track come
             first, but every topic stays selectable. */
          <Field
            label="Topic"
            help={recommendedTopics.length > 0
              ? `Suggested for ${sessionStorage.getItem('targetRole')}. You can pick any topic.`
              : undefined}
          >
            {/* Only once the list is long enough to be worth narrowing. */}
            {topics.length > 15 && (
              <input
                type="search"
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder={`Search ${topics.length} topics`}
                aria-label="Search topics"
              />
            )}

            <select value={quizConfig.topicId} onChange={handleTopicChange} aria-label="Topic">
              <option value="">Choose a topic…</option>
              {recommendedTopics.length > 0 && (
                <optgroup label="For your role">
                  {recommendedTopics.map((topic) => (
                    <option key={topic._id} value={topic._id}>{topic.name}</option>
                  ))}
                </optgroup>
              )}
              <optgroup label={recommendedTopics.length > 0 ? 'All other topics' : 'All topics'}>
                {otherTopics.map((topic) => (
                  <option key={topic._id} value={topic._id}>{topic.name}</option>
                ))}
              </optgroup>
            </select>
            {topicQuery.trim() && matchCount === 0 && (
              <p className="setup__hint">{`No topic matches "${topicQuery.trim()}".`}</p>
            )}
          </Field>
        )}

        <Choice
          label="Question difficulty"
          options={LEVELS}
          value={quizConfig.difficulty}
          onChange={(difficulty) => setQuizConfig({ ...quizConfig, difficulty })}
        />
        <Choice
          wide
          label="Your experience with this topic"
          options={EXPERIENCE}
          value={quizConfig.experienceLevel}
          onChange={(experienceLevel) => setQuizConfig({ ...quizConfig, experienceLevel })}
        />
        <QuestionCount
          value={quizConfig.questionCount}
          onChange={(questionCount) => setQuizConfig({ ...quizConfig, questionCount })}
        />
      </TestSetup>
    );
  }

  // Stage 2: Quiz Active
  if (stage === 'quiz' && quizStarted) {
    if (!assessment || !questions.length) {
      return (
        <Page title="Skill assessment">
          <Card>
            <Empty action={<Button onClick={() => navigate('/assessment-hub')}>Back to assessments</Button>}>
              This assessment could not be loaded.
            </Empty>
          </Card>
        </Page>
      );
    }

    return (
      <QuizLayout
        resumed={resumed}
        assessment={assessment}
        currentQuestionIndex={currentQuestionIndex}
        currentQuestion={currentQuestion}
        questions={questions}
        selectedAnswer={selectedAnswer}
        timer={timer}
        setTimer={setTimer}
        answers={answers}
        markedForReview={markedForReview}
        allAnswered={allAnswered}
        showSubmitModal={showSubmitModal}
        onSelectOption={handleSelectOption}
        onMarkForReview={handleMarkForReview}
        onPrevious={() => setCurrentQuestionIndex((prev) => prev - 1)}
        onNext={() => setCurrentQuestionIndex((prev) => prev + 1)}
        onQuestionSelect={setCurrentQuestionIndex}
        onTimeUp={handleTimeUp}
        onSubmitClick={handleSubmitQuizClick}
        onConfirmSubmit={handleConfirmSubmit}
        onCancelSubmit={handleCancelSubmit}
      />
    );
  }

  // Fallback
  return <Page title="Skill assessment"><Card><Loading /></Card></Page>;
};

export default QuizPage;
