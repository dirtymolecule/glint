import { pick, shuffle, mean, C } from '../util.js';

// Asymmetric glyphs so rotation is visible.
const GLYPH = {
  arrow: 'M-14 6h16v8l14-14-14-14v8h-16z',
  drop: 'M0-16c10 10 14 16 14 22a14 14 0 0 1-28 0c0-6 4-12 14-22z',
  flag: 'M-12-16v32M-12-16h22l-6 8 6 8h-22',
  half: 'M-14 4a14 14 0 0 1 28 0z',
};
const KINDS = Object.keys(GLYPH), COLS = [C.tomato, C.cobalt, C.mint, C.pink];
const SPOTS = { 1: [[0, 0]], 2: [[-22, 0], [22, 0]], 3: [[0, -20], [-22, 18], [22, 18]] };
const ATTRS = ['kind', 'color', 'count', 'turn'];

export const tile = t => `<svg viewBox="-50 -50 100 100" aria-hidden="true">${SPOTS[t.count].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(${t.turn}) scale(${t.count > 1 ? .8 : 1.3})"><path class="o" d="${GLYPH[t.kind]}" fill="${t.kind === 'flag' ? 'none' : COLS[t.color]}" ${t.kind === 'flag' ? `style="stroke:${COLS[t.color]};stroke-width:5"` : ''} stroke-linejoin="round"/></g>`).join('')}</svg>`;
export const tkey = t => ATTRS.map(a => t[a]).join('|');

// Builds a sequence where `n` attributes follow a rule; returns shown tiles, the answer and the changing attributes.
export function makeSeq(n) {
  const moving = shuffle(ATTRS).slice(0, n);
  const kindCycle = shuffle(KINDS).slice(0, pick([2, 3])), colorCycle = shuffle([0, 1, 2, 3]).slice(0, pick([2, 3]));
  const countCycle = pick([[1, 2, 3], [3, 2, 1], [1, 2]]), step = pick([45, 90, -90]);
  const base = { kind: pick(KINDS), color: pick([0, 1, 2, 3]), count: pick([1, 2, 3]), turn: pick([0, 90, 180]) };
  const at = i => ({
    kind: moving.includes('kind') ? kindCycle[i % kindCycle.length] : base.kind,
    color: moving.includes('color') ? colorCycle[i % colorCycle.length] : base.color,
    count: moving.includes('count') ? countCycle[i % countCycle.length] : base.count,
    turn: moving.includes('turn') ? ((base.turn + step * i) % 360 + 360) % 360 : base.turn,
  });
  const seq = Array.from({ length: 6 }, (_, i) => at(i));
  return { shown: seq.slice(0, 5), ans: seq[5], moving };
}
// Three wrong options: the answer with one attribute nudged.
export function distractors(ans, moving) {
  const out = new Map(), tries = shuffle([...moving, ...moving, ...ATTRS]);
  for (let k = 0; out.size < 3 && k < 200; k++) {
    const a = tries[k % tries.length], d = { ...ans };
    if (a === 'kind') d.kind = pick(KINDS.filter(x => x !== ans.kind));
    if (a === 'color') d.color = pick([0, 1, 2, 3].filter(x => x !== ans.color));
    if (a === 'count') d.count = pick([1, 2, 3].filter(x => x !== ans.count));
    if (a === 'turn') d.turn = (ans.turn + pick([90, 180, 270, 45])) % 360;
    if (tkey(d) !== tkey(ans)) out.set(tkey(d), d);
  }
  return [...out.values()];
}
const NAMES = { kind: 'shape', color: 'colour', count: 'how many', turn: 'rotation' };

export default {
  id: 'pattern', title: 'Next Up', skills: { logic: 1 }, level: 2, mins: 3,
  blurb: 'Five tiles follow a hidden rule. Crack it and choose the sixth.',
  rules: ['A row of tiles changes by a rule — shape, colour, how many, or rotation can step along.', 'Pick the tile that comes next. Tap it, or press 1–4.', 'Six puzzles; later rules move more than one thing at once.'],
  scoring: 'A correct answer is worth 100, or 50 after a hint. Your score is the average of six puzzles.',
  tip: 'Check one property at a time across the row: shape, then colour, then count, then rotation.',
  art: `${[[22, 0], [50, 90], [78, 180]].map(([x, r], i) => `<g transform="translate(${x} 45) rotate(${r}) scale(.8)"><path class="o" d="${GLYPH.arrow}" fill="${[C.tomato, C.cobalt, C.mint][i]}"/></g>`).join('')}<text x="104" y="54" text-anchor="middle" font-size="26" font-weight="700" fill="var(--ink)">?</text>`,

  mount(stage, ctx) {
    const scores = [], plan = [1, 1, 2, 2, 3, 3];
    let round = 0, answer, moving, busy, hinted;
    stage.innerHTML = `<div class="board seq" aria-label="Sequence"></div><div class="options" role="group" aria-label="Choices"></div>`;
    const seq = stage.querySelector('.seq'), opts = stage.querySelector('.options');

    function setup() {
      busy = false; hinted = false;
      const s = makeSeq(plan[round]); moving = s.moving;
      const choices = shuffle([s.ans, ...distractors(s.ans, s.moving)]);
      answer = choices.indexOf(s.ans);
      seq.innerHTML = s.shown.map(tile).map(t => `<div class="tile">${t}</div>`).join('') + '<div class="tile q">?</div>';
      opts.innerHTML = choices.map((c, i) => `<button class="board pickable opt" data-i="${i}" aria-label="Choice ${i + 1}">${tile(c)}<span>${i + 1}</span></button>`).join('');
      ctx.status(`Puzzle ${round + 1} of 6`); ctx.say('What comes next?');
    }
    function choose(i) {
      if (busy || !(i >= 0 && i < opts.children.length)) return;
      busy = true;
      const ok = i === answer;
      scores.push(ok ? (hinted ? 50 : 100) : 0);
      opts.children[answer].classList.add('win'); if (!ok) opts.children[i].classList.add('miss');
      const rule = moving.map(m => NAMES[m]).join(' and ');
      ctx.say(ok ? `Cracked it — the ${rule} ${moving.length > 1 ? 'were' : 'was'} changing.` : `The rule moved the ${rule}. The highlighted tile continues it.`, ok ? 'good' : '');
      round++;
      if (round < 6) ctx.next('Next puzzle', setup);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`${scores.filter(Boolean).length} of 6 solved`]));
    }
    opts.addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) choose(+b.dataset.i); });
    ctx.key(e => choose(+e.key - 1));
    ctx.hint(() => {
      if (busy) return ctx.say(this.tip);
      hinted = true;
      ctx.say(`Hint: watch the ${moving.map(m => NAMES[m]).join(' and ')}. (This puzzle is now worth 50.)`);
    });
    setup();
  },
};
