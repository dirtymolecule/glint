import { rnd, shuffle, mean, reduced, C } from '../util.js';

const ROUNDS = [{ n: 7, k: 2, v: 80 }, { n: 8, k: 3, v: 95 }, { n: 9, k: 3, v: 115 }, { n: 10, k: 4, v: 130 }];

export default {
  id: 'track', title: 'Firefly Follow', skills: { attention: 1 }, level: 2, mins: 2,
  blurb: 'A few fireflies glow, then they all go dark and drift. Keep your eyes on yours.',
  rules: ['Some fireflies glow gold for two seconds — those are yours.', 'They all dim and wander around the jar for a few seconds.', 'When they stop, tap the ones you were following, then press “Check”.'],
  scoring: 'Each round scores the share of your fireflies you find. Your score is the average of four rounds. With reduced motion on, they drift more slowly.',
  tip: 'Track the group, not each firefly: picture a shape stretched between them and watch it bend.',
  art: `<rect class="o" x="22" y="10" width="76" height="72" rx="20" fill="#1b1a2e"/>${[[44, 34, 1], [74, 30, 0], [60, 58, 1], [40, 64, 0], [82, 62, 0]].map(([x, y, g]) => `<circle cx="${x}" cy="${y}" r="7" fill="${g ? C.sun : '#8c8aa8'}"/>`).join('')}`,

  mount(stage, ctx) {
    const scores = [];
    let round = 0, flies = [], targets, phase;
    stage.innerHTML = `<div class="board jar" role="group" aria-label="Jar of fireflies"></div>
      <div class="controls"><button class="btn primary" type="button" disabled>Check</button></div>`;
    const jar = stage.querySelector('.jar'), check = stage.querySelector('.btn.primary');
    const picked = () => flies.filter(f => f.el.getAttribute('aria-pressed') === 'true');
    const place = f => f.el.style.transform = `translate(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px)`;

    function setup() {
      const R = ROUNDS[round], W = jar.clientWidth - 44, H = jar.clientHeight - 44, slow = reduced() ? .6 : 1;
      jar.innerHTML = '';
      targets = new Set(shuffle([...Array(R.n).keys()]).slice(0, R.k));
      flies = Array.from({ length: R.n }, (_, i) => {
        const el = document.createElement('button');
        el.className = 'fly' + (targets.has(i) ? ' glow' : '');
        el.disabled = true; el.setAttribute('aria-label', `Firefly ${i + 1}`); el.setAttribute('aria-pressed', 'false');
        jar.append(el);
        const a = rnd(0, Math.PI * 2), f = { el, x: rnd(0, W), y: rnd(0, H), vx: Math.cos(a) * R.v * slow, vy: Math.sin(a) * R.v * slow };
        place(f); return f;
      });
      phase = 'cue'; check.disabled = true;
      ctx.status(`Round ${round + 1} of 4 · follow ${R.k}`);
      ctx.say(`Remember the ${R.k} glowing fireflies.`);
      ctx.timeout(() => {
        flies.forEach(f => f.el.classList.remove('glow'));
        phase = 'move'; ctx.say('Keep watching…');
        let last = performance.now(), end = last + 5000;
        ctx.frame(t => {
          const dt = Math.min(.05, (t - last) / 1000); last = t;
          for (const f of flies) {
            if (Math.random() < .02) { const a = Math.atan2(f.vy, f.vx) + rnd(-.8, .8), v = Math.hypot(f.vx, f.vy); f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v; }
            f.x += f.vx * dt; f.y += f.vy * dt;
            if (f.x < 0 || f.x > W) { f.vx *= -1; f.x = Math.max(0, Math.min(W, f.x)); }
            if (f.y < 0 || f.y > H) { f.vy *= -1; f.y = Math.max(0, Math.min(H, f.y)); }
            place(f);
          }
          if (t < end) return true;
          phase = 'pick'; flies.forEach(f => f.el.disabled = false); flies[0].el.focus();
          ctx.say(`Tap your ${R.k} fireflies.`);
          return false;
        });
      }, 2000);
    }
    jar.addEventListener('click', e => {
      const b = e.target.closest('.fly');
      if (!b || phase !== 'pick') return;
      const on = b.getAttribute('aria-pressed') !== 'true';
      if (on && picked().length >= ROUNDS[round].k) return ctx.say(`You can pick ${ROUNDS[round].k} — tap one again to unpick it.`);
      b.setAttribute('aria-pressed', on);
      check.disabled = picked().length !== ROUNDS[round].k;
    });
    check.addEventListener('click', () => {
      if (phase !== 'pick') return;
      phase = 'done'; check.disabled = true;
      const k = ROUNDS[round].k, hits = flies.filter((f, i) => targets.has(i) && f.el.getAttribute('aria-pressed') === 'true').length;
      flies.forEach((f, i) => { f.el.disabled = true; if (targets.has(i)) f.el.classList.add('glow'); });
      scores.push(hits / k * 100);
      ctx.say(hits === k ? `All ${k} found — sharp eyes.` : `You found ${hits} of ${k}. The gold ones were yours.`, hits === k ? 'good' : '');
      round++;
      if (round < ROUNDS.length) ctx.next('Next jar', setup);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`Perfect rounds: ${scores.filter(s => s === 100).length} of 4`]));
    });
    ctx.hint(this.tip);
    setup();
  },
};
