import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX } from './layout.js';
import { canvasTexture, createCanvas, createRandom, face, fitText } from './paint.js';

const { width: W, height: H, length: L } = BOX;
const GOLD = '#d99c2e';
const POST = 0.16;

/** A sheet of pressed steel standing in x/y with its ridges running up. uv covers the whole sheet, 0 to 1. */
function pressed(width, height, { pitch = 0.278, depth = 0.036 } = {}) {
  const count = Math.max(1, Math.round(width / pitch));
  const step = width / count;
  const line = [];
  for (let i = 0; i < count; i++) for (const [at, z] of [[0, 0], [0.26, 0], [0.5, -depth], [0.76, -depth]]) line.push([(i + at) * step, z]);
  line.push([width, 0]);
  const position = [];
  const uv = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, za] = line[i];
    const [b, zb] = line[i + 1];
    for (const [x, y, z] of [[a, 0, za], [b, 0, zb], [b, height, zb], [a, 0, za], [b, height, zb], [a, height, za]]) {
      position.push(x - width / 2, y, z);
      uv.push(x / width, y / height);
    }
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  sheet.computeVertexNormals();
  return sheet;
}

const bar = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** Paint that has been to sea: streaks from the top rail, scuffs and a little rust at the seams. */
function weathered(ctx, w, h, random, amount = 1) {
  for (let i = 0; i < 160 * amount; i++) {
    ctx.fillStyle = random() > 0.4 ? `rgba(92,52,14,${random(0.02, 0.1)})` : `rgba(255,236,190,${random(0.03, 0.1)})`;
    ctx.fillRect(random(0, w), random(-20, h * 0.5), random(1, w / 200), random(h * 0.05, h * 0.5));
  }
  for (let i = 0; i < 40 * amount; i++) {
    ctx.fillStyle = `rgba(112,54,22,${random(0.1, 0.4)})`;
    const s = random(1, 5);
    ctx.fillRect(random(0, w), random() > 0.5 ? random(h * 0.9, h) : random(0, h * 0.06), s * 2, s);
  }
}

function sideSkin(name) {
  const [canvas, ctx] = createCanvas(1536, 640);
  const paint = () => {
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 0, 1536, 640);
    weathered(ctx, 1536, 640, createRandom(3));
    ctx.fillStyle = '#0b2340';
    fitText(ctx, name, { x: 768, y: 300, width: 1240, size: 190, weight: 800 });
  };
  paint();
  return { map: canvasTexture(canvas), paint };
}

/** One door leaf's paint. The right one carries the markings every container has, with no real owner's code. */
function doorSkin(name, right) {
  const [canvas, ctx] = createCanvas(512, 1024);
  const paint = () => {
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 0, 512, 1024);
    weathered(ctx, 512, 1024, createRandom(right ? 9 : 17), 0.8);
    ctx.fillStyle = '#0b2340';
    if (!right) {
      fitText(ctx, name, { x: 256, y: 250, width: 400, size: 84, weight: 800 });
      return;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = face(46, 600);
    ctx.fillText('SAMPLE 0001', 84, 130);
    ctx.font = face(40, 600);
    ctx.fillText('22G1', 84, 186);
    ctx.font = face(24, 500);
    [['MAX. GROSS', '30,480 KG'], ['TARE', '2,200 KG'], ['PAYLOAD', '28,280 KG'], ['CU. CAP.', '33.2 CU.M']].forEach(([a, b], i) => {
      ctx.fillText(a, 84, 560 + i * 44);
      ctx.fillText(b, 292, 560 + i * 44);
    });
  };
  paint();
  return { map: canvasTexture(canvas), paint };
}

/**
 * The gold container, sitting on its own origin with its doors towards +z. `doors(0..1)` swings them, `cables(0..1)`
 * brings the lifting frame down onto it, `lamp` lights the inside.
 */
