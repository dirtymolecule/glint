// Polyomino helpers shared by Looking Glass and Turn Table.
import { pick, shuffle } from '../util.js';

export const norm = cells => {
  const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
export const key = cells => norm(cells).join(' ');
export const rot = cells => norm(cells.map(([x, y]) => [-y, x]));
export const flipX = cells => norm(cells.map(([x, y]) => [-x, y]));
export const flipY = cells => norm(cells.map(([x, y]) => [x, -y]));
export const rots = c => [c, rot(c), rot(rot(c)), rot(rot(rot(c)))];
// True when the mirror image can't be made by turning the shape.
export const chiral = c => !rots(c).some(r => key(r) === key(flipX(c)));

export function grow(n) {
  const cells = [[0, 0]];
  while (cells.length < n) {
    const [x, y] = pick(cells), [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (!cells.some(c => c[0] === x + dx && c[1] === y + dy)) cells.push([x + dx, y + dy]);
  }
  return norm(cells);
}
export function chiralShape(n) { for (;;) { const c = grow(n); if (chiral(c)) return c; } }

// SVG markup for a shape centred in a 120×120 box.
export function drawPoly(cells, fill, size = 120) {
  const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
  const u = Math.min(22, (size - 20) / Math.max(w, h)), ox = (size - w * u) / 2, oy = (size - h * u) / 2;
  return cells.map(([x, y]) => `<rect class="o" x="${(ox + x * u).toFixed(1)}" y="${(oy + y * u).toFixed(1)}" width="${u}" height="${u}" rx="4" fill="${fill}"/>`).join('');
}

// Six rounds of "pick the right tile of four". next(round) draws the model and returns { ans, wrong }.
export function tileRounds(ctx, opts, fill, next, good, bad) {
  let round = 0, right = 0, answer, busy;
  function setup() {
    busy = false;
    const { ans, wrong } = next(round), choices = shuffle([ans, ...wrong]);
    answer = choices.indexOf(ans);
    opts.innerHTML = choices.map((c, i) => `<button class="board pickable opt" data-i="${i}" aria-label="Choice ${i + 1}"><svg viewBox="0 0 120 120" aria-hidden="true">${drawPoly(c, fill)}</svg><span>${i + 1}</span></button>`).join('');
  }
  function choose(i) {
    if (busy || !(i >= 0 && i < 4)) return;
    busy = true;
    const ok = i === answer, b = opts.children;
    if (ok) right++;
    b[answer].classList.add('win'); if (!ok) b[i].classList.add('miss');
    ctx.say(ok ? good : bad, ok ? 'good' : '');
    round++;
    ctx.timeout(round < 6 ? setup : () => ctx.finish(right / 6 * 100, [`${right} of 6 correct`]), ok ? 1100 : 2000);
  }
  opts.addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) choose(+b.dataset.i); });
  ctx.key(e => choose(+e.key - 1));
  setup();
}
