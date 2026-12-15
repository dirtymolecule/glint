import { ri, rnd, clamp, mean, PAL, C } from '../util.js';

// Scatter n non-overlapping dots inside w×h.
function scatter(n, w, h) {
  const out = [];
  for (let tries = 0; out.length < n && tries < 5000; tries++) {
    const r = rnd(6, 11), x = rnd(r + 8, w - r - 8), y = rnd(r + 8, h - r - 8);
    if (out.every(d => Math.hypot(d.x - x, d.y - y) > d.r + r + 4)) out.push({ x, y, r, c: PAL[ri(0, 2)] });
  }
  return out;
}

export default {
  id: 'glimpse', title: 'Glimpse', skills: { perception: 1 }, level: 1, mins: 2,
  blurb: 'A burst of dots flashes for under a second. How many did you catch?',
  rules: ['A cluster of dots appears for a split second, then vanishes.', 'Type or nudge your best estimate, then lock it in.', 'Five flashes, each busier and quicker than the last.'],
  scoring: 'An exact answer scores 100. Every 1% you are off costs 3 points. Your score is the average of the five flashes.',
  tip: 'Skip counting one by one: split the field into rough quarters, estimate each, then add.',
  art: `<rect x="10" y="10" width="100" height="70" rx="14" fill="${C.sun}"/>${[[30,30],[48,24],[70,34],[88,26],[36,52],[58,58],[80,56],[94,46],[52,40]].map(([x, y], i) => `<circle class="o" cx="${x}" cy="${y}" r="6" fill="${i % 2 ? C.tomato : C.cobalt}"/>`).join('')}`,

  mount(stage, ctx) {
    const counts = [ri(7, 11), ri(12, 17), ri(16, 24), ri(22, 31), ri(28, 40)];
    const scores = [], errs = [];
    let round = 0, dots = [];
    stage.innerHTML = `
      <div class="board"><svg viewBox="0 0 400 250" role="img" aria-label="Flash area"></svg></div>
      <form class="controls" autocomplete="off">
        <button type="button" class="btn round" data-d="-1" aria-label="One less">−</button>
        <label class="sr" for="gl-n">Your estimate</label>
        <input id="gl-n" class="num" type="number" inputmode="numeric" min="0" max="99" required>
        <button type="button" class="btn round" data-d="1" aria-label="One more">+</button>
        <button class="btn primary" type="submit">Lock it in</button>
      </form>`;
    const svg = stage.querySelector('svg'), form = stage.querySelector('form'), input = form.querySelector('input');
    const draw = (op = 1) => svg.innerHTML = dots.map(d => `<circle class="o" cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="${d.r.toFixed(1)}" fill="${d.c}" opacity="${op}"/>`).join('');
    const lock = on => form.querySelectorAll('button,input').forEach(b => b.disabled = on);

    form.addEventListener('click', e => {
      const d = e.target.closest('[data-d]');
      if (d) input.value = clamp((+input.value || 0) + +d.dataset.d, 0, 99);
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (input.value === '') return ctx.say('Type a number first — any guess counts.');
      const n = counts[round], g = +input.value, err = Math.abs(g - n) / n;
      scores.push(clamp(100 - 300 * err, 0, 100)); errs.push(err);
      lock(true); draw(1);
      ctx.say(g === n ? `Spot on — exactly ${n}.` : `There were ${n}. You said ${g}, ${Math.round(err * 100)}% off.${err < .15 ? ' Nicely close.' : ''}`, err < .15 ? 'good' : '');
      round++;
      if (round < 5) ctx.next('Next flash', flash);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`Average miss: ${Math.round(mean(errs) * 100)}%`, `Exact hits: ${errs.filter(x => x === 0).length} of 5`]));
    });

    function flash() {
      ctx.status(`Flash ${round + 1} of 5`);
      lock(true); input.value = ''; svg.innerHTML = '';
      dots = scatter(counts[round], 400, 250);
      ctx.say('Eyes on the board…');
      ctx.timeout(() => {
        draw();
        ctx.timeout(() => {
          svg.innerHTML = '<text x="200" y="135" text-anchor="middle" class="ghost-t">How many?</text>';
          lock(false); input.focus(); ctx.say('');
        }, 900 - round * 80);
      }, 700);
    }
    ctx.hint(this.tip);
    flash();
  },
};
