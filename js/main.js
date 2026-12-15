import { GAMES, byId, primary } from './games/index.js';
import { openGame, skillOf, meta, art } from './shell.js';
import { plays, playsOf, best, day, dailyDone, streak, reset, storageOk } from './store.js';
import { SKILLS, profile, trend, MIN_PLAYS, MIN_SKILLS } from './profile.js';
import { esc } from './util.js';

const app = document.getElementById('app');
let closeGame = null, filter = 'all';

// Seeded pick so everyone gets the same mix on the same date.
function seeded(str) { let h = 1779033703; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 3432918353); return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
export function dailyMix(date = day()) {
  const r = seeded(date), pool = [...GAMES], used = new Set(), out = [];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  for (const g of pool) if (out.length < 4 && !used.has(primary(g))) { used.add(primary(g)); out.push(g.id); }
  return out;
}
const featured = () => { const mix = dailyMix(), r = seeded('f' + day()); const rest = GAMES.filter(g => !mix.includes(g.id)); return rest[Math.floor(r() * rest.length)]; };
const todayScore = id => { const p = playsOf(id).filter(p => p.d === day()); return p.length ? p.at(-1).s : null; };

const card = g => { const sk = skillOf(g), b = best(g.id); return `<a class="card" href="#play-${g.id}" style="--c:${sk.color}">
  ${art(g)}<span class="tag">${sk.name}</span><h3>${esc(g.title)}</h3><p>${esc(g.blurb)}</p>
  <p class="meta">${meta(g)}${b >= 0 ? `<span>Best ${b}</span>` : ''}</p></a>`; };

const bars = skills => `<ul class="bars">${skills.map(s => `<li style="--c:${s.color}"><span>${s.name}</span><div class="track"><i style="width:${s.score ?? 0}%"></i></div><b>${s.score ?? '—'}</b></li>`).join('')}</ul>`;
const trendChart = t => t.length ? `<div class="trend" role="img" aria-label="Average score by day">${t.map(x => `<div title="${x.d}: average ${x.s} over ${x.n} games"><i style="height:${Math.max(4, x.s)}%"></i><small>${+x.d.slice(8)}</small></div>`).join('')}</div>` : '';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function progressBlock(full) {
  const ps = plays(), pr = profile(ps), st = streak(), t = trend(ps);
  const note = storageOk() ? 'Your progress stays in this browser only. No account, nothing sent anywhere.' : 'Your browser is blocking local storage, so progress lasts only until you close this tab.';
  if (!ps.length) return `<div class="empty"><svg viewBox="0 0 120 90" class="art" aria-hidden="true"><circle class="o" cx="60" cy="45" r="28" fill="var(--sun)"/><path d="M60 22v46M37 45h46" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/></svg>
    <div><h3>Your record starts with your first game.</h3><p>Finish ${MIN_PLAYS} games across ${MIN_SKILLS} skills and you’ll unlock a skill profile with tips on what to practise.</p><p class="small">${note}</p><a class="btn primary" href="#daily">Play today’s challenge</a></div></div>`;
  const need = Math.max(0, MIN_PLAYS - ps.length), needSk = Math.max(0, MIN_SKILLS - pr.skills.filter(s => s.score != null).length);
  return `<div class="stats">
      <div><b>${st}</b><span>day streak</span></div>
      <div><b>${ps.length}</b><span>games played</span></div>
      <div><b>${pr.enough ? pr.overall : '—'}</b><span>${pr.enough ? pr.level : `play ${[need && plural(need, 'more game'), needSk && plural(needSk, 'new skill')].filter(Boolean).join(' and ')} to unlock`}</span></div>
    </div>
    ${full ? '' : bars(pr.skills)}
    ${t.length > 1 ? `<h3>Average score by day</h3>${trendChart(t)}` : ''}
    <p class="small">${note}</p>
    <div class="row">${full ? '' : '<a class="btn primary" href="#profile">Open your profile</a>'}<button class="btn ghost" data-a="reset">Reset progress</button></div>
    <div class="confirm" hidden><p>Erase every score, streak and profile entry in this browser? This can’t be undone.</p><button class="btn danger" data-a="reset-yes">Yes, erase it</button><button class="btn" data-a="reset-no">Keep my progress</button></div>`;
}

