import { ri, clamp, shuffle, gridKeys, C } from '../util.js';

const N = 4;
// Random walk through neighbouring cells (diagonals allowed) without revisits.
export function walk(len) {
  for (;;) {
    const path = [ri(0, N * N - 1)];
    while (path.length < len) {
      const c = path.at(-1), x = c % N, y = (c / N) | 0;
      const opts = [];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const nx = x + dx, ny = y + dy, i = ny * N + nx;
        if ((dx || dy) && nx >= 0 && ny >= 0 && nx < N && ny < N && !path.includes(i)) opts.push(i);
      }
      if (!opts.length) break;
      path.push(shuffle(opts)[0]);
    }
    if (path.length === len) return path;
  }
}

export default {
  id: 'path', title: 'Stepping Stones', skills: { memory: 1 }, level: 1, mins: 3,
  blurb: 'Watch a frog hop across the pond, then retrace its route stone by stone.',
  rules: ['Stones light up one after another, tracing a path.', 'When it’s your turn, tap the stones in the same order (arrow keys and Enter work too).', 'Every success adds a stone. Two slips and the round is over.'],
  scoring: 'Your score comes from the longest path you repeat: 3 stones is 13, 10 stones is 100.',
  tip: 'Say the shape out loud: “down, down, across, up-left”. Directions stick better than positions.',
  art: `${[[24, 24], [48, 24], [72, 48], [96, 48], [72, 72]].map(([x, y], i) => `<rect class="o" x="${x - 9}" y="${y - 9}" width="18" height="18" rx="6" fill="${i < 3 ? C.mint : 'var(--paper)'}"/>`).join('')}<path d="M24 24H48L72 48" fill="none" stroke="var(--ink)" stroke-width="3" stroke-dasharray="3 4"/>`,

  mount(stage, ctx) {
    let len = 3, lives = 2, bestLen = 2, path = [], step = 0, phase = 'watch', hintUsed = false;
    stage.innerHTML = `<div class="board pond" role="group" aria-label="Pond of stones">${Array.from({ length: N * N }, (_, i) => `<button class="stone" data-i="${i}" aria-label="Stone ${i + 1}" disabled></button>`).join('')}</div>`;
    const stones = [...stage.querySelectorAll('.stone')], pond = stage.querySelector('.pond');
    gridKeys(pond, N);
    const flash = (i, cls, ms) => { stones[i].classList.add(cls); ctx.timeout(() => stones[i].classList.remove(cls), ms); };
    const setTurn = on => stones.forEach(s => s.disabled = !on);
    const status = () => ctx.status(`${len} stones · ${'♥'.repeat(lives)}${'♡'.repeat(2 - lives)}`);

    function play() {
      phase = 'watch'; step = 0; setTurn(false); status();
      ctx.say('Watch the path…');
      const gap = clamp(620 - len * 25, 420, 620);
      path.forEach((c, k) => ctx.timeout(() => flash(c, 'lit', gap - 120), 600 + k * gap));
      ctx.timeout(() => { phase = 'input'; setTurn(true); stones[path[0] === 0 ? 1 : 0].focus(); ctx.say('Your turn — retrace it.'); }, 600 + path.length * gap);
    }
    function round() { path = walk(len); play(); }

    pond.addEventListener('click', e => {
      const b = e.target.closest('.stone');
      if (!b || phase !== 'input') return;
      const i = +b.dataset.i;
      if (i === path[step]) {
        flash(i, 'ok', 300); step++;
        if (step === path.length) {
          phase = 'wait'; bestLen = Math.max(bestLen, len); setTurn(false);
          if (len === 10) return ctx.timeout(end, 500);
          ctx.say(`Perfect path of ${len}! One more stone…`, 'good'); len++;
          ctx.timeout(round, 900);
        }
      } else {
        phase = 'wait'; lives--; setTurn(false);
        flash(i, 'bad', 700);
        path.forEach((c, k) => ctx.timeout(() => flash(c, 'lit', 280), 500 + k * 300));
        if (!lives) return ctx.timeout(end, 700 + path.length * 300);
        ctx.say(`Not that one — here’s the path again. One heart left.`);
        ctx.timeout(round, 900 + path.length * 300);
      }
    });
    function end() { ctx.finish(clamp((bestLen - 2) / 8 * 100, 0, 100), [`Longest path: ${bestLen < 3 ? 'none yet' : bestLen + ' stones'}`]); }

    ctx.hint(() => {
      if (hintUsed) return ctx.say('You’ve used your replay for this game. ' + this.tip);
      if (phase !== 'input') return ctx.say('Hints unlock on your turn. ' + this.tip);
      hintUsed = true; play();
    });
    round();
  },
};
