import test from 'node:test';
import assert from 'node:assert/strict';

import * as mail from '../utils/sendEmail.js';
import { contactEmails } from '../utils/contactEmails.js';

/** What each email does, as opposed to how it looks: recipient, subject, links, facts. */

const APP = 'https://app.example.test';
const user = { firstName: 'Asha', email: 'asha@example.com', loginId: 'EDU-0001' };
const week = { week_number: 3, skills: ['React', 'Hooks'], tasks: ['Read docs', 'Build form', 'Write test'], completed_tasks: [0], estimated_hours: 8 };
const meta = { targetRole: 'MERN Developer', weekCount: 12, doneCount: 2, pace: 'Behind', unsubscribeUrl: `${APP}/unsubscribe?u=1&t=abc` };

const capture = async (t, send) => {
    const sent = [];
    Object.assign(process.env, { BREVO_API_KEY: 'test', FRONTEND_URL: APP, EMAIL_USER: 'team@example.com' });
    t.after(() => { delete process.env.BREVO_API_KEY; });
    t.mock.method(console, 'log', () => {});
    t.mock.method(globalThis, 'fetch', async (_url, init) => {
        sent.push(JSON.parse(init.body));
        return { ok: true, status: 201, text: async () => '{}' };
    });
    await send();
    return sent.map(({ to, subject, htmlContent }) => ({
        to: to[0].email,
        subject,
        html: htmlContent,
        links: [...htmlContent.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) => m[1]),
    }));
};

const CASES = [
    ['welcome', () => mail.sendWelcomeEmail(user), 'Welcome to EduPath', [`${APP}/profile`], ['Asha', 'EDU-0001', 'asha@example.com']],
    ['verification', () => mail.sendVerificationEmail(user, '482913', 7), '482913 is your EduPath verification code', [], ['482913', 'expires in 7 minutes']],
    ['password reset', () => mail.sendPasswordResetEmail(user, 'tok123'), 'Reset your EduPath password', [`${APP}/reset-password/tok123`], ['expires in 10 minutes', 'only be used once']],
    ['password changed', () => mail.sendPasswordChangeEmail(user), 'Your EduPath password was changed', [`${APP}/signin`], ['Asha', 'Changed on']],
    ['account deleted', () => mail.sendAccountDeletedEmail(user, { roadmaps: 2, resumes: 0 }), 'Your EduPath account has been deleted', [`${APP}/signup`], ['Roadmaps', 'team@example.com', 'stay online']],
    ['weekly plan', () => mail.sendWeeklyPlanEmail(user, week, meta), 'Week 3: React, Hooks', [`${APP}/assessment`, `${APP}/unsubscribe?u=1&t=abc`], ['Build form', 'Write test', '2 of 12 weeks done', 'Behind', 'About 8 hours']],
];

for (const [name, send, subject, links, facts] of CASES) {
    test(`${name} email keeps its recipient, subject, links and facts`, async (t) => {
        const [sent] = await capture(t, send);
        assert.equal(sent.to, 'asha@example.com');
        assert.equal(sent.subject, subject);
        assert.deepEqual(sent.links, links);
        for (const fact of facts) assert.ok(sent.html.includes(fact), `missing "${fact}"`);
    });
}

test('weekly email leaves out ticked tasks and the unsubscribe line when there is no link', async (t) => {
    const [sent] = await capture(t, () => mail.sendWeeklyPlanEmail(user, week, { ...meta, unsubscribeUrl: undefined }));
    assert.ok(!sent.html.includes('Read docs'));
    assert.ok(!sent.html.includes('Stop these emails'));
});

test('contact emails keep their subjects and reply link', () => {
    const { toTeam, toSender } = contactEmails({ name: 'Ravi', email: 'ravi@example.com', message: 'Hello' });
    assert.equal(toTeam.subject, 'Contact form: Ravi');
    assert.equal(toSender.subject, 'We received your message');
    assert.ok(toTeam.html.includes('href="mailto:ravi@example.com"'));
    assert.ok(toTeam.html.includes('Not provided'));
});
