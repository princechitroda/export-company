// Story progress runs 0..1. Each act owns a fixed slice of it, whatever its height in the page, so a longer page never
// shifts the scenes before it. The last act is the page itself, which slides up over the final scene.
export const ACTS = [
  { id: 'sea', from: 0, to: 0.36 },
  { id: 'goods', from: 0.36, to: 0.62 },
  { id: 'company', from: 0.62, to: 1 },
];

// The last stretch of a scene, spent travelling to the next, so a new one arrives already composed.
export const BLEND = 0.27;

/** Map a scroll position to story progress. `tops` holds each act's page offset, `end` the last scroll position. */
export function storyProgress(scroll, tops, end) {
  for (let i = ACTS.length - 1; i >= 0; i--) {
    if (scroll >= tops[i] || i === 0) {
      const bottom = i === ACTS.length - 1 ? end : tops[i + 1];
      const local = Math.min(1, Math.max(0, (scroll - tops[i]) / Math.max(1, bottom - tops[i])));
      return ACTS[i].from + local * (ACTS[i].to - ACTS[i].from);
    }
  }
}

export const actAt = (progress) => ACTS.find((a) => progress < a.to) ?? ACTS[ACTS.length - 1];

const ARRIVE = 0.03;
const LEAVE = 0.05;

/**
 * How much of an act's copy shows, 0 to 1. It is gone before the scene moves on, so words never cross moving cargo.
 * `release` is the progress at which its pinned pane lets go and starts to slide under the header.
 */
export function copyPresence(progress, act, release = act.to) {
  if (act.to === 1) return 1;
  const leave = act.from === 0 ? act.to - BLEND : release;
  return clamp(Math.min((leave + LEAVE - progress) / LEAVE, act.from === 0 ? 1 : (progress - act.from + ARRIVE) / ARRIVE));
}
const clamp = (n) => Math.min(1, Math.max(0, n));
