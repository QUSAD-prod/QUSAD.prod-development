import { JUMP_DURATION, type JumpPhase } from './chaseCamera';
import type { Ribbon } from './ribbon';

export type { JumpPhase } from './chaseCamera';
export { jumpFrame, JUMP_DURATION } from './chaseCamera';

export function canAutoJump(options: {
  started: boolean; hash: string; scroll: number; hidden: boolean; navigation?: string;
}) {
  return !options.started && !options.hash && options.scroll <= 2 && !options.hidden
    && (!options.navigation || options.navigation === 'navigate' || options.navigation === 'reload');
}

interface JumpHooks {
  phase: (phase: JumpPhase) => void;
  finish: () => void;
}

export function playJump(renderer: Ribbon, home: HTMLElement, hooks: JumpHooks) {
  let frame=0, start: number | undefined, stopped=false;
  let seen: JumpPhase='boarding';
  home.removeAttribute('data-jump-graphics');
  home.removeAttribute('data-landed');
  try {
    if (!renderer.launch()) return null;
  } catch (error) {
    console.warn('Flight unavailable',error);
    try { renderer.land(); } catch { /* The context may already be gone. */ }
    return null;
  }
  function finish(completed = false) {
    if (stopped) return;
    stopped=true;
    cancelAnimationFrame(frame);
    // Clear the ship and sky synchronously, even if React commits idle later.
    home.dataset.jumpGraphics='off';
    home.toggleAttribute('data-landed', completed);
    try { renderer.land(); }
    catch (error) { console.warn('Could not resume ribbon', error); }
    finally { hooks.finish(); }
  }
  function tick(now:number) {
    if (stopped) return;
    start ??= now;
    const ms=now-start;
    if (document.hidden || !home.isConnected) return finish();
    if (ms >= JUMP_DURATION) return finish(true);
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
