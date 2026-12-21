import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

import User from '../models/userModel.js';
import { protect } from '../middlewares/authMiddleware.js';
import { predatesPasswordChange } from '../utils/tokenUtils.js';

process.env.JWT_SECRET ||= 'test-secret';

/** A reset is what someone does when an attacker is already signed in. */
const CHANGED = new Date('2026-12-21T10:00:00.400Z');
const seconds = (iso) => Math.floor(new Date(iso).getTime() / 1000);

test('a token from before the change is refused', () => {
    assert.equal(predatesPasswordChange({ iat: seconds('2026-12-21T09:59:59Z') }, CHANGED), true);
});

test('the token issued by the change itself keeps working', () => {
    // iat is whole seconds, so it can read as earlier than the change it followed.
    assert.equal(predatesPasswordChange({ iat: seconds('2026-12-21T10:00:00Z') }, CHANGED), false);
});

test('accounts that never changed their password are unaffected', () => {
    assert.equal(predatesPasswordChange({ iat: 1 }, undefined), false);
});

const runProtect = async (t, passwordChangedAt) => {
    const user = { isActive: true, passwordChangedAt };
    t.mock.method(User, 'findById', () => ({ select: () => Promise.resolve(user) }));
    const token = jwt.sign({ id: 'u1', iat: seconds('2026-12-21T09:00:00Z'), exp: 4e9 }, process.env.JWT_SECRET);
    const out = { nexted: false };
    const res = { status(code) { out.status = code; return this; }, json(body) { out.body = body; } };
    await protect({ headers: { authorization: `Bearer ${token}` } }, res, () => { out.nexted = true; });
    return out;
};

test('protect answers 401 for a session older than the password', async (t) => {
    const out = await runProtect(t, CHANGED);
    assert.equal(out.status, 401);
    assert.equal(out.nexted, false);
});

test('protect lets a current session through', async (t) => {
    assert.equal((await runProtect(t, undefined)).nexted, true);
});
