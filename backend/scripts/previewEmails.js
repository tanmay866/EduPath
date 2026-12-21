/**
 * Writes every email to backend/email-previews/ so it can be read in a browser.
 *
 *   npm run preview-emails
 *
 * Nothing is sent: this only imports the template builders, never a mail
 * transport, and it does not load .env. All names and addresses are made up.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as templates from '../utils/emailTemplates.js';
import { contactEmails } from '../utils/contactEmails.js';
import { escapeHtml } from '../utils/emailLayout.js';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../email-previews');
const icon = 'apple-touch-icon.png';
const APP = 'http://localhost:5173';

Object.assign(process.env, { FRONTEND_URL: APP, EMAIL_USER: 'team@example.com' });

const user = { firstName: 'Asha', email: 'asha@example.com', loginId: 'EDU-2026-0001' };
const contact = contactEmails({
  name: 'Ravi Kumar',
  email: 'ravi@example.com',
  message: 'Hello,\nCan I change my target role after I start a plan?',
});

const EMAILS = {
  welcome: templates.welcomeEmail(user),
  'verification-code': templates.verificationEmail('482913', 10),
  'password-reset': templates.passwordResetEmail('example-reset-token-0000000000000000'),
  'password-changed': templates.passwordChangedEmail(user),
  'account-deleted': templates.accountDeletedEmail(user, { roadmaps: 2, quizResults: 14, resumes: 1 }),
  'weekly-plan': templates.weeklyPlanEmail(
    user,
    {
      week_number: 9,
      skills: ['React', 'State management'],
      tasks: ['Build a form with controlled inputs', 'Move shared state into context', 'Write tests for the form'],
      completed_tasks: [0],
      estimated_hours: 10,
    },
    { targetRole: 'MERN Developer', weekCount: 32, doneCount: 8, pace: 'Behind', unsubscribeUrl: `${APP}/unsubscribe?u=example&t=example` }
  ),
  'contact-to-team': contact.toTeam,
  'contact-confirmation': contact.toSender,
};

mkdirSync(out, { recursive: true });
writeFileSync(join(out, '.gitignore'), '*\n');

// The logo is served by the app; inline it here so it shows with no server.
const iconData = readFileSync(join(here, '../../frontend/public', icon)).toString('base64');
const offline = (html) => html.replace(`${APP}/${icon}?v=2`, `data:image/png;base64,${iconData}`);

for (const [name, { html }] of Object.entries(EMAILS)) {
  writeFileSync(join(out, `${name}.html`), offline(html));
}

const cards = Object.entries(EMAILS)
  .map(
    ([name, { subject, html }]) =>
      // srcdoc rather than src: some viewers will not load one local file inside another.
      `<section><h2><a href="${name}.html">${escapeHtml(subject)}</a></h2><iframe srcdoc="${escapeHtml(offline(html))}" title="${escapeHtml(subject)}"></iframe></section>`
  )
  .join('\n');

writeFileSync(
  join(out, 'index.html'),
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>EduPath emails</title>
<style>body{margin:0;padding:24px;background:#e6e6e6;font:14px system-ui}main{display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(340px,1fr))}h2{font-size:14px;margin:0 0 8px}a{color:#171717}iframe{width:100%;height:900px;border:0;border-radius:8px}</style>
<main>
${cards}
</main>
`
);

process.stdout.write(`Wrote ${Object.keys(EMAILS).length} emails. Open ${join(out, 'index.html')}\n`);
