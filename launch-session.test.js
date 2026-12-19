import test from 'node:test';
import assert from 'node:assert/strict';
import { hasLaunched, markLaunched } from './src/launch-session.js';

test('launch is recorded only when marked complete', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(hasLaunched(storage), false);
  markLaunched(storage);
  assert.equal(values.get('podsync_launched'), 'true');
  assert.equal(hasLaunched(storage), true);
});
test('unavailable session storage does not prevent launch', () => {
  const storage = { getItem() { throw Error(); }, setItem() { throw Error(); } };
  assert.equal(hasLaunched(storage), false);
  assert.doesNotThrow(() => markLaunched(storage));
});
