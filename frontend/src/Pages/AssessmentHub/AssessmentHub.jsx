import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getQuizHistory } from '../Services/assessmentService';
import { getPracticeHistory } from '../Services/practiceResultService';
import { getInterviewHistory } from '../Services/interviewResultService';
import { LearnerShell, Button } from '../../design';
import TestArt from './components/TestArt';
import OnboardingTour from '../../component/OnboardingTour';
import { markTourSeen } from '../Services/profileService';

/** The four tests, with the next one to take leading. */
const AssessmentHub = () => {
  const navigate = useNavigate();

  const [completedAssessments, setCompletedAssessments] = useState({
    skill: false,
    aptitude: false,
    csFundamentals: false,
    mockInterview: false,
  });

  // Shown once per account, not once per browser — the flag lives on the user.
  const [showTour, setShowTour] = useState(
    () => Boolean(sessionStorage.getItem('token')) && sessionStorage.getItem('tourSeen') !== '1'
  );

  const dismissTour = () => {
    setShowTour(false);
    sessionStorage.setItem('tourSeen', '1');
    // Closing must not depend on the network. If this fails the tour simply
    // reappears next session, which is far better than an overlay the user
    // cannot get out of.
    markTourSeen().catch((error) => console.error('Could not record tour state:', error));
  };

  useEffect(() => {
    const checkCompletedAssessments = async () => {
      const token = sessionStorage.getItem('token');
      if (!token) return;

      try {
        const response = await getQuizHistory();
        // The endpoint returns { success, data: { results, pagination } } —
        // this was reading response.data.history, a field that has never
        // existed, so the card sat on "NOT TAKEN" no matter how many
        // attempts were on record.
        const total = response.data?.data?.pagination?.total ?? 0;
        if (total > 0) {
          setCompletedAssessments((prev) => ({ ...prev, skill: true }));
        }
      } catch (error) {
        console.error('Error fetching quiz history:', error);
      }

      // Aptitude and CS Fundamentals now save every attempt too, so they
      // get the same "TAKEN" check the Skill Assessment already had.
      try {
        const [aptitudeRes, csRes] = await Promise.all([
          getPracticeHistory('aptitude'),
          getPracticeHistory('cs-fundamentals'),
        ]);
        setCompletedAssessments((prev) => ({
          ...prev,
          aptitude: (aptitudeRes.data?.data?.results || []).length > 0,
          csFundamentals: (csRes.data?.data?.results || []).length > 0,
        }));
      } catch (error) {
        console.error('Error fetching practice history:', error);
      }

      // AI Mock Interview now saves every attempt too.
      try {
        const interviewRes = await getInterviewHistory();
        setCompletedAssessments((prev) => ({
          ...prev,
          mockInterview: (interviewRes.data?.data?.results || []).length > 0,
        }));
      } catch (error) {
        console.error('Error fetching interview history:', error);
      }
    };

    checkCompletedAssessments();
  }, []);

  const assessments = [
    {
      art: 'skill',
      title: 'Skill Assessment',
      description: 'Analyze your technical skills and discover your strengths and weaknesses.',
      path: '/assessment-hub/skill',
      // Every other card here opens a page listing that instrument's own
      // attempts. This one opened the Overview — the whole dashboard, with a
      // roadmap, a review queue and everything else on it — so "see results"
      // and the sidebar's Overview arrived at the same screen. The attempts
      // table already existed at this path with nothing linking to it.
      resultsPath: '/assessment/result',
      duration: '5 to 20 min',
      completed: completedAssessments.skill,
    },
    {
      art: 'aptitude',
      title: 'Aptitude Test',
      description: 'Test your logical reasoning, quantitative ability, and problem-solving skills.',
      path: '/assessment-hub/aptitude',
      resultsPath: '/assessment-hub/aptitude/results',
      duration: '5 to 20 min',
      completed: completedAssessments.aptitude,
    },
    {
      art: 'cs',
      title: 'CS Fundamentals',
      description: 'Questions on operating systems, networks, databases and data structures.',
      path: '/assessment-hub/cs-fundamentals',
      resultsPath: '/assessment-hub/cs-fundamentals/results',
      duration: '5 to 20 min',
      completed: completedAssessments.csFundamentals,
    },
    {
      art: 'interview',
      title: 'AI Mock Interview',
      description: 'Answer role-specific questions and get scored feedback on each response.',
      path: '/assessment-hub/mock-interview',
      resultsPath: '/assessment-hub/mock-interview/results',
      duration: '5 questions',
      completed: completedAssessments.mockInterview,
    },
  ];

  const takenCount = assessments.filter((a) => a.completed).length;
  // The first one still to take. It used to be the skill test every time,
  // including for people who had already taken it.
  const next = assessments.find((a) => !a.completed);

  return (
    <LearnerShell heading={(
      <div className="shell__head">
        <div>
          <h1 className="shell__title">Tests</h1>
          <p>
            {`${takenCount} of ${assessments.length} taken. `}
            <button type="button" className="link-button" onClick={() => setShowTour(true)}>How this works</button>
          </p>
        </div>
        {next && <Button onClick={() => navigate(next.path)}>{takenCount === 0 ? 'Begin' : `Continue with ${next.title}`}</Button>}
      </div>
    )}>
      <OnboardingTour open={showTour} onDismiss={dismissTour} />

      <div className="tests">
        {assessments.map((a) => (
          <section key={a.title} className="panel test-card">
            <div className="test-card__art" aria-hidden="true"><TestArt kind={a.art} /></div>
            <div className="test-card__body">
              <h2 className="section-title">{a.title}</h2>
              <p className="soft">{a.description}</p>
              <div className="test-card__foot">
                <Button variant={a === next ? 'primary' : 'secondary'} onClick={() => navigate(a.path)}>{a.completed ? 'Retake' : 'Start'}</Button>
                {a.completed && <Button variant="quiet" onClick={() => navigate(a.resultsPath)}>See results</Button>}
                <span><span className="dot" data-state={a.completed ? 'done' : 'later'} />{a.completed ? 'Taken' : a.duration}</span>
              </div>
            </div>
          </section>
        ))}
      </div>
    </LearnerShell>
  );
};

export default AssessmentHub;
