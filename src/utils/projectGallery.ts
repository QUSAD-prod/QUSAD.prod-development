import { reducedMotion, subscribeMotion } from './motion';

const ru = document.documentElement.lang === 'ru';
const REST_MS = 4000;
const SLIDE_MS = 850;
const actions = {
  pause: [ru ? 'Остановить показ' : 'Pause slideshow', 'M8 5v14M16 5v14'],
  play: [ru ? 'Запустить показ' : 'Start slideshow', 'M6 4l13 8-13 8Z'],
  prev: [ru ? 'Предыдущий скриншот' : 'Previous screenshot', 'M20 12H4m7-7-7 7 7 7'],
  next: [ru ? 'Следующий скриншот' : 'Next screenshot', 'M4 12h16m-7-7 7 7-7 7'],
  open: [ru ? 'Увеличить скриншот' : 'Enlarge screenshot', 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6'],
  close: [ru ? 'Закрыть' : 'Close', 'M5 5l14 14M19 5 5 19'],
};

function control(action: keyof typeof actions, click: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  setIcon(button, action);
  button.onclick = click;
  return button;
}

function setIcon(button: HTMLButtonElement, action: keyof typeof actions) {
  const [label, path] = actions[action];
  button.setAttribute('aria-label', label);
  button.dataset.action = action;
  button.innerHTML = `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

function autoplay(gallery: HTMLElement, caption: HTMLElement, next: () => void) {
  let enabled = !reducedMotion();
  let visible = false;
  let timeout: number;
  const button = control('pause', () => {
    enabled = !enabled;
    sync();
  });

  function sync(advanced = false) {
    window.clearTimeout(timeout);
    button.hidden = reducedMotion();
    const playing = enabled && !button.hidden;
    const action = playing ? 'pause' : 'play';
    if (button.dataset.action !== action) setIcon(button, action);
    caption.setAttribute('aria-live', playing ? 'off' : 'polite');
    if (playing && visible && !document.hidden) {
      timeout = window.setTimeout(() => {
        next();
        sync(true);
      }, REST_MS + (advanced ? SLIDE_MS : 0));
    }
  }

  function stop(event: Event) {
    if (!enabled) return;
    const arrow = event instanceof KeyboardEvent && ['ArrowLeft', 'ArrowRight'].includes(event.key);
    if (!arrow && event.type !== 'wheel' && button.contains(event.target as Node)) return;
    enabled = false;
    sync();
  }

  for (const event of ['pointerdown', 'wheel', 'focusin', 'keydown', 'click']) {
    gallery.addEventListener(event, stop, { passive: true, capture: true });
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5;
    sync();
  }, { threshold: .5 });
  observer.observe(gallery);
  document.addEventListener('visibilitychange', () => sync());
  subscribeMotion(sync);
  sync();
  return button;
}

export function setupGallery(gallery: HTMLElement) {
  const track = gallery.querySelector<HTMLElement>('.case-track')!;
  const slides = [...track.querySelectorAll('figure')];
  const dialog = gallery.closest('dialog');
  const bar = document.createElement('div');
  bar.className = 'case-controls';
  const caption = document.createElement('span');
  caption.setAttribute('aria-live', 'polite');
  caption.setAttribute('aria-atomic', 'true');
  bar.append(caption);
  let current = -1;
  let target = 0;
  let timer: number;
  let motion: Animation[] = [];

  function settle() {
    motion.forEach(animation => animation.cancel());
    motion = [];
  }

  function update(index: number) {
    if (current === index) return;
    current = index;
    const prefix = slides.length > 1 ? `${index + 1} / ${slides.length} · ` : '';
    caption.textContent = prefix + slides[index].querySelector('figcaption')!.textContent;
  }
  // Measure the actual pitch including the gutter and fractional CSS pixels.
  function pitch() {
    return slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
  }

  function show(index: number, instant = false, auto = false) {
    if (slides.length < 2) return;
    settle();
    const previous = current;
    const direction = Math.sign(index - target);
    target = (index + slides.length) % slides.length;
    const step = pitch();
    const from = track.scrollLeft;
    // Snap the native swipe surface immediately. Only move the two images,
    // so the last-to-first transition never races back through the other slides.
    track.scrollTo({ left: target * step, behavior: 'instant' });
    update(target);
    if (instant || reducedMotion() || previous === target || !direction) return;

    const offset = track.scrollLeft - from;
    const distance = direction * step;
    const timing = { duration: auto ? SLIDE_MS : 480, easing: 'cubic-bezier(.42, 0, .22, 1)' };
    const translate = (x: number) => ({ transform: `translate3d(${x}px,0,0)` });
    const outgoing = slides[previous].querySelector('img')!;
    const incoming = slides[target].querySelector('img')!;
    motion = [
      outgoing.animate([translate(offset), translate(offset - distance)], timing),
      incoming.animate([translate(distance), translate(0)], timing),
    ];
  }

  if (slides.length > 1) {
    const move = (step: number) => show(target + step);
    track.addEventListener('wheel', settle, { passive: true });
    track.addEventListener('pointerdown', settle, { passive: true });
    if (!dialog && 'IntersectionObserver' in window) {
      bar.append(autoplay(gallery, caption, () => show(target + 1, false, true)));
    }
    bar.append(control('prev', () => move(-1)), control('next', () => move(1)));
    gallery.onkeydown = event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    };
    track.onscroll = () => {
      const step = pitch();
      if (!step) return;
      const index = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / step)));
      update(index);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { target = current; }, 120);
    };
  }

  function expand() {
    const viewer = document.createElement('dialog');
    viewer.className = 'case-viewer';
    viewer.setAttribute('aria-label', gallery.getAttribute('aria-label')!);
    const enlarged = gallery.cloneNode(false) as HTMLElement;
    enlarged.append(track.cloneNode(true));
    viewer.append(enlarged);
    document.body.append(viewer);
    viewer.showModal();
    const carousel = setupGallery(enlarged);
    carousel.show(current, true);
    enlarged.querySelector<HTMLButtonElement>('[data-action="close"]')!.focus({ preventScroll: true });
    viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
    viewer.onclose = () => {
      show(carousel.index(), true);
      viewer.remove();
      toggle.focus({ preventScroll: true });
    };
  }

  const toggle = dialog ? control('close', () => dialog.close()) : control('open', expand);
  track.onclick = event => {
    if (event.target instanceof HTMLImageElement) toggle.click();
  };
  bar.append(toggle);
  gallery.append(bar);
  update(0);
  return { show, index: () => current };
}
