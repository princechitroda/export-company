import * as THREE from 'three';
import { canvasTexture, createCanvas, createRandom, fitText } from './paint.js';

// What stands inside the container. Each set fills x -1.1..1.1 from the floor up, and z from the doors (0) back to -5.
const matte = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...extra });

function mesh(geometry, material, parent, [x, y, z] = [0, 0, 0], turn = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.y = turn;
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Woven cloth: jute when coarse, polypropylene or cotton when fine. */
function weave(base, light, dark, { cells = 64, repeat = [2, 2], rough = 0.5 } = {}) {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  const random = createRandom(31);
  const s = size / cells;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.globalAlpha = random(0.25, 0.25 + rough);
      ctx.fillStyle = (x + y) % 2 ? light : dark;
      ctx.fillRect(x * s, y * s, s * 0.92, s * 0.92);
    }
  }
  ctx.globalAlpha = 1;
  return canvasTexture(canvas, { repeat });
}

/** A filled bag lying flat: a box with its corners drawn in and its top settled. */
function bagGeometry(length, height, depth, seed = 1) {
  const g = new THREE.BoxGeometry(length, height, depth, 18, 6, 12);
  const p = g.attributes.position;
  const random = createRandom(seed * 7919);
  const a = random(0, 6);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (length / 2);
    const v = p.getY(i) / (height / 2);
    const w = p.getZ(i) / (depth / 2);
    const swell = Math.max(0, (1 - Math.abs(u) ** 7) * (1 - Math.abs(w) ** 5)) ** 0.4;
    const lump = 1 + 0.05 * Math.sin(u * 4 + a) * Math.cos(w * 5 + a * 2);
    p.setXYZ(i, (u * (1 - 0.06 * w * w) * length) / 2, (v * (0.22 + 0.78 * swell) * lump * height) / 2, (w * (1 - 0.07 * u * u) * depth) / 2);
  }
  g.computeVertexNormals();
  return g;
}

/** Bags stacked like bricks. `layers` high, each bag the same shape turned end for end. */
function stackBags(parent, { material, layers, z, columns = 3, seed = 1, height = 0.2, depth = 0.5 }) {
  const width = 2.2 / columns;
  const shape = bagGeometry(width * 1.03, height * 1.16, depth, seed);
  const random = createRandom(seed + 77);
  const bags = new THREE.InstancedMesh(shape, material, layers * columns);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let l = 0, i = 0; l < layers; l++) {
    for (let c = 0; c < columns; c++, i++) {
      dummy.position.set((c - (columns - 1) / 2) * width + random(-0.015, 0.015), (l + 0.5) * height, z + random(-0.035, 0.035));
      dummy.rotation.set(random(-0.02, 0.02), random(-0.05, 0.05) + (random() > 0.5 ? Math.PI : 0), random(-0.02, 0.02));
      dummy.updateMatrix();
      bags.setMatrixAt(i, dummy.matrix);
      bags.setColorAt(i, tint.setScalar(random(0.84, 1.04)));
    }
  }
  bags.castShadow = bags.receiveShadow = true;
  parent.add(bags);
}

const RIM = 0.3;

