import { rnd, pick, clamp, C } from '../util.js';

const polyArea = p => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;
const ring = (n, f) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n, r = f(i); return [r * Math.cos(a), r * Math.sin(a)]; });
const KINDS = {
  circle: () => ring(64, () => 1),
  hexagon: () => ring(6, () => 1),
  triangle: () => ring(3, () => 1),
  rect: () => { const k = rnd(.55, 1.8); return [[-k, -1 / k], [k, -1 / k], [k, 1 / k], [-k, 1 / k]]; },
  blob: () => ring(12, () => rnd(.75, 1.2)),
};
// A shape's points scaled to the given area and randomly turned.
function make(kind, area) {
  const p = KINDS[kind](), s = Math.sqrt(area / polyArea(p)), t = rnd(0, Math.PI * 2);
  return p.map(([x, y]) => [s * (x * Math.cos(t) - y * Math.sin(t)), s * (x * Math.sin(t) + y * Math.cos(t))]);
}
export const _test = { polyArea, make };

const RATIOS = [1.3, 1.24, 1.19, 1.15, 1.12, 1.1, 1.08, 1.06];

export default {
  id: 'area', title: 'Bigger Slice', skills: { perception: .6, spatial: .4 }, level: 2, mins: 1,
  blurb: 'Two odd shapes, one choice: which holds more paint?',
  rules: ['Two shapes appear side by side, each a different form.', 'Pick the one with the larger area — tap it, or press ← or →.', 'Eight rounds; the gap shrinks every time.'],
  scoring: 'Your score is the share of rounds you get right. Later rounds are closer calls, so 75% is a strong result.',
  tip: 'Ignore length — long thin shapes look bigger than they are. Imagine squashing each into a circle.',
  art: `<circle class="o" cx="38" cy="45" r="24" fill="${C.pink}"/><polygon class="o" points="74,20 104,62 66,70" fill="${C.cobalt}"/>`,

  mount(stage, ctx) {
    let round = 0, right = 0, big, busy;
    stage.innerHTML = `<p class="ask">Which shape is bigger?</p>
      <div class="pair">${[0, 1].map(i => `<button class="board pickable" data-side="${i}" aria-label="${i ? 'Right' : 'Left'} shape"><svg viewBox="-110 -110 220 220" aria-hidden="true"></svg></button>`).join('')}</div>`;
    const btns = [...stage.querySelectorAll('[data-side]')];

    function choose(side) {
      if (busy) return;
      busy = true;
      const ok = side === big, pct = Math.round((RATIOS[round] - 1) * 100);
      if (ok) right++;
      btns[big].classList.add('win'); if (!ok) btns[side].classList.add('miss');
      ctx.say(ok ? `Yes — ${big ? 'right' : 'left'} was ${pct}% bigger.` : `So close: the ${big ? 'right' : 'left'} one was ${pct}% bigger.`, ok ? 'good' : '');
      round++;
      ctx.timeout(round < RATIOS.length ? setup : () => ctx.finish(right / RATIOS.length * 100, [`${right} of ${RATIOS.length} correct`, 'Smallest gap: 6%']), 1300);
    }
    btns.forEach(b => b.addEventListener('click', () => choose(+b.dataset.side)));
    ctx.key(e => { if (e.key === 'ArrowLeft') choose(0); if (e.key === 'ArrowRight') choose(1); });

    function setup() {
      busy = false; big = Math.random() < .5 ? 0 : 1;
      const kinds = Object.keys(KINDS), k0 = pick(kinds), k1 = pick(kinds.filter(k => k !== k0));
      const base = 7600;
      [k0, k1].forEach((k, i) => {
        const pts = make(k, i === big ? base * RATIOS[round] : base);
        btns[i].classList.remove('win', 'miss');
        btns[i].firstElementChild.innerHTML = `<polygon class="o" points="${pts.map(p => p.map(v => clamp(v, -105, 105).toFixed(1)).join(',')).join(' ')}" fill="${[C.pink, C.cobalt][i]}" stroke-linejoin="round"/>`;
      });
      ctx.status(`Round ${round + 1} of ${RATIOS.length}`);
    }
    ctx.hint(this.tip);
    setup();
  },
};
