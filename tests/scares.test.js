const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../game/js/data.js');
const Scares = require('../game/js/scares.js');

function seeded(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
function run(seed) {
  const sch = Scares.create(seeded(seed));
  const log = [];
  for (let t = 0; t <= 3600000; t += 1000) for (const k of Scares.due(sch, t)) log.push({ t, k });
  return log;
}
const TL = ['pipes', 'car', 'steps', 'door'];

test('timeline fires once each', () => {
  const log = run(1).filter(e => TL.includes(e.k));
  assert.equal(log.length, Data.TIMELINE.length);
  for (const ev of Data.TIMELINE) assert.ok(log.some(e => e.k === ev.kind && Math.abs(e.t - ev.atMs) <= 1000), ev.kind + ' at ' + ev.atMs);
});

test('timeline values', () => {
  assert.deepEqual(Data.TIMELINE.map(e => [e.atMs / 60000, e.kind]), [[5, 'pipes'], [12, 'car'], [20, 'pipes'], [28, 'car'], [40, 'steps'], [50, 'door']]);
});

test('random gaps', () => {
  for (const seed of [1, 2, 3, 42, 999]) {
    const rnd = run(seed).filter(e => !TL.includes(e.k));
    assert.ok(rnd.length >= 8, 'enough scares: ' + rnd.length);
    for (let i = 0; i < rnd.length; i++) {
      assert.ok(['thud', 'metal', 'birds', 'scratch', 'silence'].includes(rnd[i].k));
      assert.ok(rnd[i].t <= 3540000, 'none in the last minute');
      for (const ev of Data.TIMELINE) assert.ok(Math.abs(rnd[i].t - ev.atMs) >= 60000 - 1000, 'far from timeline');
      if (i) {
        const gap = rnd[i].t - rnd[i - 1].t;
        assert.ok(gap >= 90000 && gap <= 240000 + 121000, 'gap ' + gap);
        assert.notEqual(rnd[i].k, rnd[i - 1].k);
      }
    }
  }
});

test('due is idempotent for the same time', () => {
  const sch = Scares.create(seeded(5));
  Scares.due(sch, 300000);
  assert.deepEqual(Scares.due(sch, 300000), []);
});

test('skip catches up without firing', () => {
  const sch = Scares.create(seeded(7));
  Scares.due(sch, 600000);
  Scares.skip(sch, 2700000);
  assert.deepEqual(Scares.due(sch, 2700000), []);
  const later = [];
  for (let t = 2701000; t <= 3600000; t += 1000) later.push(...Scares.due(sch, t));
  assert.ok(later.includes('door'), 'future timeline still fires');
  assert.ok(!later.includes('steps'), 'missed timeline event stays skipped');
});
