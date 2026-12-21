import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, Button, Loading, Empty } from '../../design';
import { saveInterviewResult } from '../Services/interviewResultService';
import { useCareerRoles } from '../../hooks/useCareerRoles';
import { API_URL } from '../../config';

import { Page } from './components/QuizStages';
import { InterviewSetup, InterviewQuestion, InterviewSummary } from './components/InterviewStages';
import {
  speakInterviewQuestion,
  speakFeedback,
  stopSpeaking as stopVoice,
  getBestVoice,
  voicesReady,
} from '../../utils/voiceService';

/**
 * AI mock interview: setup, then one question at a time with feedback after
 * each, then a summary. This holds the state, the calls and the microphone;
 * the screens are in components/InterviewStages.
 */
const VOICE_HINT_KEY = 'voiceHintSeen';

/** Joins a typed draft to recognised speech without gluing words together. */
const joinAnswer = (base, spoken) => {
  const left = (base || '').trim();
  const right = (spoken || '').trim();
  if (!left) return right;
  if (!right) return left;
  return `${left} ${right}`;
};

/**
 * What went wrong, in words that say what to do about it. The browser gives
 * these as bare codes and the old handler only logged them, so a learner who
 * had blocked the microphone saw the button flip back and nothing else.
 */
const MIC_ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser’s site settings, or type your answer instead.',
  'service-not-allowed': 'Your browser refused speech recognition. Type your answer instead.',
  'audio-capture': 'No microphone was found. Plug one in, or type your answer instead.',
  network: 'Speech recognition needs a network connection and could not reach it. Type your answer instead.',
};

