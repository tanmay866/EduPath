import React, { useState } from 'react';
import { Modal, Button, MicroLabel } from '../design';

/** How the pieces fit together, opened from the tests page. */
const STEPS = [
  {
    title: 'Your role decides the rest',
    body: (
      <>
        Your target role shapes your plan, your mock interview and the topics suggested first.
        You can change it any time in your <strong>Profile</strong>.
      </>
    ),
  },
  {
    title: 'Two tests follow your role',
    body: (
      <>
        <strong>Skill Assessment</strong> and <strong>AI Mock Interview</strong> are about your
        role. <strong>Aptitude</strong> and <strong>CS Fundamentals</strong> are the same for everyone.
      </>
    ),
  },
  {
    title: 'Skill tests shape your plan',
    body: (
      <>
        Skills you know get shorter and skills you miss get more time, so a low score is useful.
        Each role keeps its own plan and results.
      </>
    ),
  },
  {
    title: 'Apply when you are ready',
    body: (
      <>
        Your resume, ATS check and portfolio are under <strong>Resume</strong>. You do not have to
        finish your plan first.
      </>
    ),
  },
];

const OnboardingTour = ({ open, onDismiss }) => {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step];

  // Any exit counts as done — dismissing with Escape or the backdrop and then
  // being asked again on the next visit would be nagging, not helpful.
  const finish = () => {
    setStep(0);
    onDismiss();
  };

  return (
    <Modal
      open={open}
      onClose={finish}
      title={current.title}
      actions={
        <>
          <Button variant="quiet" onClick={finish}>
            {isLast ? 'Close' : 'Skip'}
          </Button>
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          <Button onClick={() => (isLast ? finish() : setStep((s) => s + 1))}>
            {isLast ? 'Got it' : 'Next'}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0 }}>{current.body}</p>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 22 }}>
        {STEPS.map((s, i) => (
          <span
            key={s.title}
            style={{
              width: 22,
              height: 3,
              background: i <= step ? 'var(--color-ink)' : 'var(--color-line)',
              display: 'block',
            }}
          />
        ))}
        <MicroLabel size={10.5} color="var(--color-text-4)" style={{ marginLeft: 6 }}>
          {`${step + 1} / ${STEPS.length}`}
        </MicroLabel>
      </div>
    </Modal>
  );
};

export default OnboardingTour;