/** An open sack, its mouth rolled down, heaped with `fill`. Returns the group; the heap's top is at about 0.8 m. */
function openSack(parent, cloth, position, { fill, grain, scale = 1, seed = 1, turn = 0 }) {
  const sack = new THREE.Group();
  sack.position.set(...position);
  sack.rotation.y = turn;
  sack.scale.setScalar(scale);
  parent.add(sack);
  const profile = [[0.001, 0], [0.27, 0], [0.335, 0.04], [0.352, 0.13], [0.348, 0.3], [0.335, 0.44], [0.33, 0.5], [0.352, 0.515], [0.366, 0.55], [0.362, 0.61], [0.345, 0.655], [0.32, 0.665], [0.3, 0.64], [0.295, 0.57]];
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.LatheGeometry(curve.getPoints(44), 40);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const angle = Math.atan2(z, x);
    // Cloth hangs in folds under the roll and sags unevenly where the weight sits.
    const under = Math.exp(-(((y - 0.46) / 0.13) ** 2));
    const crease = 1 + 0.035 * Math.sin(angle * 3 + seed * 2 + y * 5) + under * (0.03 * Math.sin(angle * 17 + seed) + 0.022 * Math.sin(angle * 9 + seed * 3)) + 0.012 * Math.sin(angle * 7 + y * 21);
    p.setXYZ(i, x * crease, y + (y > 0.5 ? 0.016 * Math.sin(angle * 2 + seed) + 0.007 * Math.sin(angle * 7 + seed) : 0), z * crease * 0.95);
  }
  body.computeVertexNormals();
  mesh(body, cloth, sack);

  const heap = (r, a) => 0.6 + 0.23 * Math.max(0, 1 - (r / RIM) ** 1.7) + 0.012 * Math.sin(a * 3 + seed) * (r / RIM);
  const rings = new THREE.RingGeometry(0.0001, RIM, 40, 12).rotateX(-Math.PI / 2);
  const q = rings.attributes.position;
  for (let i = 0; i < q.count; i++) q.setY(i, heap(Math.hypot(q.getX(i), q.getZ(i)), Math.atan2(q.getZ(i), q.getX(i))));
  rings.computeVertexNormals();
  mesh(rings, fill, sack);
  if (!grain) return sack;

  const random = createRandom(seed * 131 + 5);
  const grains = new THREE.InstancedMesh(grain.geometry, grain.material, grain.count);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < grain.count; i++) {
    const r = Math.sqrt(random()) * RIM * 0.98;
    const a = random(0, Math.PI * 2);
    dummy.position.set(r * Math.cos(a), heap(r, a) + (grain.lift ?? 0.003), r * Math.sin(a));
    dummy.rotation.set(random(-0.5, 0.5), random(0, Math.PI * 2), random(-0.5, 0.5));
    dummy.scale.setScalar(random(0.8, 1.2));
    dummy.updateMatrix();
    grains.setMatrixAt(i, dummy.matrix);
    grains.setColorAt(i, tint.setScalar(random(0.72, 1.12)));
  }
  grains.receiveShadow = true;
  grains.castShadow = !!grain.casts;
  sack.add(grains);
  return sack;
}

const jute = () => matte('#fff', { map: weave('#a07c4c', '#c9a36c', '#6f5230', { cells: 44, repeat: [4, 2] }) });

/** Ground spice: a soft surface with fine noise in place of single grains. */
function powder(color, deep) {
  const [canvas, ctx] = createCanvas(256, 256);
  const random = createRandom(9);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = random() > 0.5 ? deep : '#ffffff';
    ctx.globalAlpha = random(0.03, 0.16);
    ctx.fillRect(random(0, 256), random(0, 256), random(1, 3), random(1, 3));
  }
  ctx.globalAlpha = 1;
  const map = canvasTexture(canvas, { repeat: [2, 2] });
  return matte('#fff', { map, bumpMap: map, bumpScale: 1.5, roughness: 1 });
}

function spices(full) {
  const set = new THREE.Group();
  const cloth = jute();
  const chilli = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.05, 0, 0], [-0.02, 0.008, 0.006], [0.02, 0.006, 0.012], [0.055, -0.004, 0.004]].map((p) => new THREE.Vector3(...p))), 8, 0.0105, 6);
  // Taper each pod towards its tip.
  const c = chilli.attributes.position;
  for (let i = 0; i < c.count; i++) {
    const k = 1 - Math.max(0, c.getX(i) + 0.01) * 11;
    c.setY(i, c.getY(i) * k);
    c.setZ(i, 0.008 + (c.getZ(i) - 0.008) * k);
  }
  const seed = new THREE.SphereGeometry(0.0075, 7, 5);
  openSack(set, cloth, [-0.73, 0.165, -0.42], { fill: powder('#e39a12', '#a85f04'), seed: 1 });
  openSack(set, cloth, [0.02, 0.165, -0.36], {
    fill: matte('#7d120c'),
    grain: { geometry: chilli, material: matte('#b3170f', { roughness: 0.34 }), count: full ? 620 : 380, lift: 0.012, casts: true },
    seed: 2,
  });
  openSack(set, cloth, [0.74, 0.165, -0.44], {
    fill: matte('#8a6a35'),
    grain: { geometry: seed, material: matte('#b58f4d', { roughness: 0.7 }), count: full ? 3200 : 1700, lift: 0.004 },
    seed: 3,
  });
  stackBags(set, { material: cloth, layers: 5, z: -1.12, seed: 4, height: 0.24, depth: 0.56 });
  stackBags(set, { material: cloth, layers: 8, z: -1.72, seed: 5, height: 0.24, depth: 0.56 });
  return set;
}

