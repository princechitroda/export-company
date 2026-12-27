// A bare stage for still pictures. shoot.py opens it, sets a moment of the story and saves what it draws.
import '@fontsource-variable/archivo/standard.css';
import { createStage } from '../../src/gl/stage.js';
import { createTimeline } from '../../src/scroll/timeline.js';
import { displayName } from '../../src/data/company.js';

const timeline = createTimeline();
const stage = createStage(document.querySelector('#stage'), timeline.state, { reducedMotion: true, name: displayName() });
await document.fonts.load("800 expanded 80px 'Archivo Variable'");
stage.letter();
/** Draw one picture: `progress` in the story, the goods on show, and optionally a camera of its own. */
window.shoot = async (progress, goods, camera) => {
  timeline.seek(progress);
  if (camera) for (const shape of ['wide', 'tall']) Object.assign(timeline.state[shape], camera);
  stage.setGoods(goods);
  stage.render(0, 1);
  stage.render(0, 1);
  stage.render(0, 1);
};
await window.shoot(0, 'spices');
window.ready = true;
