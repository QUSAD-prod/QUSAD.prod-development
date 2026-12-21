// Paint two strips once. CSS moves each by exactly one repeat along the wind vector.
const far = document.querySelector<HTMLCanvasElement>('.winter-sky canvas');
const near = document.querySelector<HTMLCanvasElement>('.winter-front canvas');
const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)');

function paint(canvas: HTMLCanvasElement, foreground: boolean) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const density = Math.min(devicePixelRatio, 1.5, Math.sqrt(2300000 / (width * height)));
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(canvas.width / width, canvas.height / height);
  const style = getComputedStyle(canvas);
  const dx = parseFloat(style.getPropertyValue('--drift'));
  const dy = parseFloat(style.getPropertyValue('--fall'));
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
  const refresh = () => {
    if (!enabled()) return;
    paint(far, false);
    paint(near, true);
  };
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = window.setTimeout(refresh, 120);
  }).observe(near.parentElement!);
  new MutationObserver(refresh).observe(root, {attributes:true, attributeFilter:['data-theme','data-motion']});
  motion.addEventListener('change', refresh);
  let x = 0, y = 0;
  function shift() {
    frame = 0;
    far.style.translate = `${x * 7}px ${y * 4}px`;
    near.style.translate = `${x * 22}px ${y * 13}px`;
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !enabled()) return;
    x = 1 - 2 * event.clientX / innerWidth;
    y = 1 - 2 * event.clientY / innerHeight;
    if (!frame) frame = requestAnimationFrame(shift);
  }, {passive:true});
}

if (far && near) animate(far, near);
