import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { applyRateLimits } from '../middlewares/rateLimiters.js';

const HOURLY_LIMIT = 5;

/** A bare app behind the real limiters, set up the way index.js is. */
const startApp = async (t, options = { onRender: true }) => {
  const app = express();
  app.set('trust proxy', 1);
  applyRateLimits(app, options);
  app.use((req, res) => res.status(200).end());

  const server = http.createServer(app).listen(0);
  t.after(() => server.close());

  return async (path, { visitor, proxy = '10.0.0.1' } = {}) => {
    const headers = { 'X-Forwarded-For': proxy };
    if (visitor) headers['CF-Connecting-IP'] = visitor;
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method: 'POST',
      headers,
    });
    return res.status;
  };
};

const useUp = async (post, path, from) => {
  for (let i = 0; i < HOURLY_LIMIT; i += 1) {
    assert.equal(await post(path, from), 200);
  }
};

test('counts one visitor once, whichever proxy passed them on', async (t) => {
  const post = await startApp(t);

  for (let i = 0; i < HOURLY_LIMIT; i += 1) {
    await post('/api/auth/signup', { visitor: '203.0.113.7', proxy: `10.0.0.${i}` });
  }

  assert.equal(await post('/api/auth/signup', { visitor: '203.0.113.7', proxy: '10.0.0.99' }), 429);
});

test('does not let one visitor use up another visitor\'s allowance', async (t) => {
  const post = await startApp(t);
  await useUp(post, '/api/auth/signup', { visitor: '203.0.113.7' });

  assert.equal(await post('/api/auth/signup', { visitor: '203.0.113.8' }), 200);
});

test('counts IPv6 visitors by their network, not each address in it', async (t) => {
  const post = await startApp(t);
  for (let i = 1; i <= HOURLY_LIMIT; i += 1) {
    await post('/api/auth/signup', { visitor: `2001:db8:1:1::${i}`, proxy: `10.0.0.${i}` });
  }

  assert.equal(await post('/api/auth/signup', { visitor: '2001:db8:1:1::99', proxy: '10.0.0.99' }), 429);
});

test('falls back to the connection address when the visitor header is unusable', async (t) => {
  const post = await startApp(t);
  await useUp(post, '/api/auth/signup', { visitor: 'not-an-address' });

  assert.equal(await post('/api/auth/signup'), 429);
  assert.equal(await post('/api/auth/signup', { proxy: '10.0.0.2' }), 200);
});

test('ignores the visitor header off Render, where anyone could send it', async (t) => {
  const post = await startApp(t, { onRender: false });
  for (let i = 0; i < HOURLY_LIMIT; i += 1) {
    await post('/api/auth/signup', { visitor: `203.0.113.${i}` });
  }

  assert.equal(await post('/api/auth/signup', { visitor: '203.0.113.99' }), 429);
});

test('gives signup, resend, reset, contact and internal their own allowances', async (t) => {
  const post = await startApp(t);
  const from = { visitor: '203.0.113.7' };
  await useUp(post, '/api/auth/signup', from);

  assert.equal(await post('/api/auth/resend-otp', from), 200);
  assert.equal(await post('/api/auth/forgot-password', from), 200);
  assert.equal(await post('/api/contact/send', from), 200);
  assert.equal(await post('/api/internal/weekly-email', from), 200);
});