/** Printed bag cloth: the words sit on the long face of each bag. */
function printed(name, label, ink) {
  const [canvas, ctx] = createCanvas(768, 256);
  const paint = () => {
    ctx.fillStyle = '#e9e6dc';
    ctx.fillRect(0, 0, 768, 256);
    for (let x = 0; x < 768; x += 4) {
      ctx.fillStyle = x % 8 ? 'rgba(120,115,95,.12)' : 'rgba(255,255,255,.3)';
      ctx.fillRect(x, 0, 2, 256);
    }
    ctx.fillStyle = ink;
    ctx.fillRect(0, 36, 768, 10);
    ctx.fillRect(0, 210, 768, 10);
    fitText(ctx, label, { x: 384, y: 112, width: 560, size: 86, weight: 800 });
    fitText(ctx, name, { x: 384, y: 176, width: 420, size: 34, weight: 600 });
  };
  paint();
  const map = canvasTexture(canvas);
  return { material: matte('#fff', { map, roughness: 0.62 }), repaint: () => (paint(), (map.needsUpdate = true)) };
}

function rice(full, name) {
  const set = new THREE.Group();
  const white = matte('#fff', { map: weave('#e4e0d3', '#fbf9f2', '#c5bfae', { cells: 96, repeat: [4, 2], rough: 0.3 }), roughness: 0.7 });
  const grain = new THREE.CapsuleGeometry(0.0034, 0.017, 2, 5).rotateZ(Math.PI / 2);
  openSack(set, white, [-0.74, 0.165, -0.42], {
    fill: matte('#ddd5bd'),
    grain: { geometry: grain, material: matte('#f4eedc', { roughness: 0.5 }), count: full ? 5200 : 2600, lift: 0.003 },
    seed: 5,
  });
  openSack(set, white, [0.0, 0.165, -0.34], {
    fill: matte('#a8551f'),
    grain: { geometry: new THREE.SphereGeometry(0.0085, 8, 5).scale(1, 0.45, 1), material: matte('#dc7431', { roughness: 0.55 }), count: full ? 3400 : 1800 },
    seed: 6,
  });
  openSack(set, white, [0.74, 0.165, -0.42], {
    fill: matte('#a8834a'),
    grain: { geometry: new THREE.SphereGeometry(0.0135, 8, 6), material: matte('#dcb878', { roughness: 0.6 }), count: full ? 1700 : 1000, lift: 0.006 },
    seed: 7,
  });
  const a = printed(name, 'RICE 25 KG', '#1f5a3c');
  const b = printed(name, 'PULSES 25 KG', '#a3401f');
  stackBags(set, { material: b.material, layers: 6, z: -1.1, seed: 8, height: 0.2, depth: 0.52 });
  stackBags(set, { material: a.material, layers: 10, z: -1.66, seed: 9, height: 0.2, depth: 0.52 });
  set.userData.repaint = () => (a.repaint(), b.repaint());
  return set;
}

/** Block-printed cotton: a small repeating flower on dyed cloth. */
function print(ground, ink, second, repeat) {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 256, 256);
  const flower = (x, y, s) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = ink;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.62, s * 0.24, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = second;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  flower(64, 64, 44);
  flower(192, 192, 44);
  ctx.fillStyle = second;
  for (const [x, y] of [[192, 64], [64, 192]]) for (const [dx, dy] of [[0, -14], [14, 0], [0, 14], [-14, 0]]) ctx.fillRect(x + dx - 4, y + dy - 4, 8, 8);
  return matte('#fff', { map: canvasTexture(canvas, { repeat }), roughness: 0.88 });
}