export function createContainer({ name }) {
  const group = new THREE.Group();
  const paints = [];
  const steel = (extra) => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.46, metalness: 0.15, ...extra });
  const plain = steel();
  const inner = steel({ color: '#b9b4a6', roughness: 0.75, metalness: 0, side: THREE.BackSide });
  const dark = steel({ color: '#1b2024', roughness: 0.7 });
  const zinc = steel({ color: '#aeb6ba', roughness: 0.38, metalness: 0.75 });
  const add = (geometry, material, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Walls and roof. The outside is painted and lettered, the inside is bare primer.
  const skin = sideSkin(name);
  paints.push(skin);
  const wall = pressed(L - POST * 2, H - 0.3);
  const lettered = steel({ map: skin.map, color: '#fff' });
  const sides = [
    wall.clone().rotateY(Math.PI / 2).translate(W / 2 - 0.02, 0.17, -L / 2),
    wall.clone().rotateY(-Math.PI / 2).translate(-W / 2 + 0.02, 0.17, -L / 2),
  ];
  for (const side of sides) {
    add(side, lettered);
    add(side, inner);
  }
  const back = pressed(W - POST * 2, H - 0.3).rotateY(Math.PI).translate(0, 0.17, -L + 0.03);
  const roof = pressed(L - 0.1, W - 0.12, { pitch: 0.24, depth: 0.022 }).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(W / 2 - 0.06, H - 0.03, -L / 2);
  for (const sheet of [back, roof]) {
    add(sheet, plain);
    add(sheet, inner);
  }

  // Frame: posts, rails, sill, header and the eight corner castings.
  const rails = [];
  for (const x of [-1, 1]) {
    for (const z of [-POST / 2, -L + POST / 2]) rails.push(bar(x * (W / 2 - POST / 2), H / 2, z, POST, H, POST));
    rails.push(bar(x * (W / 2 - 0.04), 0.09, -L / 2, 0.09, 0.17, L - 0.1), bar(x * (W / 2 - 0.04), H - 0.05, -L / 2, 0.08, 0.1, L - 0.1));
  }
  for (const z of [-0.07, -L + 0.07]) rails.push(bar(0, 0.08, z, W - 0.2, 0.16, 0.13), bar(0, H - 0.07, z, W - 0.2, 0.13, 0.13));
  add(mergeGeometries(rails), plain);
  const corners = [];
  const holes = [];
  for (const x of [-1, 1]) {
    for (const y of [0.059, H - 0.059]) {
      for (const z of [-0.085, -L + 0.085]) {
        corners.push(bar(x * (W / 2 - 0.078), y, z, 0.164, 0.122, 0.182));
        holes.push(bar(x * (W / 2 - 0.078), y, z + (z > -1 ? 0.0915 : -0.0915), 0.07, 0.05, 0.004), bar(x * (W / 2 + 0.0045), y, z, 0.004, 0.05, 0.08));
      }
    }
  }
  add(mergeGeometries(corners), plain);
  add(mergeGeometries(holes), dark);

  // Plywood floor.
  const [planks, ctx] = createCanvas(512, 512);
  const random = createRandom(23);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = `hsl(${random(24, 30)} ${random(28, 38)}% ${random(27, 35)}%)`;
    ctx.fillRect(i * 64, 0, 63, 512);
    for (let k = 0; k < 26; k++) {
      ctx.fillStyle = `rgba(40,22,10,${random(0.05, 0.22)})`;
      ctx.fillRect(i * 64 + random(0, 60), random(-60, 512), random(0.6, 2), random(40, 260));
    }
  }
  add(new THREE.PlaneGeometry(W - 0.12, L - 0.1).rotateX(-Math.PI / 2).translate(0, 0.165, -L / 2), steel({ color: '#fff', map: canvasTexture(planks, { repeat: [1, 2] }), roughness: 0.85, metalness: 0 }));

  // Doors, hung on the outer posts.
  const leafW = W / 2 - 0.1;
  const leafH = H - 0.3;
  const leaves = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    hinge.position.set(side * (W / 2 - 0.09), 0.16, 0.0);
    const middle = (-side * leafW) / 2;
    const paint = doorSkin(name, side > 0);
    paints.push(paint);
    const face3 = pressed(leafW - 0.1, leafH - 0.08, { pitch: 0.36, depth: 0.026 }).translate(middle, 0.04, 0.03);
    add(face3, steel({ color: '#fff', map: paint.map }), hinge);
    add(face3, inner, hinge);
    const edge = [bar(middle, 0.03, 0.01, leafW, 0.06, 0.05), bar(middle, leafH - 0.03, 0.01, leafW, 0.06, 0.05)];
    for (const x of [0.03, leafW - 0.03]) edge.push(bar(-side * x, leafH / 2, 0.01, 0.06, leafH, 0.05));
    for (const y of [0.25, 0.85, 1.45, 2.05]) edge.push(bar(side * 0.025, y, 0.02, 0.09, 0.13, 0.05));
    add(mergeGeometries(edge), plain, hinge);
    add(mergeGeometries([bar(middle, 0, -0.01, leafW, 0.025, 0.05), bar(middle, leafH, -0.01, leafW, 0.025, 0.05), bar(-side * leafW, leafH / 2, -0.01, 0.025, leafH, 0.05)]), dark, hinge);
    // Two locking rods with their guides, cams and handles.
    const rods = [];
    for (const x of [leafW * 0.27, leafW * 0.74]) {
      rods.push(new THREE.CylinderGeometry(0.018, 0.018, leafH + 0.06, 10).translate(-side * x, leafH / 2, 0.075));
      for (const y of [0.03, 0.55, 1.15, 1.75, leafH - 0.03]) rods.push(bar(-side * x, y, 0.06, 0.085, 0.07, 0.05));
      rods.push(bar(-side * (x + 0.14), 0.98, 0.085, 0.3, 0.032, 0.014), bar(-side * (x + 0.27), 0.98, 0.07, 0.06, 0.1, 0.04));
    }
    add(mergeGeometries(rods.map((g) => g.toNonIndexed())), zinc, hinge);
    group.add(hinge);
    return { hinge, side };
  });

  // The crane's lifting frame and its four falls.
  const spreader = new THREE.Group();
  const frame = [bar(0, 0.34, -L / 2, 0.55, 0.32, L + 0.1)];
  for (const z of [-0.09, -L + 0.09]) {
    frame.push(bar(0, 0.3, z, W + 0.02, 0.24, 0.24));
    for (const x of [-1, 1]) frame.push(bar(x * (W / 2 - 0.08), 0.1, z, 0.17, 0.2, 0.2));
  }
  frame.push(bar(0, 0.72, -L / 2, 1.5, 0.45, 1.7));
  add(mergeGeometries(frame), steel({ color: '#a5331f', roughness: 0.6 }), spreader);
  const falls = [];
  for (const x of [-0.6, 0.6]) for (const z of [-0.7, 0.7]) falls.push(new THREE.CylinderGeometry(0.022, 0.022, 60, 6).translate(x, 31, z - L / 2));
  add(mergeGeometries(falls), dark, spreader);
  group.add(spreader);

  const lamp = new THREE.PointLight('#ffd9a0', 0, 7, 1.6);
  lamp.position.set(0, H - 0.35, -0.75);
  group.add(lamp);

  const OPEN = 1.98;
  return {
    group,
    lamp,
    doors(open) {
      // The right leaf always moves first: it overlaps the left one.
      for (const { hinge, side } of leaves) {
        const own = Math.min(1, Math.max(0, open * 1.25 - (side > 0 ? 0 : 0.25)));
        hinge.rotation.y = side * OPEN * own;
      }
    },
    spreader(down) {
      spreader.visible = down > 0.001;
      spreader.position.y = H + (1 - down) * 40;
    },
    repaint() {
      for (const p of paints) {
        p.paint();
        p.map.needsUpdate = true;
      }
    },
  };
}
