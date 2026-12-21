import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, BookOpen, FolderCode } from 'lucide-react';
import { CareerSymbol, InlineMessage } from '../../../design';
import TaskRow from '../../Roadmap/components/TaskRow';
import { isWebAddress } from '../../Roadmap/webAddress';
import './TodayFocus.css';

function NextAction({ task, skill, resource, project }) {
  if (/quiz|assessment/i.test(task || '')) {
    return <Link className="cta" to="/assessment/quiz" state={{ topicId: skill.quiz_topic_id, topicName: skill.quiz_topic_name, fromSkill: skill.skill }}>
      {skill.quiz_topic_id ? 'Start quiz' : 'Choose a quiz'} <ArrowRight size={16} />
    </Link>;
  }
  if (project && (!task || /project/i.test(task))) {
    return <a className="cta" href="#today-project">View project <ArrowRight size={16} /></a>;
  }
  if (resource) {
    return <a className="cta" href={resource.url} target="_blank" rel="noopener noreferrer">
      Open study material <ArrowUpRight size={16} />
    </a>;
  }
  return <Link className="cta" to="/roadmap/plan">View skill details <ArrowRight size={16} /></Link>;
}

export default function TodayFocus({ roadmap, week, stop, ticks, toggle, error, aside }) {
  const tasks = week?.tasks || [];
  const first = tasks.findIndex((_, i) => !ticks.has(i));
  const next = tasks[first];
  // Overlapping weeks can contain tasks for more than one skill.
  const active = roadmap.skills.filter(item => week?.skills?.includes(item.skill));
  const skill = active.find(item => next?.toLowerCase().includes(item.skill.toLowerCase())) || stop;
  const resources = (skill.resources || []).filter(item => isWebAddress(item?.url) && URL.canParse(item.url));
  const project = week?.mini_project?.title ? week.mini_project : skill.mini_project;
  const completed = roadmap.skills.filter(item => item.status === 'completed').length;
  const total = roadmap.skills.length;
  const percentage = Math.round(completed / total * 100);
  const upcoming = roadmap.skills.slice(roadmap.skills.indexOf(skill) + 1).find(item => item.status !== 'completed');
  const checked = tasks.filter((_, i) => ticks.has(i)).length;

  return (
    <div className="cols today-focus">
      <div className="stack">
        <section className="panel tf-lead">
          <div>
            <div className="tf-meta">{week && `Week ${week.week_number} of ${roadmap.weekly_plans.length} · `}{skill.skill}</div>
            <h2 aria-live="polite">{next || project?.title || `Continue learning ${skill.skill}`}</h2>
            <NextAction task={next} skill={skill} resource={resources[0]} project={project?.title} />
          </div>
          <CareerSymbol role={roadmap.target_role} />
        </section>
        {tasks.length > 0 && (
          <section className="panel">
            <div className="tf-pad">
              <div className="tf-line"><h2>This week’s tasks</h2><span>{checked} of {tasks.length} done</span></div>
              <p>Check off each task when you finish it. Your progress saves automatically.</p>
            </div>
            {error && <InlineMessage tone="error" style={{ margin: 16 }}>{error}</InlineMessage>}
            {tasks.map((task, i) => (
              <div key={`${week.week_number}-${i}`} className={i === first ? 'tf-current' : undefined}>
                <TaskRow task={task} ticked={ticks.has(i)} onToggle={() => toggle(week, i)} />
              </div>
            ))}
          </section>
        )}
        {project?.title && (
          <section className="panel tf-pad" id="today-project">
            <h2><FolderCode size={19} /> Mini project</h2>
            <h3>{project.title}</h3>
            {project.description && <p>{project.description}</p>}
          </section>
        )}
      </div>
      <aside className="stack">
        <section className="panel tf-pad">
          <div className="tf-line"><h2>Plan progress</h2><b>{percentage}%</b></div>
          <div className="tf-track"><div style={{ width: percentage + '%' }} /></div>
          <p>{completed} of {total} skills completed</p>
          {upcoming && <p>Next skill · <strong>{upcoming.skill}</strong></p>}
          <Link className="text-link" to="/roadmap/plan">View full plan <ArrowRight size={15} /></Link>
        </section>
        {resources.length > 0 && (
          <section className="panel tf-pad">
            <h2><BookOpen size={18} /> Study materials</h2>
            {resources.map((item, i) => (
              <a className="tf-resource" href={item.url} key={i} target="_blank" rel="noopener noreferrer">
                <span>{item.title || item.url}<small>{new URL(item.url).hostname.replace(/^www\./, '')}</small></span>
                <ArrowUpRight size={17} />
              </a>
            ))}
          </section>
        )}
        {aside}
      </aside>
    </div>
  );
}