const HERO_ART = `<svg viewBox="0 0 520 470" class="hero-art" role="img" aria-label="Game pieces: a flash of dots, a shape sudoku, an angle, fireflies and a ribbon being cut">
  <circle cx="300" cy="235" r="196" fill="var(--cobalt)"/>
  <circle cx="300" cy="235" r="150" fill="none" stroke="var(--bg)" stroke-width="2" stroke-dasharray="3 10" opacity=".6"/>
  <g class="float f1"><g transform="rotate(-7 150 120)"><rect class="o" x="40" y="40" width="230" height="160" rx="26" fill="var(--sun)"/>
    ${[[80, 82, 'tomato'], [118, 70, 'ink'], [160, 96, 'tomato'], [204, 74, 'ink'], [232, 112, 'tomato'], [92, 136, 'ink'], [136, 150, 'tomato'], [186, 140, 'ink'], [222, 162, 'tomato'], [120, 112, 'ink']].map(([x, y, c]) => `<circle class="o" cx="${x}" cy="${y}" r="11" fill="var(--${c === 'ink' ? 'paper' : c})"/>`).join('')}</g></g>
  <g class="float f2"><g transform="rotate(6 380 300)"><rect class="o" x="270" y="190" width="220" height="220" rx="24" fill="var(--paper)"/>
    <path d="M343 190v220M417 190v220M270 263h220M270 337h220" stroke="var(--ink)" stroke-width="3"/>
    <circle class="o" cx="306" cy="226" r="20" fill="var(--tomato)"/><polygon class="o" points="454,206 476,246 432,246" fill="var(--cobalt)"/>
    <rect class="o" x="362" y="282" width="36" height="36" rx="4" fill="var(--sun)"/><polygon class="o" points="306,352 326,374 306,396 286,374" fill="var(--mint)"/>
    <polygon class="o" points="454,354 460,366 474,368 464,378 466,392 454,385 442,392 444,378 434,368 448,366" fill="var(--pink)"/></g></g>
  <g class="float f3"><path d="M70 420L70 300M70 420L170 380" stroke="var(--ink)" stroke-width="12" stroke-linecap="round"/><path d="M70 360A60 60 0 0 1 126 398L70 420Z" fill="var(--tomato)" opacity=".85"/><circle class="o" cx="70" cy="420" r="13" fill="var(--sun)"/></g>
  <g class="float f1"><rect class="o" x="380" y="40" width="110" height="120" rx="30" fill="#1b1a2e"/>
    <circle cx="414" cy="82" r="9" fill="var(--sun)"/><circle cx="455" cy="70" r="7" fill="#8c8aa8"/><circle cx="440" cy="122" r="9" fill="var(--sun)"/><circle cx="410" cy="132" r="7" fill="#8c8aa8"/></g>
  <path d="M500 220l9 -22 9 22 22 9 -22 9 -9 22 -9 -22 -22 -9z" fill="var(--pink)" class="o spin"/>
</svg>`;

