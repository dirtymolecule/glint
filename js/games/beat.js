import { rnd, clamp, mean, C } from '../util.js';

// Gaps between beats in ms; the first two rounds are a steady pulse.
const PATTERNS = [[500, 500, 500], [400, 400, 400, 400], [300, 300, 600], [450, 225, 225, 450, 450], [250, 250, 500, 250, 250]];
let ac;
function tone(at = 0, hi = false) {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.frequency.value = hi ? 660 : 440; o.type = 'triangle';
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .2);
  } catch { /* no audio: the drum still flashes */ }
}
// Mean relative timing error between target gaps and played gaps; missing gaps count as fully wrong.
export const gapError = (target, taps) => mean(target.map((g, i) => taps[i + 1] == null ? 1 : Math.min(1, Math.abs(taps[i + 1] - taps[i] - g) / g)));

export default {
  id: 'beat', title: 'Echo Beat', skills: { rhythm: .75, memory: .25 }, level: 2, mins: 2,
  blurb: 'Listen to a little drum pattern, then tap it back with the same feel.',
  rules: ['Press “Listen” to hear and see a short beat (turn your sound on — the drum also flashes).', 'Then tap the drum, or press Space, to play it back. Your first tap starts the clock.', 'The first two rounds keep a steady pulse; the last three have a swing.'],
  scoring: 'We compare the gaps between your taps with the real gaps. Each round scores 100 minus 2.5 points per 1% of average timing error. Your score is the average of five rounds.',
  tip: 'Nod along while listening and count “1 & 2 &”. Tap with the count in your head, not your eyes.',
  art: `<ellipse class="o" cx="60" cy="58" rx="40" ry="16" fill="${C.mint}"/><path class="o" d="M20 58v-16a40 16 0 0 0 80 0v16" fill="${C.mint}"/><ellipse class="o" cx="60" cy="42" rx="40" ry="16" fill="var(--paper)"/>${[30, 46, 54, 70, 86].map(x => `<rect x="${x}" y="12" width="4" height="12" rx="2" fill="var(--ink)"/>`).join('')}`,

  mount(stage, ctx) {
    const scores = [];
    let round = 0, gaps, taps, phase = 'listen';
    stage.innerHTML = `
      <div class="board beatbox">
        <button class="drum" type="button" aria-label="Drum — tap to play"><span></span></button>
        <div class="tl" aria-hidden="true"><div class="row t"></div><div class="row y"></div></div>
      </div>
      <div class="controls"><button class="btn primary" type="button">Listen</button></div>`;
    const drum = stage.querySelector('.drum'), listen = stage.querySelector('.btn.primary'), tl = stage.querySelector('.tl');
    const pulse = () => { drum.classList.remove('hit'); void drum.offsetWidth; drum.classList.add('hit'); };
    const dots = (row, times) => { const span = Math.max(...times, 1); tl.querySelector('.' + row).innerHTML = times.map(t => `<i style="left:${(t / span * 100).toFixed(1)}%"></i>`).join(''); };

    function play() {
      if (phase === 'tap' && taps.length) return;
      phase = 'listening'; listen.disabled = true; tl.querySelector('.y').innerHTML = '';
      let at = 0;
      [0, ...gaps].forEach((g, i) => { at += g; tone(at / 1000, i === 0); ctx.timeout(pulse, at); });
      ctx.say('Listen…');
      ctx.timeout(() => { phase = 'tap'; taps = []; drum.focus(); ctx.say(`Your turn — tap ${gaps.length + 1} beats.`); listen.disabled = false; listen.textContent = 'Listen again'; }, at + 500);
    }
    function tap(e) {
      if (phase !== 'tap') return;
      e.preventDefault();
      const now = performance.now();
      taps.push(now); tone(0, taps.length === 1); pulse();
      if (taps.length === 1) listen.disabled = true;
      ctx.timeout(() => { if (phase === 'tap' && taps.at(-1) === now) score(); }, 2200); // stopped early
      if (taps.length === gaps.length + 1) score();
    }
    function score() {
      phase = 'done'; listen.disabled = true;
      const rel = taps.map(t => t - taps[0]), err = gapError(gaps, rel);
      scores.push(clamp(100 - 250 * err, 0, 100));
      let s = 0; dots('t', [0, ...gaps.map(g => s += g)]); dots('y', rel.slice(0, gaps.length + 1));
      const total = rel.at(-1) - (gaps.slice(0, rel.length - 1).reduce((a, b) => a + b, 0));
      ctx.say(`${Math.round(err * 100)}% off on average${rel.length < gaps.length + 1 ? ` — you tapped ${rel.length} of ${gaps.length + 1} beats. Keep going until the pattern ends.` : `. ${err < .1 ? 'Groovy!' : total < -60 ? 'You rushed a little.' : total > 60 ? 'You dragged a little.' : 'The feel is there — tighten the gaps.'}`}`, err < .12 ? 'good' : '');
      round++;
      if (round < PATTERNS.length) ctx.next('Next beat', setup);
      else ctx.next('See results', () => ctx.finish(mean(scores), [`Best round: ${Math.round(Math.max(...scores))}`]));
    }
    drum.addEventListener('pointerdown', tap);
    drum.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) tap(e); });
    drum.addEventListener('click', e => e.preventDefault());
    listen.addEventListener('click', play);

    function setup() {
      const k = rnd(.9, 1.12);
      gaps = PATTERNS[round].map(g => Math.round(g * k)); taps = [];
      phase = 'listen'; listen.disabled = false; listen.textContent = 'Listen';
      tl.querySelectorAll('.row').forEach(r => r.innerHTML = '');
      ctx.status(`Beat ${round + 1} of 5`); ctx.say('Press Listen when you’re ready.');
      listen.focus();
    }
    ctx.hint(() => phase === 'tap' && !taps.length ? play() : ctx.say(this.tip));
    setup();
  },
};
