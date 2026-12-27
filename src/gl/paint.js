import * as THREE from 'three';

/** Lettering on steel and sacks, in the page's own typeface. */
export const face = (size, weight = 700, width = 'expanded') => `${weight} ${width} ${size}px 'Archivo Variable', 'Arial', sans-serif`;

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

export function canvasTexture(canvas, { repeat, color = true } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  texture.anisotropy = 8;
  return texture;
}

/** Set `text` as large as fits a box, centred on (x, y) or starting there. */
export function fitText(ctx, text, { x, y, width, size, weight, stretch, align = 'center' }) {
  ctx.font = face(size, weight, stretch);
  const over = ctx.measureText(text).width / width;
  if (over > 1) ctx.font = face(size / over, weight, stretch);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

/** The same sequence every time, so the cargo never reshuffles between visits. */
export function createRandom(seed) {
  let s = seed;
  return (from = 0, to = 1) => {
    s = (s * 16807) % 2147483647;
    return from + ((s - 1) / 2147483646) * (to - from);
  };
}
