import test from 'node:test';
import assert from 'node:assert/strict';
import { reelProgress, reelStep, reelTiming } from '../src/utils/reelMotion.ts';

test('featured work holds each slide and remains continuous in both directions', () => {
  for (const steps of [1, 4, 7]) {
    const samples = reelTiming(steps).slice(7, -1).split(',').map(Number);
    for (let i = 0; i <= steps; i++) {
      for (const offset of [-.119, 0, .119]) {
        assert.equal(reelProgress((i + offset) / steps, steps), i / steps);
      }
    }
    for (let i = 0; i < 1000; i++) {
      const t = i / 1000;
      const progress = reelProgress(t, steps);
      const change = reelProgress(t + .001, steps) - progress;
      assert.ok(change >= 0 && change < .0015);
      assert.ok(Math.abs(progress + reelProgress(1 - t, steps) - 1) < 1e-8);
      const x = t * (samples.length - 1);
      const k = Math.floor(x);
      assert.ok(Math.abs(samples[k] + (x-k)*(samples[k+1]-samples[k]) - progress) < .0007);
    }
  }
});

test('desktop reel reserves enough scroll for each stop', () => {
  for (const height of [640, 768, 900, 1080, 1440]) {
    const step = reelStep(height);
    assert.ok(step >= 720 && step <= 1160);
    for (const delta of [-85, 0, 85]) {
      assert.equal(reelProgress((step + delta) / (4 * step), 4), .25);
    }
  }
});
