import test from 'node:test';
import assert from 'node:assert/strict';
import { validationResult } from 'express-validator';

import { submitQuizValidation } from '../middlewares/validationMiddleware.js';
import { markAnswers } from '../utils/markAnswers.js';

/**
 * The page sends null for a question left blank. The validator refused null,
 * so a quiz with any gap in it could not be handed in at all — including the
 * automatic submit when the clock ran out.
 */
const validate = async (answers) => {
    const req = { body: { sessionId: '64b000000000000000000001', answers } };
    for (const chain of submitQuizValidation.slice(0, -1)) await chain.run(req);
    return { ok: validationResult(req).isEmpty(), body: req.body };
};

const question = (correctAnswer) => ({
    question: 'q', correctAnswer, explanation: 'e', tags: [],
    options: ['a', 'b', 'c', 'd'].map((text) => ({ text })),
});

test('blank answers are accepted', async () => {
    assert.equal((await validate([0, null, 3])).ok, true);
    assert.equal((await validate([null, null])).ok, true, 'running out of time having answered nothing');
});

test('choices that do not exist are still refused', async () => {
    for (const bad of [4, -1, 'x', {}, 1.5]) {
        assert.equal((await validate([bad])).ok, false, `accepted ${JSON.stringify(bad)}`);
    }
});

test('a choice sent as text is marked as the number it is', async () => {
    const { body } = await validate(['2']);
    assert.equal(markAnswers([question(2)], body.answers, 'beginner').correctAnswers, 1);
});

test('a blank is wrong, reads as not answered, and stores no choice', () => {
    const { correctAnswers, detailedResults } = markAnswers([question(0), question(1)], [0, null], 'beginner');
    assert.equal(correctAnswers, 1);
    assert.equal(detailedResults[1].isCorrect, false);
    assert.equal(detailedResults[1].userAnswer, 'Not answered');
    assert.equal(detailedResults[1].selectedOptionIndex, undefined);
});

test('answers missing off the end count as blank', () => {
    const { detailedResults } = markAnswers([question(0), question(1)], [0], 'beginner');
    assert.equal(detailedResults[1].userAnswer, 'Not answered');
});
