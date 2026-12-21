import test from 'node:test';
import assert from 'node:assert/strict';

import * as templates from '../utils/emailTemplates.js';
import { contactEmails } from '../utils/contactEmails.js';

const HOSTILE = '<img src=x onerror=alert(1)>';
const user = { firstName: 'Asha', email: 'asha@example.com', loginId: 'EDU-0001' };
const week = { week_number: 3, skills: ['React'], tasks: ['Build form'], completed_tasks: [] };
const meta = { targetRole: 'MERN Developer', weekCount: 30, doneCount: 2, unsubscribeUrl: 'https://app.example.test/unsubscribe?u=1&t=abc' };

const every = () => [
    templates.welcomeEmail(user),
    templates.verificationEmail('482913', 10),
    templates.passwordResetEmail('tok'),
    templates.passwordChangedEmail(user),
    templates.accountDeletedEmail(user, { roadmaps: 1 }),
    templates.weeklyPlanEmail(user, week, meta),
    ...Object.values(contactEmails({ name: 'Ravi', email: 'ravi@example.com', message: 'Hi' })),
];

test('every email uses the shared layout in the new colours and type', () => {
    for (const { subject, html } of every()) {
        assert.ok(subject, 'has a subject');
        assert.ok(html.includes('data-edupath="layout"'), `${subject}: shared layout`);
        assert.ok(html.includes("'Geist'"), `${subject}: Geist`);
        assert.ok(html.includes('#171717') && html.includes('#fafafa'), `${subject}: ink on paper`);
        assert.ok(!/#efeeea|#b4491f|#12100e|#3A3733|Newsreader|IBM Plex|Georgia/i.test(html), `${subject}: old design left over`);
    }
});

test('every email is safe for email clients', () => {
    for (const { subject, html } of every()) {
        assert.ok(!/<(svg|script)|display:\s*(flex|grid)/i.test(html), subject);
        for (const table of html.match(/<table[^>]*>/g)) assert.ok(table.includes('role="presentation"'), subject);
        // Gmail clips a message above 102KB and hides whatever follows.
        assert.ok(Buffer.byteLength(html) < 60000, `${subject}: ${Buffer.byteLength(html)} bytes`);
    }
});

test('skill names in the weekly email are escaped in the body but not the subject', () => {
    const { subject, html } = templates.weeklyPlanEmail(user, { ...week, skills: [HOSTILE] }, meta);
    assert.ok(!html.includes(HOSTILE));
    assert.equal(subject, `Week 3: ${HOSTILE}`);
});

test('welcome email escapes the login id and address', () => {
    const { html } = templates.welcomeEmail({ ...user, loginId: HOSTILE, email: HOSTILE });
    assert.ok(!html.includes(HOSTILE));
});

test('the weekly email draws one bar per week in the career colour', () => {
    const { html } = templates.weeklyPlanEmail(user, week, meta);
    assert.equal(html.match(/data-week="(done|now|ahead)"/g).length, 30);
    assert.equal(html.match(/data-week="done"/g).length, 2);
    assert.equal(html.match(/data-week="now"/g).length, 1);
    assert.ok(html.includes('#0b7a53'), 'MERN accent');
});

test('a plan too long for one bar a week is scaled down rather than dropped', () => {
    const html = templates.weeklyPlanEmail(user, { ...week, week_number: 53 }, { ...meta, weekCount: 104 }).html;
    assert.equal(html.match(/data-week="(done|now|ahead)"/g).length, 52);
    assert.equal(html.match(/data-week="done"/g).length, 26);
    assert.equal(html.match(/data-week="now"/g).length, 1);
    assert.ok(html.includes('Week 104'));
});

test('an unknown plan length draws no strip', () => {
    assert.ok(!templates.weeklyPlanEmail(user, week, {}).html.includes('data-week='));
});

test('Outlook gets a fixed card width and a padded button', () => {
    const { html } = templates.passwordResetEmail('tok');
    assert.ok(html.includes('<!--[if mso]><table role="presentation" align="center" width="520"'));
    assert.ok(html.includes('mso-padding-alt:13px 24px'));
});
