import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanCohostName, isCohostToken } from './cohosts';

test('a cohost link is hex of a sensible length, and nothing else is looked up', () => {
  assert.equal(isCohostToken('0123456789abcdef0123456789abcdef'), true);
  assert.equal(isCohostToken('short'), false);
  assert.equal(isCohostToken(''), false);
  assert.equal(isCohostToken('0123456789ABCDEF0123456789ABCDEF'), false);
  assert.equal(isCohostToken("0123456789abcdef' or 1=1"), false);
});

test('a cohost name is trimmed, single-spaced and capped', () => {
  assert.equal(cleanCohostName('  Sam   Lee '), 'Sam Lee');
  assert.equal(cleanCohostName('   '), '');
  assert.equal(cleanCohostName('x'.repeat(200)).length, 60);
});
