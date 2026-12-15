import { shuffle, shape, gridKeys, C } from '../util.js';

// 6×6 grid, boxes of 2 rows × 3 columns, six shapes.
const SYM = [['circle', C.tomato], ['triangle', C.cobalt], ['square', C.sun], ['diamond', C.mint], ['star', C.pink], ['hexagon', C.violet]];
const box = i => (((i / 6) | 0) >> 1) * 2 + ((i % 6) / 3 | 0);
const peers = Array.from({ length: 36 }, (_, i) => [...Array(36).keys()].filter(j => j !== i && ((j / 6 | 0) === (i / 6 | 0) || j % 6 === i % 6 || box(j) === box(i))));

export function solved() {
  const rows = shuffle([0, 1, 2]).flatMap(b => shuffle([0, 1]).map(r => b * 2 + r));
  const cols = shuffle([0, 1]).flatMap(s => shuffle([0, 1, 2]).map(c => s * 3 + c));
  const sym = shuffle([0, 1, 2, 3, 4, 5]);
  return Array.from({ length: 36 }, (_, i) => { const r = rows[(i / 6) | 0], c = cols[i % 6]; return sym[(3 * (r % 2) + (r >> 1) + c) % 6]; });
}
// Counts solutions, stopping at `cap`.
export function count(g, cap = 2) {
  const i = g.indexOf(-1);
  if (i < 0) return 1;
  let n = 0;
  for (let v = 0; v < 6 && n < cap; v++) if (!peers[i].some(j => g[j] === v)) { g[i] = v; n += count(g, cap - n); g[i] = -1; }
  return n;
}
export function puzzle(givens = 14) {
  const sol = solved(), g = [...sol];
  for (const i of shuffle([...Array(36).keys()])) {
    if (g.filter(v => v >= 0).length <= givens) break;
    const keep = g[i]; g[i] = -1;
    if (count([...g]) !== 1) g[i] = keep;
  }
  return { sol, g };
}
export const conflicts = g => new Set(g.flatMap((v, i) => v >= 0 && peers[i].some(j => g[j] === v) ? [i] : []));

const glyph = (v, r = 15) => `<svg viewBox="-20 -20 40 40" aria-hidden="true">${shape(SYM[v][0], 0, 0, r, SYM[v][1])}</svg>`;

