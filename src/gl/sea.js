import * as THREE from 'three';
import { HULL_GLSL } from './hull.js';

/** A tileable patch of small waves as slopes, made once from random ripples that all repeat at its edges. */
function ripples(size) {
  const data = new Float32Array(size * size * 2);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 46; n++) {
    const length = 2 + Math.floor(random() ** 1.6 * 22);
    const angle = (random() - 0.5) * 2.5;
    const kx = Math.round(Math.cos(angle) * length);
    const ky = Math.round(Math.sin(angle) * length);
    const k = Math.hypot(kx, ky) || 1;
    const slope = 0.62 / k ** 0.35 / 6;
    const phase = random() * Math.PI * 2;
    for (let y = 0, i = 0; y < size; y++) {
      for (let x = 0; x < size; x++, i += 2) {
        const c = Math.cos(((x * kx + y * ky) / size) * Math.PI * 2 + phase) * slope;
        data[i] += (c * kx) / k;
        data[i + 1] += (c * ky) / k;
      }
    }
  }
  const half = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
  const texture = new THREE.DataTexture(half, size, size, THREE.RGFormat, THREE.HalfFloatType);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** Open water. It mirrors the baked sky, and a plain stand-in for the ship, and breaks white along the hull. */
export function createSea({ full, sky, sun }) {
  const waves = ripples(full ? 256 : 192);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uWaves: { value: waves },
      uSky: { value: sky },
      uSun: { value: sun },
      uTime: { value: 0 },
      uDepth: { value: new THREE.Color('#06202f') },
      uHull: { value: new THREE.Color('#0d2747') },
    },
    vertexShader: 'varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      #include <common>
      varying vec3 vWorld;
      uniform sampler2D uWaves, uSky; uniform vec3 uSun, uDepth, uHull; uniform float uTime;
      ${HULL_GLSL}
      vec2 slope(vec2 p) {
        float t = uTime;
        vec2 flow = vec2(-3.2 * t, 0.0); // the ship makes way, so the water slides aft
        p -= flow;
        vec2 s = texture2D(uWaves, p / 71.0 + vec2(0.011, 0.017) * t).rg * 0.9;
        s += texture2D(uWaves, p.yx / 23.0 + vec2(-0.021, 0.031) * t).gr * 0.75;
        s += texture2D(uWaves, (p + p.yx * vec2(0.4, -0.4)) / 7.3 + vec2(0.05, -0.04) * t).rg * 0.55;
        return s;
      }
      vec3 skyAt(vec3 d, float blur) {
        vec2 uv = vec2(atan(d.z, d.x) / PI2 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5);
        return textureLod(uSky, uv, blur).rgb;
      }
      // Distance along a ray to a box, or -1.
      float hit(vec3 o, vec3 d, vec3 lo, vec3 hi) {
        vec3 a = (lo - o) / d, b = (hi - o) / d;
        vec3 n = min(a, b), f = max(a, b);
        float t0 = max(max(n.x, n.y), n.z), t1 = min(min(f.x, f.y), f.z);
        return t1 > max(t0, 0.0) ? max(t0, 0.0) : -1.0;
      }
      void main() {
        vec3 view = cameraPosition - vWorld;
        float far = length(view);
        view /= far;
        vec2 s = slope(vWorld.xz) * mix(1.0, 0.45, smoothstep(80.0, 900.0, far));
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
        float facing = max(dot(n, view), 0.0);
        float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0);
        vec3 r = reflect(-view, n);
        r.y = abs(r.y);
        vec3 mirrored = skyAt(r, 1.5);
        // The hull and its cargo, as two boxes with soft waterlines.
        float bow = SHIP_HALF - 9.0;
        if (hit(vWorld, r, vec3(-SHIP_HALF, 0.0, -11.0), vec3(bow, 9.5, 11.0)) >= 0.0) mirrored = uHull * 0.32;
        else if (hit(vWorld, r, vec3(-42.0, 9.5, -11.0), vec3(bow - 6.0, 22.5, 11.0)) >= 0.0) mirrored = vec3(0.10, 0.07, 0.065);
        else if (hit(vWorld, r, vec3(-64.0, 9.5, -10.0), vec3(-49.0, 36.0, 10.0)) >= 0.0) mirrored = vec3(0.17, 0.2, 0.23);
        vec3 c = mix(uDepth * (0.5 + 0.9 * max(n.x * uSun.x + n.z * uSun.z + 0.35, 0.0)), mirrored, fresnel);
        vec3 halfway = normalize(uSun + vec3(0.0, 0.05, 0.0) + view);
        c += vec3(3.2, 1.75, 0.7) * pow(max(dot(n, halfway), 0.0), 420.0) * smoothstep(1400.0, 200.0, far);

        // Foam: a line at the hull, two bow waves that spread aft, and the churned track behind.
        vec2 p = vWorld.xz;
        float side = abs(p.y);
        float grain = texture2D(uWaves, (p + vec2(3.2 * uTime, 0.0)) / 9.0).r * 1.6 + texture2D(uWaves, (p.yx + vec2(0.0, 3.2 * uTime)) / 3.1).g * 1.1;
        float edge = side - halfBeam(p.x, 0.0);
        float inside = step(-SHIP_HALF, p.x) * step(p.x, SHIP_HALF);
        float foam = inside * exp(-max(edge, 0.0) * 1.1) * 0.75;
        float aft = SHIP_HALF - 2.0 - p.x;
        foam += smoothstep(0.0, 6.0, aft) * exp(-aft / 48.0) * exp(-pow((edge - 0.6 - aft * 0.13) / (1.1 + aft * 0.04), 2.0)) * 1.1;
        float behind = -SHIP_HALF - p.x;
        foam += smoothstep(-2.0, 6.0, behind) * exp(-behind / 130.0) * smoothstep(12.0 + behind * 0.05, 5.0, side) * 0.8;
        foam = smoothstep(0.2, 0.8, foam * (0.75 + grain * 0.8));
        c = mix(c, vec3(0.42, 0.5, 0.57) + vec3(0.32, 0.17, 0.04) * max(-n.x, 0.0), foam * 0.85);

        vec3 haze = skyAt(normalize(vec3(-view.x, 0.012, -view.z)), 2.0);
        c = mix(c, haze, smoothstep(260.0, 2300.0, far) * 0.96);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(2500, 48).rotateX(-Math.PI / 2), material);
  mesh.renderOrder = -1;
  return {
    mesh,
    update: (time) => (material.uniforms.uTime.value = time),
    dispose: () => waves.dispose(),
  };
}
