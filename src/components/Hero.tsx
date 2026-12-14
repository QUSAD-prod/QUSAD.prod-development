import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useHeroJump, useSystemReducedMotion } from './useHeroJump';
import { animateRibbon } from './ribbon';
import sculpture from '@/assets/images/optical-loop.webp';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useLanguage, useT } from '../context/language';
import { siteData } from '../data/data';
import { telegramUrl } from '../utils/format';
import { IconArrowUp, IconArrowUpRight } from './icons';
import './Hero.scss';

export function Hero({ replaySlot }: { replaySlot: HTMLSpanElement | null }) {
  const systemReduced = useSystemReducedMotion();
  const reduced = useReducedMotion() || systemReduced;
  const canvas = useRef<HTMLCanvasElement>(null);
  const section = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const primary = useRef<HTMLAnchorElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const focusFromReplay = useRef(false);
  const ribbon = useRef<ReturnType<typeof animateRibbon>>(undefined);
  const { language } = useLanguage();
  const t = useT();
  const info = siteData.personalInfo;

  const restoreFocus = useCallback(() => {
    const focused = document.activeElement;
    if (focused === skip.current || (focusFromReplay.current && focused === title.current)) {
      primary.current?.focus({ preventScroll: true });
    }
    focusFromReplay.current = false;
  }, []);

  const mountRibbon = useCallback(() => {
    const surface = canvas.current;
    if (surface && !ribbon.current) {
      try { ribbon.current = animateRibbon(surface); }
      catch (error) { console.warn('Ribbon unavailable', error); }
    }
    return ribbon.current;
  }, []);

  const jump = useHeroJump(!reduced, section, mountRibbon, restoreFocus);
  const { phase, stop } = jump;
  const inFlight = phase !== 'idle';
  const skipJump = useCallback(() => {
    // The first tap may precede the renderer. Unlock before moving focus.
    section.current?.setAttribute('data-jump-graphics', 'off');
    stop();
    primary.current?.focus({ preventScroll: true });
  }, [stop]);

  useEffect(() => {
    if (reduced) return;
    const surface = canvas.current;
    if (!surface) return;
    const restore = () => mountRibbon();
    const dispose = () => {
      ribbon.current?.dispose();
      ribbon.current = undefined;
    };
    const lost = (event: Event) => {
      event.preventDefault();
      dispose();
      stop();
    };
    surface.addEventListener('webglcontextlost', lost);
    surface.addEventListener('webglcontextrestored', restore);
    return () => {
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', restore);
      dispose();
    };
  }, [mountRibbon, reduced, stop]);

  useEffect(() => {
    if (!reduced && !inFlight) mountRibbon();
  }, [inFlight, mountRibbon, reduced]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.removeAttribute('data-flight-pending');
    if (root.hasAttribute('data-opening-skipped')) {
      root.removeAttribute('data-opening-skipped');
      primary.current?.focus({ preventScroll: true });
    }
    if (!inFlight) return;
    if (focusFromReplay.current) {
      focusFromReplay.current = false;
      skip.current?.focus({ preventScroll: true });
    }
    const controlFlight = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          section.current?.dataset.jumpGraphics === 'off') return;
      if (event.key === 'Escape' && !event.shiftKey && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        skipJump();
      } else if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key) ||
                 (event.key === ' ' && event.target !== skip.current)) {
        event.preventDefault();
      }
    };
    window.addEventListener('keydown', controlFlight);
    return () => window.removeEventListener('keydown', controlFlight);
  }, [inFlight, skipJump]);

  const replay = () => {
    if (document.hidden || document.querySelector('dialog[open]')) return;
    stop();
    window.scrollTo({ top: 0, behavior: 'instant' });
    title.current?.focus({ preventScroll: true });
    focusFromReplay.current = jump.play();
  };

  return (
    <>
      <section id="top" className="hero" ref={section} data-depth-scene="hero"
        data-jump-phase={phase} data-in-transit={inFlight || undefined}>
        <div className="hero__world" aria-hidden="true">
          <img className="hero__art" src={sculpture} alt="" width={1536} height={1024} fetchPriority="high" />
          {!reduced && <canvas ref={canvas} className="hero__art hero__scene" width={1} height={1} />}
          <div className="hero__veil" onAnimationEnd={() => section.current?.removeAttribute('data-landed')} />
        </div>
        <div className="hero__depth" aria-hidden="true">
          <svg className="hero__plane hero__plane--left" viewBox="0 0 360 270" focusable="false"
            fill="none" stroke="currentColor">
            <path d="M-50 232 171 77h165M-20 247 184 102h117M11 262 195 131h65" />
            <path d="M166 78v-11m30 11v-7m30 7v-7m30 7v-11m30 11v-7" opacity=".58" />
            <circle cx="336" cy="77" r="3" fill="currentColor" />
          </svg>
          <svg className="hero__plane hero__plane--right" viewBox="0 0 520 520" focusable="false"
            fill="none" stroke="currentColor">
            <path d="M158 22c167-17 320 55 320 187 0 134-113 240-265 278M225 30c149 8 230 82 230 180 0 115-75 203-188 247" />
            <path d="M478 209h31m-34 25h19m-25 23h18m-24 23h11" opacity=".65" />
            <circle cx="158" cy="22" r="3" fill="currentColor" />
          </svg>
        </div>
        <div className="container hero__inner" onFocusCapture={event => {
          if (inFlight && event.target !== title.current) stop();
        }}>
          <div className="hero__identity">
            {info.avatar && (
              <img src={info.avatar === '/avatar.jpg' ? '/avatar-small.webp' : info.avatar} alt="" width={44} height={44} />
            )}
            <p>{info.fullName[language]}<small>{info.position[language]}</small></p>
          </div>
          <h1 className="hero__title" ref={title} tabIndex={-1}>
            <span className="hero__line"><span>{t('hero.line1')}</span></span>{' '}
            <span className="hero__line"><span>{t('hero.line2')}</span></span>{' '}
            <span className="hero__line"><span>{t('hero.line3')}</span></span>
          </h1>
          <div className="hero__foot">
            <p>{info.tagline[language]}</p>
            <div className="hero__actions">
              <a className="hero__cta" ref={primary} href="#projects">{t('hero.work')} <IconArrowUp /></a>
              <a className="hero__link" href={telegramUrl(info.telegram)} target="_blank" rel="noopener noreferrer">{t('hero.telegram')} <IconArrowUpRight /></a>
              {info.resumeUrl && <a className="hero__link" href={info.resumeUrl} download>{t('hero.resume')}</a>}
            </div>
          </div>
        </div>
        {inFlight && (
          <button type="button" className="hero__jump-skip" ref={skip} onClick={skipJump}
            aria-label={t('hero.jumpSkip')} aria-keyshortcuts="Escape">
            <span>{t('hero.jumpSkip')}</span>
            <kbd aria-hidden="true">Esc</kbd>
          </button>
        )}
      </section>
      {jump.available && replaySlot && createPortal(
        <button type="button" className="footer__replay" onClick={replay}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3"
            strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true">
            <path d="M4.6 7.4a6 6 0 1 1-.2 4.7M4.6 3.8v3.7h3.8" />
          </svg>
          {t('footer.replayJump')}
        </button>,
        replaySlot,
      )}
    </>
  );
}