export default {
  id: 'sudoku', title: 'Shape Sudoku', skills: { logic: .8, spatial: .2 }, level: 3, mins: 6,
  blurb: 'Six shapes, one 6×6 grid. Every row, column and box holds each shape once.',
  rules: ['Fill the grid so each row, each column and each bold 2×3 box contains all six shapes exactly once.', 'Pick a cell, then a shape from the tray. Keys: arrows to move, 1–6 to place, Backspace to clear.', 'Clashes glow red as you go. “Check” marks wrong guesses; “Hint” fills one cell.'],
  scoring: 'Start at 100. Each hint costs 12 and each wrong cell found by Check costs 5, down to a floor of 20. Every puzzle has exactly one solution.',
  tip: 'Look for a row or box missing just one or two shapes — they force themselves in.',
  art: `<rect class="o" x="24" y="9" width="72" height="72" rx="10" fill="var(--paper)"/><path d="M48 9v72M72 9v72M24 33h72M24 57h72" stroke="var(--ink)" stroke-width="2"/>${shape('circle', 36, 21, 8, C.tomato)}${shape('triangle', 84, 21, 8, C.cobalt)}${shape('star', 60, 45, 8, C.pink)}${shape('square', 36, 69, 7, C.sun)}${shape('diamond', 84, 69, 8, C.mint)}`,

  mount(stage, ctx) {
    const { sol, g } = puzzle(14);
    const given = g.map(v => v >= 0), cur = [...g], hinted = new Set(), wrongMarks = new Set();
    let sel = given.indexOf(false), hints = 0, penalties = 0, done = false;
    const t0 = Date.now();
    stage.innerHTML = `
      <div class="board sudoku" role="group" aria-label="Shape Sudoku grid">${Array.from({ length: 36 }, (_, i) => `<button class="cell${i % 6 === 2 ? ' br' : ''}${(i / 6 | 0) % 2 === 1 && i < 30 ? ' bb' : ''}" data-i="${i}"></button>`).join('')}</div>
      <div class="tray" role="group" aria-label="Shapes">${SYM.map((s, v) => `<button class="btn chip" data-v="${v}" aria-label="${s[0]} (key ${v + 1})">${glyph(v, 13)}</button>`).join('')}<button class="btn chip" data-v="-1" aria-label="Clear cell">✕</button></div>
      <div class="controls"><button class="btn" data-a="check" type="button">Check</button><button class="btn" data-a="reset" type="button">Clear my entries</button></div>`;
    const grid = stage.querySelector('.sudoku'), cells = [...grid.children];
    gridKeys(grid, 6);

    function render() {
      const bad = conflicts(cur);
      cells.forEach((c, i) => {
        const v = cur[i];
        c.innerHTML = v >= 0 ? glyph(v) : '';
        c.className = c.className.replace(/ (given|sel|bad|wrong|hint)/g, '') + (given[i] ? ' given' : '') + (i === sel ? ' sel' : '') + (bad.has(i) ? ' bad' : '') + (wrongMarks.has(i) ? ' wrong' : '') + (hinted.has(i) ? ' hint' : '');
        c.setAttribute('aria-label', `Row ${(i / 6 | 0) + 1}, column ${i % 6 + 1}: ${v >= 0 ? SYM[v][0] : 'empty'}${given[i] ? ', fixed' : ''}${bad.has(i) ? ', clashes' : ''}`);
      });
      ctx.status(`${cur.filter(v => v >= 0).length}/36 filled · ${hints} hint${hints === 1 ? '' : 's'}`);
    }
    function put(v) {
      if (done || sel < 0) return;
      if (given[sel]) return ctx.say('That shape is part of the puzzle — pick an empty cell.');
      cur[sel] = v; wrongMarks.delete(sel); hinted.delete(sel);
      render();
      if (cur.every((x, i) => x === sol[i])) finish();
      else if (!cur.includes(-1)) ctx.say('Grid full, but something clashes. Try “Check”.');
    }
    function finish() {
      done = true;
      const secs = Math.round((Date.now() - t0) / 1000);
      ctx.say('Solved! Every row, column and box is complete.', 'good');
      ctx.next('See results', () => ctx.finish(Math.max(20, 100 - 12 * hints - 5 * penalties), [`Solved in ${Math.floor(secs / 60)}m ${secs % 60}s`, `Hints: ${hints} · wrong cells caught: ${penalties}`]));
    }
    grid.addEventListener('click', e => { const c = e.target.closest('.cell'); if (c) { sel = +c.dataset.i; render(); } });
    grid.addEventListener('focusin', e => { const c = e.target.closest('.cell'); if (c && +c.dataset.i !== sel) { sel = +c.dataset.i; render(); c.focus(); } });
    stage.querySelector('.tray').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { put(+b.dataset.v); cells[sel]?.focus(); } });
    grid.addEventListener('keydown', e => {
      if (e.key >= '1' && e.key <= '6') put(+e.key - 1);
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(-1);
    });
    stage.querySelector('.controls').addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (done || !a) return;
      if (a === 'check') {
        const wrong = cur.flatMap((v, i) => v >= 0 && !given[i] && v !== sol[i] && !wrongMarks.has(i) ? [i] : []);
        wrong.forEach(i => wrongMarks.add(i)); penalties += wrong.length;
        ctx.say(wrong.length ? `${wrong.length} cell${wrong.length > 1 ? 's' : ''} marked — swap ${wrong.length > 1 ? 'them' : 'it'} out.` : 'Everything you’ve placed is right so far.', wrong.length ? '' : 'good');
      }
      if (a === 'reset') { cur.forEach((_, i) => { if (!given[i]) cur[i] = -1; }); wrongMarks.clear(); hinted.clear(); ctx.say('Cleared your entries. Same puzzle, fresh start.'); }
      render();
    });
    ctx.hint(() => {
      if (done) return;
      const i = cur[sel] !== sol[sel] && !given[sel] ? sel : cur.findIndex((v, j) => v !== sol[j]);
      if (i < 0) return;
      cur[i] = sol[i]; hinted.add(i); wrongMarks.delete(i); hints++; sel = i;
      ctx.say(`Hint: row ${(i / 6 | 0) + 1}, column ${i % 6 + 1} is a ${SYM[sol[i]][0]}.`);
      render(); cells[i].focus();
      if (cur.every((x, j) => x === sol[j])) finish();
    });
    render();
    cells[sel].focus();
  },
};
