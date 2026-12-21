import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Badge } from '../../../design';

/**
 * Topics worth going back to.
 *
 * Every attempt has always been stored — score, topic, date, every answer —
 * and nothing ever read it back. This is the one thing that record is good
 * for: noticing that a topic scored badly a month ago has not been touched
 * since, which is not something anyone tracks for themselves.
 *
 * Renders nothing when nothing is due. A card saying "you are all caught up"
 * on every visit is a card people stop seeing, and this one needs to be
 * noticed on the days it has something to say.
 */
const scoreTone = (score) => {
  if (score < 50) return 'var(--color-clay)';
  if (score < 70) return 'var(--color-amber)';
  return 'var(--color-text-2)';
};

const ago = (days) => {
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
};

/**
 * How well held the topic is, across every attempt rather than the last one.
 *
 * The list judged a topic by its most recent score alone, so somebody who had
 * passed four times running and somebody who scraped one pass looked
 * identical — and the difference between them is the difference between
 * "keep this warm" and "you have not really got this yet".
 */
const MASTERY_TONE = {
  struggling: 'clay',
  developing: 'muted',
  consolidating: 'muted',
  mastered: 'green',
};

const ReviewQueue = ({ queue = [] }) => {
  const navigate = useNavigate();
  if (!queue.length) return null;

  return (
    <section>
      <div className="panel__head" style={{ borderBottom: 0 }}><h2>Worth another try</h2></div>
      {queue.map((item) => (
        <div key={item.topicId || item.topicName} className="retake">
          <div>
            <b>{item.topicName}</b>
            <span style={{ color: scoreTone(item.latestScore) }}>{`${item.latestScore}%`}</span>
            {/* Otherwise one bad day reads as having lost the skill. */}
            {item.bestScore > item.latestScore && <span>{`best ${item.bestScore}%`}</span>}
          </div>
          {item.mastery?.label && (
            <Badge tone={MASTERY_TONE[item.mastery.level] || 'muted'}>{item.mastery.label}</Badge>
          )}
          {/* The sentence comes from the server, which decides the interval
              that made it due; a second version here would drift from it. */}
          <p>{item.explanation || `${item.reason} — last attempt ${ago(item.daysSince)}.`}</p>
          {/* Carries the level of the attempt that put it here, so somebody
              who struggled with an advanced quiz is not handed a beginner one. */}
          <Button
            variant="secondary"
            style={{ padding: '6px 13px', fontSize: 14 }}
            onClick={() => navigate('/assessment/quiz', {
              state: {
                topicId: item.topicId,
                difficulty: item.difficulty || undefined,
                experienceLevel: item.experienceLevel || undefined,
              },
            })}
          >
            Retake
          </Button>
        </div>
      ))}
    </section>
  );
};

export default ReviewQueue;
