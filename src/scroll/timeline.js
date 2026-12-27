import gsap from 'gsap';
import { ACTS, BLEND } from './acts.js';
import { SLOT } from '../gl/layout.js';

// Metres. x runs towards the bow, y up from the water, z towards the visitor. Each pose is a camera position and the
// point it looks at, once for wide frames and once for tall ones.
const HANG = { hx: 30, hy: 33, hz: 40, turn: 0.3 }; // where the container hangs once it is off the ship

export const CAMERA = {
  sea: {
    wide: [{ x: 134, y: 13, z: 104, tx: -1, ty: 25, tz: 14 }, { x: 126, y: 15, z: 106, tx: 1, ty: 25, tz: 14 }],
    tall: [{ x: 262, y: 17, z: 90, tx: 12, ty: 24, tz: -3 }, { x: 254, y: 19, z: 96, tx: 14, ty: 24, tz: -3 }],
  },
  lift: {
    wide: { x: 82, y: 30, z: 74, tx: 26, ty: 31, tz: 14 },
    tall: { x: 92, y: 30, z: 80, tx: 24, ty: 28, tz: 14 },
  },
  goods: {
    wide: [{ x: 31.6, y: 34.95, z: 50.6, tx: 28.5, ty: 34.2, tz: 40 }, { x: 30.6, y: 34.8, z: 50, tx: 28.5, ty: 34.2, tz: 40 }],
    tall: [{ x: 33.4, y: 35.3, z: 54.6, tx: 30.25, ty: 33, tz: 40 }, { x: 32.6, y: 35.1, z: 54.2, tx: 30.25, ty: 33, tz: 40 }],
  },
};

/**
 * The master timeline. Its duration is 1, so its time is story progress. It writes into `state`:
 * the two cameras, the hanging container (hx, hy, hz, turn), its doors, and `near`, which moves the light from the
 * whole ship (0) to the container alone (1).
 */
export function createTimeline() {
  const state = { ...SLOT, turn: Math.PI / 2, doors: 0, near: 0, wide: { ...CAMERA.sea.wide[0] }, tall: { ...CAMERA.sea.tall[0] } };
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  const [sea, goods] = ACTS;
  const leave = sea.to - BLEND;
  const middle = leave + BLEND * 0.45;
  for (const shape of ['wide', 'tall']) {
    tl.to(state[shape], { ...CAMERA.sea[shape][1], duration: leave }, 0);
    tl.to(state[shape], { ...CAMERA.lift[shape], duration: middle - leave, ease: 'sine.in' }, leave);
    tl.to(state[shape], { ...CAMERA.goods[shape][0], duration: goods.from - middle, ease: 'sine.out' }, middle);
    tl.to(state[shape], { ...CAMERA.goods[shape][1], duration: goods.to - goods.from }, goods.from);
  }
  // Straight up off the stack first, then out over the water, turning its doors to the visitor.
  tl.to(state, { hy: SLOT.hy + 9, duration: middle - leave, ease: 'sine.inOut' }, leave);
  tl.to(state, { ...HANG, duration: goods.from - middle, ease: 'sine.inOut' }, middle);
  tl.to(state, { near: 1, duration: BLEND * 0.4 }, middle);
  tl.to(state, { doors: 1, duration: 0.075, ease: 'sine.inOut' }, goods.from - 0.05);
  tl.set({}, {}, 1);
  return { state, seek: (p) => tl.time(p), kill: () => tl.kill() };
}
