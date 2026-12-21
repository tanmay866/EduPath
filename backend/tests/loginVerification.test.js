import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/userModel.js';
import { login, verifyOtp } from '../controllers/authController.js';
import { hashOtp } from '../utils/tokenUtils.js';

const EMAIL = 'learner@example.com';
const LOGIN_ID = 'TELE2026001';
const PASSWORD = 'right-password';
const EARLIER_CODE = '123456';
const CODE_LIFETIME_MS = 10 * 60 * 1000;

/** When a code issued this long ago runs out. */
const issuedAgo = (ms) => new Date(Date.now() + CODE_LIFETIME_MS - ms);

/** One account held in memory, standing in for the collection. */
const setUp = (t, overrides = {}) => {
  process.env.JWT_SECRET = 'test-secret';
  process.env.BREVO_API_KEY = 'test';
  t.after(() => { delete process.env.BREVO_API_KEY; delete process.env.JWT_SECRET; });

  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent.push(JSON.parse(options.body));
    return new Response(JSON.stringify({ messageId: 'x' }), { status: 201 });
  });
  t.mock.method(console, 'log', () => {});

  const account = {
    _id: '507f1f77bcf86cd799439011',
    email: EMAIL,
    loginId: LOGIN_ID,
    firstName: 'Test',
    role: 'student',
    isActive: true,
    isLocked: false,
    isEmailVerified: false,
    loginAttempts: 0,
    emailVerificationToken: hashOtp(EARLIER_CODE),
    emailVerificationExpires: issuedAgo(2 * 60 * 1000),
    comparePassword: async (typed) => typed === PASSWORD,
    incLoginAttempts: async () => {},
    resetLoginAttempts: async () => {},
    save: async () => {},
    ...overrides,
  };

  // Each request reads its own copy, as it would from the database.
  t.mock.method(User, 'find', async () => [{ ...account }]);
  t.mock.method(User, 'findOne', () => ({ select: async () => ({ ...account }) }));
  t.mock.method(User, 'findOneAndUpdate', async () => ({ ...account }));
  // Applies the same condition and write the database would, in one step.
  const claims = [];
  t.mock.method(User, 'updateOne', async (filter, update) => {
    if (!filter.$or) {
      // Putting the earlier code back, only if ours is still the current one.
      if (account.emailVerificationToken !== filter.emailVerificationToken) return { modifiedCount: 0 };
      Object.assign(account, update.$set);
      return { modifiedCount: 1 };
    }
    claims.push(filter);
    const [, issuedLongAgo, usedUp] = filter.$or;
    const expires = account.emailVerificationExpires;
    const free = !expires
      || expires <= issuedLongAgo.emailVerificationExpires.$lte
      || (account.emailVerificationAttempts ?? 0) >= usedUp.emailVerificationAttempts.$gte;
    const wanted = filter.isEmailVerified;
    const unverified = wanted?.$ne === true
      ? account.isEmailVerified !== true
      : account.isEmailVerified === wanted;
    if (!unverified || !free) return { modifiedCount: 0 };
    Object.assign(account, update.$set);
    return { modifiedCount: 1 };
  });

  return { account, sent, claims };
};

const call = (handler, body) =>
  new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      cookie() { return this; },
      json(payload) { resolve({ status: this.statusCode, ...payload }); },
    };
    handler({ body }, res, (error) => resolve({ status: error.statusCode, message: error.message }));
  });

/** The email goes out after the response, so give it a turn to leave. */
const afterSending = () => new Promise((resolve) => setTimeout(resolve, 20));

const signIn = async (body = { email: EMAIL, password: PASSWORD }) => {
  const result = await call(login, body);
  await afterSending();
  return result;
};

test('emails a working code when an unverified account signs in', async (t) => {
  const { sent } = setUp(t);

  const result = await signIn();

  assert.equal(result.status, 403);
  assert.equal(result.requiresVerification, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to[0].email, EMAIL);
  const code = sent[0].subject.match(/\d{6}/)[0];
  assert.equal((await call(verifyOtp, { email: EMAIL, otp: code })).status, 200);
});

