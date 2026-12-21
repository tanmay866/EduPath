import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardList, Clock3, BookOpenCheck, Target, CheckCircle2, FileText } from 'lucide-react';
import { LearnerShell, Button, InlineMessage } from '../../design';
import './JobFit.css';
import { analyseJobPosting } from '../Services/roadmapService';
import { updateProfile, getActivitySummary } from '../Services/profileService';


const MAX = 20000;
const sample = 'Machine Learning Engineer\n\nBuild and deploy prediction models in Python. Prepare data using NumPy and Pandas, train models with scikit-learn and evaluate them using statistics and probability. Experience with PyTorch, deep learning and data visualization is helpful.';

const Guide = () => (
  <section className="panel jf-card jf-guide">
    <h2>What you’ll learn</h2>
    {[
      [Target, 'Which role fits this posting?', 'See the closest match among EduPath’s six career tracks.'],
      [BookOpenCheck, 'Which skills do I have?', 'Compare the skills we recognize with your profile and passed assessments.'],
      [Clock3, 'How long could learning take?', 'Get a study estimate based on your experience and weekly study hours.'],
    ].map(([Icon, title, description]) => (
      <div key={title}><Icon size={20} /><div><strong>{title}</strong><p>{description}</p></div></div>
    ))}
  </section>
);

const SkillList = ({ title, skills, known }) => (
  <div className="jf-group">
    <h3>{title} ({skills.length})</h3>
    {skills.length ? <ul>{skills.map(skill => <li key={skill}>
      {known && <CheckCircle2 size={15} />}{skill}
    </li>)}</ul> : <p>{known ? 'No matching skills recorded yet.' : 'You have all the skills we recognized.'}</p>}
  </div>
);

