import { ri, pick, shuffle, mean, shape, SHAPES, PAL, C } from '../util.js';

const COLS = 5, ROWS = 4;
function scene(n) {
  return shuffle([...Array(COLS * ROWS).keys()]).slice(0, n).map(cell => ({
    x: (cell % COLS + .5) / COLS * 100 + ri(-5, 5), y: (((cell / COLS) | 0) + .5) / ROWS * 100 + ri(-6, 6),
    k: pick(SHAPES), c: pick(PAL), s: 1, rot: ri(0, 3) * 15,
  }));
}
// Returns a description of one change applied to item `it` (mutates it).
function mutate(it) {
  const kind = pick(['colour', 'shape', 'size', 'spot']);
  if (kind === 'colour') it.c = pick(PAL.filter(c => c !== it.c));
  if (kind === 'shape') it.k = pick(SHAPES.filter(k => k !== it.k));
  if (kind === 'size') it.s = Math.random() < .5 ? 1.45 : .62;
  if (kind === 'spot') { it.x += pick([-1, 1]) * 7; it.y += pick([-1, 1]) * 9; }
  return { colour: 'changed colour', shape: 'changed shape', size: 'changed size', spot: 'shifted position' }[kind];
}

export default {
  id: 'change', title: 'Then & Now', skills: { attention: .6, memory: .4 }, level: 2, mins: 2,
  blurb: 'Study a little still life. Blink. One thing is different — find it.',
  rules: ['A scene of shapes appears for a few seconds. Take it all in.', 'After a quick blink, exactly one shape has changed colour, form, size or position.', 'Tap the changed shape. Five scenes, each busier and shorter.'],
  scoring: 'Each correct find is worth 100, or 50 if you used a peek. Your score is the average of five scenes.',
  tip: 'Use “Peek” to see the original scene again for a second (the round is then worth half).',
  art: `${shape('circle', 30, 30, 12, C.tomato)}${shape('triangle', 66, 28, 12, C.sun)}${shape('square', 94, 34, 10, C.cobalt)}${shape('star', 40, 64, 13, C.mint)}${shape('hexagon', 82, 64, 12, C.pink)}<circle cx="82" cy="64" r="20" fill="none" stroke="var(--ink)" stroke-width="3" stroke-dasharray="4 4"/>`,

  mount(stage, ctx) {
    const scores = [];
    let round = 0, before, after, changed, what, phase, peeked;
    stage.innerHTML = `<div class="board scene" role="group" aria-label="Scene"></div>`;
    const box = stage.firstElementChild;
    const draw = (items, clickable) => box.innerHTML = items.map((it, i) =>
      `<button class="item" data-i="${i}" style="left:${it.x}%;top:${it.y}%" aria-label="Shape ${i + 1}" ${clickable ? '' : 'disabled'}><svg viewBox="-30 -30 60 60" aria-hidden="true"><g transform="rotate(${it.rot}) scale(${it.s})">${shape(it.k, 0, 0, 17, it.c)}</g></svg></button>`).join('');

    function setup() {
      peeked = false; phase = 'study';
      before = scene(8 + round * 2);
      after = before.map(o => ({ ...o }));
      changed = ri(0, after.length - 1);
      what = mutate(after[changed]);
      ctx.status(`Scene ${round + 1} of 5`);
      ctx.say('Memorise the scene…');
      draw(before, false);
      ctx.timeout(() => { box.innerHTML = '<p class="blink">blink</p>'; }, 3200 - round * 250);
      ctx.timeout(() => { phase = 'find'; draw(after, true); ctx.say('What changed? Tap it.'); box.querySelector('button').focus(); }, 3200 - round * 250 + 650);
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('.item');
      if (!b || phase !== 'find') return;
      phase = 'done';
      const ok = +b.dataset.i === changed;
      scores.push(ok ? (peeked ? 50 : 100) : 0);
      box.querySelectorAll('.item').forEach(x => x.disabled = true);
      box.children[changed].classList.add('found');
      if (!ok) b.classList.add('miss');
      ctx.say(ok ? `Found it — that shape ${what}.` : `Good try. The circled shape ${what}.`, ok ? 'good' : '');
      round++;
      if (round < 5) ctx.next('Next scene', setup);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`Found ${scores.filter(s => s).length} of 5 changes`, `Peeks used: ${scores.filter(s => s === 50).length}`]));
    });
    ctx.hint(() => {
      if (phase !== 'find') return ctx.say('Peek is available once the scene has changed.');
      peeked = true; phase = 'peek';
      draw(before, false);
      ctx.timeout(() => { phase = 'find'; draw(after, true); }, 1000);
    });
    setup();
  },
};
