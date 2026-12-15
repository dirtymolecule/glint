// Self-checks for the pure game logic. Run: npm test
import assert from 'node:assert/strict';
import { puzzle, count, conflicts } from '../js/games/sudoku.js';
import { chiralShape, flipX, rots, key } from '../js/games/poly.js';
import { walk } from '../js/games/path.js';
import { makeSeq, distractors, tkey } from '../js/games/pattern.js';
import { gapError } from '../js/games/beat.js';
import { _test as area } from '../js/games/area.js';
import { profile } from '../js/profile.js';

for (let n = 0; n < 20; n++) {
  const { sol, g } = puzzle(14);
  assert.equal(conflicts(sol).size, 0, 'solution is valid');
  assert.equal(count([...g]), 1, 'puzzle has one solution');
  g.forEach((v, i) => v >= 0 && assert.equal(v, sol[i]));
}
for (let n = 0; n < 50; n++) {
  const s = chiralShape(6);
  assert.ok(!rots(s).some(r => key(r) === key(flipX(s))), 'mirror is not a rotation');
  const p = walk(10);
  assert.equal(new Set(p).size, 10);
  p.slice(1).forEach((c, i) => assert.ok(Math.abs(c % 4 - p[i] % 4) <= 1 && Math.abs((c >> 2) - (p[i] >> 2)) <= 1, 'path steps are adjacent'));
  const q = makeSeq(1 + (n % 3)), d = distractors(q.ans, q.moving);
  assert.equal(d.length, 3);
  assert.equal(new Set([q.ans, ...d].map(tkey)).size, 4, 'options are distinct');
}
assert.equal(gapError([500, 500], [0, 500, 1000]), 0);
assert.equal(gapError([500, 500], [0, 550]), (0.1 + 1) / 2);
assert.ok(Math.abs(area.polyArea(area.make('blob', 5000)) - 5000) < 1);

const pr = profile([{ g: 'path', s: 80 }, { g: 'glimpse', s: 40 }, { g: 'sudoku', s: 60 }, { g: 'beat', s: 70 }]);
assert.equal(pr.skills.find(s => s.id === 'memory').score, Math.round((80 + 70 * .25) / 1.25));
assert.ok(pr.enough && pr.overall > 0 && pr.plan.length);
assert.equal(profile([{ g: 'path', s: 50 }]).enough, false);

const p3 = profile([{ g: 'mirror', s: 60 }, { g: 'glimpse', s: 50 }, { g: 'pattern', s: 20 }, { g: 'pattern', s: 15 }]);
assert.ok(!p3.weak.some(w => p3.strong.includes(w)), 'no skill is both strong and weak');
// The offline cache must list every site file, or the installed app breaks offline.
import { readFileSync, readdirSync } from 'node:fs';
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const files = ['js', 'js/games', 'icons'].flatMap(d => readdirSync(new URL('../' + d, import.meta.url)).filter(f => f.includes('.')).map(f => `${d}/${f}`));
for (const f of [...files, 'index.html', 'css/site.css', 'manifest.webmanifest']) assert.ok(sw.includes(`'${f}'`), `sw.js caches ${f}`);
console.log('all checks passed');
