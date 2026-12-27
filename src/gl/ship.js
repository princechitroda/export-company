import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BAY, BOX, SHIP } from './layout.js';
import { halfBeam } from './hull.js';
import { canvasTexture, createCanvas, createRandom, fitText } from './paint.js';

const HALF = SHIP.length / 2;
const COLORS = ['#8f3b2a', '#8f3b2a', '#1f4f7d', '#1f4f7d', '#2b6b66', '#b9c0c1', '#b9c0c1', '#37553f', '#b5602c', '#16304f', '#6d2430'];
const GOLD = '#dba23a';

/** Boxes given as [x, y, z, length, height, width], joined into one mesh. */
function boxes(list, material) {
  const mesh = new THREE.Mesh(mergeGeometries(list.map(([x, y, z, l, h, w]) => new THREE.BoxGeometry(l, h, w).translate(x, y + h / 2, z))), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function hullGeometry() {
  const along = 120;
  const up = [-1.5, 0, 0.7, 0.75, 3, 5.5, 8, SHIP.deck, SHIP.deck + 1.1];
  const position = [];
  const uv = [];
  const index = [];
  for (const side of [1, -1]) {
    const base = position.length / 3;
    for (let i = 0; i <= along; i++) {
      const t = i / along;
      for (const y of up) {
        // The stem rakes forward and the bulwark climbs towards the bow.
        const rise = y > SHIP.deck ? Math.max(0, t - 0.82) * 14 : 0;
        const x = -HALF + t * (SHIP.length - 3 + (Math.max(0, y) / 13) * 3);
        position.push(x, y + rise, side * halfBeam(Math.min(x, HALF - 3 + (Math.max(0, y) / 13) * 3), Math.max(0, y)));
        uv.push(t, y / 11);
      }
    }
    for (let i = 0; i < along; i++) {
      for (let j = 0; j < up.length - 1; j++) {
        const a = base + i * up.length + j;
        const b = a + up.length;
        if (side > 0) index.push(a, b, a + 1, b, b + 1, a + 1);
        else index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  hull.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  hull.setIndex(index);
  hull.computeVertexNormals();
  return hull;
}

function deckGeometry() {
  const shape = new THREE.Shape();
  const steps = 60;
  for (let i = 0; i <= steps; i++) shape.lineTo(-HALF + (i / steps) * SHIP.length, halfBeam(-HALF + (i / steps) * SHIP.length, SHIP.deck));
  for (let i = steps; i >= 0; i--) shape.lineTo(-HALF + (i / steps) * SHIP.length, -halfBeam(-HALF + (i / steps) * SHIP.length, SHIP.deck));
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, SHIP.deck, 0);
}

/** Painted steel for the hull: navy, a red boot, a thin gold line and the company's name in letters 5 m tall. */
function hullPaint(name) {
  const [canvas, ctx] = createCanvas(4096, 320);
  const paint = () => {
    ctx.fillStyle = '#12305a';
    ctx.fillRect(0, 0, 4096, 320);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 18, 4096, 5);
    ctx.fillStyle = '#7c2b20';
    ctx.fillRect(0, 300, 4096, 20);
    const random = createRandom(11);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(${random() > 0.5 ? '6,16,34' : '150,170,190'},${random(0.02, 0.07)})`;
      ctx.fillRect(random(0, 4096), random(20, 180), random(1, 5), random(20, 200));
    }
    ctx.fillStyle = '#eef3f5';
    fitText(ctx, name, { x: 2050, y: 172, width: 2100, size: 178, weight: 800 });
  };
  paint();
  // The far side reads backwards, but the story never goes there.
  const map = canvasTexture(canvas);
  return { map, repaint: () => (paint(), (map.needsUpdate = true)) };
}

/** Pressed steel for the stacked containers: ridges as a normal map and a framed edge as colour. */
function boxSkin() {
  const [shade, ctx] = createCanvas(512, 128);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fillRect(x + 9, 0, 5, 128);
  }
  const random = createRandom(5);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(60,34,20,${random(0.03, 0.14)})`;
    ctx.fillRect(random(0, 512), random(0, 90), random(1, 4), random(10, 60));
  }
  ctx.strokeStyle = 'rgba(0,0,0,.4)';
  ctx.lineWidth = 7;
  ctx.strokeRect(0, 0, 512, 128);
  const [ridges, r] = createCanvas(512, 4);
  for (let x = 0; x < 512; x++) {
    const p = (x % 16) / 16;
    const slope = p > 0.42 && p < 0.56 ? 0.75 : p > 0.86 ? -0.75 : 0;
    const len = Math.hypot(slope, 1);
    r.fillStyle = `rgb(${128 + (slope / len) * 127},128,${128 + 127 / len})`;
    r.fillRect(x, 0, 1, 4);
  }
  return { map: canvasTexture(shade), normalMap: canvasTexture(ridges, { color: false }) };
}

function cargo(random) {
  const spots = [];
  for (let bay = 0; bay < BAY.count; bay++) {
    const x = BAY.first + bay * BAY.pitch;
    const room = halfBeam(x + BAY.long / 2, SHIP.deck) - 0.6;
    const tiers = bay > 6 ? 3 : 4;
    for (let row = 0; row < BAY.rows; row++) {
      const z = (row - (BAY.rows - 1) / 2) * 2.52;
      if (Math.abs(z) + BOX.width / 2 > room + 1.2) continue;
      const slot = bay === 5 && row === BAY.rows - 1;
      const top = slot ? 4 : tiers - (random() < 0.3 ? 1 : 0) + (random() < 0.22 && bay < 6 ? 1 : 0);
      for (let tier = 0; tier < top; tier++) spots.push([x, SHIP.stackBase + (tier + 0.5) * (BOX.height + 0.02), z]);
    }
  }
  for (let row = 0; row < 8; row++) for (let tier = 0; tier < 2; tier++) spots.push([-69, SHIP.stackBase + (tier + 0.5) * (BOX.height + 0.02), (row - 3.5) * 2.52]);
  return spots;
}

/** The ship, bow towards +x. Ask `repaint` once the lettering's font has arrived. */
export function createShip({ name }) {
  const group = new THREE.Group();
  const random = createRandom(42);
  const paint = hullPaint(name);
  const steel = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...extra });
  const hull = new THREE.Mesh(hullGeometry(), steel('#fff', { map: paint.map, roughness: 0.42, side: THREE.DoubleSide }));
  hull.castShadow = hull.receiveShadow = true;
  const deck = new THREE.Mesh(deckGeometry(), steel('#6d3a2c', { roughness: 0.9 }));
  deck.receiveShadow = true;
  const transom = new THREE.Mesh(new THREE.PlaneGeometry(SHIP.beam * 0.82, SHIP.deck + 2.6).rotateY(-Math.PI / 2).translate(-HALF, SHIP.deck / 2 - 0.2, 0), steel('#12305a'));
  group.add(hull, deck, transom);

  // Cargo: one draw call for all of it.
  const spots = cargo(random);
  const skin = boxSkin();
  const stack = new THREE.InstancedMesh(new THREE.BoxGeometry(BAY.long, BOX.height, BOX.width), steel('#fff', { ...skin, roughness: 0.55 }), spots.length);
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  spots.forEach(([x, y, z], i) => {
    stack.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    color.set(COLORS[Math.floor(random() * COLORS.length)]).multiplyScalar(random(0.8, 1.12));
    stack.setColorAt(i, color);
  });
  stack.castShadow = stack.receiveShadow = true;
  group.add(stack);

  // Hatch covers and the lashing frames between bays.
  const frames = [];
  const dark = [];
  for (let bay = 0; bay <= BAY.count; bay++) {
    const x = BAY.first + bay * BAY.pitch;
    const wide = Math.min(22.8, halfBeam(x, SHIP.deck) * 2 - 1);
    if (bay < BAY.count) dark.push([x, SHIP.deck, 0, BAY.long, SHIP.stackBase - SHIP.deck, Math.min(22.4, halfBeam(x + 6, SHIP.deck) * 2 - 1.4)]);
    if (wide < 6) continue;
    const at = x - BAY.pitch / 2;
    for (let z = -wide / 2; z <= wide / 2 + 0.1; z += wide / 6) frames.push([at, SHIP.deck, z, 0.3, 7.6, 0.22]);
    for (const y of [2.4, 5, 7.5]) frames.push([at, SHIP.deck + y, 0, 0.55, 0.16, wide]);
  }
  group.add(boxes(dark, steel('#33424f', { roughness: 0.8 })), boxes(frames, steel('#6f7c86', { roughness: 0.7 })));

  // Accommodation block, bridge, funnel and masts.
  const white = [[-55, SHIP.deck, 0, 10, 19, 17], [-54, SHIP.deck + 19, 0, 8, 3.1, 19], [-53, SHIP.deck + 18.7, 0, 5, 0.3, 25], [-54, SHIP.deck + 22.1, 0, 5, 1.2, 9]];
  for (const z of [-12.2, 12.2]) white.push([-53, SHIP.deck + 19, z, 3, 1.2, 0.2]);
  for (let i = 1; i < 6; i++) white.push([-49.7, SHIP.deck + i * 3.1, 0, 1.5, 0.16, 17]);
  white.push([-54, SHIP.deck + 23, 0, 0.6, 9, 0.6], [-54, SHIP.deck + 28, 0, 0.4, 0.3, 6], [HALF - 8, SHIP.deck + 1, 0, 0.6, 13, 0.6], [HALF - 8, SHIP.deck + 9, 0, 0.3, 0.3, 4]);
  group.add(boxes(white, steel('#dfe5e6', { roughness: 0.5 })));
  const glass = [[-49.96, SHIP.deck + 20.2, 0, 0.1, 1.3, 18.6]];
  for (const z of [-9.52, 9.52]) glass.push([-54, SHIP.deck + 20.2, z, 7.6, 1.3, 0.1]);
  group.add(boxes(glass, steel('#0b1722', { roughness: 0.12, metalness: 0.6 })));
  const lamps = [];
  for (let floor = 0; floor < 6; floor++) {
    for (let i = 0; i < 9; i++) if (random() > 0.28) lamps.push([-49.98, SHIP.deck + 1.1 + floor * 3.1, (i - 4) * 1.75, 0.08, 0.75, 0.62]);
    for (let i = 0; i < 4; i++) if (random() > 0.4) for (const z of [-8.52, 8.52]) lamps.push([-58 + i * 2.1, SHIP.deck + 1.1 + floor * 3.1, z, 0.62, 0.75, 0.08]);
  }
  const lit = boxes(lamps, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc36b').multiplyScalar(1.5) }));
  lit.castShadow = false;
  const funnel = [[-63, SHIP.deck, 0, 6, 17, 8]];
  group.add(lit, boxes(funnel, steel('#12305a')), boxes([[-63, SHIP.deck + 12, 0, 6.1, 2.4, 8.1]], steel(GOLD)), boxes([[-63.6, SHIP.deck + 17, -1.4, 1, 2, 1], [-63.6, SHIP.deck + 17, 1.4, 1, 2, 1]], steel('#20262b')));
  const beacons = new THREE.Mesh(
    mergeGeometries([[-54, SHIP.deck + 32.2, 0], [HALF - 8, SHIP.deck + 14.2, 0]].map((p) => new THREE.SphereGeometry(0.3, 10, 8).translate(...p))),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1d0').multiplyScalar(5) }),
  );
  group.add(beacons);
  return { group, repaint: paint.repaint };
}
