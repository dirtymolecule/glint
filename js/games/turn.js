import { shuffle, pick, C } from '../util.js';
import { chiralShape, flipX, rot, rots, key, drawPoly, tileRounds } from './poly.js';

// Shape plus 3 distinct turned mirror images, or null if the shape is too symmetric.
function makeRound(n) {
  const shape = chiralShape(n);
  const mir = [...new Map(rots(flipX(shape)).map(r => [key(r), r])).values()];
  if (mir.length < 3) return null;
  return { shape, ans: pick([rot(shape), rot(rot(shape)), rot(rot(rot(shape)))]), wrong: shuffle(mir).slice(0, 3) };
}

export default {
  id: 'turn', title: 'Turn Table', skills: { spatial: .7, logic: .3 }, level: 3, mins: 2,
  blurb: 'Spin a shape in your head. Find the one that’s turned — not flipped.',
  rules: ['The shape on the turntable is your model.', 'Exactly one of four tiles is the same shape, just rotated. The other three are mirror images.', 'Tap it, or press 1–4. Six spins in all.'],
  scoring: 'Your score is the share of the six spins you get right.',
  tip: 'Pick one odd bump on the model. Turn the tile until that bump lines up, then check the rest.',
  art: `<circle class="o" cx="60" cy="48" r="34" fill="${C.sun}"/><g transform="rotate(20 60 48)"><rect class="o" x="44" y="30" width="14" height="14" rx="3" fill="${C.tomato}"/><rect class="o" x="58" y="30" width="14" height="14" rx="3" fill="${C.tomato}"/><rect class="o" x="58" y="44" width="14" height="14" rx="3" fill="${C.tomato}"/><rect class="o" x="58" y="58" width="14" height="14" rx="3" fill="${C.tomato}"/></g>`,

  mount(stage, ctx) {
    const sizes = [5, 5, 6, 6, 7, 7];
    stage.innerHTML = `<div class="board turntable"><svg viewBox="0 0 120 120" role="img" aria-label="Model shape"></svg></div>
      <div class="options" role="group" aria-label="Choices"></div>`;
    const svg = stage.querySelector('svg'), opts = stage.querySelector('.options');

    tileRounds(ctx, opts, C.tomato, round => {
      let r; while (!(r = makeRound(sizes[round])));
      svg.innerHTML = `<circle cx="60" cy="60" r="58" fill="var(--sun-soft)"/>${drawPoly(r.shape, C.tomato)}`;
      ctx.status(`Spin ${round + 1} of 6`); ctx.say('Which tile is the model, only turned?');
      return r;
    }, 'Right — same shape, new angle.', 'That one is a mirror image. The highlighted tile is the true turn.');
    ctx.hint(this.tip);
  },
};
