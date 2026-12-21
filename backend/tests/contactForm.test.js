import test from 'node:test';
import assert from 'node:assert/strict';

import { sendContactMessage } from '../controllers/contactController.js';

/** The confirmation goes to whatever address is typed, so it must be one address. */
const submit = async (t, body) => {
    const sentTo = [];
    process.env.BREVO_API_KEY = 'test';
    t.after(() => { delete process.env.BREVO_API_KEY; });
    t.mock.method(console, 'log', () => {});
    t.mock.method(globalThis, 'fetch', async (_url, init) => {
        sentTo.push(JSON.parse(init.body).to[0].email);
        return { ok: true, status: 201, text: async () => '{}' };
    });
    const res = { status(code) { this.code = code; return this; }, json(data) { this.body = data; } };
    await sendContactMessage({ body: { name: 'Asha', message: 'Hello there', ...body } }, res);
    return { code: res.code, sentTo };
};

for (const email of ['a@example.com,victim@example.org', 'a@example.com;b@example.org', 'X <a@example.com>', 'nope']) {
    test(`refuses ${email} and sends nothing`, async (t) => {
        assert.deepEqual(await submit(t, { email }), { code: 400, sentTo: [] });
    });
}

test('refuses fields that are not text, or are too long', async (t) => {
    assert.equal((await submit(t, { email: 'a@example.com', name: { a: 1 } })).code, 400);
    assert.equal((await submit(t, { email: 'a@example.com', message: 'x'.repeat(5001) })).code, 400);
});

test('an ordinary message is confirmed to its sender', async (t) => {
    const { code, sentTo } = await submit(t, { email: 'first.last+x@example.com' });
    assert.equal(code, 200);
    assert.equal(sentTo[1], 'first.last+x@example.com');
});
