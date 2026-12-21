import React, { useState } from 'react';
import { Button, InlineMessage } from '../../../design';
import TaskRow from './TaskRow';
import { currentWeek as findCurrentWeek, completedSkillNames, isWeekDone as weekIsDone, doneWeekCount } from '../weekProgress';
import { useWeekTicks } from '../useWeekTicks';

/**
 * The week-by-week schedule the AI service produces alongside the skill list.
 *
 * It was generated and stored on every roadmap from the start but never read —
 * the page showed the skills and threw the schedule away, so the tasks, hours
 * and mini projects the model had already worked out were invisible.
 *
 * Tasks can be ticked off individually. The smallest thing that could be
 * marked before this was a whole skill — on the MERN track that is three and a
 * half weeks between one tick and the next, which is a long time to work
 * without the plan acknowledging any of it.
 *
 * A week counts as done when its tasks are all ticked, or when every skill it
 * covers is complete. Two conditions rather than one because roadmaps
 * generated before ticking existed have no ticks, and reading those as
 * untouched would have quietly un-completed work already finished.
 */
const WEEKS_AHEAD = 4;

const WeeklyPlan = ({ weeks = [], skills = [] }) => {
  const [open, setOpen] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [first] = useState(() => Math.max(0, weeks.indexOf(findCurrentWeek(weeks, skills))));
  const { ticksByWeek, ticksOf, toggle, error: saveError } = useWeekTicks();

  // Roadmaps generated before this was surfaced may have no weekly plan.
  if (!weeks.length) return null;

  const doneSkills = completedSkillNames(skills);
  const isWeekDone = (week) => weekIsDone(week, doneSkills, ticksByWeek);

  const currentWeek = weeks.find((w) => !isWeekDone(w))?.week_number ?? null;
  const doneCount = doneWeekCount(weeks, skills, ticksByWeek);

  // Fixed when the list first shows, so finishing a week does not pull the
  // row out from under the person who just ticked it.
  // The next few weeks are the ones worth reading; the rest is a click away.
  const shown = showAll ? weeks : weeks.slice(first, first + WEEKS_AHEAD);

  return (
    <section className="panel">
      <div className="panel__head" style={{ borderBottom: 0 }}><h2>Week by week</h2><span className="soft">{`${doneCount} of ${weeks.length} done`}</span></div>

      <ol className="weeks">
        {shown.map((week, i) => {
          const isOpen = open === week.week_number;
          const tasks = week.tasks || [];
          const weekTicks = ticksOf(week);
          const state = isWeekDone(week) ? 'Done' : week.week_number === currentWeek ? 'This week' : '';
          const id = `week-${week.week_number}`;

          return (
            <li key={week.week_number ?? i}>
              <button
                type="button"
                className="weeks__row"
                aria-expanded={isOpen}
                aria-controls={isOpen ? id : undefined}
                onClick={() => setOpen(isOpen ? null : week.week_number)}
              >
                <span>{`Week ${week.week_number}`}</span>
                <b>{(week.skills || []).join(', ') || 'No skill scheduled'}</b>
                <small>{state || `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`}</small>
              </button>

              {isOpen && (
                <div id={id} className="weeks__detail">
                  {tasks.map((task, t) => (
                    <TaskRow key={t} task={task} ticked={weekTicks.has(t)} onToggle={() => toggle(week, t)} />
                  ))}
                  {week.mini_project?.title && (
                    <p><b>Mini project</b><br />{week.mini_project.title}</p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {weeks.length > WEEKS_AHEAD && (
        <div style={{ padding: '10px 20px', borderTop: '1px solid var(--color-line)' }}>
          <Button variant="quiet" onClick={() => setShowAll((all) => !all)}>
            {showAll ? 'Show fewer weeks' : `Show all ${weeks.length} weeks`}
          </Button>
        </div>
      )}
      <InlineMessage tone="error">{saveError}</InlineMessage>
    </section>
  );
};

export default WeeklyPlan;
