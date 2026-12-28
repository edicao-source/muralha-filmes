import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { works, rows, aspect, REEL_ASPECT, REEL_ID } from './works.js';
import { clientes } from './clientes.js';
import { BOX, TILE, PATH } from './wordmark.js';

const BASE = import.meta.env.BASE_URL; // funciona na raiz do domínio ou em subpasta (GitHub Pages)
const $ = s => document.querySelector(s), reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(hover:none)').matches; if (touch) document.documentElement.classList.add('touch');
const svg = `<svg viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PATH}"/><rect x="${TILE.x}" y="${TILE.y}" width="${TILE.w}" height="${TILE.h}" rx="${TILE.r}" fill="#f25c05"/></svg>`;
$('.wordmark').innerHTML = $('.nav-logo').innerHTML = svg;

// ---- fecho no desenho da logo
// só a palavra "muralha", com a altura-x igualada à da Manrope
$('.brand').innerHTML = `<svg viewBox="2.8 193 452.7 95" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PATH}"/></svg>`;

// ---- texto que acende com o scroll
const lines = $('.lines'), words = lines.textContent.trim().split(/\s+/);
lines.innerHTML = words.map(w => `<span>${w}</span>`).join(' ');
const spansEl = [...lines.children], story = $('.story');

// ---- muralha em HTML: links reais, o 3D só veste
const wallEl = $('.wall'), small = matchMedia('(max-width:760px)');
const feature = Object.assign(document.createElement('button'), { className: 'tile feature', innerHTML: `<img alt="" src="${BASE}thumbs/${REEL_ID}.jpg"><span class="cap"><b>Reel Muralha</b><i>Assistir com som</i></span>` });
const tiles = works.map(work => {
  const el = document.createElement('a');
  el.className = 'tile'; el.href = `https://www.youtube.com/watch?v=${work.id}`; el.target = '_blank'; el.rel = 'noopener';
  el.innerHTML = `<img alt="" loading="lazy" src="${BASE}thumbs/${work.id}.jpg"><span class="cap"><b>${work.title}</b><i>${work.kind}${work.external ? ', abre no YouTube' : ''}</i></span>`;
  const t = { el, work, hover: false };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') t.hover = true; });
  el.addEventListener('pointerleave', () => { t.hover = false; t.mx = t.my = 0; });
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); t.mx = (e.clientX - r.left) / r.width * 2 - 1; t.my = 1 - (e.clientY - r.top) / r.height * 2; });
  el.addEventListener('focus', () => { t.hover = el.matches(':focus-visible'); }); el.addEventListener('blur', () => { t.hover = false; });
  el.addEventListener('click', e => { if (work.external || e.ctrlKey || e.metaKey) return; e.preventDefault(); play(work.id, `${work.title}. ${work.kind}`, el); });
  return t;
});
tiles.forEach(t => t.el.style.setProperty('--a', aspect(t.work))); feature.style.setProperty('--a', REEL_ASPECT);
const box = (cls, els) => { const d = document.createElement('div'); d.className = cls; d.append(...els); return d; };
function layout() {
  const els = tiles.map(t => t.el), out = [], s = small.matches;
  // no desktop o reel divide a primeira fiada com dois tijolos empilhados
  // no celular o próprio reel, logo acima, já é o primeiro tijolo
  if (!(s && touch)) out.push(s ? box('row', [feature]) : box('row head', [box('pile', els.splice(0, 2)), feature]));
  for (let i = 0; els.length; i++) { const n = s ? rows.small[i % rows.small.length] : rows.wide[i] || 3; out.push(box(`row n${n}`, els.splice(0, n))); }
  wallEl.replaceChildren(...out);
}
// ---- clientes: amarração de parede, com meio tijolo alternando de ponta a cada fiada
const swatch = (logo, name) => {
  const el = document.createElement('div'), t = { el, client: true, logo, accent: false, hover: false };
  el.className = `tile client${logo ? '' : ' half'}`; if (logo) el.innerHTML = `<img alt="${name}" src="${BASE}clientes/${logo}.png">`; else el.setAttribute('aria-hidden', 'true');
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') t.hover = true; });
  el.addEventListener('pointerleave', () => { t.hover = false; t.mx = t.my = 0; });
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); t.mx = (e.clientX - r.left) / r.width * 2 - 1; t.my = 1 - (e.clientY - r.top) / r.height * 2; });
  return t;
};
const logos = clientes.map(c => swatch(...c)), halves = Array.from({ length: 7 }, () => swatch());
// tijolo laranja inteiro fechando a parede, como o "_" no fim da logo
const seal = swatch(); seal.accent = true; seal.el.className = 'tile client accent'; logos.push(seal);
function layClients() {
  const els = logos.map(t => t.el), out = [];
  if (small.matches) for (let i = 0; els.length; i++) { const r = els.splice(0, 2); i % 2 ? r.unshift(halves[i].el) : r.push(halves[i].el); out.push(box('bond', r)); }
  else out.push(box('bond', els.splice(0, 5)), box('bond', [halves[0].el, ...els.splice(0, 4), halves[1].el]), box('bond', els));
  $('.bricks').replaceChildren(...out);
}
layout(); layClients(); small.addEventListener('change', () => { layout(); layClients(); });

// ---- rolagem
const lenis = new Lenis({ lerp: reduced ? 1 : .09, anchors: true });

