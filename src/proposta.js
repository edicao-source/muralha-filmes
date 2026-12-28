import { BOX, TILE, PATH } from './wordmark.js';

const WHATS = '5548996331937', MAIL = 'muralha@muralhafilmes.com.br';
const KINDS = ['Institucionais', 'Filmes publicitários', 'Animações', 'Documentários', 'Videoclipes', 'Imagens aéreas de drone', 'Transmissão de eventos (live)', 'Fotografias', 'Fashion films', 'EAD'];
const $ = s => document.querySelector(s), form = $('#formulario'), done = $('.done'), reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (matchMedia('(hover:none)').matches) document.documentElement.classList.add('touch');
$('.nav-logo').innerHTML = `<svg viewBox="${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PATH}"/><rect x="${TILE.x}" y="${TILE.y}" width="${TILE.w}" height="${TILE.h}" rx="${TILE.r}" fill="#f25c05"/></svg>`;
$('.kinds').innerHTML = KINDS.map(k => `<label><input type="checkbox" name="tipo" value="${k}">${k}</label>`).join('');

// ícone pequeno da barra do celular, na mesma ordem do 3D
const R = [[18, 19, 33], [0, 38, 33], [36, 38, 33], [0, 19, 15], [54, 19, 15], [0, 0, 33], [36, 0, 33]];
$('.mini').innerHTML = R.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="16" rx="5"/>`).join('');
const minis = [...$('.mini').children], fields = [...document.querySelectorAll('[data-brick]')];

let wall = null;
import('./muro.js').then(m => { wall = m.createWall($('#muro'), { reduced }); update(); }).catch(e => console.warn('Sem WebGL, seguindo só com o formulário.', e));

const okMail = v => /^\S+@\S+\.\S{2,}$/.test(v);
const filled = f => { const c = f.querySelectorAll('[type=checkbox]'); if (c.length) return [...c].some(x => x.checked); const i = f.querySelector('input,textarea'), v = i.value.trim(); return i.type === 'email' ? okMail(v) : v.length > 1; };
function update() { fields.forEach(f => { const i = +f.dataset.brick, on = filled(f); wall?.set(i, on); minis[i].classList.toggle('in', on); }); }
form.addEventListener('input', e => { update(); const f = e.target.closest('.bad'); if (f && filled(f)) clear(f); });
form.addEventListener('focusin', e => wall?.focus(+(e.target.closest('[data-brick]')?.dataset.brick ?? -1))); form.addEventListener('focusout', () => wall?.focus(-1));

const clear = f => { f.classList.remove('bad'); f.querySelector('.err')?.remove(); const i = f.querySelector('input'); i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); };
function check() {
  let first = null;
  for (const [id, msg] of [['nome', 'Escreva seu nome.'], ['email', 'Escreva um e-mail válido, como nome@empresa.com.br.']]) {
    const i = $('#' + id), f = i.closest('.field'); clear(f); if (filled(f)) continue;
    const p = Object.assign(document.createElement('p'), { className: 'err', id: id + '-erro', textContent: msg }); f.append(p); f.classList.add('bad'); i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', p.id); first ??= i;
  }
  first?.focus(); return !first;
}
function message(b = '') {
  const d = new FormData(form), g = k => (d.get(k) || '').trim();
  const rows = [['Nome', g('nome')], ['E-mail', g('email')], ['Telefone', g('telefone')], ['Tipo de vídeo', d.getAll('tipo').join(', ')], ['Objetivo', g('objetivo')], ['Referência', g('referencia')], ['Site ou Instagram', g('site')]];
  return 'Olá! Quero solicitar uma proposta.\n\n' + rows.filter(r => r[1]).map(([k, v]) => `${b}${k}:${b} ${v}`).join('\n');
}
function send(url, text) { wall?.cheer(); done.textContent = text + ' '; done.append(Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'Abrir de novo' })); done.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); }
form.addEventListener('submit', e => { e.preventDefault(); if (!check()) return; const u = `https://wa.me/${WHATS}?text=${encodeURIComponent(message('*'))}`; window.open(u, '_blank', 'noopener'); send(u, 'Sua mensagem está pronta no WhatsApp. É só tocar em enviar por lá.'); });
$('.by-mail').addEventListener('click', () => { if (!check()) return; const u = `mailto:${MAIL}?subject=${encodeURIComponent('Solicitação de proposta')}&body=${encodeURIComponent(message())}`; location.href = u; send(u, 'Sua mensagem está pronta no seu aplicativo de e-mail. É só enviar por lá.'); });
