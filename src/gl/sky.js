import * as THREE from 'three';
import { createPass, createTarget } from './lib/fullscreen.js';

export const SUN = new THREE.Vector3(-0.84, 0.045, -0.54).normalize(); // just above the sea, past the ship's stern

const NOISE = /* glsl */ `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.0; a *= 0.5; } return s; }
`;

// First light over open sea: navy overhead, a gold band where the sun comes up, thin cloud lit from below.
const SKY = /* glsl */ `
${NOISE}
uniform vec3 uSun;
vec3 sky(vec3 d) {
  float h = max(d.y, 0.0);
  float s = max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0);
  float near = pow(s, 5.0);
  vec3 low = mix(vec3(0.20, 0.31, 0.42), vec3(1.3, 0.68, 0.22), near);
  vec3 mid = mix(vec3(0.055, 0.135, 0.25), vec3(0.20, 0.21, 0.29), near);
  vec3 high = vec3(0.012, 0.040, 0.098);
  vec3 c = mix(low, mid, 1.0 - exp(-h * 17.0));
  c = mix(c, high, smoothstep(0.04, 0.42, h));
  float around = max(dot(d, uSun), 0.0);
  c += vec3(1.6, 0.8, 0.25) * pow(around, 130.0) * 0.45 + vec3(6.0, 3.8, 1.7) * smoothstep(0.99955, 0.9998, around);
  vec2 q = d.xz / (h + 0.14);
  float cloud = smoothstep(0.46, 0.82, fbm(q * vec2(0.55, 1.25) + 3.7)) * smoothstep(0.015, 0.12, h) * (1.0 - smoothstep(0.35, 0.8, h));
  vec3 lit = mix(vec3(0.075, 0.13, 0.22), vec3(0.95, 0.44, 0.2), pow(s, 5.0) * (1.0 - smoothstep(0.03, 0.22, h)));
  return mix(c, lit, cloud * 0.55);
}
`;

/** The sky dome, a small baked copy for the water to reflect, and the light it throws on metal. */
export function createSky(renderer) {
  const uniforms = { uSun: { value: SUN } };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2600, 32, 24),
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uSoft: { value: 0 } },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vDir; uniform float uSoft; ${SKY}
        void main() { gl_FragColor = vec4(sky(normalize(vDir)) * (1.0 - 0.25 * uSoft), 1.0); }`,
    }),
  );
  dome.renderOrder = -2;
  dome.frustumCulled = false;

  const baked = createTarget({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  baked.texture.wrapS = THREE.RepeatWrapping;
  baked.texture.mapping = THREE.EquirectangularReflectionMapping;
  baked.setSize(1024, 512);
  const pass = createPass({
    uniforms,
    fragmentShader: `varying vec2 vUv; ${SKY}
      void main() {
        float a = (vUv.x - 0.5) * 6.2831853, e = (vUv.y - 0.5) * 3.14159265;
        vec3 d = vec3(cos(e) * cos(a), sin(e), cos(e) * sin(a));
        vec3 c = sky(vec3(d.x, abs(d.y), d.z));
        gl_FragColor = vec4(d.y < 0.0 ? c * vec3(0.16, 0.2, 0.24) : c, 1.0);
      }`,
  });
  pass.render(renderer, baked);
  renderer.setRenderTarget(null);
  pass.dispose();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(baked.texture);
  pmrem.dispose();
  return {
    dome,
    baked: baked.texture,
    environment: environment.texture,
    dispose() {
      baked.dispose();
      environment.dispose();
    },
  };
}
