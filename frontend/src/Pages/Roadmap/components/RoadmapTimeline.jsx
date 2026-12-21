import React, { useId, useState } from 'react';
import { Card, CardHeader, Button, CareerSymbol, LabelledBar, Loading, Empty } from '../../../design';
import { Check, ChevronRight } from 'lucide-react';
import './PlanPreview.css';
import WeeklyPlan from './WeeklyPlan';
import InterviewReadiness from './InterviewReadiness';
import { isWebAddress } from '../webAddress';

const domainOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); }
  catch { return ''; }
};

const Resources = ({ resources }) => (
  <ul className="stop__resources">
    {resources.map((item, i) => (
      <li key={`${item.url}-${i}`}>
        {isWebAddress(item.url)
          ? <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title || item.url}</a>
          : (item.title || item.url)}
        <span>{[item.type, domainOf(item.url)].filter(Boolean).join(', ')}</span>
      </li>
    ))}
  </ul>
);

const StopDetail = ({ id, step, done, saving, onMarkCompleted, onTestSkill }) => (
  <div id={id} className="preview-detail">
    {step.mini_project?.title && (
      <div>
        <h3>Mini project</h3>
        <p>{step.mini_project.title}</p>
        {step.mini_project.description && <p className="soft">{step.mini_project.description}</p>}
      </div>
    )}
    {step.resources?.length > 0 && <div><h3>Resources</h3><Resources resources={step.resources} /></div>}
    <div className="stop__actions">
      {!done && (
        <Button onClick={() => onMarkCompleted?.(step.skill)} loading={saving} loadingLabel="Saving…">Mark as done</Button>
      )}
      {/* The quiz covers the topic around the skill, so it is offered as a
          check rather than as proof of having finished. */}
      {step.quiz_topic_id && onTestSkill && (
        <Button variant="secondary" onClick={() => onTestSkill(step)}>Take the test</Button>
      )}
    </div>
  </div>
);

const Stop = ({ index, step, state, open, onToggle, ...detail }) => {
  const id = useId();
  const { start_week: start, end_week: end } = step;
  return (
    <li className="preview-step" data-state={state}>
      <button type="button" className="preview-row" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span className="preview-index">{state === 'done' ? <Check size={16} /> : index + 1}</span>
        <span>
          {start && <small>{end > start ? `Weeks ${start}–${end}` : `Week ${start}`}</small>}
          <strong>{step.skill}</strong>
        </span>
        <small>{state === 'done' ? 'Completed' : state === 'current' ? 'Current skill' : 'Upcoming'}</small>
        <ChevronRight size={16} />
      </button>
      <div className="preview-collapse" aria-hidden={!open} inert={!open}>
        <div className="preview-collapse__clip">
          <StopDetail id={id} step={step} done={state === 'done'} {...detail} />
        </div>
      </div>
    </li>
  );
};

/** The plan has moved on from the results it was built from. */
const StaleNotice = ({ onAdapt, adapting, onRegenerate }) => (
  <section className="panel" style={{ padding: 20, marginBottom: 28 }}>
    <h2 className="notice"><span className="dot" data-state="late" />You have taken a test since this plan was made</h2>
    <p style={{ margin: '0 0 14px' }}>Updating keeps everything you have done. Starting over does not.</p>
    <div style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
      {onAdapt && <Button variant="secondary" onClick={onAdapt} loading={adapting} loadingLabel="Updating…">Update my plan</Button>}
      {onRegenerate && <Button variant="quiet" onClick={onRegenerate}>Start over</Button>}
    </div>
  </section>
);

/** The plan as a timetable: every stop, the week it starts, and what is there. */
const RoadmapTimeline = ({
  planRole, onAdapt, adapting, roadmapData, isRoadmapLoading, updatingSkill, onMarkCompleted,
  onRegenerate, latestInterview, loadingInterview, targetRole, onTestSkill,
}) => {
  const skills = roadmapData?.skills || [];
  const currentIndex = skills.findIndex((s) => s.status !== 'completed');
  // Undefined until somebody chooses, so the current stop is the one open.
  const [chosen, setChosen] = useState(undefined);
  const open = chosen === undefined ? currentIndex : chosen;

  if (isRoadmapLoading) return <Loading />;
  if (skills.length === 0) {
    return <Empty>Make a plan and its stops will appear here, in the order to learn them.</Empty>;
  }

  const byCategory = skills.reduce((acc, s) => {
    const key = s.category || 'Other';
    if (!acc[key]) acc[key] = { total: 0, done: 0 };
    acc[key].total += 1;
    if (s.status === 'completed') acc[key].done += 1;
    return acc;
  }, {});

  const gapReport = Object.entries(byCategory).slice(0, 4).map(([label, v]) => ({
    label,
    value: Math.round((v.done / v.total) * 100),
  }));

  const done = skills.filter((s) => s.status === 'completed').length;
  const next = skills.find((skill, index) => index > currentIndex && skill.status !== 'completed');
  return (
    <>
      <div className="plan plan-preview">
        <div>
          {roadmapData?.isStale && <StaleNotice onAdapt={onAdapt} adapting={adapting} onRegenerate={onRegenerate} />}
          <ol>
            {skills.map((step, i) => (
              <Stop
                key={`${step.skill}-${i}`}
                index={i}
                step={step}
                state={step.status === 'completed' ? 'done' : i === currentIndex ? 'current' : 'later'}
                open={open === i}
                onToggle={() => setChosen(open === i ? null : i)}
                saving={updatingSkill === step.skill}
                onMarkCompleted={onMarkCompleted}
                onTestSkill={onTestSkill}
              />
            ))}
          </ol>
        </div>
        <aside className="plan__aside">
          <div className="preview-summary">
            <CareerSymbol role={planRole || targetRole} />
            <small>Career goal</small>
            <h2>{planRole || targetRole || 'Your plan'}</h2>
            {roadmapData.duration > 0 && <p>{roadmapData.duration} weeks</p>}
            <strong>{done} of {skills.length} skills complete <span>{Math.round(done / skills.length * 100)}%</span></strong>
            <div className="preview-bars" aria-hidden="true">
              {skills.map((skill, i) => <i key={i} className={skill.status === 'completed' ? 'filled' : ''} />)}
            </div>
            <dl>
              <dt>Current skill</dt><dd>{skills[currentIndex]?.skill || 'All skills complete'}</dd>
              {next && <><dt>Up next</dt><dd>{next.skill}</dd></>}
            </dl>
          </div>
        </aside>
      </div>

      <WeeklyPlan weeks={roadmapData?.weeklyPlans} skills={skills} />

      <div className="pair">
        <Card>
          <CardHeader label="Progress by area" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: 20 }}>
            {gapReport.map((g) => <LabelledBar key={g.label} label={g.label} value={g.value} display={`${g.value}%`} />)}
          </div>
        </Card>
        <InterviewReadiness latest={latestInterview} role={targetRole} loading={loadingInterview} />
      </div>
    </>
  );
};

export default RoadmapTimeline;
