import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { ORIGIN } from '../data/markets.js';

const WIDTH = 1000;
const HEIGHT = 520;
// Coastlines only. No borders are drawn, so none can be drawn wrongly.
const atlas = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('world-atlas/land-110m.json')));
const projection = geoNaturalEarth1().rotate([-2, 0]).scale(232).translate([468, 372]).clipExtent([[0, 0], [WIDTH, HEIGHT]]);

const point = (at) => projection(at).map((n) => Math.round(n * 10) / 10);

/** A smooth line through points (Catmull-Rom, as Bézier curves). */
function curve(points) {
  let d = `M${points[0]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    const p = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += `C${p.map((n) => n.toFixed(1)).join(' ')} ${c}`;
  }
  return d;
}

/** The sea routes, drawn when the site is built. Labels are ordinary text so they stay readable on phones. */
export function drawMap(markets) {
  const land = geoPath(projection).digits(1)(feature(atlas, atlas.objects.land));
  const origin = point(ORIGIN.at);
  const routes = markets.map((m) => ({ ...m, points: [origin, ...m.path.map(point)] }));
  const label = (text, [x, y], extra = '') => `<span class="map__label${extra}" style="left:${(x / WIDTH) * 100}%;top:${(y / HEIGHT) * 100}%">${text}</span>`;
  return `<div class="map" id="map">
    <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Sea routes from ${ORIGIN.name} to ${markets.map((m) => m.port).join(', ')}">
      <path class="map__land" d="${land}"/>
      ${routes.map((r) => `<path class="map__route" pathLength="1" d="${curve(r.points)}"/>`).join('')}
      ${routes.map((r) => `<circle class="map__port" cx="${r.points.at(-1)[0]}" cy="${r.points.at(-1)[1]}" r="5"/>`).join('')}
      <circle class="map__origin" cx="${origin[0]}" cy="${origin[1]}" r="8"/>
    </svg>
    ${label(ORIGIN.name, origin, ' map__label--origin')}
    ${routes.map((r) => label(r.port, r.points.at(-1), r.points.at(-1)[0] < 200 ? ' map__label--below' : '')).join('')}
  </div>`;
}