const AIMockInterview = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Interview stages: 'setup', 'interview', 'result'
  const [stage, setStage] = useState('setup');

  // Setup state. The role defaults to the one on the profile, so the usual
  // path is to press start — but it stays changeable here for anyone who
  // wants to rehearse for a different track without editing their profile.
  //
  // Arriving from a job posting overrides it: that page has just worked out
  // which role the advert is for, and rehearsing for the profile's track
  // instead would answer a question nobody asked.
  const { roles: careerRoles } = useCareerRoles();
  const [selectedRole, setSelectedRole] = useState(
    () => location.state?.role || sessionStorage.getItem('targetRole') || ''
  );

  // Interview state
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [questionNumber, setQuestionNumber] = useState(1);
  const [previousQuestions, setPreviousQuestions] = useState([]);
  const [answer, setAnswer] = useState('');
  const [results, setResults] = useState([]);
  const [currentFeedback, setCurrentFeedback] = useState(null);

  // Voice state
  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Which voice will actually read the questions, and whether to say so.
  //
  // Shown once per device rather than once per account: the voice list comes
  // from the browser, the choice is stored in localStorage, and the same
  // person on a laptop and a phone gets two different voices. An
  // account-level flag would tell them on one and stay quiet on the other,
  // which is the wrong way round.
  const [voiceName, setVoiceName] = useState('');
  const [showVoiceHint, setShowVoiceHint] = useState(false);

  useEffect(() => {
    let live = true;
    voicesReady().then(() => {
      if (!live) return;
      const voice = getBestVoice();
      setVoiceName(voice?.name || '');
      // Nothing to point at if the browser has no voices — Settings would
      // have nothing to offer either.
      let seen = null;
      try { seen = localStorage.getItem(VOICE_HINT_KEY); } catch { /* private mode */ }
      if (voice && !seen) setShowVoiceHint(true);
    });
    return () => { live = false; };
  }, []);

  const dismissVoiceHint = () => {
    setShowVoiceHint(false);
    try { localStorage.setItem(VOICE_HINT_KEY, '1'); } catch { /* private mode */ }
  };

  // Loading states
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [loadingEvaluation, setLoadingEvaluation] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);

  // A call that failed, in words, with the screen it belongs to still usable.
  const [questionError, setQuestionError] = useState('');
  const [answerError, setAnswerError] = useState('');
  const [leaving, setLeaving] = useState(false);

  // Result state
  const [summary, setSummary] = useState(null);

  // Which interview is running. A reply that belongs to an earlier one, or
  // arrives after leaving, is dropped rather than mixed into the next.
  const runRef = useRef(0);
  const speakTimerRef = useRef(null);

  // Speech recognition ref
  const recognitionRef = useRef(null);
  // Whether the learner still means to be recording. The browser ends a
  // session on its own after a pause; this is what decides to resume.
  const wantRecordingRef = useRef(false);
  // What was in the field when recording started, so speech is added to a
  // typed draft rather than replacing it.
  const baseAnswerRef = useRef('');
  const finalRef = useRef('');
  const answerRef = useRef('');

  // Total questions
  const TOTAL_QUESTIONS = 5;

  // Leaving the page ends the interview, including anything still being said.
  useEffect(() => () => {
    runRef.current += 1;
    clearTimeout(speakTimerRef.current);
    stopVoice();
  }, []);

  // Check authentication
  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/signin');
    }
  }, [navigate]);

  /**
   * Speech recognition, built once.
   *
   * This effect used to list `isRecording` as a dependency. Pressing record
   * called start() and then setIsRecording(true), which re-ran the effect —
   * whose cleanup stopped the recogniser that had just started and replaced
   * it with a fresh one. Recording ended roughly the moment it began.
   *
   * The handlers therefore cannot close over state; they read refs, which are
   * current whenever the browser calls them.
   */
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return undefined;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalRef.current += `${transcript} `;
        else interim += transcript;
      }
      // Interim text used to be dropped as soon as anything final existed, so
      // after the first phrase the box stopped moving while you talked. Both
      // are shown, on top of whatever was already in the field.
      setAnswer(joinAnswer(baseAnswerRef.current, finalRef.current + interim));
    };

    recognition.onerror = (event) => {
      // Silence is not a failure — continuous recognition reports it and then
      // ends, and onend restarts. Aborting is what stop() does.
      if (event.error === 'no-speech' || event.error === 'aborted') return;

      wantRecordingRef.current = false;
      setIsRecording(false);
      setMicError(MIC_ERRORS[event.error] || 'Recording stopped unexpectedly. You can type your answer instead.');
    };

    recognition.onend = () => {
      // Chrome ends the session after a pause even with continuous set, so a
      // long think mid-answer would silently end the recording. Restart while
      // the learner still means to be recording.
      if (!wantRecordingRef.current) {
        setIsRecording(false);
        return;
      }
      try {
        recognition.start();
      } catch {
        wantRecordingRef.current = false;
        setIsRecording(false);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      wantRecordingRef.current = false;
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;
      try { recognition.abort(); } catch { /* never started */ }
    };
  }, []);


  // The result handler reads this rather than closing over `answer`.
  useEffect(() => { answerRef.current = answer; }, [answer]);

  /**
   * Typing re-bases the recogniser: anything said next is added after what
   * was just typed instead of overwriting it on the following result.
   */
  const handleAnswerChange = (e) => {
    setAnswer(e.target.value);
    baseAnswerRef.current = e.target.value;
    finalRef.current = '';
  };

  // Text-to-speech
  const speak = (text, isFeedback = false) => {
    if (!voiceEnabled) return;

    const onStart = () => setIsSpeaking(true);
    const onEnd = () => setIsSpeaking(false);

    if (isFeedback) {
      speakFeedback(text, onStart, onEnd).catch(() => setIsSpeaking(false));
    } else {
      speakInterviewQuestion(text, onStart, onEnd).catch(() => setIsSpeaking(false));
    }
  };

  // Stop speaking
  const stopSpeaking = () => {
    clearTimeout(speakTimerRef.current);
    stopVoice();
    setIsSpeaking(false);
  };

  /**
   * Begin recording, adding to the answer rather than replacing it.
   *
   * This used to clear the field first, so recording a second time — to add a
   * point you had forgotten, or after the browser cut the session short —
   * destroyed everything said so far.
   */
  const startRecording = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    setMicError('');
    // The question may still be being read aloud, and the microphone would
    // otherwise transcribe our own voice back into the answer.
    stopSpeaking();

    baseAnswerRef.current = answerRef.current;
    finalRef.current = '';
    wantRecordingRef.current = true;

    try {
      recognition.start();
      setIsRecording(true);
    } catch (err) {
      // start() throws if a session is already running; that is the state we
      // wanted, so treat it as success rather than an error.
      if (err?.name === 'InvalidStateError') {
        setIsRecording(true);
        return;
      }
      wantRecordingRef.current = false;
      setIsRecording(false);
      setMicError('Recording could not start. You can type your answer instead.');
    }
  };

  const stopRecording = () => {
    wantRecordingRef.current = false;
    setIsRecording(false);
    try { recognitionRef.current?.stop(); } catch { /* never started */ }
  };

  // Fetch new question. Takes the question number explicitly rather than
  // reading the questionNumber state directly — nextQuestion calls
  // setQuestionNumber and this in the same tick, and state updates aren't
  // visible until the next render, so this would otherwise always send the
  // number from before the increment (every question past the first told
  // the backend it was still writing question 1, so difficulty never
  // progressed like the prompt asks it to).
  const fetchQuestion = async (qNumber = questionNumber) => {
    const run = runRef.current;
    stopSpeaking();
    setLoadingQuestion(true);
    setQuestionError('');
    setAnswerError('');
    setCurrentFeedback(null);
    setAnswer('');

    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/mock-interview/question`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role: selectedRole,
          questionNumber: qNumber,
          previousQuestions
        })
      });

      const data = await response.json();
      if (run !== runRef.current) return;
      if (data.success) {
        setCurrentQuestion(data.data.question);
        setPreviousQuestions(prev => [...prev, data.data.question]);

        // Speak the question
        speakTimerRef.current = setTimeout(() => speak(data.data.question), 500);
      } else {
        setQuestionError('The question could not be loaded.');
      }
    } catch (error) {
      if (run !== runRef.current) return;
      console.error('Error fetching question:', error);
      setQuestionError('The question could not be loaded. Check your connection.');
    } finally {
      if (run === runRef.current) setLoadingQuestion(false);
    }
  };

  // Submit answer for evaluation
  const submitAnswer = async () => {
    if (!answer.trim()) return;

    const run = runRef.current;
    setLoadingEvaluation(true);
    stopRecording();
    setMicError('');
    setAnswerError('');

    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/mock-interview/evaluate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question: currentQuestion,
          answer: answer.trim(),
          role: selectedRole
        })
      });

      const data = await response.json();
      if (run !== runRef.current) return;
      if (data.success) {
        setCurrentFeedback(data.data);

        // Store result
        setResults(prev => [...prev, {
          question: currentQuestion,
          answer: answer.trim(),
          evaluation: data.data
        }]);

        // Speak feedback
        if (voiceEnabled) {
          const feedbackText = `You scored ${data.data.score} out of 10. ${data.data.feedback}`;
          speakTimerRef.current = setTimeout(() => speak(feedbackText, true), 500);
        }
      } else {
        setAnswerError('Your answer could not be scored. It is still here, so you can send it again.');
      }
    } catch (error) {
      if (run !== runRef.current) return;
      console.error('Error evaluating answer:', error);
      setAnswerError('Your answer could not be scored. It is still here, so you can send it again.');
    } finally {
      if (run === runRef.current) setLoadingEvaluation(false);
    }
  };

  // Move to next question
  const nextQuestion = () => {
    if (questionNumber >= TOTAL_QUESTIONS) {
      generateSummary();
    } else {
      const next = questionNumber + 1;
      setQuestionNumber(next);
      setCurrentFeedback(null);
      setAnswer('');
      fetchQuestion(next);
    }
  };

  // Generate final summary
  const generateSummary = async () => {
    const run = runRef.current;
    stopSpeaking();
    setLoadingSummary(true);
    setStage('result');

    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/mock-interview/summary`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          results,
          role: selectedRole
        })
      });

      const data = await response.json();
      if (run !== runRef.current) return;
      if (data.success) {
        setSummary(data.data);

        // Fire-and-forget, same as the practice-test results: the summary
        // is already on screen regardless of whether this save lands.
        saveInterviewResult({
          role: selectedRole,
          overallScore: data.data.overallScore,
          recommendation: data.data.recommendation,
          summary: data.data.summary,
          topStrengths: data.data.topStrengths,
          areasToImprove: data.data.areasToImprove,
          advice: data.data.advice,
          results,
        }).catch((err) => console.error('Failed to save interview result:', err));
      }
    } catch (error) {
      if (run !== runRef.current) return;
      console.error('Error generating summary:', error);
    } finally {
      if (run === runRef.current) setLoadingSummary(false);
    }
  };

  // Start interview
  const startInterview = () => {
    if (!selectedRole) return;
    setStage('interview');
    setQuestionNumber(1);
    setPreviousQuestions([]);
    setResults([]);
    fetchQuestion();
  };

  // Restart interview
  const restartInterview = () => {
    runRef.current += 1;
    setLoadingQuestion(false);
    setLoadingEvaluation(false);
    setLoadingSummary(false);
    setStage('setup');
    // Back to the profile's role rather than blank, so starting again is one
    // press even after rehearsing for a different track.
    setSelectedRole(sessionStorage.getItem('targetRole') || '');
    setQuestionNumber(1);
    setPreviousQuestions([]);
    setResults([]);
    setCurrentQuestion('');
    setAnswer('');
    setCurrentFeedback(null);
    setSummary(null);
  };

  // Handle quit
  const handleQuit = () => {
    try { stopRecording(); } catch (e) { console.error(e) }
    try { stopSpeaking(); } catch (e) { console.error(e) }
    setLeaving(false);
    restartInterview();
  };

  if (stage === 'setup') {
    return (
      <InterviewSetup
        role={selectedRole}
        roles={careerRoles.length ? careerRoles : [selectedRole].filter(Boolean)}
        onRole={setSelectedRole}
        total={TOTAL_QUESTIONS}
        aloud={voiceEnabled}
        onAloud={setVoiceEnabled}
        voiceName={showVoiceHint ? voiceName : ''}
        onVoiceHint={(openSettings) => { dismissVoiceHint(); if (openSettings) navigate('/settings'); }}
        onStart={startInterview}
      />
    );
  }

  if (stage === 'interview') {
    return (
      <InterviewQuestion
        role={selectedRole}
        number={questionNumber}
        total={TOTAL_QUESTIONS}
        question={currentQuestion}
        loading={loadingQuestion}
        error={questionError}
        onRetry={() => fetchQuestion(questionNumber)}
        answer={answer}
        onAnswer={handleAnswerChange}
        answerError={answerError}
        scoring={loadingEvaluation}
        onSubmit={submitAnswer}
        recording={isRecording}
        canRecord={speechSupported}
        micError={micError}
        onRecord={isRecording ? stopRecording : startRecording}
        speaking={isSpeaking}
        onStopSpeaking={stopSpeaking}
        feedback={currentFeedback}
        scores={results.map((r) => r.evaluation?.score)}
        onNext={nextQuestion}
        leaving={leaving}
        onLeaving={setLeaving}
        onLeave={handleQuit}
      />
    );
  }

  if (loadingSummary) {
    return <Page title="Mock interview"><Card><Loading label="Writing your summary" /></Card></Page>;
  }

  if (!summary) {
    return (
      <Page title="Mock interview">
        <Card>
          <Empty action={(
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <Button onClick={generateSummary}>Try again</Button>
              <Button variant="secondary" onClick={restartInterview}>Start over</Button>
            </div>
          )}>
            The summary could not be written. Your answers and scores are still here.
          </Empty>
        </Card>
      </Page>
    );
  }

  return (
    <InterviewSummary
      data={{ ...summary, role: selectedRole, results }}
      onAgain={restartInterview}
      onResults={() => navigate('/assessment-hub/mock-interview/results')}
    />
  );
};

export default AIMockInterview;
