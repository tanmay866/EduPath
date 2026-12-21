import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchQuizTopics, getQuizStats, getQuizHistory, getReviewQueue } from '../../Services/assessmentService';
import { LearnerShell, StatStrip, Card, CardHeader, Button, Loading, Empty } from '../../../design';
import TodayPlan, { NoPlan } from './TodayPlan';
import TopicProgress from './TopicProgress';
import ReviewQueue from './ReviewQueue';
import ActivitySummary from './ActivitySummary';
import { getRoadmap } from '../../Services/roadmapService';
import { getActivitySummary } from '../../Services/profileService';

/** One topic to go back to, with the others behind a button. */
const Retakes = ({ due }) => {
  const [all, setAll] = useState(false);
  if (!due.length) return null;
  const hidden = all ? 0 : due.length - 1;
  return (
    <div className="panel">
      <ReviewQueue queue={all ? due : due.slice(0, 1)} />
      {hidden > 0 && (
        <div className="retakes__more">
          <Button variant="quiet" onClick={() => setAll(true)}>{`Show ${hidden} more`}</Button>
        </div>
      )}
    </div>
  );
};

const Late = ({ schedule }) => {
  if (schedule?.state !== 'behind') return null;
  return (
    <div className="panel late">
      <h2 className="notice"><span className="dot" data-state="late" />{schedule.label}</h2>
      <p className="soft" style={{ margin: 0 }}>
        {schedule.scheduledWeek ? `The calendar is on week ${schedule.scheduledWeek}. Your skills keep their order.` : 'Your skills keep their order.'}
      </p>
    </div>
  );
};

/**
 * Today: the stop the learner is at and the next thing to do. Everything
 * about the past sits below it.
 */
const AssessmentDashboard = () => {
  const navigate = useNavigate();

  const [topicCount, setTopicCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  // The plan, for the current week's tasks. Fetched separately and allowed to
  // fail: a learner with no roadmap yet still gets the rest of the page.
  const [roadmap, setRoadmap] = useState(null);
  // Topics whose last score has been sitting untouched long enough to be
  // worth another look. Allowed to fail: it is an extra, not the page.
  const [reviewDue, setReviewDue] = useState([]);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [planError, setPlanError] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) navigate('/signin');
  }, [navigate]);

  useEffect(() => { fetchDashboardData(); }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      let planFailed = false;
      const [topicsRes, statsRes, historyRes, roadmapRes, reviewRes, activityRes] = await Promise.all([
        fetchQuizTopics(),
        getQuizStats().catch(() => ({ data: { data: { overall: { totalQuizzes: 0, averageScore: 0 }, topicPerformance: [] } } })),
        getQuizHistory().catch(() => ({ data: { data: { results: [] } } })),
        // 404 when no plan has been generated yet, which is a normal state for
        // a new account rather than an error for the whole page.
        getRoadmap().catch((err) => { planFailed = err?.status !== 404; return null; }),
        getReviewQueue().catch(() => null),
        getActivitySummary().catch(() => null),
      ]);
      setPlanError(planFailed);
      setRoadmap(roadmapRes?.data || null);
      setReviewDue(reviewRes?.data?.data?.due || []);
      setActivity(activityRes?.data || null);
      setTopicCount((topicsRes.data?.data || []).length);
      setStats(statsRes.data?.data || null);
      setHistory(historyRes.data?.data?.results || []);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const attempts = stats?.overall?.totalQuizzes || 0;
  const average = Math.round(stats?.overall?.averageScore || 0);
  const last = history[0];
  const topics = stats?.topicPerformance || [];
  const hasPlan = Boolean(roadmap?.skills?.length);

  const shell = (children) => <LearnerShell title="Today">{children}</LearnerShell>;

  if (error) {
    return shell(
      <Card>
        <Empty action={<Button onClick={fetchDashboardData}>Try again</Button>}>{error}</Empty>
      </Card>
    );
  }

  if (loading) {
    return shell(<Card><Loading /></Card>);
  }

  const aside = (
    <>
      <Late schedule={roadmap?.schedule} />
      <Retakes due={reviewDue} />
    </>
  );

  return (
    <LearnerShell heading={<span hidden />}>
      {hasPlan && <TodayPlan roadmap={roadmap} aside={aside} />}
      {!hasPlan && planError && (
        <section>
          <h1 className="shell__title">Today</h1>
          <p>We could not load your plan. It is still saved.</p>
          <Button onClick={fetchDashboardData}>Try again</Button>
        </section>
      )}
      {!hasPlan && !planError && <NoPlan tested={attempts > 0} />}
      {!hasPlan && <Retakes due={reviewDue} />}

      {attempts > 0 && (
        <Card>
          <CardHeader label="Your results" right={<Link className="text-link" to="/assessment/result">See every attempt</Link>} />
          <StatStrip
            style={{ border: 'none' }}
            items={[
              { label: 'Tests taken', value: attempts },
              { label: 'Average score', value: average, suffix: '/100' },
              { label: 'Topics covered', value: topics.length, suffix: topicCount ? `/${topicCount}` : undefined },
              { label: 'Last result', value: last ? Math.round(last.percentage) : '—', suffix: last ? '/100' : undefined },
            ]}
          />
        </Card>
      )}

      {topics.length > 0 && <TopicProgress topics={topics} />}
      <ActivitySummary activity={activity} />
    </LearnerShell>
  );
};

export default AssessmentDashboard;