// ---- player: abre crescendo a partir do tijolo clicado
const dlg = $('.player'), frameEl = $('.frame'); let from = null;
const inset = r => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 20px)`;
function play(id, title, el) {
  from = el; $('.player-title').textContent = title; frameEl.style.backgroundImage = `url(${BASE}thumbs/${id}.jpg)`;
  frameEl.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="${title}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  dlg.showModal(); lenis.stop();
  if (!reduced) dlg.animate([{ clipPath: inset(el.getBoundingClientRect()) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 750, easing: 'cubic-bezier(.7,0,.15,1)' });
}
async function close() {
  frameEl.innerHTML = '';
  if (!reduced && from) await dlg.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: inset(from.getBoundingClientRect()) }], { duration: 480, easing: 'cubic-bezier(.6,0,.1,1)', fill: 'forwards' }).finished.then(a => { dlg.close(); a.cancel(); });
  else dlg.close();
  lenis.start();
}
$('.close').addEventListener('click', close); dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
for (const b of [feature, $('.reel .slot')]) b.addEventListener('click', () => play(REEL_ID, 'Reel Muralha Filmes', b));

// ---- 3D
// iOS e Android só tocam sozinho um vídeo mudo, "inline" e presente na página; por isso ele fica no DOM, invisível
const video = document.createElement('video');
for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'autoplay', 'loop']) video.setAttribute(a, '');
video.muted = video.defaultMuted = true; video.preload = 'auto'; video.tabIndex = -1; video.className = 'reel-source'; video.setAttribute('aria-hidden', 'true');
video.src = `${BASE}reel.mp4`; video.poster = `${BASE}reel-poster.jpg`;
if (touch) $('.reel .slot').append(video); else document.body.append(video);

// ---- celular: os tijolos chegam voando em 3D por CSS, animados pelo próprio navegador; assim rolam colados na página
if (touch) {
  const land = el => el.classList.add('lit');
  const fly = (el, n) => {
    const r = el.getBoundingClientRect(), side = r.left + r.width / 2 > innerWidth / 2 + 4 ? 1 : r.left > innerWidth * .3 ? 1 : n % 2 ? 1 : -1, big = r.width > innerWidth * .6;
    if (reduced || !el.animate || r.bottom < 0) return land(el);
    const sides = Array.from({ length: 6 }, (_, i) => { const s = document.createElement('span'); s.className = 'side'; s.style.transform = `translateZ(${-(i + 1) * 5}px)`; return s; });
    el.prepend(...sides); el.classList.add('fly');
    const P = 'perspective(1100px)', tw = [.5, -.7, .9, -.4][n % 4];
    const a = el.animate([
      { opacity: 0, transform: `${P} translate3d(${side * (big ? 16 : 34)}vw,16vh,-900px) rotateX(74deg) rotateY(${side * 62}deg) rotateZ(${tw * 26}deg)` },
      { opacity: 1, offset: .22 },
      { opacity: 1, transform: `${P} translate3d(0,0,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg)` },
    ], { duration: 1050, delay: (r.left > innerWidth * .4 ? 90 : 0), easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' });
    a.finished.catch(() => {}).then(() => { sides.forEach(s => s.remove()); el.classList.remove('fly'); land(el); });
  };
  const io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting || e.boundingClientRect.top < 0) { io.unobserve(e.target); fly(e.target, all.indexOf(e.target)); } }, { rootMargin: '0px 0px 6% 0px' });
  const all = [feature, ...[...tiles, ...logos, ...halves].map(t => t.el)]; all.forEach(el => { const i = el.querySelector('img'); if (i) i.loading = 'eager'; io.observe(el); });
}
let gl = null;
try {
  const { createScene } = await import('./scene.js');
  gl = createScene({ canvas: $('#gl'), tiles: touch ? [] : [...tiles, ...logos, ...halves], video, reduced, touch, slots: { word: $('.wordmark'), story: $('[data-slot=story]'), reel: $('[data-slot=reel]'), grid: feature, storySec: story, reelSec: $('.reel') } });
} catch (e) { document.documentElement.classList.remove('webgl'); console.warn('Sem WebGL, seguindo com a versão em HTML.', e); }

// ---- refletor que segue o mouse na frase final
const endH = $('.end h2'), spot = { on: false, cx: 0, cy: 0, x: 0, y: 0, a: 0 };
endH.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; if (!spot.on) endH.classList.add('spot'); spot.on = true; spot.cx = e.clientX; spot.cy = e.clientY; });
endH.addEventListener('pointerleave', () => { spot.on = false; });
function moveSpot(dt) {
  if (!spot.on && spot.a < .002) { if (spot.a) { spot.a = 0; endH.classList.remove('spot'); } return; }
  const r = endH.getBoundingClientRect(), x = spot.cx - r.left, y = spot.cy - r.top, f = spot.a < .02 || reduced ? 1 : 1 - Math.exp(-11 * dt);
  spot.x += (x - spot.x) * f; spot.y += (y - spot.y) * f; spot.a += ((spot.on ? 1 : 0) - spot.a) * (1 - Math.exp(-(spot.on ? 7 : 4.5) * dt));
  endH.style.setProperty('--sx', spot.x.toFixed(1) + 'px'); endH.style.setProperty('--sy', spot.y.toFixed(1) + 'px'); endH.style.setProperty('--sa', spot.a.toFixed(3));
}

let last = performance.now(), intro = 0;
function tick(now) {
  const dt = (now - last) / 1000; last = now; lenis.raf(now);
  intro += Math.min(dt, .05);
  document.documentElement.classList.toggle('past', scrollY > innerHeight * .75);
  const r = story.getBoundingClientRect(), p = (innerHeight * .45 - r.top) / (r.height * .5) * (words.length + 1);
  spansEl.forEach((s, i) => s.style.setProperty('--o', Math.min(1, Math.max(.12, p - i)).toFixed(3)));
  moveSpot(Math.min(dt, .05));
  if (!document.hidden) gl?.frame(dt, intro);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
if (import.meta.env.DEV) window.__m = { gl, lenis };
