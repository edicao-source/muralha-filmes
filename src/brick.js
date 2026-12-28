import * as THREE from 'three';

const C = 12, K = 7; // segmentos por canto / por bisel
const dirs = [];
for (let q = 0; q < 4; q++) for (let i = 0; i <= C; i++) {
  const a = (q + i / C) * Math.PI / 2;
  dirs.push([Math.cos(a), Math.sin(a), q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1]);
}
const N = dirs.length, rings = [];
for (let s = -1; s <= 1; s += 2) for (let i = 0; i <= K; i++) {
  const f = (s < 0 ? -1 + i / K : i / K) * Math.PI / 2;
  rings.push([Math.cos(f), Math.sin(f), s]);
}

/** Tijolo arredondado com dimensões reais: muda de tamanho sem deformar cantos nem bisel. */
export class Brick extends THREE.Mesh {
  constructor(body, face) {
    const g = new THREE.BufferGeometry(), n = N * rings.length;
    const nor = new Float32Array((n + N + 1 + 1) * 3), idx = [];
    rings.forEach(([c, s], r) => dirs.forEach(([x, y], i) => nor.set([x * c, y * c, s], (r * N + i) * 3)));
    for (let i = 0; i <= N; i++) nor.set([0, 0, 1], (n + i) * 3);
    nor.set([0, 0, -1], (n + N + 1) * 3);
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, a = r * N + i, b = r * N + j, c = a + N, d = b + N;
      idx.push(a, b, d, a, d, c);
    }
    for (let i = 0; i < N; i++) idx.push(n + N + 1, (i + 1) % N, i);
    const split = idx.length;
    for (let i = 0; i < N; i++) idx.push(n + N, n + i, n + (i + 1) % N);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nor.length), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nor.length / 3 * 2), 2).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    g.addGroup(0, split, 0); g.addGroup(split, idx.length - split, 1);
    super(g, [body, face]);
    this.castShadow = this.receiveShadow = true;
    this.frustumCulled = false;
    this.dim = [];
  }

  setSize(w, h, d, r, b) {
    const o = this.dim;
    if (Math.abs(o[0] - w) + Math.abs(o[1] - h) + Math.abs(o[2] - d) + Math.abs(o[3] - r) + Math.abs(o[4] - b) < .05) return;
    this.dim = [w, h, d, r, b];
    r = Math.min(r, w / 2 - .01, h / 2 - .01); b = Math.min(b, r * .9, d / 2 - .01);
    const { position: P, uv: U } = this.geometry.attributes, p = P.array, u = U.array;
    let k = 0;
    const put = (x, y, z) => { p[k * 3] = x; p[k * 3 + 1] = y; p[k * 3 + 2] = z; u[k * 2] = x / w + .5; u[k * 2 + 1] = y / h + .5; k++; };
    for (const [c, s, side] of rings) for (const [x, y, sx, sy] of dirs) {
      const R = r - b + b * c;
      put(sx * (w / 2 - r) + x * R, sy * (h / 2 - r) + y * R, side * (d / 2 - b) + b * s);
    }
    for (const [x, y, sx, sy] of dirs) put(sx * (w / 2 - r) + x * (r - b), sy * (h / 2 - r) + y * (r - b), d / 2);
    put(0, 0, d / 2); put(0, 0, -d / 2);
    P.needsUpdate = U.needsUpdate = true;
  }
}

/** Material da face: cerâmica quando apagada, tela de vidro quando acesa. */
export function faceMaterial(base, tex, aspect, bars = 1, video = false) {
  const m = base.clone();
  const u = m.userData.u = {
    uTex: { value: tex }, uScreen: { value: 0 }, uFlash: { value: 0 }, uShade: { value: 0 }, uDim: { value: 1 },
    uCrop: { value: new THREE.Vector2(1, 1) }, uVideo: { value: video ? 1 : 0 },
  };
  m.userData.fit = (w, h) => { const a = w / h; a > aspect ? u.uCrop.value.set(1, aspect / a) : u.uCrop.value.set(a / aspect, 1); u.uCrop.value.y *= bars; };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vS; uniform sampler2D uTex; uniform float uScreen, uFlash, uDim, uVideo, uShade; uniform vec2 uCrop;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float on = smoothstep(0., 1., uScreen);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.004), on);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 img = texture2D(uTex, (vS - .5) * uCrop + .5).rgb;
        if (uVideo > .5) img = sRGBTransferEOTF(vec4(img, 1.)).rgb;
        img *= 1. - uShade * .92 * smoothstep(.66, 0., vS.y);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, img * (1. + uFlash * 2.5), on);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular *= 1. - on; reflectedLight.indirectSpecular *= 1. - on;
        clearcoatSpecularDirect *= 1. - on; clearcoatSpecularIndirect *= 1. - on; // vídeo aceso não reflete o estúdio`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= uDim;\n#include <opaque_fragment>');
  };
  return m;
}

/** Face com a logo do cliente embutida na cerâmica: a borda do rebaixo pega luz e sombra. */
export function logoMaterial(base, tex) {
  const m = base.clone(), u = m.userData.u = { uTex: { value: tex }, uOn: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform sampler2D uTex; uniform float uOn; float ink, rim;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ink = texture2D(uTex, vS).a * uOn; rim = (texture2D(uTex, vS + vec2(0., .009)).a - texture2D(uTex, vS - vec2(0., .009)).a) * uOn;
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .55 * max(0., -rim) * (1. - ink)), vec3(.4, .385, .37), ink);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.56, .54, .51), ink) + vec3(.16) * max(0., rim) * (1. - ink);');
  };
  m.customProgramCacheKey = () => 'logo';
  return m;
}