function home() {
  const mix = dailyMix(), done = dailyDone(), f = featured(), fsk = skillOf(f);
  const left = mix.filter(id => !done.includes(id)).length;
  app.innerHTML = `
  <section class="hero band">
    <div class="hero-copy">
      <h1>Small games for a quicker eye and a sharper mind.</h1>
      <p class="lede">Count a flash of dots, follow fireflies, bend an angle, crack a shape sudoku. Each game takes a minute or three, tells you how you did, and adds to a picture of where you shine and what to practise.</p>
      <div class="row"><a class="btn primary big" href="#daily">${left === 0 ? 'See today’s results' : left < 4 ? 'Continue today’s challenge' : 'Play today’s challenge'}</a><a class="btn big" href="#games">Browse all games</a></div>
      <ol class="mix" aria-label="Today’s mix">${mix.map(id => { const g = byId(id), s = todayScore(id); return `<li><a href="#play-${id}" style="--c:${skillOf(g).color}">${art(g, 'art sm')}<span>${esc(g.title)}</span>${done.includes(id) ? `<b aria-label="done, score ${s}">✓ ${s ?? ''}</b>` : ''}</a></li>`; }).join('')}</ol>
    </div>
    ${HERO_ART}
  </section>

  <section class="band featured" style="--c:${fsk.color}">
    <div class="wrap feat">
      <div class="feat-art">${art(f, 'art xl')}</div>
      <div>
        <p class="kicker">Featured today · ${fsk.name}</p>
        <h2>${esc(f.title)}</h2>
        <p class="lede">${esc(f.blurb)}</p>
        <ul class="rules">${f.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        <p class="meta">${meta(f)}</p>
        <a class="btn primary big" href="#play-${f.id}">Play ${esc(f.title)}</a>
      </div>
    </div>
  </section>

  <section class="band" id="games">
    <div class="wrap">
      <div class="head-row"><h2>All twelve games</h2>
        <div class="chips" role="group" aria-label="Filter by skill">${[{ id: 'all', name: 'All' }, ...SKILLS].map(s => `<button class="chip-f" data-f="${s.id}" aria-pressed="${filter === s.id}" style="--c:${s.color || 'var(--ink)'}">${s.name}</button>`).join('')}</div>
      </div>
      <div class="cards"></div>
    </div>
  </section>

  <section class="band progress" id="progress">
    <div class="wrap"><h2>Your progress</h2>${progressBlock(false)}</div>
  </section>

  <section class="band how" id="how">
    <div class="wrap">
      <h2>How it works</h2>
      <div class="steps">
        <div><svg viewBox="0 0 120 90" class="art" aria-hidden="true"><circle class="o" cx="60" cy="45" r="30" fill="var(--sun)"/><path d="M52 32l20 13-20 13z" fill="var(--ink)"/></svg><h3>Play in short bursts</h3><p>Every game is a handful of quick rounds. No sign-up, no setup — tap and go.</p></div>
        <div><svg viewBox="0 0 120 90" class="art" aria-hidden="true"><rect class="o" x="28" y="20" width="64" height="50" rx="14" fill="var(--mint)"/><path d="M44 46l10 10 22-22" fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg><h3>See how close you were</h3><p>After each round you see the real answer next to yours, so you learn what to adjust.</p></div>
        <div><svg viewBox="0 0 120 90" class="art" aria-hidden="true">${[30, 46, 62, 78].map((x, i) => `<rect class="o" x="${x}" y="${70 - [30, 46, 22, 38][i]}" width="12" height="${[30, 46, 22, 38][i]}" rx="4" fill="var(--${['pink', 'cobalt', 'tomato', 'violet'][i]})"/>`).join('')}</svg><h3>Watch your skill mix grow</h3><p>Your results build a profile across six skills, with suggestions for what to practise next.</p></div>
      </div>
      <p class="small center">Glint is for fun and practice. Scores describe how you did in these games — they are not a medical, clinical or IQ assessment.</p>
    </div>
  </section>`;
  renderCards();
}

function renderCards() {
  const list = GAMES.filter(g => filter === 'all' || g.skills[filter]);
  const box = app.querySelector('.cards');
  if (box) box.innerHTML = list.map(card).join('');
  app.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === filter));
}

function daily() {
  const mix = dailyMix(), done = dailyDone(), nextId = mix.find(id => !done.includes(id));
  const scores = mix.map(todayScore), allDone = !nextId;
  const pr = profile(plays()), date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const avg = allDone ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  app.innerHTML = `<section class="band daily"><div class="wrap">
    <p class="kicker">${esc(date)}</p>
    <h1>${allDone ? `Today’s mix: ${avg} average` : 'Today’s mix'}</h1>
    <p class="lede">${allDone ? `All four done${streak() > 1 ? ` — that’s a ${streak()}-day streak` : ''}. Come back tomorrow for a fresh mix.` : 'Four quick games, each from a different skill. About eight minutes in all. Everyone gets the same mix today.'}</p>
    <ol class="dlist">${mix.map((id, i) => { const g = byId(id), sk = skillOf(g); return `<li style="--c:${sk.color}">${art(g)}<div><span class="tag">${sk.name}</span><h3>${esc(g.title)}</h3><p class="meta">${meta(g)}</p></div>
      ${scores[i] != null && done.includes(id) ? `<b class="score">${scores[i]}</b><a class="btn ghost" href="#play-${id}">Replay</a>` : `<a class="btn ${id === nextId ? 'primary' : ''}" href="#play-${id}">${id === nextId ? (done.length ? 'Continue' : 'Start') : 'Play'}</a>`}</li>`; }).join('')}</ol>
    ${allDone ? `<h2>Your skill mix so far</h2>${pr.enough ? `<p>Overall <b>${pr.overall}</b> · ${pr.level}. Strongest in ${pr.strong.map(s => s.name.toLowerCase()).join(' and ')}.</p>` : '<p>A few more games in other skills and your full profile unlocks.</p>'}${bars(pr.skills)}<div class="row"><a class="btn primary" href="#profile">Open your full profile</a><a class="btn" href="#games">Keep playing</a></div>` : ''}
  </div></section>`;
}

