import * as THREE from 'three';
import { Brick } from './brick.js';
import { studio } from './scene.js';
import { TILE } from './wordmark.js';

// [coluna, fiada, meio?] na ordem dos campos: o do meio primeiro, depois de baixo para cima
export const PLAN = [[0, 0, 0], [-.5, -1, 0], [.5, -1, 0], [-1, 0, 1], [1, 0, 1], [-.5, 1, 0], [.5, 1, 0]];
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/** O ícone de tijolinhos: cada tijolo gira e fica laranja quando o campo dele é respondido. */
export function createWall(canvas, { reduced }) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }), small = matchMedia('(max-width:760px)');
  r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 50, 9000), group = new THREE.Group(), env = studio(r); scene.add(group);
  const key = new THREE.SpotLight(0xfff5ea, 2.9, 0, .43, 1, 0); key.castShadow = true; key.shadow.mapSize.setScalar(small.matches ? 1024 : 2048);
  key.shadow.camera.near = 300; key.shadow.camera.far = 5000; key.shadow.normalBias = 1.2; key.shadow.bias = -.0004; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0x6d86ff, .8); rim.position.set(.8, .25, -.35);
  // contraluz laranja: a mesma luz difusa do fundo, batendo nas laterais dos tijolos
  for (const [x, y, k] of [[-.9, .1, 2.6], [.9, -.15, 2], [0, 1, 2.2], [0, -1, 1.8]]) { const l = new THREE.DirectionalLight(0xff6a14, k); l.position.set(x, y, -.42); scene.add(l); }
  scene.add(key, key.target, rim, new THREE.HemisphereLight(0xc4ccff, 0x40343a, .55));
  const dark = new THREE.Color(0x2a282b), hot = new THREE.Color(0xe04e04), glow = new THREE.Color(0xf25c05);
  const items = PLAN.map(([cx, cy, half], i) => {
    const m = new THREE.MeshPhysicalMaterial({ color: dark.clone(), roughness: .5, specularIntensity: .4, clearcoat: 1, clearcoatRoughness: .06, envMap: env, envMapIntensity: .8 });
    const b = new Brick(m, m); group.add(b); return { b, m, cx, cy, half, i, on: 0, t: 0, near: 0, focus: false };
  });
  let W = 1, H = 1, bw = 1, bh = 1, gap = 1, time = 0, cheer = 9, mx = 0, my = 0, px = 0, py = 0, seen = true;
  const size = () => {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; r.setPixelRatio(Math.min(devicePixelRatio, small.matches ? 1.75 : 2)); r.setSize(W, H, false);
    cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(16 * Math.PI / 180); cam.updateProjectionMatrix();
    const full = Math.min(W * .68, H * .78); gap = full * .032; bw = (full - gap) / 2; bh = bw * TILE.h / TILE.w;
    for (const n of items) n.b.setSize(n.half ? (bw - gap) / 2 : bw, bh, bh * .74, bh * TILE.r / TILE.h, bh * .1);
    key.position.set(-W * .15, H * .7, 1500);
  };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; }).observe(canvas);
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let last = performance.now(), intro = reduced ? 9 : 0;
  const tick = now => {
    requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, .05); last = now; if (!seen || document.hidden) return;
    time += dt; intro += dt; cheer += dt; px = damp(px, mx, 4, dt); py = damp(py, my, 4, dt);
    const T = reduced ? 0 : time; group.rotation.set(.12 + py * .1 + Math.sin(T * .6) * .025, -.36 + px * .24 + Math.sin(T * .45) * .05, .02); group.position.y = Math.sin(T * .9) * H * .006;
    for (const n of items) {
      n.t = reduced ? n.on : Math.min(1, Math.max(0, n.t + Math.sign(n.on - n.t) * Math.min(Math.abs(n.on - n.t), dt / .85))); n.near = damp(n.near, n.focus && !n.on ? 1 : 0, 6, dt);
      const e = ease(n.t), arc = Math.sin(e * Math.PI), a = Math.min(1, Math.max(0, (intro - .1 - n.i * .07) / .9)), i0 = 1 - (1 - a) ** 4, c = Math.max(0, Math.min(1, (cheer - n.i * .07) / .7)), hop = c < 1 ? Math.sin(c * Math.PI) : 0;
      const w = n.half ? (bw - gap) / 2 : bw, x = n.half ? n.cx * (bw / 2 + gap + w / 2) : n.cx * (bw + gap);
      n.b.position.set(x, n.cy * (bh + gap), arc * bh * 1.5 + n.near * bh * .16 + hop * bh * .5 - (1 - i0) * 1200); n.b.rotation.set(e * Math.PI * 2 + (1 - i0) * -1.2, arc * n.cx * .3, 0); n.b.visible = a > 0;
      const k = Math.min(1, Math.max(0, (n.t - .3) / .35)); n.m.color.copy(dark).lerp(hot, k); n.m.specularIntensity = .4 - k * .15; n.m.emissive.copy(glow).multiplyScalar(n.near * (.16 + Math.sin(T * 3) * .05) + hop * .15);
    }
    r.render(scene, cam);
  };
  requestAnimationFrame(tick);
  return { set: (i, on) => { items[i].on = on ? 1 : 0; }, focus: i => items.forEach(n => { n.focus = n.i === i; }), cheer: () => { cheer = 0; } };
}
