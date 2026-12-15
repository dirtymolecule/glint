// Turns local play history into a skill profile. Game scores only — not a clinical or IQ measure.
import { GAMES, primary } from './games/index.js';
import { mean } from './util.js';

export const SKILLS = [
  { id: 'memory', name: 'Memory', color: 'var(--pink)', does: 'holding sequences and scenes in mind' },
  { id: 'spatial', name: 'Spatial reasoning', color: 'var(--cobalt)', does: 'turning and flipping shapes in your head' },
  { id: 'attention', name: 'Attention', color: 'var(--tomato)', does: 'tracking and noticing under pressure' },
  { id: 'perception', name: 'Perception', color: 'var(--sun)', does: 'judging amounts, angles and sizes by eye' },
  { id: 'rhythm', name: 'Rhythm', color: 'var(--mint)', does: 'feeling and repeating timing' },
  { id: 'logic', name: 'Logic', color: 'var(--violet)', does: 'spotting rules and solving puzzles' },
];
export const MIN_PLAYS = 4, MIN_SKILLS = 3;
const LEVELS = [[90, 'Razor-sharp'], [75, 'Keen'], [60, 'Sharp'], [40, 'Steady'], [0, 'Warming up']];
export const level = s => LEVELS.find(([m]) => s >= m)[1];

// Each game's recent average (last 5 plays) feeds its skills by weight.
export function profile(plays) {
  const recent = {};
  for (const p of plays) (recent[p.g] ||= []).push(p.s);
  const acc = {};
  for (const g of GAMES) {
    const arr = (recent[g.id] || []).slice(-5);
    if (!arr.length) continue;
    for (const [sk, w] of Object.entries(g.skills)) {
      const a = acc[sk] ||= { sum: 0, w: 0, n: 0 };
      a.sum += mean(arr) * w; a.w += w; a.n += arr.length;
    }
  }
  const skills = SKILLS.map(s => ({ ...s, score: acc[s.id] ? Math.round(acc[s.id].sum / acc[s.id].w) : null, plays: acc[s.id]?.n || 0 }));
  const known = skills.filter(s => s.score != null);
  const overall = known.length ? Math.round(mean(known.map(s => s.score))) : null;
  const enough = plays.length >= MIN_PLAYS && known.length >= MIN_SKILLS;
  const sorted = [...known].sort((a, b) => b.score - a.score);
  const ns = sorted.length >= 4 ? 2 : 1; // never list a skill as both strength and weakness
  const strong = sorted.slice(0, ns), weak = sorted.slice(ns).slice(-2).reverse();
  const untried = skills.filter(s => s.score == null);
  // Practice plan: least-played game for each weak or untried skill.
  const count = id => plays.filter(p => p.g === id).length;
  const plan = [...untried, ...weak].slice(0, 3).map(s => {
    const g = GAMES.filter(x => primary(x) === s.id).sort((a, b) => count(a.id) - count(b.id))[0] || GAMES.find(x => x.skills[s.id]);
    return { skill: s, game: g };
  });
  return { skills, overall, level: overall == null ? null : level(overall), enough, strong, weak, untried, plan };
}

// Average score per day for the last `n` days that have plays.
export function trend(plays, n = 14) {
  const byDay = {};
  for (const p of plays) (byDay[p.d] ||= []).push(p.s);
  return Object.keys(byDay).sort().slice(-n).map(d => ({ d, s: Math.round(mean(byDay[d])), n: byDay[d].length }));
}