test('does the same for someone signing in with a login ID', async (t) => {
  const { sent } = setUp(t);

  await signIn({ loginId: LOGIN_ID, password: PASSWORD });

  assert.equal(sent.length, 1);
});

test('keeps the code just sent when they sign in again within a minute', async (t) => {
  const { sent } = setUp(t, { emailVerificationExpires: issuedAgo(20_000) });

  await signIn();

  assert.equal(sent.length, 0);
  assert.equal((await call(verifyOtp, { email: EMAIL, otp: EARLIER_CODE })).status, 200);
});

test('sends one code for two sign-ins in a row', async (t) => {
  const { sent } = setUp(t);

  await signIn();
  await signIn();

  assert.equal(sent.length, 1);
});

test('sends a code when none has been issued', async (t) => {
  const { sent } = setUp(t, { emailVerificationExpires: undefined });

  await signIn();

  assert.equal(sent.length, 1);
});

test('sends one code for sign-ins arriving together', async (t) => {
  const { sent } = setUp(t);

  await Promise.all(Array.from({ length: 5 }, () => call(login, { email: EMAIL, password: PASSWORD })));
  await afterSending();

  assert.equal(sent.length, 1);
});

test('replaces a code with no tries left, even a new one', async (t) => {
  const { sent } = setUp(t, {
    emailVerificationExpires: issuedAgo(20_000),
    emailVerificationAttempts: 5,
  });

  await signIn();

  assert.equal(sent.length, 1);
});

test('keeps the condition intact when mongoose casts it', async (t) => {
  const { claims } = setUp(t);
  await signIn();

  const cast = User.where(claims[0]).cast(User);

  assert.equal(cast.$or.length, 3);
  assert.ok(cast.$or[1].emailVerificationExpires.$lte instanceof Date);
});

test('sends nothing for a deactivated or locked account', async (t) => {
  const { account, sent } = setUp(t, { isActive: false });
  await signIn();
  Object.assign(account, { isActive: true, isLocked: true, lockUntil: Date.now() + 60_000 });
  await signIn();

  assert.equal(sent.length, 0);
});

/** The provider turning a message down, as Brevo does for an unknown address. */
const refuseSends = (t) => {
  t.mock.method(console, 'error', () => {});
  return t.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify({ message: 'unrecognised IP address' }), { status: 401 }));
};

test('keeps the earlier code working when the new email is refused', async (t) => {
  setUp(t);
  refuseSends(t);

  await signIn();

  assert.equal((await call(verifyOtp, { email: EMAIL, otp: EARLIER_CODE })).status, 200);
});

test('tries again at the next sign-in after a refused email', async (t) => {
  setUp(t);
  const refused = refuseSends(t);

  await signIn();
  await signIn();

  assert.equal(refused.mock.callCount(), 2);
});

test('sends a code to an account saved before verification existed', async (t) => {
  const { sent } = setUp(t, { isEmailVerified: undefined, emailVerificationExpires: undefined });

  await signIn();

  assert.equal(sent.length, 1);
});

test('sends nothing for a wrong password', async (t) => {
  const { sent } = setUp(t);

  const result = await signIn({ email: EMAIL, password: 'wrong' });

  assert.equal(result.status, 401);
  assert.equal(sent.length, 0);
});

test('sends nothing when the account is already verified', async (t) => {
  const { sent } = setUp(t, { isEmailVerified: true });

  const result = await signIn();

  assert.equal(result.status, 200);
  assert.equal(sent.length, 0);
});

test('answers without waiting for the email to be delivered', async (t) => {
  setUp(t);
  t.mock.method(globalThis, 'fetch', () => new Promise(() => {}));

  const result = await call(login, { email: EMAIL, password: PASSWORD });

  assert.equal(result.status, 403);
});