function profilePage() {
  const ps = plays(), pr = profile(ps);
  const sentence = s => `${s.name} (${s.score}) — ${s.does}`;
  app.innerHTML = `<section class="band profile"><div class="wrap">
    <p class="kicker">Your game profile</p>
    ${pr.enough ? `<div class="overall"><div class="ring" style="--p:${pr.overall}" role="img" aria-label="Overall ${pr.overall} out of 100"><b>${pr.overall}</b><small>overall</small></div>
      <div><h1>${pr.level}</h1><p class="lede">Based on your last five plays of each game, across ${ps.length} games in total.</p></div></div>`
      : `<h1>Not enough plays yet</h1><p class="lede">A fair profile needs at least ${MIN_PLAYS} finished games covering ${MIN_SKILLS} different skills. You have ${plural(ps.length, 'game')} in ${plural(pr.skills.filter(s => s.score != null).length, 'skill')}. Until then, treat any numbers below as a first sketch.</p><a class="btn primary" href="#daily">Play today’s challenge</a>`}
    <h2>Skill scores</h2>${bars(pr.skills)}
    ${pr.enough ? `<div class="two">
      <div><h3>Where you shine</h3><ul class="facts">${pr.strong.map(s => `<li>${esc(sentence(s))}</li>`).join('')}</ul></div>
      <div><h3>Worth practising</h3><ul class="facts">${pr.weak.map(s => `<li>${esc(sentence(s))}</li>`).join('')}${pr.untried.map(s => `<li>${s.name} — not tried yet</li>`).join('')}</ul></div></div>` : ''}
    ${pr.plan.length ? `<h2>Your practice plan</h2><p>Three short games aimed at your quieter skills. One a day is plenty.</p><div class="cards">${pr.plan.map(p => card(p.game)).join('')}</div>` : ''}
    <h2>History</h2>${progressBlock(true)}
    <aside class="note"><h3>What these numbers mean</h3><p>Every game converts your result to a 0–100 score using the rule shown before you play. Skill scores average your recent scores in games that use that skill; the overall score is the average of your skill scores. They summarise how you did in these particular games, can shift with sleep, mood and device, and are not a clinical, medical or IQ assessment.</p></aside>
  </div></section>`;
}

app.addEventListener('click', e => {
  const f = e.target.closest('[data-f]');
  if (f) { filter = f.dataset.f; renderCards(); return; }
  const a = e.target.closest('[data-a]')?.dataset.a, confirmBox = app.querySelector('.confirm');
  if (a === 'reset') { confirmBox.hidden = false; confirmBox.querySelector('.danger').focus(); }
  if (a === 'reset-no') confirmBox.hidden = true;
  if (a === 'reset-yes') { reset(); route(); }
});

function route() {
  closeGame?.(); closeGame = null;
  const h = location.hash.slice(1);
  const g = h.startsWith('play-') && byId(h.slice(5));
  document.querySelectorAll('.nav a').forEach(a => a.removeAttribute('aria-current'));
  if (g) {
    const mix = dailyMix(), i = mix.indexOf(g.id);
    closeGame = openGame(app, g, { daily: i >= 0 ? { list: mix, index: i } : null, onDone: updateStreak });
    document.title = `${g.title} · Glint`;
  } else if (h === 'daily') { daily(); document.title = 'Today’s mix · Glint'; }
  else if (h === 'profile') { profilePage(); document.title = 'Your profile · Glint'; }
  else { home(); document.title = 'Glint — small games for sharp minds'; }
  document.querySelector(`.nav a[href="#${g ? 'games' : h || 'home'}"]`)?.setAttribute('aria-current', 'page');
  const target = !g && h && document.getElementById(h);
  if (target) target.scrollIntoView(); else scrollTo(0, 0);
  updateStreak();
}
function updateStreak() { const s = streak(), el = document.getElementById('streak'); el.hidden = !s; el.textContent = `${s}-day streak`; }

addEventListener('hashchange', route);
route();

// App install: offline cache, plus an Install button where the browser offers one (Android, desktop Chrome).
try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch { /* blocked in sandboxed frames */ }
let installEvt;
const installBtn = document.getElementById('install');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; installBtn.hidden = false; });
addEventListener('appinstalled', () => { installBtn.hidden = true; });
installBtn.addEventListener('click', () => { installBtn.hidden = true; installEvt?.prompt(); });
