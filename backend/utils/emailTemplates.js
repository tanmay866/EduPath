/**
 * Every account and plan email, as `{ subject, html }`. Building is kept apart
 * from sending (sendEmail.js) so they can be previewed and tested without any
 * mail transport. The contact form pair is in contactEmails.js.
 */
import {
  layout,
  heading,
  paragraph,
  subtle,
  button,
  codeBlock,
  detailRows,
  notice,
  linkFallback,
  link,
  badge,
  escapeHtml,
  taskList,
} from './emailLayout.js';
import { pixelArt, weekStrip } from './emailArt.js';

const status = (label, tone) => `              <p style="margin:0 0 14px 0;">${badge(label, tone)}</p>`;

/** Deliberately no password: the user chose it, and mail is kept unencrypted. */
export const welcomeEmail = (user) => ({
  subject: 'Welcome to EduPath',
  html: layout({
    preheader: `Your EduPath account is ready, ${escapeHtml(user.firstName)}.`,
    eyebrow: 'Welcome',
    accent: 'green',
    art: pixelArt('flag'),
    content: [
      heading('Your account is ready'),
      paragraph(`Hi ${escapeHtml(user.firstName)}, your email is verified and your EduPath account is active.`),
      detailRows([
        { label: 'Login ID', value: escapeHtml(user.loginId) },
        { label: 'Email', value: escapeHtml(user.email) },
      ]),
      paragraph('To get started, complete your profile and pick a target role &mdash; that is what your plan and skill tests are built from.'),
      button('Open EduPath', `${process.env.FRONTEND_URL}/profile`),
      notice('EduPath will never email you your password, and will never ask for it. If a message claims to, it did not come from us.'),
    ].join('\n'),
  }),
});

/**
 * No name here or in the password reset: the address is not proven yet, so a
 * name typed at signup would be a message to whoever really owns it.
 */
export const verificationEmail = (otp, expiryMinutes) => ({
  subject: `${otp} is your EduPath verification code`,
  html: layout({
    preheader: `${otp} is your EduPath verification code.`,
    eyebrow: 'Verify your email',
    art: pixelArt('lock'),
    content: [
      heading('Verify your email address'),
      paragraph('Hi, enter this code in EduPath to finish setting up your account.'),
      codeBlock(otp),
      subtle(`This code expires in ${expiryMinutes} minutes.`),
      notice('If you did not create an EduPath account, you can ignore this email. The account cannot be used until this code is entered.'),
    ].join('\n'),
  }),
});

export const passwordResetEmail = (resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  return {
    subject: 'Reset your EduPath password',
    html: layout({
      preheader: 'Reset your EduPath password. This link expires in 10 minutes.',
      eyebrow: 'Password reset',
      art: pixelArt('key'),
      content: [
        heading('Reset your password'),
        paragraph('Hi, we received a request to reset the password for your EduPath account.'),
        button('Reset password', resetUrl),
        subtle('This link expires in 10 minutes and can only be used once.'),
        linkFallback(resetUrl),
        notice('If you did not request this, you can ignore this email &mdash; your password will not change.'),
      ].join('\n'),
    }),
  };
};

export const passwordChangedEmail = (user) => ({
  subject: 'Your EduPath password was changed',
  html: layout({
    preheader: 'Your EduPath password was changed.',
    eyebrow: 'Account security',
    accent: 'green',
    art: pixelArt('shield'),
    content: [
      heading('Your password was changed'),
      status('Changed', 'green'),
      paragraph(`Hi ${escapeHtml(user.firstName)}, the password for your EduPath account was changed successfully.`),
      subtle(`Changed on ${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}.`),
      notice('If this was not you, reset your password immediately and contact us. Someone else may have access to your account.'),
      button('Go to EduPath', `${process.env.FRONTEND_URL}/signin`),
    ].join('\n'),
  }),
});

const REMOVED_LABELS = {
  roadmaps: 'Roadmaps',
  skillGaps: 'Skill assessments',
  quizSessions: 'Quiz sessions',
  quizResults: 'Quiz results',
  practiceResults: 'Aptitude & CS fundamentals results',
  interviewResults: 'Mock interview results',
  progressLogs: 'Progress records',
  portfolios: 'Portfolios',
  resumes: 'Uploaded resumes',
  generatedResumes: 'Generated resumes',
  aiAssessments: 'AI skill analyses',
};

