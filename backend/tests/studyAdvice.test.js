import test from 'node:test';
import assert from 'node:assert/strict';
import { missedQuestions, toStudyAdvice } from '../utils/studyAdvice.js';

test('only the questions answered wrongly are sent', () => {
  const results = [
    { question: 'Right one', isCorrect: true },
    { question: 'Wrong one', isCorrect: false },
    { isCorrect: false },
  ];
  assert.deepEqual(missedQuestions(results), ['Wrong one']);
});

test('a long quiz sends a bounded amount of text', () => {
  const results = Array.from({ length: 30 }, () => ({ question: 'x'.repeat(900), isCorrect: false }));
  const sent = missedQuestions(results);
  assert.equal(sent.length, 8);
  assert.ok(sent.every((question) => question.length <= 300));
});

test('advice is kept as a few plain sentences', () => {
  const advice = toStudyAdvice({ recommendations: [' Build a form. ', '', 42, 'Read the docs.', 'Read the docs.', 'c', 'd', 'e'] });
  assert.deepEqual(advice, ['Build a form.', 'Read the docs.', 'c', 'd']);
});

test('no analysis means no advice', () => {
  assert.deepEqual(toStudyAdvice(null), []);
  assert.deepEqual(toStudyAdvice({}), []);
});
