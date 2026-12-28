import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { aspect } from './works.js';
import { Brick, faceMaterial, logoMaterial } from './brick.js';
import { BOX, TILE, PATH } from './wordmark.js';

const ORANGE = 0xf25c05, FOV = 32;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t)) * t * t * (t * (t * 6 - 15) + 10);
const out = t => 1 - (1 - clamp(t)) ** 4;
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const step = (a, b, s) => a < b ? Math.min(b, a + s) : Math.max(b, a - s);
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Estúdio virtual: softbox de topo e tubos de néon quentes e frios. Só existe nos reflexos. */
export function studio(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry();
  const light = (c, i, p, d) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
    m.position.set(...p); m.scale.set(...d); m.lookAt(0, 0, 0); s.add(m);
  };
  s.background = new THREE.Color(0x060608);
  light(0xfff1e2, 8, [0, 10, 1], [10, 2, .1]);
  light(0xff6a1a, 18, [-9, 1, 2], [.6, 9, .1]);
  light(0x5c78ff, 13, [9, 1, -1], [.9, 10, .1]);
  for (let i = 0; i < 3; i++) light(0xffc182, 9 - i * 2, [-6.5 + i * 1.5, 4.5 - i * .3, 9], [.55, 7, .1]); // tubos atrás da câmera
  light(0xff8a4a, 4, [7, -4, 7], [.4, 6, .1]);
  light(0x5c78ff, 5, [0, 2, -10], [12, .6, .1]);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .004).texture;
  g.dispose(); return t;
}

