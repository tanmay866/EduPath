import test from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/userModel.js';
import { verifyOtp, resendOtp } from '../controllers/authController.js';
import { hashOtp } from '../utils/tokenUtils.js';

const RIGHT = '123456';
const WRONG = '000000';
const EMAIL = 'learner@example.com';

/** One unverified account held in memory, standing in for the collection. */
const setUp = (t) => {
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
    _id: 'u1',
    email: EMAIL,
    firstName: 'Test',
    role: 'student',
    isEmailVerified: false,
    emailVerificationToken: hashOtp(RIGHT),
    emailVerificationExpires: new Date(Date.now() + 60_000),
    save: async () => {},
  };

  t.mock.method(User, 'find', async () => [account]);
  // Applies the same condition and increment the database would, in one step.
  t.mock.method(User, 'findOneAndUpdate', async (filter, update) => {
    const limit = filter.emailVerificationAttempts.$not.$gte;
    if ((account.emailVerificationAttempts ?? 0) >= limit) return null;
    account.emailVerificationAttempts =
      (account.emailVerificationAttempts ?? 0) + update.$inc.emailVerificationAttempts;
    return { ...account };
  });

  return { account, sent };
};

const call = (handler, body) =>
  new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(payload) { resolve({ status: this.statusCode, message: payload.message }); },
    };
    handler({ body }, res, (error) => resolve({ status: error.statusCode, message: error.message }));
  });

const guess = (otp) => call(verifyOtp, { email: EMAIL, otp });

test('still accepts the right code after four wrong tries', async (t) => {
  setUp(t);
  for (let i = 0; i < 4; i += 1) assert.equal((await guess(WRONG)).status, 400);

  assert.equal((await guess(RIGHT)).status, 200);
});

test('refuses even the right code after five wrong tries', async (t) => {
  const { account } = setUp(t);
  for (let i = 0; i < 5; i += 1) await guess(WRONG);

  const result = await guess(RIGHT);

  assert.equal(result.status, 400);
  assert.match(result.message, /request a new code/i);
  assert.equal(account.isEmailVerified, false);
});

test('says to ask for a new code on the fifth wrong try', async (t) => {
  setUp(t);
  for (let i = 0; i < 4; i += 1) {
    assert.doesNotMatch((await guess(WRONG)).message, /request a new code/i);
  }

  assert.match((await guess(WRONG)).message, /request a new code/i);
});

test('counts guesses sent at the same moment', async (t) => {
  const { account } = setUp(t);

  const results = await Promise.all([...Array(5).fill(WRONG), RIGHT].map(guess));

  assert.equal(results.filter((r) => r.status === 200).length, 0);
  assert.equal(account.isEmailVerified, false);
});

test('gives a newly sent code its own five tries', async (t) => {
  const { sent } = setUp(t);
  for (let i = 0; i < 5; i += 1) await guess(WRONG);

  await call(resendOtp, { email: EMAIL });
  const fresh = sent.at(-1).subject.match(/\d{6}/)[0];

  assert.equal((await guess(fresh)).status, 200);
});

test('keeps the condition intact when mongoose casts it', () => {
  const filter = User.find({ emailVerificationAttempts: { $not: { $gte: 5 } } }).cast(User);

  assert.deepEqual(filter.emailVerificationAttempts, { $not: { $gte: 5 } });
  assert.ok(User.schema.path('emailVerificationAttempts'), 'the field is stored');
});
