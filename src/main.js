import '@fontsource-variable/archivo/standard.css';
import 'lenis/dist/lenis.css';
import './styles/tokens.css';
import './styles/site.css';
import { displayName } from './data/company.js';
import { products } from './data/products.js';
import { createForm } from './ui/form.js';
import { createPicker } from './ui/picker.js';
import { createTimeline } from './scroll/timeline.js';
import { createScroll } from './scroll/controller.js';

const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stills = import.meta.glob('./assets/products/*.webp', { eager: true, query: '?url', import: 'default' });
const timeline = createTimeline();
const sheet = $('#company');
let stage = null;
let chosen = products[0].id;

createForm();

/** Without WebGL a picture of the open container takes the place of the scene. */
function showStill() {
  const still = $('#still');
  still.src = stills[`./assets/products/${chosen}.webp`];
  still.hidden = false;
}

createPicker({
  onGoods(id) {
    chosen = id;
    stage?.setGoods(id);
    if (root.hasAttribute('data-flat')) showStill();
  },
});

const scroll = createScroll({
  reducedMotion,
  onProgress(p) {
    timeline.seek(p);
    root.toggleAttribute('data-sheet', sheet.getBoundingClientRect().top < $('#head').offsetHeight / 2);
  },
  onAct: (id) => (root.dataset.act = id),
  onTick(time, dt) {
    // Once the page covers the scene there is nothing to draw.
    if (stage && sheet.getBoundingClientRect().top > 0) stage.render(time, dt);
  },
});

const seen = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  seen.disconnect();
  entry.target.setAttribute('data-drawn', '');
}, { threshold: 0.35 });
seen.observe($('#map'));

/** Bring in the 3D scene over the still picture that is already on screen. */
async function open() {
  let made = null;
  try {
    const { createStage } = await import('./gl/stage.js');
    made = createStage($('#stage'), timeline.state, { reducedMotion, name: displayName() });
    made.setGoods(chosen);
    const lettering = document.fonts.load("800 expanded 80px 'Archivo Variable'").then(() => made.letter());
    await Promise.race([lettering, new Promise((late) => setTimeout(late, 1500))]);
    await made.prepare();
    stage = made;
    stage.setGoods(chosen); // it may have been changed meanwhile
    root.setAttribute('data-live', '');
    setTimeout(() => stage?.anticipate(products.map((p) => p.id)), 1200);
  } catch (error) {
    console.warn('3D scene unavailable', error);
    made?.dispose();
    root.setAttribute('data-flat', '');
    showStill();
  }
}
open();

import.meta.hot?.dispose(() => {
  seen.disconnect();
  scroll.dispose();
  timeline.kill();
  stage?.dispose();
});
