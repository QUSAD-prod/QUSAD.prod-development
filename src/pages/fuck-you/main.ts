import '../../styles/fonts.css';
import '../../styles/theme.css';
import '../../styles/base.css';
import '../shared/page.css';
import './fuck-you.css';
import { erase, reducedMotion, sleep, type } from '../shared/typewriter';

const TEXT = 'Fuck you';
const HOLD_FULL = 1800;
const HOLD_EMPTY = 600;

const textEl = document.querySelector<HTMLElement>('.typed__text')!;
const caretEl = document.querySelector<HTMLElement>('.caret');

async function loop() {
  for (;;) {
    await type(textEl, TEXT, caretEl);
    await sleep(HOLD_FULL);
    await erase(textEl, caretEl);
    await sleep(HOLD_EMPTY);
  }
}

// При reduced motion текст остаётся целиком (он уже в разметке)
if (!reducedMotion) {
  textEl.textContent = '';
  void loop();
}
