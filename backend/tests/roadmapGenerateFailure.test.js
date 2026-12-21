import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';

import Roadmap from '../models/Roadmap.js';
import User from '../models/userModel.js';
import SkillGap from '../models/SkillGap.js';
import Settings from '../models/Settings.js';
import { generateRoadmap } from '../controllers/roadmapController.js';

/**
 * The old plan used to be retired before the new one existed. When the AI
 * service was down, the learner was left with a plan they could see and not
 * tick, update or rebuild.
 */
const run = async (t, post) => {
    const order = [];
    const user = { profile_complete: true, target_role: 'MERN Developer', experience_level: 'beginner', hours_per_week: 10 };
    t.mock.method(console, 'error', () => {});
    t.mock.method(User, 'findById', async () => user);
    t.mock.method(User, 'findByIdAndUpdate', async () => user);
    t.mock.method(Settings, 'current', async () => ({ maxModules: 8 }));
    t.mock.method(SkillGap, 'findOne', () => ({ sort: async () => null }));
    t.mock.method(axios, 'post', post);
    t.mock.method(Roadmap, 'create', async (doc) => { order.push('create'); return { ...doc, _id: 'new' }; });
    t.mock.method(Roadmap, 'updateMany', async (filter) => { order.push('retire'); order.filter = filter; });
    const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await generateRoadmap({ user: { _id: 'u1' } }, res);
    return { order, res };
};

test('a failed generation leaves the current plan alone', async (t) => {
    const { order, res } = await run(t, async () => { throw new Error('ECONNREFUSED'); });
    assert.equal(res.code, 502);
    assert.deepEqual([...order], []);
});

test('an empty plan is a failure, not a replacement', async (t) => {
    const { order, res } = await run(t, async () => ({ data: { skills: [], weekly_plans: [] } }));
    assert.equal(res.code, 502);
    assert.deepEqual([...order], []);
});

test('the old plan is retired only once the new one is saved, and never the new one', async (t) => {
    const { order, res } = await run(t, async () => ({
        data: { total_duration_weeks: 1, skills: [{ skill: 'x' }], weekly_plans: [{ week_number: 1 }] },
    }));
    assert.equal(res.code, 201);
    assert.deepEqual([...order], ['create', 'retire']);
    assert.deepEqual(order.filter._id, { $ne: 'new' });
});
