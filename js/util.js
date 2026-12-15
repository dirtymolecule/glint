// Small shared helpers for games and pages.
export const rnd = (a, b) => a + Math.random() * (b - a);
export const ri = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const C = { tomato: '#ff5b3a', cobalt: '#3046ff', sun: '#ffc22e', mint: '#12b886', pink: '#ff6fae', violet: '#8b5cf6' };
export const PAL = Object.values(C);

const pts = (n, cx, cy, r, rot = -90) => Array.from({ length: n }, (_, i) => {
  const a = (rot + 360 * i / n) * Math.PI / 180;
  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const star = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => {
  const a = (-90 + 36 * i) * Math.PI / 180, rr = i % 2 ? r * .45 : r * 1.05;
  return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
}).join(' ');

export const SHAPES = ['circle', 'triangle', 'square', 'diamond', 'star', 'hexagon'];
// One ink-outlined shape as an SVG string. `o` class gives it the ink stroke.
export function shape(k, cx, cy, r, fill, extra = '') {
  if (k === 'circle') return `<circle class="o" cx="${cx}" cy="${cy}" r="${(r * .92).toFixed(1)}" fill="${fill}" ${extra}/>`;
  const p = k === 'triangle' ? pts(3, cx, cy + r * .18, r * 1.12)
    : k === 'square' ? pts(4, cx, cy, r * 1.15, -45)
    : k === 'diamond' ? pts(4, cx, cy, r * 1.12)
    : k === 'hexagon' ? pts(6, cx, cy, r, 0)
    : star(cx, cy, r);
  return `<polygon class="o" points="${p}" fill="${fill}" stroke-linejoin="round" ${extra}/>`;
}

// Arrow-key movement between [data-i] buttons laid out in `cols` columns.
export function gridKeys(el, cols) {
  el.addEventListener('keydown', e => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    const cur = e.target.closest('[data-i]');
    if (!d || !cur) return;
    const next = el.querySelector(`[data-i="${+cur.dataset.i + d}"]`);
    if (next) { e.preventDefault(); next.focus(); }
  });
}
