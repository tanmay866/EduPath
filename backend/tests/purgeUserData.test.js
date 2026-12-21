import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

import User from '../models/userModel.js';
import { deleteUser } from '../controllers/adminController.js';

import { purgeUserData, OWNED_BY_USER } from '../utils/purgeUserData.js';

/**
 * The AI service keeps its own records about a learner, in its own database
 * on the same cluster — in production the backend's is called "test" and the
 * AI service's "edupath". Deleting from the backend's connection alone would
 * look right locally and remove nothing live.
 */
test('records the AI service keeps are deleted from its own database', async (t) => {
    for (const Model of Object.values(OWNED_BY_USER)) t.mock.method(Model, 'deleteMany', async () => ({ deletedCount: 0 }));
    const calls = [];
    t.mock.method(mongoose.connection, 'getClient', () => ({
        db: (dbName) => ({ collection: (name) => ({ deleteMany: async (filter) => { calls.push({ dbName, name, filter }); return { deletedCount: 2 }; } }) }),
    }));

    const id = new mongoose.Types.ObjectId();
    const removed = await purgeUserData(id);

    const call = calls.find((c) => c.name === 'agent_assessments' && c.dbName === 'edupath');
    assert.ok(call, 'never looked in the AI service database');
    assert.deepEqual(call.filter, { user_id: String(id) }, 'the AI service stores the id as text');
    assert.equal(removed.aiAssessments, 2);
});

test('if the AI database cannot be reached, nothing has been deleted yet', async (t) => {
    let deleted = 0;
    for (const Model of Object.values(OWNED_BY_USER)) t.mock.method(Model, 'deleteMany', async () => { deleted += 1; return { deletedCount: 0 }; });
    t.mock.method(mongoose.connection, 'getClient', () => { throw new Error('not authorised'); });

    await assert.rejects(purgeUserData(new mongoose.Types.ObjectId()), /not authorised/);
    assert.equal(deleted, 0);
});

test('an admin deletion that fails part way leaves the user there to retry', async (t) => {
    const id = new mongoose.Types.ObjectId();
    let userDeleted = false;
    t.mock.method(console, 'error', () => {});
    t.mock.method(User, 'findById', () => ({ select: async () => ({ _id: id }) }));
    t.mock.method(User, 'findByIdAndDelete', async () => { userDeleted = true; return { _id: id }; });
    t.mock.method(User, 'deleteOne', async () => { userDeleted = true; });
    t.mock.method(mongoose.connection, 'getClient', () => { throw new Error('not authorised'); });

    const res = { status(code) { this.code = code; return this; }, json() {} };
    await deleteUser({ params: { id: String(id) }, user: { _id: 'admin' } }, res);

    assert.equal(res.code, 500);
    assert.equal(userDeleted, false);
});
