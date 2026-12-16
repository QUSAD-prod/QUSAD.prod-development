import { JUMP_DURATION, type JumpPhase } from './chaseCamera';
import type { Ribbon } from './ribbon';

export type { JumpPhase } from './chaseCamera';
export { jumpFrame, JUMP_DURATION } from './chaseCamera';

export function canAutoJump(options: {
  started: boolean; hash: string; scroll: number; hidden: boolean; navigation?: string;
}) {
  return !options.started && !options.hash && options.scroll <= 2 && !options.hidden
    && (!options.navigation || options.navigation === 'navigate');
}

interface JumpHooks {
  phase: (phase: JumpPhase) => void;
  finish: () => void;
}

export function playJump(renderer: Ribbon, home: HTMLElement, hooks: JumpHooks) {
  let frame=0, previous: number | undefined, ms=0, stopped=false;
  let stallBudget=400;
  let seen: JumpPhase='boarding';
  home.removeAttribute('data-jump-graphics');
  home.removeAttribute('data-landed');
  home.removeAttribute('data-skip-fade');
  try {
    if (!renderer.launch()) return null;
  } catch (error) {
    console.warn('Flight unavailable',error);
    try { renderer.land(); } catch { /* The context may already be gone. */ }
    return null;
  }
  function finish(timestamp = 0) {
    if (stopped) return;
    stopped=true;
    cancelAnimationFrame(frame);
    // Clear the ship and sky synchronously, even if React commits idle later.
    home.dataset.jumpGraphics='off';
    home.toggleAttribute('data-landed', timestamp > 0 || home.hasAttribute('data-skip-fade'));
    try { renderer.land(timestamp); }
    catch (error) { console.warn('Could not resume ribbon', error); }
    finally { hooks.finish(); }
  }
  function tick(now:number) {
    if (stopped) return;
    // Absorb isolated stalls without extending the intro indefinitely on slow GPUs.
    if (previous !== undefined) {
      const elapsed = now - previous;
      const absorbed = Math.min(stallBudget, Math.max(0, elapsed - 64));
      stallBudget -= absorbed;
      ms += elapsed - absorbed;
    }
    previous = now;
    if (document.hidden || !home.isConnected) return finish();
    // Start compositing the UI while the camera is still easing out.
    if (ms >= JUMP_DURATION-520 && !home.hasAttribute('data-landed')) {
      home.setAttribute('data-landed','');
    }
    if (ms >= JUMP_DURATION) return finish(now);
    let phase;
    try { phase = renderer.draw(ms); }
    catch (error) {
      console.warn('Flight interrupted', error);
      return finish();
    }
    if (!phase) return finish();
    if (phase!==seen) { seen=phase; hooks.phase(phase); }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return { stop: () => finish() };
}
