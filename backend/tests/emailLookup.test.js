import test from 'node:test';
import assert from 'node:assert/strict';

import { emailCandidates, findUserByEmail } from '../utils/emailLookup.js';

/**
 * Signup stores the normalised address and login searched for the typed one,
 * so anyone whose Gmail address contains a dot could create an account and
 * then never sign in to it by email.
 */
const modelHolding = (...users) => ({
    find: ({ email }) => Promise.resolve(users.filter((u) => email.$in.includes(u.email))),
});

test('a dotted Gmail address finds the account signup stored without dots', async () => {
    const stored = { email: 'dotted@gmail.com' };
    assert.equal(await findUserByEmail(modelHolding(stored), 'Dot.Ted@gmail.com'), stored);
});

test('an address stored exactly as typed is still found', async () => {
    const stored = { email: 'site.admin@gmail.com' };
    assert.equal(await findUserByEmail(modelHolding(stored), 'site.admin@gmail.com'), stored);
});

test('the exact address wins when both spellings have an account', async () => {
    const exact = { email: 'a.b.c@gmail.com' };
    const stripped = { email: 'abc@gmail.com' };
    assert.equal(await findUserByEmail(modelHolding(stripped, exact), 'a.b.c@gmail.com'), exact);
});

test('dots are left alone outside Gmail', () => {
    assert.deepEqual(emailCandidates(' First.Last@Example.com '), ['first.last@example.com']);
});

test('anything that is not an address finds nobody', async () => {
    const everyone = { find: () => assert.fail('should not query') };
    for (const value of [undefined, null, '', { $gt: '' }, ['a@b.com'], 42]) {
        assert.equal(await findUserByEmail(everyone, value), null);
    }
});
