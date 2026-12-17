'use strict';
const assert = require('node:assert/strict');
const { createLog } = require('../js/debuglog.js');

const saved = new Map();
let time = 0, writes = 0;
const options = {
  clock: () => time,
  storage: () => ({
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => { writes++; saved.set(key, value); },
  }),
  header: { build: 'test-build', userAgent: 'test-agent', startedAt: '2026-12-17T00:00:00Z' },
};
const log = createLog(options);
const initialWrites = writes;
for (let i = 0; i < 5003; i++) log.add('keydown', { seq: i });
time = 1999;
log.flush();
assert.equal(writes, initialWrites);
time = 2000;
log.flush();
assert.equal(writes, initialWrites + 1);
time = 4000;
log.flush();
assert.equal(writes, initialWrites + 1, 'clean sessions are not rewritten');

const savedSession = log.exportData().current;
assert.equal(savedSession.entries.length, 5000);
assert.equal(savedSession.entries[0].seq, 3);
assert.equal(savedSession.entries.at(-1).seq, 5002);
assert.equal(savedSession.dropped, 3);
const next = createLog({ ...options, header: { ...options.header, build: 'next' } });
assert.deepEqual(next.exportData().previous, savedSession);
assert.deepEqual(next.entries(), []);

time = 4010;
next.add('keyup', { code: 'ArrowRight' });
next.flush(true);
assert.deepEqual(createLog(options).exportData().previous.entries,
                 [{ ms: 4010, type: 'keyup', code: 'ArrowRight' }]);
const memoryOnly = createLog({ ...options, storage() { throw Error('blocked'); } });
memoryOnly.add('blur');
memoryOnly.flush(true);
assert.deepEqual(memoryOnly.entries(), [{ ms: 4010, type: 'blur' }]);
console.log('Debug log ring capacity, throttling, reload, final flush and storage fallback passed');
