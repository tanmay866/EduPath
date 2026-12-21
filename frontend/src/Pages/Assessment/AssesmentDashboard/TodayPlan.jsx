import React from 'react';
import TodayFocus from './TodayFocus';
import { Link } from 'react-router-dom';
import { CareerSymbol, WeekStrip } from '../../../design';
import { currentWeek, completedSkillNames } from '../../Roadmap/weekProgress';
import { useWeekTicks } from '../../Roadmap/useWeekTicks';

/** Before there is a plan: one next step, and a way past it. */
export const NoPlan = ({ tested = false }) => (
  <section className="start">
    {tested ? (
      <div>
        <h1 className="display">Now make your plan</h1>
        <p>It is built around your test results, one week at a time.</p>
        <Link className="cta" to="/roadmap/plan">Make my plan</Link>
        <Link className="cta-lite" to="/assessment-hub/skill">Take another test</Link>
      </div>
    ) : (
      <div>
        <h1 className="display">Start with a skill test</h1>
        <p>Your plan is built from the result, and skips what you already know.</p>
        <Link className="cta" to="/assessment-hub/skill">Take the skill test</Link>
        <Link className="cta-lite" to="/roadmap/plan">Make a plan without it</Link>
      </div>
    )}
    <CareerSymbol role={sessionStorage.getItem('targetRole')} />
  </section>
);

const Arrived = ({ stops, done, weeks, role, aside }) => (
  <>
    <section className="start">
      <div>
        <h1 className="display">You have arrived</h1>
        <p>
          {done === stops
            ? `All ${stops} skills for ${role || 'your plan'} are done.`
            : `Every week is done. ${done} of ${stops} skills are marked done.`}
        </p>
        <Link className="cta" to="/assessment-hub/mock-interview">Practise an interview</Link>
        {done === stops
          ? <Link className="cta-lite" to="/assessment-hub/skill">Test yourself again</Link>
          : <Link className="cta-lite" to="/roadmap/plan">Open the plan</Link>}
      </div>
      <CareerSymbol role={role} />
    </section>
    {weeks > 0 && <div className="panel panel--pad"><WeekStrip total={weeks} finished /></div>}
    {aside}
  </>
);

/** The stop the week is about: its first unfinished skill, else the plan's. */
const findStop = (skills, week) => {
  const done = completedSkillNames(skills);
  const inWeek = (week?.skills || []).find((name) => !done.has(name)) || week?.skills?.[0];
  const index = skills.findIndex((item) => item.skill === inWeek);
  if (index >= 0) return index;
  const unfinished = skills.findIndex((item) => item.status !== 'completed');
  return unfinished >= 0 ? unfinished : skills.length - 1;
};

/** `aside` sits beside the week: whatever else deserves a glance today. */
const TodayPlan = ({ roadmap, aside }) => {
  const { ticksByWeek, ticksOf, toggle, error } = useWeekTicks();
  const skills = roadmap.skills || [];
  const weeks = roadmap.weekly_plans || [];
  const week = currentWeek(weeks, skills, ticksByWeek);

  const finished = weeks.length ? !week : skills.every((item) => item.status === 'completed');
  if (finished) {
    const done = skills.filter((item) => item.status === 'completed').length;
    return <Arrived stops={skills.length} done={done} weeks={weeks.length} role={roadmap.target_role} aside={aside} />;
  }

  const index = findStop(skills, week);
  const stop = skills[index];
  const ticks = week ? ticksOf(week) : new Set();

  return (
    <>
      <h1 className="shell__title" style={{ marginBottom: 10 }}>Today</h1>
      <TodayFocus {...{ roadmap, week, stop, ticks, toggle, error, aside }} />
    </>
  );
};

export default TodayPlan;
