import { ri, clamp, mean, C } from '../util.js';

const ray = (cx, cy, deg, len) => { const a = deg * Math.PI / 180; return [cx + len * Math.cos(a), cy - len * Math.sin(a)]; };
// Angle wedge with an arc, base rotated by `base` degrees.
function wedge(base, deg, color) {
  const [ax, ay] = ray(100, 100, base, 80), [bx, by] = ray(100, 100, base + deg, 80);
  const [p, q] = ray(100, 100, base, 26), [r, s] = ray(100, 100, base + deg, 26);
  return `<path d="M100 100L${p} ${q}A26 26 0 0 0 ${r} ${s}Z" fill="${color}" opacity=".55"/>
    <path d="M${ax} ${ay}L100 100L${bx} ${by}" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="100" cy="100" r="7" fill="${color}" class="o"/>`;
}

export default {
  id: 'angle', title: 'Bend It', skills: { perception: .6, spatial: .4 }, level: 2, mins: 2,
  blurb: 'Copy an angle by eye. The model is tilted, so you can’t just line them up.',
  rules: ['The left card shows a target angle, turned to a random tilt.', 'Bend the arm on the right card to the same opening — drag it, or use the slider and arrow keys.', 'Press “Match it” to compare. Five angles in all.'],
  scoring: 'A perfect match scores 100; each degree off costs 4 points. Your score is the average of five rounds.',
  tip: 'Compare against a right angle: is the target more or less than a square corner, and by how much?',
  art: `<path d="M20 70H100" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/><path d="M20 70L78 22" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/><path d="M50 70A30 30 0 0 0 43 51" fill="none" stroke="${C.cobalt}" stroke-width="8"/><circle cx="20" cy="70" r="7" fill="${C.cobalt}" class="o"/>`,

  mount(stage, ctx) {
    const scores = [], errs = [];
    let round = 0, target, tilt, val, done;
    stage.innerHTML = `
      <div class="pair">
        <figure><svg class="board" viewBox="0 0 200 200" role="img" aria-label="Target angle"></svg><figcaption>Target</figcaption></figure>
        <figure><svg class="board grab" viewBox="0 0 200 200" aria-label="Your angle. Drag to bend."></svg><figcaption>Yours</figcaption></figure>
      </div>
      <div class="controls wide">
        <label class="sr" for="ang-r">Your angle</label>
        <input id="ang-r" type="range" min="5" max="175" step="1" aria-valuetext="Adjust your angle">
        <button class="btn primary" type="button">Match it</button>
      </div>`;
    const [tSvg, ySvg] = stage.querySelectorAll('svg'), range = stage.querySelector('input'), go = stage.querySelector('.btn.primary');
    const drawMine = () => ySvg.innerHTML = wedge(0, val, C.tomato);
    const set = v => { if (done) return; val = clamp(Math.round(v), 5, 175); range.value = val; drawMine(); };

    ySvg.addEventListener('pointerdown', e => {
      const toDeg = ev => { const r = ySvg.getBoundingClientRect(); const x = (ev.clientX - r.left) / r.width * 200 - 100, y = 100 - (ev.clientY - r.top) / r.height * 200; return Math.atan2(Math.max(y, 0), x) * 180 / Math.PI; };
      set(toDeg(e));
      ySvg.setPointerCapture(e.pointerId);
      const move = ev => set(toDeg(ev));
      ySvg.addEventListener('pointermove', move);
      ySvg.addEventListener('pointerup', () => ySvg.removeEventListener('pointermove', move), { once: true });
    });
    range.addEventListener('input', () => set(+range.value));
    go.addEventListener('click', () => {
      if (done) return;
      done = true; go.disabled = range.disabled = true;
      const err = Math.abs(val - target);
      errs.push(err); scores.push(clamp(100 - 4 * err, 0, 100));
      ySvg.innerHTML = wedge(0, target, C.mint) + wedge(0, val, C.tomato);
      ctx.say(`Target ${target}°, yours ${val}° — ${err === 0 ? 'dead on!' : `${err}° ${val > target ? 'too wide' : 'too narrow'}.`}`, err <= 5 ? 'good' : '');
      round++;
      if (round < 5) ctx.next('Next angle', setup);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`Average miss: ${mean(errs).toFixed(1)}°`, `Closest: ${Math.min(...errs)}° off`]));
    });

    function setup() {
      done = false; go.disabled = range.disabled = false;
      target = ri(15, 165); tilt = ri(-60, 60);
      tSvg.innerHTML = `<g transform="rotate(${-tilt} 100 100)">${wedge(0, target, C.cobalt)}</g>`;
      set(target > 90 ? ri(20, 50) : ri(130, 160));
      ctx.status(`Angle ${round + 1} of 5`); ctx.say('');
      range.focus();
    }
    ctx.hint(this.tip);
    setup();
  },
};
