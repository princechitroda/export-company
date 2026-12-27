import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ACTS, actAt, copyPresence, storyProgress } from './acts.js';

gsap.registerPlugin(ScrollTrigger);

/** Joins Lenis, ScrollTrigger and the GSAP ticker into one clock and reports story progress. */
export function createScroll({ reducedMotion, onProgress, onAct, onTick }) {
  const lenis = reducedMotion ? null : new Lenis({ lerp: 0.1, anchors: true });
  const sections = ACTS.map((a) => document.getElementById(a.id));
  const copies = [];
  let tops = [];
  let releases = [];
  let act = null;

  const measure = () => {
    tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    // Each pane is one screen tall and pinned until its section has only that much left.
    releases = ACTS.map((a, i) => a.to - (innerHeight / Math.max(innerHeight, sections[i].offsetHeight)) * (a.to - a.from));
  };
  const update = () => {
    const progress = storyProgress(scrollY, tops, ScrollTrigger.maxScroll(window));
    const next = actAt(progress);
    if (next !== act) {
      act = next;
      onAct(act.id);
    }
    ACTS.forEach((a, i) => {
      const shown = copyPresence(progress, a, releases[i]);
      if (shown === copies[i]) return;
      copies[i] = shown;
      sections[i].style.setProperty('--show', shown.toFixed(3));
      sections[i].toggleAttribute('data-away', shown === 0);
    });
    onProgress(progress);
  };

  const trigger = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: update,
    onRefresh: () => {
      measure();
      update();
    },
  });
  measure();
  update();

  // The browser stops as soon as a focused control is in view, which can be before its act has appeared.
  const events = new AbortController();
  sections.forEach((section, i) => {
    section.addEventListener('focusin', () => {
      requestAnimationFrame(() => {
        if (copies[i] === 1 || !section.contains(document.activeElement)) return;
        if (lenis) lenis.scrollTo(tops[i], { immediate: true, force: true });
        else scrollTo(0, tops[i]);
      });
    }, { signal: events.signal });
  });

  const tick = (time, delta) => {
    lenis?.raf(time * 1000);
    onTick(time, Math.min(delta / 1000, 0.1));
  };
  lenis?.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // The page changes height as answers open.
  let pending;
  const resize = new ResizeObserver(() => {
    clearTimeout(pending);
    pending = setTimeout(() => ScrollTrigger.refresh(), 120);
  });
  resize.observe(document.body);

  return {
    dispose() {
      clearTimeout(pending);
      events.abort();
      resize.disconnect();
      gsap.ticker.remove(tick);
      trigger.kill();
      lenis?.destroy();
    },
  };
}
