// Scale the travel with the screen, keeping the reel usable on short and tall displays.
export function reelStep(viewportHeight: number) {
  return Math.round(Math.min(1160, Math.max(720, viewportHeight * 1.05)));
}

// Hold the card for 12% of a step on either side of its centre. Ease into
// constant travel speed so the middle of the transition stays controllable.
export function reelProgress(progress: number, steps: number) {
  const position = Math.min(1, Math.max(0, progress)) * steps;
  const nearest = Math.round(position);
  const delta = position - nearest;
  const hold = .12;
  const distance = Math.max(0, Math.abs(delta) - hold);
  const ramp = .09;
  const travel = distance < ramp ? distance ** 2 / (2 * ramp) : distance - ramp / 2;
  return (nearest + Math.sign(delta) * travel / (1 - 2 * hold - ramp)) / steps;
}

// CSS linear() distributes samples evenly. Keep native scroll timelines on
// the compositor and use the same curve as the JS fallback.
export function reelTiming(steps: number) {
  const count = steps * 75;
  const samples = Array.from({ length: count + 1 }, (_, i) =>
    Number(reelProgress(i / count, steps).toFixed(7)));
  return 'linear(' + samples.join(',') + ')';
}