const JobFit = () => {
  const navigate = useNavigate();
  const input = useRef(null);
  const report = useRef(null);
  const [example, setExample] = useState(false);
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [switching, setSwitching] = useState(false);
  const [interview, setInterview] = useState(null);

  // What the account already knows about rehearsing for a role. A posting
  // asks "can I do this job", and the skills are only half of that answer.
  useEffect(() => {
    getActivitySummary()
      .then((res) => setInterview(res?.data?.interview || null))
      .catch(() => setInterview(null));
  }, []);

  useEffect(() => {
    if (result) report.current?.focus();
  }, [result]);

  const edit = (value, isExample = false) => {
    setText(value);
    setExample(isExample);
    setResult(null);
    setError('');
    setTopic('');
  };

  const analyse = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await analyseJobPosting(text);
      if (!res?.data) throw new Error('No report was returned. Please try again.');
      setResult(res.data);
    } catch (err) {
      setError(err?.message || 'That did not go through. Try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Actually change track, rather than pointing at the screen that can.
   *
   * The button said "Switch to Data Science Engineer" and then navigated to
   * Profile, leaving the learner to find the field and set it to the value
   * they had just been shown — which is the whole of what the click was
   * promising to do.
   */
  const switchTrack = async () => {
    setSwitching(true);
    setError('');
    try {
      await updateProfile({ target_role: result.matched_role });
      // The guards and role-driven screens read this copy, so it has to move
      // with the account or the next page still opens on the old track.
      sessionStorage.setItem('targetRole', result.matched_role);
      window.dispatchEvent(new Event('sessionStorageUpdated'));
      navigate('/roadmap/plan');
    } catch (err) {
      setError(err?.message || 'Could not change your target role. Try again in a moment.');
      setSwitching(false);
    }
  };

  const targetRole = sessionStorage.getItem('targetRole') || '';
  const differentTrack = result?.matched_role && targetRole && result.matched_role !== targetRole;

  const known = result?.already_have || [];
  const missing = result?.missing || [];
  const total = known.length + missing.length;
  const percentage = total ? Math.round(100 * known.length / total) : 0;
  const quizzes = result?.missing_topics || [];
  const busy = loading || switching;
  const length = text.trim().length;

  return (
    <LearnerShell heading={<header className="jf-heading">
      <h1 className="shell__title">Job Fit</h1>
      <p>Compare a job description with your skills and see what to learn next.</p>
    </header>}>
      <div className="jf-layout">
        <section className="panel jf-card">
          <div className="jf-line">
            <h2><label htmlFor="jf-posting">Job description</label></h2>
            {!text && <button className="jf-link" onClick={() => { edit(sample, true); input.current.focus(); }}>
              <FileText size={16} /> Try an example
            </button>}
            {text && <button className="jf-link" disabled={busy} onClick={() => { edit(''); input.current.focus(); }}>Clear</button>}
          </div>
          <p>Include the job title, responsibilities and required skills.</p>
          <textarea id="jf-posting" ref={input} value={text} disabled={busy} maxLength={MAX}
            aria-describedby="jf-count" onChange={event => edit(event.target.value)}
            placeholder="Paste the job description here…" />
          <div className="jf-line jf-count" id="jf-count">
            <span>{example ? 'Example posting' : length < 20 ? (length ? `Add ${20 - length} more characters` : 'Minimum 20 characters') : ''}</span>
            <span>{text.length.toLocaleString()} / 20,000</span>
          </div>
          <Button disabled={busy || length < 20} loading={loading} loadingLabel="Comparing skills…" onClick={analyse}>
            Check my job fit <ArrowRight size={17} style={{ marginLeft: 10 }} />
          </Button>
          {!result && error && <InlineMessage tone="error">{error}</InlineMessage>}
        </section>
        {!result ? <Guide /> : (
          <section className="panel jf-card jf-report" tabIndex={-1} ref={report} aria-label="Job fit results">
            {!result.matched_role ? <>
              <ClipboardList size={28} />
              <h2>No matching skills found</h2>
              <p>Try adding specific tools and technologies from the requirements section. This role may also fall outside EduPath’s six tracks.</p>
              <Button variant="secondary" onClick={() => input.current.focus()}>Edit description</Button>
            </> : <>
              <div className="jf-summary">
                {total > 0 && <strong className="jf-ring" style={{ '--coverage': percentage + '%' }}>{percentage}%</strong>}
                <div>
                  <h2>{known.length} of {total} recognized skills matched</h2>
                  <p>Closest role · {result.matched_role}</p>
                </div>
              </div>
              <p>This percentage covers recognized skills in the closest role. It doesn’t predict hiring chances.</p>
              <p>We count skills on your <Link className="text-link" to="/profile">profile</Link> and assessment scores of 70% or higher for your current role. Checking off a skill in Plan alone doesn’t count.</p>
              <SkillList title="Skills you have" skills={known} known />
              <SkillList title="Skills to review" skills={missing} />
              {missing.length > 0 && result.weeks_to_ready != null && (
                <div className="jf-estimate">
                  <strong><Clock3 size={17} /> Estimated study time · {result.weeks_to_ready} {result.weeks_to_ready === 1 ? 'week' : 'weeks'}</strong>
                  <p>{result.hours_to_ready} hours in total at the study pace in your profile.</p>
                </div>
              )}
              <h3>What to do next</h3>
              {quizzes.length > 0 && <div className="jf-quiz">
                <label htmlFor="jf-topic">Check a skill with a quiz</label>
                <div className="jf-line">
                  <select id="jf-topic" disabled={switching} value={topic || quizzes[0].topicId} onChange={e => setTopic(e.target.value)}>
                    {quizzes.map(q => <option key={q.topicId} value={q.topicId}>{q.topicName}</option>)}
                  </select>
                  <Button disabled={switching} onClick={() => navigate('/assessment/quiz', { state: { topicId: topic || quizzes[0].topicId } })}>Take quiz</Button>
                </div>
              </div>}
              {interview?.count > 0 && interview.lastRole === result.matched_role &&
                <p>Your last mock interview for this role scored {interview.lastScore}/10.</p>}
              <div className="jf-actions">
                {!differentTrack && <Button variant={quizzes.length ? 'secondary' : 'primary'} onClick={() => navigate('/roadmap/plan')}>Open my plan</Button>}
                <Button variant="secondary" disabled={switching} onClick={() => navigate('/assessment-hub/mock-interview', { state: { role: result.matched_role } })}>Practice interview</Button>
              </div>
              {differentTrack && <details>
                <summary>Change your career goal</summary>
                <p>Your current goal is {targetRole}. Switching updates your profile and opens the Plan page for {result.matched_role}.</p>
                <Button variant="secondary" onClick={switchTrack} disabled={switching}>
                  {switching ? 'Switching…' : `Switch to ${result.matched_role}`}
                </Button>
              </details>}
              {error && <InlineMessage tone="error">{error}</InlineMessage>}
            </>}
          </section>
        )}
      </div>
    </LearnerShell>
  );
};

export default JobFit;
