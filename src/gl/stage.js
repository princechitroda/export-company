import * as THREE from 'three';
import { createSky, SUN } from './sky.js';
import { createSea } from './sea.js';
import { createShip } from './ship.js';
import { createContainer } from './container.js';
import { createGoods } from './goods.js';
import { createPost } from './post.js';
import { createQuality } from './quality.js';
import { disposeTree } from './dispose.js';

const { lerp } = THREE.MathUtils;
const KEYS = ['x', 'y', 'z', 'tx', 'ty', 'tz'];
const idle = () => new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(done, { timeout: 400 }) : setTimeout(done, 60)));

/** The single persistent canvas. Throws if WebGL is unavailable; the page works without it. */
export function createStage(canvas, state, { reducedMotion, name }) {
  const quality = createQuality(() => resize());
  const { full } = quality;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const sky = createSky(renderer);
  scene.environment = sky.environment;
  scene.fog = new THREE.Fog('#3d4c5e', 160, 1500);
  const sea = createSea({ full, sky: sky.baked, sun: SUN });
  const ship = createShip({ name });
  const container = createContainer({ name });
  scene.add(sky.dome, sea.mesh, ship.group, container.group);

  // Sunlight reaches the side the visitor sees; the glow in the sky sits further round, behind the stern.
  const sun = new THREE.DirectionalLight('#ffc27a', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(full ? 2048 : 1024);
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 3;
  const fill = new THREE.DirectionalLight('#8fb4dc', 0.6);
  fill.position.set(80, 60, 90);
  scene.add(sun, sun.target, fill);
  const far = { from: new THREE.Vector3(-46, 34, 92), at: new THREE.Vector3(8, 12, 0) };
  const near = { from: new THREE.Vector3(0.5, 5.6, 12), at: new THREE.Vector3(0, 1, -1) };

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 4000);
  const aim = new THREE.Vector3();
  const post = createPost({ samples: full ? 4 : 2 });

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  };
  if (!reducedMotion) addEventListener('pointermove', onPointer, { passive: true });

  // Goods are built when first wanted. To change them the doors shut, the load is swapped, and they open again.
  const sets = new Map();
  let shown = null;
  let wanted = null;
  let shut = 0; // 0 as the scroll has the doors, 1 held closed
  let disposed = false;
  let lettered = false;
  const load = (id) => {
    if (!sets.has(id)) {
      const set = createGoods(id, { full, name });
      set.group.visible = false;
      if (lettered) set.repaint();
      container.group.add(set.group);
      sets.set(id, set);
    }
    return sets.get(id);
  };
  const show = (id) => {
    if (shown) sets.get(shown).group.visible = false;
    load(id).group.visible = true;
    shown = id;
  };

  let width = 0;
  let height = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(quality.dpr(width, height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    post.resize(canvas.width, canvas.height);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function frame() {
    // 0 on wide frames, 1 on tall ones, and in between on tablets held upright.
    const tall = Math.min(1, Math.max(0, (1.35 - camera.aspect) / 0.55));
    const p = Object.fromEntries(KEYS.map((k) => [k, lerp(state.wide[k], state.tall[k], tall)]));
    const sway = lerp(5, 0.5, state.near);
    // Narrower than a phone or wider than tall: step back until the same width fits.
    const back = tall === 1 ? Math.max(1, 0.46 / camera.aspect) : tall === 0 ? Math.max(1, 1.6 / camera.aspect) : 1;
    camera.position.set(
      p.tx + (p.x - p.tx) * back + pointer.x * sway,
      Math.max(3, p.ty + (p.y - p.ty) * back - pointer.y * sway * 0.4),
      p.tz + (p.z - p.tz) * back,
    );
    camera.lookAt(aim.set(p.tx, p.ty, p.tz));
    camera.updateProjectionMatrix();
  }

  function arrange(time, dt) {
    const heave = Math.sin(time * 0.42) * 0.16;
    ship.group.position.y = heave * (1 - state.near);
    ship.group.rotation.x = Math.sin(time * 0.31) * 0.005;
    const lifted = Math.min(1, Math.max(0, (state.hy - 21.9) / 6));
    const swing = reducedMotion ? 0 : lifted * 0.012;
    const g = container.group;
    g.position.set(state.hx, state.hy + (1 - lifted) * ship.group.position.y, state.hz);
    g.rotation.set(Math.sin(time * 0.7) * swing * 0.5, state.turn + Math.sin(time * 0.45) * swing * 1.6, Math.sin(time * 0.6) * swing);

    if (wanted !== shown) {
      shut = reducedMotion ? 1 : Math.min(1, shut + dt / 0.55);
      if (shut === 1 || state.doors < 0.02) show(wanted);
    } else shut = reducedMotion ? 0 : Math.max(0, shut - dt / 0.8);
    const ease = shut * shut * (3 - 2 * shut);
    const open = state.doors * (1 - ease);
    container.doors(open);
    container.spreader(Math.min(1, state.near + lifted * 4));
    container.lamp.intensity = 7 * open;
    if (shown) sets.get(shown).group.visible = open > 0.01;

    // The light follows from the whole ship to the one container.
    const n = state.near;
    const span = lerp(82, 5, n);
    const s = sun.shadow.camera;
    if (s.right !== span) {
      Object.assign(s, { left: -span, right: span, top: span * lerp(0.5, 1, n), bottom: -span * lerp(0.5, 1, n), near: 1, far: lerp(260, 40, n) });
      s.updateProjectionMatrix();
    }
    sun.target.position.copy(near.at).applyAxisAngle(THREE.Object3D.DEFAULT_UP, state.turn).add(g.position).lerp(far.at, 1 - n);
    sun.position.copy(near.from).applyAxisAngle(THREE.Object3D.DEFAULT_UP, state.turn * n).add(g.position).lerp(far.from, 1 - n);
    sun.intensity = lerp(3.4, 3.1, n);
    sun.shadow.normalBias = lerp(0.12, 0.012, n);
    fill.intensity = lerp(0.7, 0.45, n);
    scene.environmentIntensity = lerp(1.15, 1.5, n);
  }

  const api = {
    /** Which goods the container carries. */
    setGoods(id) {
      wanted = id;
      if (!shown) show(id);
    },
    /** Make the first picture ready. Its shaders are built off the main thread where possible. */
    async prepare() {
      arrange(0, 0);
      frame();
      if (shown) sets.get(shown).group.visible = true;
      renderer.setRenderTarget(post.target);
      const scenes = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await Promise.all([scenes, post.compile(renderer)]);
      api.render(0, 0);
    },
    /** Redraw the lettering in the page's typeface. */
    letter() {
      lettered = true;
      for (const part of [ship, container, ...sets.values()]) part.repaint();
    },
    /** Build the remaining goods one at a time while the page is idle, so choosing one is instant. */
    async anticipate(ids) {
      for (const id of ids) {
        await idle();
        if (disposed) return;
        const { group } = load(id);
        group.visible = true;
        renderer.setRenderTarget(post.target);
        const ready = renderer.compileAsync(group, camera, scene);
        renderer.setRenderTarget(null);
        group.visible = id === shown;
        await ready;
      }
    },
    render(now, dt) {
      if (document.hidden || !width || !height) return;
      if (dt) quality.sample(dt);
      const time = reducedMotion ? 20 : now + 20;
      const damp = 1 - Math.exp(-2.2 * dt);
      pointer.x += (pointer.tx - pointer.x) * damp;
      pointer.y += (pointer.ty - pointer.y) * damp;
      arrange(time, dt);
      frame();
      sea.update(time);
      renderer.setRenderTarget(post.target);
      renderer.render(scene, camera);
      post.render(renderer, 0.32, !reducedMotion);
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      removeEventListener('pointermove', onPointer);
      disposeTree(scene);
      for (const part of [sea, sky, post, renderer]) part.dispose();
    },
  };
  return api;
}
