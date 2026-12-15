// Shared game frame: intro → play → result. Games only see `ctx`.
import { esc } from './util.js';
import { record, best, markDaily } from './store.js';
import { SKILLS } from './profile.js';
import { primary } from './games/index.js';

export const skillOf = g => SKILLS.find(s => s.id === primary(g));
const dotsFor = n => `<span class="lvl" aria-label="Difficulty ${n} of 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
export const meta = g => `${dotsFor(g.level)}<span>~${g.mins} min</span>`;
export const art = (g, cls = 'art') => `<svg class="${cls}" viewBox="0 0 120 90" aria-hidden="true">${g.art}</svg>`;

// opts: { daily: {list, index} | null, onDone(result) }
export function openGame(root, g, opts = {}) {
  let stop = [];
  const sk = skillOf(g), daily = opts.daily;
  const clear = () => { stop.forEach(f => f()); stop = []; };

  root.innerHTML = `<section class="game" style="--c:${sk.color}">
    <header class="gbar">
      <a class="btn ghost" href="${daily ? '#daily' : '#home'}">← ${daily ? 'Daily mix' : 'All games'}</a>
      <div class="gtitle"><h1>${esc(g.title)}</h1><span class="tag">${sk.name}</span></div>
      <p class="status" aria-live="polite"></p>
      <div class="gtools" hidden><button class="btn ghost" data-a="hint">Hint</button><button class="btn ghost" data-a="restart">Restart</button></div>
    </header>
    <div class="stage"></div>
    <p class="say" role="status" aria-live="polite"></p>
    <div class="next"></div>
  </section>`;
  const $ = s => root.querySelector(s), stage = $('.stage'), say = $('.say'), next = $('.next'), tools = $('.gtools');
  let hint = null;

  function intro() {
    clear(); tools.hidden = true; say.textContent = ''; next.innerHTML = ''; $('.status').textContent = daily ? `Daily mix · game ${daily.index + 1} of ${daily.list.length}` : '';
    const b = best(g.id);
    stage.innerHTML = `<div class="intro">
      ${art(g, 'art big')}
      <div>
        <p class="lede">${esc(g.blurb)}</p>
        <h2>How to play</h2><ul class="rules">${g.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <h2>Scoring</h2><p>${esc(g.scoring)}</p>
        <p class="meta">${meta(g)}${b >= 0 ? `<span>Your best: ${b}</span>` : ''}</p>
        <button class="btn primary big" data-a="start">Start</button>
      </div></div>`;
    stage.querySelector('[data-a=start]').focus();
  }

  function start() {
    clear(); tools.hidden = false; say.textContent = ''; next.innerHTML = ''; hint = null;
    stage.innerHTML = '';
    const ctx = {
      status: t => { $('.status').textContent = t; },
      say: (t, tone = '') => { say.textContent = t; say.dataset.tone = tone; },
      next: (label, fn) => {
        next.innerHTML = label ? `<button class="btn primary">${esc(label)} →</button>` : '';
        if (label) { const b = next.firstChild; b.onclick = () => { next.innerHTML = ''; fn(); }; b.focus(); }
      },
      hint: h => { hint = h; },
      timeout: (fn, ms) => { const id = setTimeout(fn, ms); stop.push(() => clearTimeout(id)); },
      frame: fn => { let id; const loop = t => { if (fn(t)) id = requestAnimationFrame(loop); }; id = requestAnimationFrame(loop); stop.push(() => cancelAnimationFrame(id)); },
      key: fn => { const h = e => { if (!e.target.closest('input,textarea')) fn(e); }; addEventListener('keydown', h); stop.push(() => removeEventListener('keydown', h)); },
      finish: (score, details = []) => result(Math.round(score), details),
    };
    g.mount(stage, ctx);
  }

  function result(score, details) {
    clear(); tools.hidden = true; say.textContent = ''; next.innerHTML = '';
    const prev = best(g.id);
    record(g.id, score);
    if (daily) markDaily(g.id);
    const word = score >= 90 ? 'Brilliant' : score >= 75 ? 'Great round' : score >= 55 ? 'Nice work' : score >= 35 ? 'Good practice' : 'Warm-up done';
    const nextDaily = daily && daily.list[daily.index + 1];
    stage.innerHTML = `<div class="result">
      <div class="ring" style="--p:${score}" role="img" aria-label="Score ${score} out of 100"><b>${score}</b><small>/ 100</small></div>
      <div>
        <h2 class="big-h">${word}</h2>
        <ul class="facts">${details.map(d => `<li>${esc(d)}</li>`).join('')}${prev >= 0 ? `<li>${score > prev ? `New personal best (was ${prev})` : `Personal best: ${prev}`}</li>` : '<li>First play — that’s your baseline.</li>'}</ul>
        <div class="row">
          ${nextDaily ? `<a class="btn primary" href="#play-${nextDaily}">Next challenge →</a>` : daily ? '<a class="btn primary" href="#daily">See today’s summary →</a>' : ''}
          <button class="btn ${daily ? '' : 'primary'}" data-a="again">Play again</button>
          <a class="btn" href="#profile">Your profile</a>
          <a class="btn ghost" href="#home">All games</a>
        </div>
      </div></div>`;
    stage.querySelector('.btn').focus();
    opts.onDone?.(score);
  }

  root.querySelector('.game').addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'start' || a === 'again' || a === 'restart') start();
    if (a === 'hint') typeof hint === 'function' ? hint() : (say.textContent = hint || 'No hint for this one — trust your eyes.', say.dataset.tone = '');
  });
  intro();
  return clear;
}
