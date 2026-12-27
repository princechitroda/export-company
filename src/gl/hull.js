import { SHIP } from './layout.js';

const HALF = SHIP.length / 2;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Half the ship's width at `x` along her length and `y` above the water: a flared bow and a squarer stern. */
export function halfBeam(x, y) {
  const flare = Math.min(1, Math.max(0, y / 13));
  const start = 34 + flare * 14; // the bow is fuller higher up
  const t = Math.min(1, Math.max(0, (x - start) / (HALF - 3 + flare * 3 - start)));
  const bow = Math.sqrt(Math.max(0, 1 - t ** (1.9 + flare * 0.5)));
  const stern = 0.82 + 0.18 * smooth(-HALF, -HALF + 24, x);
  return (SHIP.beam / 2) * bow * stern;
}

/** The same shape at the waterline, for the sea's shader. */
export const HULL_GLSL = /* glsl */ `
#define SHIP_HALF ${HALF.toFixed(1)}
float halfBeam(float x, float y) {
  float t = clamp((x - 34.0) / (SHIP_HALF - 37.0), 0.0, 1.0);
  return ${(SHIP.beam / 2).toFixed(1)} * sqrt(max(0.0, 1.0 - pow(t, 1.9))) * (0.82 + 0.18 * smoothstep(-SHIP_HALF, -SHIP_HALF + 24.0, x));
}
`;
