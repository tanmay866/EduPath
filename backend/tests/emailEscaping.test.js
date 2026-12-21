import test from 'node:test';
import assert from 'node:assert/strict';

import { contactEmails } from '../utils/contactEmails.js';
import * as mail from '../utils/sendEmail.js';

const HOSTILE = '<a href="https://evil.test">Sign in</a>';
const message = { name: HOSTILE, email: 'victim@example.com', phone: HOSTILE, message: `line one\n${HOSTILE}` };

test('the note to us shows what was typed instead of rendering it', () => {
    const { toTeam } = contactEmails(message);
    assert.ok(!toTeam.html.includes(HOSTILE));
    assert.ok(toTeam.html.includes('&lt;a href='));
    assert.ok(toTeam.html.includes('line one<br />'), 'line breaks survive escaping');
});

test('the confirmation carries nothing the sender wrote', () => {
    // The address is unverified: whatever goes in here can be sent by anyone,
    // to anyone, from our domain. Escaping alone still delivers the wording.
    const { toSender } = contactEmails({ ...message, name: 'Your account is locked', message: 'visit evil.test' });
    assert.ok(!toSender.html.includes('account is locked'));
    assert.ok(!toSender.html.includes('evil.test'));
});

test('subject lines cannot be split', () => {
    assert.ok(!/[\r\n]/.test(contactEmails({ ...message, name: 'a\r\nBcc: x@y.z' }).toTeam.subject));
});

test('account emails escape the name given at signup', async (t) => {
    const sent = [];
    process.env.BREVO_API_KEY = 'test';
    t.after(() => { delete process.env.BREVO_API_KEY; });
    t.mock.method(globalThis, 'fetch', async (_url, init) => {
        sent.push(JSON.parse(init.body).htmlContent);
        return { ok: true, status: 201, text: async () => '{}' };
    });
    const user = { firstName: HOSTILE, email: 'v@example.com', loginId: 'X' };
    await mail.sendVerificationEmail(user, '123456');
    await mail.sendWelcomeEmail(user);
    await mail.sendPasswordResetEmail(user, 'tok');
    await mail.sendPasswordChangeEmail(user);
    await mail.sendAccountDeletedEmail(user, {});
    assert.equal(sent.length, 5);
    sent.forEach((html, i) => assert.ok(!html.includes(HOSTILE), `email ${i} rendered the name`));
});

test('mail to an address nobody has proven is theirs does not carry the name', async (t) => {
    // Anyone can sign up with a stranger's address, so a name typed there is
    // a short message to that stranger, sent from our domain.
    const sent = [];
    process.env.BREVO_API_KEY = 'test';
    t.after(() => { delete process.env.BREVO_API_KEY; });
    t.mock.method(globalThis, 'fetch', async (_url, init) => {
        sent.push(JSON.parse(init.body).htmlContent);
        return { ok: true, status: 201, text: async () => '{}' };
    });
    const user = { firstName: 'Account locked call 555', email: 'v@example.com' };
    await mail.sendVerificationEmail(user, '123456');
    await mail.sendPasswordResetEmail(user, 'tok');
    assert.equal(sent.length, 2);
    sent.forEach((html) => assert.ok(!html.includes('Account locked')));
});
