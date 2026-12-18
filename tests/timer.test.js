const test = require('node:test');
const assert = require('node:assert/strict');
const Timer = require('../game/js/timer.js');

const r = () => 0.5;

test('display normal', () => {
  assert.deepEqual(Timer.display(3599000, r), { text: '59:59', mode: 'normal' });
  assert.equal(Timer.display(300001, r).text, '05:00');
});

test('display glitch at 295000', () => {
  const d = Timer.display(295000, Math.random);
  assert.equal(d.mode, 'glitch');
  assert.equal(d.text.length, 5);
});

test('display hidden at 120000', () => {
  assert.deepEqual(Timer.display(120000, r), { text: '--:--', mode: 'hidden' });
  assert.equal(Timer.display(0, r).text, '--:--');
});

test('bpm 60 at 300000, 140 at 0, 0 at 301000', () => {
  assert.equal(Timer.bpm(300000), 60);
  assert.equal(Timer.bpm(0), 140);
  assert.equal(Timer.bpm(150000), 100);
  assert.equal(Timer.bpm(301000), 0);
});
