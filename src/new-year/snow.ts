// Paint two strips once. CSS moves each by exactly one repeat along the wind vector.
const far = document.querySelector<HTMLCanvasElement>('.winter-sky canvas');
const near = document.querySelector<HTMLCanvasElement>('.winter-front canvas');
const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');

function measure(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  return {
    width: canvas.clientWidth, height: canvas.clientHeight,
    dx: parseFloat(style.getPropertyValue('--drift')),
    dy: parseFloat(style.getPropertyValue('--fall')),
  };
}

function paint(canvas: HTMLCanvasElement, foreground: boolean, size: ReturnType<typeof measure>) {
  const { width, height, dx, dy } = size;
  const density = Math.min(devicePixelRatio, 1.5, Math.sqrt(2300000 / (width * height)));
  const w = Math.round(width * density), h = Math.round(height * density);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const light = root.dataset.theme === 'light';
  ctx.strokeStyle = ctx.fillStyle = light ? '#5975ab' : '#e1eeff';
  ctx.lineCap = 'round';
  let seed = foreground ? 923 : 5371;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Shear the pattern with the wind so there is no seam when the loop wraps.
  const wind = dx / dy;
  for (let x = -height * wind - 60; x < width + 60; x += 74 + random() * 85) {
    const center = random() * dy;
    const count = foreground ? 5 + random() * 5 : 32 + random() * 48;
    for (let i = 0; i < count; i++) {
      const y = random() < .55 ? random() * dy : center + (random() - random()) * 120;
      const column = x + random() * 170;
      const size = foreground ? 1.3 + random() ** 3 * 3.8 : .55 + random() ** 2 * 1.75;
      const angle = .18 + random() * .9;
      const crystal = size > 2 && random() < .42;
      const length = size * random() ** 3 * (foreground ? .45 : 1.65);
      ctx.globalAlpha = (light ? .8 : 1) * (foreground ? .13 + random() * .23 : .12 + random() * .48);
      for (let row = y - Math.ceil((y + 10) / dy) * dy; row < height + 10; row += dy) {
        const px = column + row * wind;
        if (px < -10 || px > width + 10) continue;
        ctx.beginPath();
        if (crystal) {
          ctx.lineWidth = 1;
          for (let arm = 0; arm < 3; arm++) {
            const a = angle + arm * Math.PI / 3;
            const u = size * 1.2 * Math.cos(a), v = size * 1.2 * Math.sin(a);
            ctx.moveTo(px-u,row-v);
            ctx.lineTo(px+u,row+v);
          }
        } else if (length < .55) {
          ctx.ellipse(px, row, size * .72, size * .54, angle, 0, Math.PI * 2);
          ctx.fill();
          continue;
        } else {
          ctx.lineWidth = size;
          ctx.moveTo(px,row);
          ctx.lineTo(px+length*angle,row+length);
        }
        ctx.stroke();
      }
    }
  }
}

function animate(far: HTMLCanvasElement, near: HTMLCanvasElement) {
  let timer = 0;
  let frame = 0;
  const enabled = () => motion.matches && root.dataset.motion !== 'reduce';
  const layers = [far, near];
  const previous = new Map<HTMLCanvasElement, string>();
  const refresh = () => {
    if (!enabled()) return;
    // Finish both layout reads before touching either drawing buffer.
    const sizes = layers.map(measure);
    layers.forEach((canvas, index) => {
      const size = sizes[index];
      const { width, height, dx, dy } = size;
      if (!width || !height || !Number.isFinite(dx) || !(dy > 0)) return;
      const key = [width, height, dx, dy, devicePixelRatio, root.dataset.theme].join('/');
      if (previous.get(canvas) === key) return;
      paint(canvas, canvas === near, size);
      previous.set(canvas, key);
    });
  };
  const scheduleRefresh = () => {
    clearTimeout(timer);
    timer = window.setTimeout(refresh, 120);
  };
  // Moving between screens can change the pixel ratio without resizing the canvas.
  let ratio = devicePixelRatio;
  window.addEventListener('resize', () => {
    if (ratio === devicePixelRatio) return;
    ratio = devicePixelRatio;
    scheduleRefresh();
  }, {passive:true});
  const resize = new ResizeObserver(scheduleRefresh);
  resize.observe(near);
  resize.observe(far);
  new MutationObserver(refresh).observe(root, {attributes:true, attributeFilter:['data-theme','data-motion']});
  motion.addEventListener('change', refresh);
  const farWind = far.parentElement!, nearWind = near.parentElement!;
  let x = 0, y = 0;
  function shift() {
    frame = 0;
    if (!enabled() || document.hidden) return;
    farWind.style.transform = `translate3d(${x * 7}px, ${y * 4}px, 0)`;
    nearWind.style.transform = `translate3d(${x * 22}px, ${y * 13}px, 0)`;
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !enabled() || document.hidden) return;
    const nextX = 1 - 2 * event.clientX / innerWidth;
    const nextY = 1 - 2 * event.clientY / innerHeight;
    // Ignore synthetic pointer updates during scrolling and subpixel jitter.
    if (Math.abs(nextX - x) * 22 < .5 && Math.abs(nextY - y) * 13 < .5) return;
    x = nextX;
    y = nextY;
    if (!frame) frame = requestAnimationFrame(shift);
  }, {passive:true});
}

if (far && near) animate(far, near);