export function createScene({ canvas, slots, tiles, video, reduced, touch }) {
  const mobile = matchMedia('(max-width:760px), (pointer:coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 50, 9000);
  const env = studio(renderer), mats = [];
  const phys = o => { const m = new THREE.MeshPhysicalMaterial({ envMap: env, ...o }); m.userData.env = m.envMapIntensity; mats.push(m); return m; };
  const faceOf = (...a) => { const m = faceMaterial(...a); m.userData.env = m.envMapIntensity; mats.push(m); return m; };

  // luzes: decay 0 porque a cena é medida em pixels
  const key = new THREE.SpotLight(0xfff5ea, 0, 0, .43, 1, 0);
  key.castShadow = true; key.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  key.shadow.camera.near = 300; key.shadow.camera.far = 5000; key.shadow.normalBias = 1.2; key.shadow.bias = -.0004; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0x6d86ff, 0); rim.position.set(.8, .25, -.35);
  const ember = new THREE.PointLight(0xff9440, 0, 600, 0);
  const fill = new THREE.HemisphereLight(0xc4ccff, 0x40343a, 0);
  scene.add(key, key.target, rim, ember, fill);

  // letras
  const word = new THREE.Group(); scene.add(word);
  const letterMat = phys({ color: 0xf4f1ed, roughness: .34, clearcoat: .8, clearcoatRoughness: .12, envMapIntensity: .13 });
  const shapes = (new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${PATH}"/></svg>`).paths[0]).toShapes();
  const letters = shapes.map(sh => {
    let g = new THREE.ExtrudeGeometry(sh, { depth: 12, curveSegments: mobile ? 8 : 14, bevelThickness: 2.4, bevelSize: 1.9, bevelOffset: -1.9, bevelSegments: mobile ? 4 : 7 });
    g = toCreasedNormals(g, .7); g.computeBoundingBox();
    // tampas 100% planas: sem isso a triangulação aparece no reflexo
    const P = g.attributes.position, Q = g.attributes.normal, z0 = g.boundingBox.min.z, z1 = g.boundingBox.max.z;
    for (let i = 0; i < P.count; i += 3) for (const z of [z0, z1]) if ([0, 1, 2].every(j => Math.abs(P.getZ(i + j) - z) < 1e-3)) for (let j = 0; j < 3; j++) Q.setXYZ(i + j, 0, 0, z === z1 ? 1 : -1);
    const c = g.boundingBox.getCenter(new THREE.Vector3()), front = g.boundingBox.max.z;
    g.translate(-c.x, -c.y, -front);
    const m = new THREE.Mesh(g, letterMat.clone()); m.material.envMap = env; m.material.transparent = true; m.material.userData.env = letterMat.userData.env; mats.push(m.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.userData = { x: c.x - BOX.x, y: c.y - BOX.y }; word.add(m); return m;
  }).sort((a, b) => a.userData.x - b.userData.x);

  // tijolo principal
  const orange = phys({ color: 0xe04e04, roughness: .55, specularIntensity: .25, clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: .9 });
  const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
  const poster = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}reel-poster.jpg`); poster.colorSpace = THREE.SRGBColorSpace;
  const face = faceOf(orange, poster, 1280 / 538);
  // só troca a imagem pelo vídeo quando existe quadro de verdade para mostrar: nunca tela preta
  let live = false;
  const goLive = () => { if (live || video.readyState < 2) return; live = true; vtex.needsUpdate = true; face.userData.u.uTex.value = vtex; face.userData.u.uVideo.value = 1; };
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(goLive); else video.addEventListener('timeupdate', () => video.currentTime > .05 && goLive());
  // se o celular recusar o início automático (economia de bateria, por exemplo), o primeiro toque libera
  let want = false, asking = false, wait = 0;
  const ask = () => { if (!want || asking || !video.paused) return; asking = true; video.play().catch(() => { wait = performance.now() + 1500; }).finally(() => { asking = false; }); };
  for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, () => { if (want && video.paused) { asking = false; ask(); } }, { passive: true });
  const hero = new Brick(orange, face); scene.add(hero);

  // os 6 tijolos que saem do principal e formam o ícone da muralha
  // [coluna, fiada, meio tijolo?], na ordem em que se soltam
  const kin = [[1, 0, 1], [-1, 0, 1], [.5, 1, 0], [-.5, -1, 0], [-.5, 1, 0], [.5, -1, 0]].map(([cx, cy, half], i) => {
    const b = new Brick(orange, orange); b.visible = false; scene.add(b); return { b, cx, cy, half, i };
  });
  const off = new THREE.Vector3(), tilt = new THREE.Quaternion(), eul = new THREE.Euler();

  // clarão anamórfico, somado sobre a página
  const flare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float a; void main(){ float x = 1. - abs(v.x), y = abs(v.y);
      float s = exp(-y * 38.) * pow(x, 3.) + exp(-y * 160.) * pow(x, 1.6); float g = exp(-dot(v * vec2(3.4, 2.6), v * vec2(3.4, 2.6)) * 1.6) * .22 * smoothstep(1., .5, y);
      gl_FragColor = vec4((vec3(1., .42, .12) * s + vec3(1., .33, .05) * g) * a, 0.); }`,
  })); flare.renderOrder = 10; flare.frustumCulled = false; scene.add(flare);

  // muralha
  const loader = new THREE.TextureLoader(), dark = new THREE.Color(0x2a282b), hot = new THREE.Color(ORANGE);
  const wall = tiles.map((t, i) => {
    const body = t.accent ? orange.clone() : phys({ color: dark.clone(), roughness: .4, clearcoat: 1, clearcoatRoughness: .12 });
    if (t.accent) { body.envMap = env; body.userData.env = .9; mats.push(body); }
    if (t.client) {
      if (!t.accent) { body.userData.env = .13; body.clearcoat = .45; body.clearcoatRoughness = .5; body.roughness = .6; } // pouco reflexo e um tom próprio: as logos leem igual de ponta a ponta
      let f = body;
      if (t.logo) {
        const tex = loader.load(`${import.meta.env.BASE_URL}clientes/${t.logo}.png`, x => { t.ready = true; renderer.initTexture(x); });
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; f = logoMaterial(body, tex); f.userData.env = body.userData.env; mats.push(f);
      }
      const b = new Brick(body, f); b.visible = false; scene.add(b);
      return { ...t, src: t, b, body, f, base: body.color.clone(), hov: 0, scr: 0, cap: 0, tx: 0, ty: 0, r: [rnd(i), rnd(i + 40), rnd(i + 80)] };
    }
    const tex = loader.load(`${import.meta.env.BASE_URL}thumbs/${t.work.id}.jpg`, x => { t.ready = true; renderer.initTexture(x); });
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const f = faceOf(body, tex, aspect(t.work), t.work.bars || 1);
    f.clearcoatRoughness = .08; f.userData.env = .6;
    const b = new Brick(body, f); b.visible = false; scene.add(b);
    return { ...t, src: t, b, body, f, base: dark, hov: 0, scr: 0, cap: 0, tx: 0, ty: 0, r: [rnd(i), rnd(i + 40), rnd(i + 80)] };
  });

  // No toque a página rola fora do JavaScript, então nada que role pode ser desenhado aqui: o 3D cuida só dos
  // trechos em que a tela está parada (logo, ícone, abertura do reel) e depois entrega para o HTML e desliga.
  let stick = innerHeight, held = 0, off3d = false;
  let W = 1, H = 1, time = 0, vel = 0, px = 0, py = 0, screen = 0, flash = 0, flareA = 0, landed = false, feat = false, shown = -1, lastY = scrollY, glow = 0;
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; }, { passive: true });

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; stick = slots.storySec.firstElementChild.offsetHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.75 : 2)); renderer.setSize(W, H, false);
    cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(FOV * Math.PI / 360);
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  const rect = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - W / 2, y: H / 2 - r.top - r.height / 2, w: r.width, h: r.height, top: r.top }; };
  const haze = document.querySelector('.haze'), say = document.querySelector('.lines'), hint = document.querySelector('.reel-hint'), last = {};
  const css = (el, k, v) => { if (last[k] !== v) el.style.setProperty(k, last[k] = v); };

  function frame(dt, intro) {
    dt = Math.min(dt, .05); time += dt;
    const vh = touch ? stick : innerHeight, y = scrollY; // no celular, a barra do navegador não pode mexer nos cards
    vel = damp(vel, clamp((y - lastY) / Math.max(dt, .001) / 4000, -1, 1), 7, dt); lastY = y;
    px = damp(px, mouse.x, 4, dt); py = damp(py, mouse.y, 4, dt);

    // ---------- posições medidas no HTML ----------
    const wr = slots.word.getBoundingClientRect(), k = wr.width / BOX.w;
    const wx = u => wr.left + u * k - W / 2, wy = v => H / 2 - wr.top - v * k;
    const rs = rect(slots.story), rr = rect(slots.reel), rg = rect(slots.grid);
    const storyR = slots.storySec.getBoundingClientRect(), reelR = slots.reelSec.getBoundingClientRect();
    const leave = clamp(y / vh);                                             // logo -> texto
    const inStory = clamp(-storyR.top / Math.max(1, storyR.height - vh));     // dentro do texto
    const a = smooth((leave - .06) / .94);
    const b = smooth((inStory - .62) / .38);                                  // texto -> reel
    const travel = reelR.bottom - vh * .72, c = touch ? 0 : smooth(1 - (rg.top - vh * .34) / Math.max(1, rg.top - travel - vh * .06)); // reel -> muro

    if (touch) vel = px = py = 0;

    // ---------- letras ----------
    word.visible = wr.bottom > -vh * .9 && leave < 1.2;
    if (word.visible) letters.forEach((m, i) => {
      const n = letters.length, far = (n - 1 - i) / n;
      const t0 = reduced ? 1 : clamp((intro - .1 - i * .03) / 1.3), i0 = 1 - (1 - t0) ** 3.2;
      const l = smooth((leave * 1.75 - far * .55));
      const nudge = reduced ? 0 : Math.max(0, Math.sin(clamp((intro - 1.62 - far * .16) / .5) * Math.PI)) * (1 - far) * .03;
      // entra 0 -> 100 vindo do fundo; na saída some por volta de 35 graus, antes de deitar
      const o = smooth(t0 / .75) * (1 - smooth(l / .4)); m.material.opacity = o; m.visible = o > .004;
      m.scale.set(k, -k, k);
      m.position.set(wx(m.userData.x) + px * -6, wy(m.userData.y) - (1 - i0) * 40 - l * vh * .1, -(1 - i0) * 1100 - l * 1300);
      m.rotation.set((1 - i0) * -1.25 - l * 1.5 + py * .05, px * .09 + l * (rnd(i) - .5) * 1.2 + nudge, l * (rnd(i + 9) - .5) * .5 - nudge * .4);
    });

    // ---------- tijolo principal ----------
    const drop = reduced ? 1 : clamp((intro - 1.05) / .58), fall = drop * drop * drop;
    const after = Math.max(0, intro - 1.63), bounce = reduced ? 0 : Math.abs(Math.sin(after * 9)) * Math.exp(-after * 9) * 9;
    const k0 = { x: wx(TILE.x + TILE.w / 2 - BOX.x) + px * -6, y: wy(TILE.y + TILE.h / 2 - BOX.y) + (1 - fall) * vh * .9 + bounce, w: TILE.w * k, h: TILE.h * k, d: 16.8 * k, r: TILE.r * k, b: 2.4 * k };
    const S = (r, d, rad, bev) => ({ ...r, d, r: rad, b: bev });
    // k1: o tijolo central do ícone, na proporção do "_" da logo; o ícone inteiro ocupa a largura do slot
    const gap1 = rs.w * .032, bw = (rs.w - gap1) / 2, bh = bw * TILE.h / TILE.w;
    const k1 = S({ ...rs, w: bw, h: bh }, bh * .74, bh * TILE.r / TILE.h, bh * .1), k2 = S({ ...rr, y: Math.max(rr.y, 0) }, rr.h * .16, Math.min(30, rr.h * .09), 7), k3 = S(rg, 74, mobile ? 14 : 20, 5);
    const v = {}; for (const q of ['x', 'y', 'w', 'h', 'd', 'r', 'b']) v[q] = mix(mix(mix(k0[q], k1[q], a), k2[q], b), k3[q], c);
    const arc = Math.sin(a * Math.PI) * vh * .32 - Math.sin(b * Math.PI) * vh * .5 - Math.sin(c * Math.PI) * vh * .38;
    const idle = a * (1 - b), T = reduced ? 0 : time;
    const spin = Math.min(inStory / .8, 1) * Math.PI * 1.15;
    hero.setSize(v.w, v.h, v.d, v.r, v.b);
    hero.position.set(v.x + Math.sin(a * Math.PI) * W * -.06, v.y + Math.sin(T * .9) * 10 * idle, arc - v.d / 2 * (1 - idle));
    hero.rotation.set(
      mix(0, .34 - inStory * .62, idle) + Math.sin(c * Math.PI) * -.5 + py * mix(.05, .16, idle) * (1 - c) - vel * .25 * (1 - c),
      a * Math.PI * 2 * (1 - 0) - idle * (.62 - spin * .34) + px * mix(.09, .22, idle) * (1 - c) - Math.sin(c * Math.PI) * .4,
      idle * (.12 - inStory * .2) + Math.sin(T * .7) * .02 * idle + (1 - drop) * -.7);
    // ---------- ícone: multiplica na chegada, une na saída ----------
    const m = { w: mix(k0.w, k1.w, a), h: mix(k0.h, k1.h, a), d: mix(k0.d, k1.d, a), r: mix(k0.r, k1.r, a), b: mix(k0.b, k1.b, a) }, g = m.w * gap1 / bw;
    for (const n of kin) {
      const born = clamp((leave - .4 - n.i * .045) / .34), back = clamp((inStory - .6 - (5 - n.i) * .018) / .16);
      const e = smooth(born) * (1 - smooth(back)); n.b.visible = e > .002; if (!n.b.visible) continue;
      const w = n.half ? (m.w - g) / 2 : m.w, x = n.half ? n.cx * (m.w / 2 + g + w / 2) : n.cx * (m.w + g), arcZ = Math.sin(e * Math.PI);
      // nasce atrás do principal, abre para o lado e encaixa vindo de trás
      off.set(x * e, n.cy * (m.h + g) * e, -arcZ * m.d * 1.35 + Math.min(0, v.d - m.d) / 2 * (1 - e) + Math.sin(T * 1.3 + n.i * 1.9) * m.d * .035 * e * idle);
      n.b.setSize(mix(m.w * .94, w, smooth(e * 1.6)), mix(m.h * .94, m.h, e), mix(m.d * .94, m.d, e), m.r, m.b);
      tilt.setFromEuler(eul.set(n.cy * arcZ * -.55, Math.sign(n.cx) * arcZ * .7, 0));
      n.b.position.copy(off.applyQuaternion(hero.quaternion)).add(hero.position); n.b.quaternion.copy(hero.quaternion).multiply(tilt);
    }
    const wantScreen = b > .8 ? 1 : b < .55 ? 0 : screen > .5 ? 1 : 0, was = screen;
    screen = step(screen, wantScreen, dt / .4);
    if (was < .3 && screen >= .3 && wantScreen) flash = .2, flareA = 1.1;
    if (!landed && drop >= 1 && !reduced) landed = true, flareA = 1.5;
    flash = damp(flash, 0, 3, dt); flareA = damp(flareA, 0, 2.2, dt);
    face.userData.u.uScreen.value = screen; face.userData.u.uFlash.value = flash; face.userData.fit(v.w, v.h);
    const home = c > .97; if (home !== feat) slots.grid.classList.toggle('lit', feat = home);
    face.userData.u.uShade.value = damp(face.userData.u.uShade.value, home && slots.grid.matches(':hover,:focus-visible') ? 1 : 0, 8, dt);
    if (touch) { // tela aberta: o vídeo do HTML assume; o 3D espera uns quadros por baixo para não piscar
      const hand = b > .9995 && screen >= 1; held = hand ? held + 1 : 0;
      if (held < 2) slots.reel.classList.toggle('on', hand);
      hero.visible = held < 6;
    }
    const visible = touch ? rr.top > -rr.h : hero.position.y > -H && hero.position.y < H;
    want = visible && a > .3 || !live; if (!want) { if (!video.paused && !asking) video.pause(); } else if (performance.now() > wait) ask();

    // ---------- muralha ----------
    let near = 0;
    for (const w of wall) {
      const r = rect(w.el), i = w.b;
      const p = reduced ? 1 : clamp((vh * 1.18 - r.top - (w.r[0] * .16 + (r.x / W + .5) * .14) * vh) / (vh * .56));
      i.visible = p > 0 && r.top > -r.h - 200 && r.top < vh * 1.3;
      if (!i.visible) continue;
      near = 1;
      const e = smooth(p), q = 1 - e, hv = w.src.hover ? 1 : 0;
      w.hov = damp(w.hov, hv, 9, dt);
      w.tx = damp(w.tx, hv * (w.src.mx || 0), 8, dt); w.ty = damp(w.ty, hv * (w.src.my || 0), 8, dt);
      const d = 74, side = r.x + (w.r[1] - .5) * W * .3 > 0 ? 1 : -1;
      const settle = Math.sin(clamp((p - .82) / .18) * Math.PI) * -16;
      i.setSize(r.w, r.h, d, w.client ? r.h * .27 : mobile ? 14 : 20, w.client ? 7 : 5); w.f.userData.fit?.(r.w, r.h);
      i.position.set(r.x + side * q * W * (.18 + w.r[1] * .3), r.y - q * vh * (.25 + w.r[2] * .3), -d / 2 - q * 1500 + Math.sin(e * Math.PI) * 420 + settle + w.hov * 64 - Math.abs(vel) * 60 * w.r[2]);
      i.rotation.set(q * (w.r[2] * 2.4 + .8) - w.ty * .13 - vel * .16, side * q * (1.2 + w.r[0] * 2.2) + w.tx * .15, q * (w.r[1] - .5) * 2.4);
      // o vídeo já vem aceso na face; o fade curto só cobre a thumb ainda carregando
      w.scr = step(w.scr, w.src.ready ? 1 : 0, dt / .25);
      const landed = p > .97; if (w.lit !== landed) w.el.classList.toggle('lit', w.lit = landed);
      w.cap = damp(w.cap, w.hov, 8, dt);
      w.body.color.copy(w.base).lerp(hot, w.hov); w.f.color.copy(w.body.color);
      w.body.emissive.copy(hot).multiplyScalar(w.hov * (w.client ? .12 : .35));
      if (w.client) { if (!w.accent) w.body.emissive.addScalar(.021 * (1 - w.hov)); w.f.emissive.copy(w.body.emissive); if (w.logo) w.f.userData.u.uOn.value = w.scr; continue; }
      const u = w.f.userData.u; u.uScreen.value = w.scr; u.uFlash.value = w.hov * .05; u.uShade.value = w.cap;
    }

    // ---------- luz ----------
    // na muralha a luz fica parada: só o card sob o mouse reage
    const lx = px * (1 - c), ly = py * (1 - c);
    const on = reduced ? 1 : smooth((intro - .05) / 1.1);
    key.intensity = 2.9 * on; rim.intensity = 2.4 * on; fill.intensity = .55 * on;
    key.position.set(lx * W * .42 - W * .12, H * .62 - ly * H * .3, 1500); key.target.position.set(lx * W * .16, -ly * H * .08, -100);
    ember.position.set(hero.position.x - v.w * .1, hero.position.y + v.h * .55, hero.position.z + v.d * .5 + 14 * k * (1 - a));
    ember.distance = mix(120 * k, 900, a); ember.intensity = (reduced ? 1 : fall) * mix(2.4, 0, a) + flareA * 3;
    for (const m of mats) { m.envMapIntensity = m.userData.env * on; m.envMapRotation.set(inStory * .5, lx * .35 + inStory * 1.4 + a * .6, 0); }
    flare.position.set(hero.position.x, hero.position.y, hero.position.z + v.d); flare.scale.set(W * 1.5, H * .55, 1);
    flare.material.uniforms.a.value = flareA * .8; flare.visible = flareA > .01;

    glow = damp(glow, .1 * (reduced ? 1 : fall) + idle * .16 + flareA * .1, 5, dt);
    css(haze, '--glow', glow.toFixed(3)); css(haze, '--lx', px.toFixed(3));
    css(haze, '--bx', (hero.position.x + W / 2).toFixed(0) + 'px'); css(haze, '--by', (H / 2 - hero.position.y).toFixed(0) + 'px');
    css(say, '--say', clamp(1 - (inStory - .6) / .16).toFixed(3));
    css(hint, '--hint', ((touch ? held > 0 : b > .97 && c < .02) ? 1 : 0));
    // as letras só existem quando há luz: evita a silhueta preta no primeiro instante
    const veil = clamp(on * 6); if (veil !== shown) canvas.style.opacity = shown = veil;
    const idle3d = !hero.visible && flareA < .01;
    if (idle3d !== off3d) canvas.style.visibility = (off3d = idle3d) ? 'hidden' : '';
    if (!off3d) renderer.render(scene, cam);
  }
  // aquece shaders, sombras e geometrias para o primeiro scroll não engasgar
  for (const w of wall) { w.b.visible = true; w.b.setSize(300, 200, 74, 20, 5); } hero.setSize(300, 200, 74, 20, 5); for (const n of kin) { n.b.visible = true; n.b.setSize(300, 200, 74, 20, 5); } key.intensity = ember.intensity = rim.intensity = 1;
  renderer.render(scene, cam); for (const w of [...wall, ...kin]) w.b.visible = false; renderer.clear();
  return { frame, renderer, hero, wall, state: () => ({ screen }) };
}