/**
 * @param {Object} user - snapshot taken before the record was removed
 * @param {Object} [removed] - counts per collection, for the summary
 */
export const accountDeletedEmail = (user, removed = {}) => {
  const rows = Object.entries(removed)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({ label: escapeHtml(REMOVED_LABELS[key] || key), value: escapeHtml(count) }));

  return {
    subject: 'Your EduPath account has been deleted',
    html: layout({
      preheader: 'Your EduPath account and its data have been permanently removed.',
      eyebrow: 'Account deleted',
      accent: 'clay',
      art: pixelArt('gone', 'clay'),
      content: [
        heading('Your account has been deleted'),
        status('Deleted', 'clay'),
        paragraph(`Hi ${escapeHtml(user.firstName)}, your EduPath account has been permanently deleted, along with everything stored in it. Nothing is kept, and this cannot be undone.`),
        ...(rows.length ? [paragraph('Removed with your account:'), detailRows(rows)] : []),
        subtle('Portfolio sites you deployed are hosted separately and stay online. You will need to remove those from your hosting provider yourself.'),
        paragraph('Thank you for the time you spent building here. If you ever want to start again, you are welcome back &mdash; a new account takes a minute.'),
        button('Create a new account', `${process.env.FRONTEND_URL}/signup`),
        notice(`If you did not delete this account, reply to this email or contact us at ${process.env.EMAIL_USER} straight away &mdash; it would mean someone else had access to it.`),
      ].join('\n'),
    }),
  };
};

/** Mirrors frontend/src/design/careerLine.js. */
const CAREER_LINES = [
  ['mern', /\bmern\b/i],
  ['ai', /\bai\b|\bml\b|machine learning/i],
  ['data', /data scien/i],
  ['devops', /devops/i],
  ['mobile', /mobile/i],
  ['security', /security/i],
];

const careerAccent = (role) => CAREER_LINES.find(([, pattern]) => pattern.test(role || ''))?.[0] || 'ink';

/**
 * The Monday email: the week the learner is on and the tasks left in it.
 * Deliberately narrow, with no digest, streak or scores.
 *
 * @param {Object} user
 * @param {Object} week - the current weekly_plan entry
 * @param {Object} meta - { targetRole, weekCount, doneCount, pace, unsubscribeUrl }
 */
export const weeklyPlanEmail = (user, week, meta = {}) => {
  const ticked = new Set((week.completed_tasks || []).map(Number));
  // What is left, not everything: a task ticked last week is not homework.
  const remaining = (week.tasks || []).filter((_, i) => !ticked.has(i));

  const title = (week.skills || []).join(', ') || `Week ${week.week_number}`;
  const openUrl = `${process.env.FRONTEND_URL}/assessment`;
  const accent = careerAccent(meta.targetRole);
  const pace = meta.pace && meta.pace !== 'On schedule' ? ` ${escapeHtml(meta.pace)}.` : '';
  const hours = week.estimated_hours ? ` About ${escapeHtml(week.estimated_hours)} hours planned.` : '';

  return {
    subject: `Week ${week.week_number}: ${title}`,
    html: layout({
      preheader: `Week ${week.week_number}: ${escapeHtml(title)} — ${remaining.length} ${remaining.length === 1 ? 'task' : 'tasks'} left.`,
      eyebrow: `Week ${week.week_number} of ${meta.weekCount}`,
      accent,
      art: weekStrip({ total: meta.weekCount, current: week.week_number, accent }),
      content: [
        heading(escapeHtml(title)),
        paragraph(`Hi ${escapeHtml(user.firstName)}, this is where you are on ${escapeHtml(meta.targetRole || 'your track')}.`),
        taskList(remaining),
        button('Open this week', openUrl),
        subtle(`${meta.doneCount} of ${meta.weekCount} weeks done.${pace}${hours}`),
        linkFallback(openUrl),
        meta.unsubscribeUrl
          ? subtle(`Not useful? ${link('Stop these emails', meta.unsubscribeUrl)} — your plan stays exactly as it is.`)
          : '',
      ].filter(Boolean).join('\n'),
    }),
  };
};
