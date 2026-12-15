// Polyomino helpers shared by Looking Glass and Turn Table.
import { ri, pick } from '../util.js';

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
export const size = () => ri(5, 7);