function textiles() {
  const set = new THREE.Group();
  const dyes = [
    print('#1d3f73', '#e8e2d2', '#d99c2e', [7, 7]),
    matte('#b83a2b'),
    print('#e9e0cc', '#a83224', '#1d3f73', [7, 7]),
    matte('#d99c2e'),
    matte('#23685f'),
    print('#8a2336', '#e9c98a', '#f0e6d2', [7, 7]),
    matte('#e7dfcf'),
    matte('#2c4f8a'),
  ];
  const cloth = new THREE.CylinderGeometry(0.183, 0.183, 1.7, 36, 1, true).rotateX(Math.PI / 2);
  // The roll's end: wound layers, drawn as rings.
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 256, 256);
  for (let r = 126; r > 26; r -= 4) {
    ctx.strokeStyle = r % 8 ? 'rgba(0,0,0,.34)' : 'rgba(0,0,0,.14)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(128 + (r % 3), 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#8b6a45';
  ctx.beginPath();
  ctx.arc(128, 128, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a120c';
  ctx.beginPath();
  ctx.arc(128, 128, 24, 0, Math.PI * 2);
  ctx.fill();
  const wound = canvasTexture(canvas);
  const end = new THREE.CircleGeometry(0.183, 36);
  const ends = ['#4c6a99', '#c4503f', '#efe6d2', '#e2ae4c', '#3f857b', '#a34456', '#f1eadb', '#4c70ab'].map((color) => matte(color, { map: wound }));
  const random = createRandom(12);
  let n = 0;
  for (let row = 0; row < 5; row++) {
    const count = row % 2 ? 5 : 6;
    for (let i = 0; i < count; i++) {
      const dye = (n * 3 + row) % dyes.length;
      n++;
      const roll = new THREE.Group();
      roll.position.set((i - (count - 1) / 2) * 0.368, 0.35 + row * 0.319, -1.72 + random(-0.05, 0.07));
      roll.rotation.z = random(0, 6);
      mesh(cloth, dyes[dye], roll);
      mesh(end, ends[dye], roll, [0, 0, 0.848]);
      set.add(roll);
    }
  }
  // Folded lengths in front, one stack of plains and two of prints.
  const fold = new THREE.BoxGeometry(0.56, 0.062, 0.4, 10, 2, 8);
  const p = fold.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const front = Math.max(0, p.getZ(i) / 0.2);
    p.setY(i, p.getY(i) * (1 - 0.28 * front ** 6) + 0.003 * Math.sin(p.getX(i) * 14));
  }
  fold.computeVertexNormals();
  const flat = dyes.map((d) => {
    if (!d.map) return d;
    const own = d.clone();
    own.map = d.map.clone();
    own.map.repeat.set(3, 2);
    own.map.needsUpdate = true;
    return own;
  });
  [[-0.72, 6, 1], [0, 4, 0], [0.72, 7, 3]].forEach(([x, layers, first]) => {
    for (let l = 0; l < layers; l++) mesh(fold, flat[(first + l * 2 + (l > 3 ? 1 : 0)) % flat.length], set, [x + random(-0.012, 0.012), 0.2 + l * 0.063, -0.38 + random(-0.012, 0.012)], random(-0.03, 0.03));
  });
  return set;
}

const lathe = (points, segments = 48) => new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60), segments);

