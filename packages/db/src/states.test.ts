import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STATES, canMove, customerStep, isFinal } from './states';

test('the happy path is allowed, in order', () => {
  const path = ['queued', 'capturing', 'drafting_cards', 'awaiting_choice', 'scripting', 'critiquing', 'rendering', 'done'] as const;
  for (let i = 0; i < path.length - 1; i++) assert.equal(canMove(path[i], path[i + 1]), true, `${path[i]} -> ${path[i + 1]}`);
});

test('skips and moves out of a final state are not allowed', () => {
  assert.equal(canMove('queued', 'rendering'), false);
  assert.equal(canMove('capturing', 'scripting'), false);
  assert.equal(canMove('drafting_cards', 'scripting'), false); // the customer must choose first
  assert.equal(canMove('done', 'rendering'), false);
  assert.equal(canMove('expired', 'scripting'), false);
  assert.equal(canMove('awaiting_choice', 'expired'), true);
  assert.equal(canMove('error', 'queued'), true); // a retry by the user or by an admin
});

test('every working state can fail', () => {
  for (const s of STATES) if (!isFinal(s)) assert.equal(canMove(s, 'error'), true, s);
});

test('customer steps', () => {
  assert.equal(customerStep('awaiting_choice').step, 'idea');
  assert.equal(customerStep('critiquing').step, 'script');
  assert.ok(customerStep('capturing').index < customerStep('rendering').index);
});
