import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext } from 'node:vm';

const snow = stripTypeScriptTypes(readFileSync(new URL('../src/new-year/snow.ts', import.meta.url), 'utf8'));

test('snow preserves resolution, reuses both buffers and moves independently of paint', () => {
  const root = { dataset: { motion: 'full', theme: 'dark' } };
  const draws = [0, 0];
  const allocations = [0, 0];
  const layers = [0, 1].map(i => {
    const context = new Proxy({}, { get: () => () => {} });
    let width, height;
    return {
      parentElement: { style: {} },
      clientWidth: i ? 1812 : 1736, clientHeight: i ? 1656 : 1424,
      get width() { return width; }, set width(value) { allocations[i]++; width = value; },
      get height() { return height; }, set height(value) { allocations[i]++; height = value; },
      getContext() { draws[i]++; return context; },
    };
  });
  const [far, near] = layers;
  let resize, refresh, mutate, pointer, frame;
  let requests = 0;
  const env = {
    document: { documentElement: root, querySelector: q => q === '.winter-sky canvas' ? far : near },
    devicePixelRatio: 2, innerWidth: 1440, innerHeight: 900,
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    getComputedStyle: canvas => ({
      getPropertyValue: key => key === '--drift' ? (canvas === far ? 236 : 312) : (canvas === far ? 570 : 716),
    }),
    ResizeObserver: class { constructor(cb) { resize = cb; } observe() {} },
    MutationObserver: class { constructor(cb) { mutate = cb; } observe() {} },
    clearTimeout() {}, setTimeout(cb) { refresh = cb; return 1; },
    requestAnimationFrame(cb) { frame = cb; return ++requests; },
    addEventListener(name, cb) { if (name === 'pointermove') pointer = cb; },
  };
  env.window = env;
  runInNewContext(snow, env);
  resize();
  refresh();
  for (const canvas of layers) {
    const ratio = Math.sqrt(2300000 / (canvas.clientWidth * canvas.clientHeight));
    assert.equal(canvas.width, Math.round(canvas.clientWidth * ratio));
    assert.equal(canvas.height, Math.round(canvas.clientHeight * ratio));
  }
  for (let i = 0; i < 100; i++) {
    resize();
    refresh();
    pointer({ pointerType: 'mouse', clientX: 0, clientY: 0 });
    if (i === 0) frame();
  }
  assert.equal(requests, 1);
  assert.equal(far.parentElement.style.transform, 'translate3d(7px, 4px, 0)');
  assert.equal(near.parentElement.style.transform, 'translate3d(22px, 13px, 0)');
  assert.deepEqual(draws, [1, 1]);
  root.dataset.theme = 'light';
  mutate();
  assert.deepEqual(draws, [2, 2]);
  assert.deepEqual(allocations, [2, 2]);
  far.clientHeight += 40;
  resize();
  refresh();
  assert.deepEqual(draws, [3, 2]);
  root.dataset.motion = 'reduce';
  near.clientWidth += 20;
  mutate();
  pointer({ pointerType: 'mouse', clientX: 300, clientY: 100 });
  assert.equal(requests, 1);
  assert.deepEqual(draws, [3, 2]);
});
