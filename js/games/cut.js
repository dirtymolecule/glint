import { ri, clamp, mean, shuffle, C } from '../util.js';

const TARGETS = [[1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [4, 5], [3, 8], [5, 8], [7, 10], [3, 10]];

export default {
  id: 'cut', title: 'Fair Cut', skills: { perception: .7, spatial: .3 }, level: 1, mins: 2,
  blurb: 'Slice a ribbon at exactly the fraction asked — no rulers allowed.',
  rules: ['Each round shows a ribbon and a target, like “cut at 2/5”.', 'Tap the ribbon, drag the knife, or use the slider and arrow keys to place your cut.', 'Press “Cut here” to see how close you landed.'],
  scoring: 'Each round starts at 100 and loses 5 points per 1% of ribbon length you are off. Your score is the average of five cuts.',
  tip: 'Find the halfway point first, then split that half again — fractions are easier from a landmark.',
  art: `<rect x="12" y="38" width="96" height="14" rx="7" fill="${C.mint}" class="o"/><path d="M44 22v46" stroke="${C.tomato}" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="20" r="6" fill="${C.tomato}" class="o"/>`,

  mount(stage, ctx) {
    const rounds = [[1, 2], ...shuffle(TARGETS).slice(0, 4)];
    const scores = [], errs = [];
    let round = 0, x0, x1, pos, done;
    stage.innerHTML = `
      <p class="ask" aria-live="polite"></p>
      <div class="board"><svg viewBox="0 0 400 140" aria-label="Ribbon. Tap to place your cut."></svg></div>
      <div class="controls wide">
        <label class="sr" for="cut-r">Knife position</label>
        <input id="cut-r" type="range" min="0" max="400" step="1" aria-valuetext="Knife position">
        <button class="btn primary" type="button">Cut here</button>
      </div>`;
    const svg = stage.querySelector('svg'), range = stage.querySelector('input'), go = stage.querySelector('.btn.primary'), ask = stage.querySelector('.ask');
    const frac = () => (pos - x0) / (x1 - x0);

    function draw(reveal) {
      const [a, b] = rounds[round], tx = x0 + (x1 - x0) * a / b;
      svg.innerHTML = `<rect x="${x0}" y="58" width="${x1 - x0}" height="26" rx="13" fill="${C.mint}" class="o"/>
        <g transform="translate(${pos} 0)"><path d="M0 34v76" stroke="${C.tomato}" stroke-width="4" stroke-linecap="round"/><circle cy="28" r="8" fill="${C.tomato}" class="o"/></g>
        ${reveal ? `<path d="M${tx} 46v52" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"/><text x="${tx}" y="128" text-anchor="middle" class="lbl">${a}/${b}</text>` : ''}`;
    }
    const setPos = x => { if (done) return; pos = clamp(x, x0, x1); range.value = Math.round(pos); draw(false); };

    svg.addEventListener('pointerdown', e => {
      const toX = ev => { const r = svg.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * 400; };
      setPos(toX(e));
      const move = ev => setPos(toX(ev));
      svg.setPointerCapture(e.pointerId);
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerup', () => svg.removeEventListener('pointermove', move), { once: true });
    });
    range.addEventListener('input', () => setPos(+range.value));
    go.addEventListener('click', () => {
      if (done) return;
      done = true; go.disabled = range.disabled = true;
      const [a, b] = rounds[round], err = Math.abs(frac() - a / b);
      errs.push(err); scores.push(clamp(100 - 500 * err, 0, 100));
      draw(true);
      ctx.say(`You cut at ${Math.round(frac() * 100)}% — the target was ${Math.round(a / b * 100)}%. ${err < .03 ? 'Surgical.' : err < .07 ? 'Close call.' : 'Your eye will tune in with practice.'}`, err < .05 ? 'good' : '');
      round++;
      if (round < 5) ctx.next('Next ribbon', setup);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`Average miss: ${(mean(errs) * 100).toFixed(1)}% of the ribbon`, `Best cut: ${(Math.min(...errs) * 100).toFixed(1)}% off`]));
    });

    function setup() {
      const len = ri(200, 360);
      x0 = ri(20, 380 - len); x1 = x0 + len; done = false;
      range.min = x0; range.max = x1;
      pos = x0 + len * (Math.random() < .5 ? .08 : .92);
      range.value = Math.round(pos); go.disabled = range.disabled = false;
      const [a, b] = rounds[round];
      ask.innerHTML = `Cut at <b>${a}/${b}</b> from the left`;
      ctx.status(`Cut ${round + 1} of 5`); ctx.say('');
      draw(false);
      range.focus();
    }
    ctx.hint(this.tip);
    setup();
  },
};
