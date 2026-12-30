// The list behind the Projects District: what is in it now, and what the build refuses
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { MOST, checkProjects, readProjects } from '../../game/projects.mjs';
const game = path.join(import.meta.dirname, '../../game'),
  one = { name: 'A', short: 'b', about: 'c', website: 'https://example.org' },
  check = (...L) => checkProjects(L, path.join(game, 'logos'));

test('the list of the game is in order', () => {
  const L = readProjects(game);
  assert.ok(L.length > 0 && L.length <= MOST);
  for (const p of L) assert.ok(p.website || p.x || p.github);
});
test('only safe addresses', () => {
  for (const website of ['http://example.org', 'javascript:alert(1)', 'example.org', 'https://me:pw@example.org'])
    assert.throws(() => check({ ...one, website }), /project 1 \(A\): "website"/);
  assert.throws(() => check({ ...one, x: 'https://x.com.example.org/a' }), /has to be on x\.com/);
  assert.throws(() => check({ ...one, github: 'https://example.org' }), /has to be on github\.com/);
  assert.throws(() => check({ name: 'A', short: 'b', about: 'c' }), /at least one/);
});
test('what is missing, too long, twice or unknown', () => {
  assert.throws(() => check({ ...one, short: '' }), /"short" is missing/);
  assert.throws(() => check({ ...one, name: 'x'.repeat(29) }), /28 is the most/);
  assert.throws(() => check(one, { ...one, name: 'a' }), /project 2 \(a\): this name/);
  assert.throws(() => check({ ...one, price: '1' }), /"price" is not known/);
  assert.throws(() => check({ ...one, color: 'red' }), /"color"/);
  assert.throws(() => check({ ...one, logo: '../icons/card.jpg' }), /"logo"/);
  assert.throws(() => check({ ...one, logo: 'nothing.png' }), /does not exist/);
  assert.throws(() => check(...Array.from({ length: MOST + 1 }, (_, i) => ({ ...one, name: 'P' + i }))), /room for 12/);
});
