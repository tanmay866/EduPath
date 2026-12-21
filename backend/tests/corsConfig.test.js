import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { createCorsOptions } from '../config/corsConfig.js';

const SITE = 'https://my-edupath.vercel.app';

const preflight = async (options, origin) => {
  const app = express();
  app.use(cors(options));
  app.use((err, req, res, next) => res.status(err.statusCode || 500).end());
  const server = http.createServer(app).listen(0);
  try {
    return await fetch(`http://127.0.0.1:${server.address().port}/api/roadmap`, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
      },
    });
  } finally {
    server.close();
  }
};

test('lets the browser remember a preflight, so signed-in calls make one trip', async () => {
  const res = await preflight(createCorsOptions({ frontendUrl: SITE, isDevelopment: false }), SITE);

  assert.equal(res.status, 204);
  assert.equal(res.headers.get('access-control-allow-origin'), SITE);
  assert.ok(Number(res.headers.get('access-control-max-age')) >= 7200);
});

test('ignores a trailing slash in the configured frontend address', async () => {
  const res = await preflight(createCorsOptions({ frontendUrl: `${SITE}/`, isDevelopment: false }), SITE);
  assert.equal(res.status, 204);
});

test('refuses other origins with a 403, including localhost in production', async () => {
  const options = createCorsOptions({ frontendUrl: SITE, isDevelopment: false });

  for (const origin of ['https://evil.example', 'http://localhost:5173']) {
    const res = await preflight(options, origin);
    assert.equal(res.status, 403, origin);
    assert.equal(res.headers.get('access-control-allow-origin'), null, origin);
  }
});

test('allows local network origins in development', async () => {
  const options = createCorsOptions({ frontendUrl: SITE, isDevelopment: true });
  assert.equal((await preflight(options, 'http://192.168.1.4:5173')).status, 204);
});
