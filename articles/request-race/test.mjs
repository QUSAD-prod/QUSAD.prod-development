// Node 22.18+ supports the TS import below without an extra dependency.
import assert from 'node:assert/strict';
import test from 'node:test';
import { initialRace, raceReducer, latency } from '../../src/utils/requestRace.ts';

const may = { id: 1, month: 'may' };
const june = { id: 2, month: 'june' };
const july = { id: 3, month: 'july' };
const push = (state, query) => raceReducer(state, { type: 'start', query });
const finish = (state, query) => raceReducer(state, { type: 'finish', query });
const started = push(push(initialRace, may), june);

test('May arrives last: only the unguarded view regresses', () => {
  assert.ok(latency.may > latency.june);
  const result = finish(finish(started, june), may);
  assert.equal(result.before.month, 'may');
  assert.equal(result.after.month, 'june');
  assert.equal(result.pending.length, 0);
});

test('In-order replies agree', () => {
  const result = finish(finish(started, may), june);
  assert.equal(result.before, result.after);
  assert.equal(result.after.month, 'june');
});

test('All six reply orders keep the last of three selections', () => {
  for (const choices of [[may, june, july], [may, july, june], [june, may, july],
    [june, july, may], [july, may, june], [july, june, may]]) {
    assert.equal(choices.reduce(finish, push(started, july)).after, july);
  }
});

test('A later request for the same month is a distinct selection', () => {
  const again = { id: 3, month: 'may' };
  const result = [again, june, may].reduce(finish, push(started, again));
  assert.equal(result.before.id, 1);
  assert.equal(result.after.id, 3);
});

test('A reset prevents old responses from mutating a new run', () => {
  const next = push(raceReducer(started, { type: 'reset' }), july);
  assert.equal(finish(next, may), next);
  assert.equal(finish(next, june), next);
});