function crafts() {
  const set = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: '#d9a03c', roughness: 0.24, metalness: 0.95 });
  const copper = new THREE.MeshStandardMaterial({ color: '#c06a3c', roughness: 0.3, metalness: 0.92 });
  const clay = matte('#b5562f', { roughness: 0.85 });
  const pale = matte('#d58a5c', { roughness: 0.85 });
  const [boards, ctx] = createCanvas(512, 256);
  const random = createRandom(51);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `hsl(${random(30, 35)} ${random(36, 46)}% ${random(50, 60)}%)`;
    ctx.fillRect(0, i * 64, 512, 61);
    for (let k = 0; k < 40; k++) {
      ctx.fillStyle = `rgba(96,58,22,${random(0.06, 0.26)})`;
      ctx.fillRect(random(-60, 512), i * 64 + random(0, 60), random(60, 340), random(0.6, 2));
    }
  }
  const pine = matte('#fff', { map: canvasTexture(boards), roughness: 0.8 });
  const crate = (x, y, z, w, h, d) => {
    mesh(new THREE.BoxGeometry(w, h, d), pine, set, [x, y + h / 2, z]);
    for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.07, h, 0.02), pine, set, [x + sx * (w / 2 - 0.035), y + h / 2, z + d / 2 + 0.01]);
    for (const sy of [0.035, h - 0.035]) mesh(new THREE.BoxGeometry(w, 0.07, 0.02), pine, set, [x, y + sy, z + d / 2 + 0.012]);
  };
  crate(-0.56, 0.165, -1.5, 1.06, 0.62, 0.8);
  crate(0.56, 0.165, -1.5, 1.06, 0.62, 0.8);
  crate(-0.56, 0.79, -1.62, 1.06, 0.62, 0.6);
  crate(0.5, 0.79, -1.62, 0.94, 0.5, 0.6);
  crate(0.0, 0.165, -0.76, 1.0, 0.36, 0.5);

  const vase = lathe([[0.001, 0], [0.1, 0], [0.115, 0.02], [0.085, 0.05], [0.13, 0.12], [0.2, 0.26], [0.19, 0.38], [0.1, 0.49], [0.062, 0.56], [0.075, 0.62], [0.115, 0.655], [0.105, 0.66], [0.055, 0.6]]);
  const pot = lathe([[0.001, 0], [0.1, 0], [0.19, 0.08], [0.235, 0.19], [0.2, 0.31], [0.13, 0.365], [0.125, 0.4], [0.165, 0.43], [0.16, 0.44], [0.115, 0.41], [0.12, 0.36]]);
  const bowl = lathe([[0.001, 0.02], [0.07, 0.0], [0.08, 0.02], [0.15, 0.06], [0.205, 0.13], [0.215, 0.17], [0.205, 0.172], [0.14, 0.08], [0.001, 0.05]]);
  const lamp = lathe([[0.001, 0], [0.13, 0], [0.135, 0.025], [0.05, 0.05], [0.028, 0.1], [0.05, 0.14], [0.026, 0.18], [0.026, 0.34], [0.05, 0.37], [0.03, 0.41], [0.12, 0.45], [0.135, 0.475], [0.06, 0.47], [0.02, 0.5], [0.034, 0.54], [0.001, 0.6]]);
  mesh(vase, brass, set, [-0.76, 0.165, -0.5]).scale.setScalar(1.3);
  mesh(pot, clay, set, [0.76, 0.165, -0.48]).scale.setScalar(1.25);
  mesh(lamp, brass, set, [0.27, 0.525, -0.74]).scale.setScalar(1.05);
  mesh(bowl, copper, set, [-0.2, 0.525, -0.72]).scale.setScalar(1.05);
  mesh(bowl, brass, set, [0.0, 0.165, -0.3]).scale.setScalar(0.85);
  mesh(pot, pale, set, [-0.34, 0.165, -0.32]).scale.setScalar(0.6);
  mesh(vase, copper, set, [0.38, 0.165, -0.3]).scale.setScalar(0.55);
  mesh(pot, brass, set, [-0.75, 1.41, -1.62]).scale.setScalar(1.05);
  mesh(vase, clay, set, [-0.3, 1.41, -1.62]).scale.setScalar(0.85);
  mesh(bowl, clay, set, [0.3, 1.29, -1.6]).scale.setScalar(1.1);
  mesh(lamp, copper, set, [0.74, 1.29, -1.62]).scale.setScalar(1.2);
  // Packing straw around the pieces on the floor.
  const straw = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.003, 0.005), matte('#d9b974'), 420);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 420; i++) {
    dummy.position.set(random(-1.05, 1.05), 0.17 + random(0, 0.03), random(-0.85, -0.12));
    dummy.rotation.set(random(-0.2, 0.2), random(0, 6.3), random(-0.25, 0.25));
    dummy.updateMatrix();
    straw.setMatrixAt(i, dummy.matrix);
  }
  straw.castShadow = straw.receiveShadow = true;
  set.add(straw);
  return set;
}

const SETS = { spices, rice, textiles, crafts };

/** Build one product's goods. `repaint` redraws any lettering once its font has arrived. */
export function createGoods(id, { full, name }) {
  const group = SETS[id](full, name);
  return { group, repaint: () => group.userData.repaint?.() };
}
