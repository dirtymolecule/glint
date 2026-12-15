import { shuffle, C } from '../util.js';
import { chiralShape, flipX, flipY, rots, key, drawPoly } from './poly.js';

export default {
  id: 'mirror', title: 'Looking Glass', skills: { spatial: 1 }, level: 2, mins: 2,
  blurb: 'Hold a block shape up to the mirror. Which tile is its true reflection?',
  rules: ['A shape sits beside a mirror line — sometimes on the right, sometimes below.', 'Four tiles appear. Only one is the exact reflection; the rest are the shape turned around.', 'Tap it, or press 1–4. Six mirrors in all.'],
  scoring: 'Your score is the share of the six mirrors you get right.',
  tip: 'The cells touching the mirror stay touching it. Check that edge first, then the far side.',
  art: `<rect class="o" x="16" y="22" width="16" height="16" rx="3" fill="${C.cobalt}"/><rect class="o" x="32" y="22" width="16" height="16" rx="3" fill="${C.cobalt}"/><rect class="o" x="32" y="38" width="16" height="16" rx="3" fill="${C.cobalt}"/><path d="M60 12v66" stroke="var(--ink)" stroke-width="3" stroke-dasharray="5 4"/><rect x="72" y="22" width="16" height="16" rx="3" fill="${C.cobalt}" opacity=".35"/><rect x="88" y="22" width="16" height="16" rx="3" fill="${C.cobalt}" opacity=".35"/><rect x="72" y="38" width="16" height="16" rx="3" fill="${C.cobalt}" opacity=".35"/>`,

  mount(stage, ctx) {
    const sizes = [5, 5, 6, 6, 7, 7];
    let round = 0, right = 0, answer, busy;
    stage.innerHTML = `<div class="board mirrorbox"><svg viewBox="0 0 260 260" role="img" aria-label="Shape and mirror line"></svg></div>
      <div class="options" role="group" aria-label="Choices"></div>`;
    const svg = stage.querySelector('svg'), opts = stage.querySelector('.options');

    function setup() {
      busy = false;
      const vertical = Math.random() < .5;
      let shape, ans, wrong;
      do { // retry shapes too symmetric to give three distinct wrong tiles
        shape = chiralShape(sizes[round]);
        ans = vertical ? flipX(shape) : flipY(shape);
        const seen = new Set([key(ans)]); wrong = [];
        for (const p of shuffle([...rots(shape), vertical ? flipY(shape) : flipX(shape)])) if (!seen.has(key(p)) && wrong.length < 3) { seen.add(key(p)); wrong.push(p); }
      } while (wrong.length < 3);
      const choices = shuffle([ans, ...wrong]);
      answer = choices.indexOf(ans);
      svg.innerHTML = vertical
        ? `<g transform="translate(5 70)">${drawPoly(shape, C.cobalt)}</g><path d="M130 20v220" stroke="var(--ink)" stroke-width="3" stroke-dasharray="6 5"/><rect x="140" y="70" width="110" height="120" rx="12" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 6"/><text x="195" y="135" text-anchor="middle" class="ghost-t">?</text>`
        : `<g transform="translate(70 5)">${drawPoly(shape, C.cobalt)}</g><path d="M20 130h220" stroke="var(--ink)" stroke-width="3" stroke-dasharray="6 5"/><rect x="70" y="140" width="120" height="110" rx="12" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 6"/><text x="130" y="205" text-anchor="middle" class="ghost-t">?</text>`;
      opts.innerHTML = choices.map((c, i) => `<button class="board pickable opt" data-i="${i}" aria-label="Choice ${i + 1}"><svg viewBox="0 0 120 120" aria-hidden="true">${drawPoly(c, C.sun)}</svg><span>${i + 1}</span></button>`).join('');
      ctx.status(`Mirror ${round + 1} of 6`); ctx.say(`Which tile is the reflection across the ${vertical ? 'vertical' : 'horizontal'} line?`);
    }
    function choose(i) {
      if (busy || !(i >= 0 && i < 4)) return;
      busy = true;
      const ok = i === answer, b = opts.children;
      if (ok) right++;
      b[answer].classList.add('win'); if (!ok) b[i].classList.add('miss');
      ctx.say(ok ? 'Mirror-perfect.' : 'Not quite — the highlighted tile is the reflection. The others are turned, not flipped.', ok ? 'good' : '');
      round++;
      ctx.timeout(round < 6 ? setup : () => ctx.finish(right / 6 * 100, [`${right} of 6 correct`]), ok ? 1100 : 2000);
    }
    opts.addEventListener('click', e => { const b = e.target.closest('.opt'); if (b) choose(+b.dataset.i); });
    ctx.key(e => choose(+e.key - 1));
    ctx.hint(this.tip);
    setup();
  },
};
