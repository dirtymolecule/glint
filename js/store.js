// Local-only progress. Falls back to in-memory state if storage is blocked.
const KEY = 'glint.v1';
let mem = { plays: [], daily: {} };
let ok = true;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) { const d = JSON.parse(raw); mem = { plays: Array.isArray(d.plays) ? d.plays : [], daily: d.daily || {} }; }
  localStorage.setItem(KEY + '.probe', '1'); localStorage.removeItem(KEY + '.probe');
} catch { ok = false; }

const save = () => { if (ok) try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { ok = false; } };

export const storageOk = () => ok;
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const plays = () => mem.plays;
export const playsOf = g => mem.plays.filter(p => p.g === g);
export const best = g => playsOf(g).reduce((m, p) => Math.max(m, p.s), -1);

export function record(g, score) {
  const p = { g, s: Math.round(score), d: day(), t: Date.now() };
  mem.plays.push(p);
  if (mem.plays.length > 2000) mem.plays.splice(0, mem.plays.length - 2000);
  save();
  return p;
}
export function markDaily(g) {
  const list = mem.daily[day()] ||= [];
  if (!list.includes(g)) list.push(g);
  save();
}
export const dailyDone = () => mem.daily[day()] || [];

export function streak() {
  const days = new Set(mem.plays.map(p => p.d));
  const d = new Date();
  if (!days.has(day(d))) d.setDate(d.getDate() - 1); // today not played yet: streak still alive from yesterday
  let n = 0;
  while (days.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function reset() {
  mem = { plays: [], daily: {} };
  if (ok) try { localStorage.removeItem(KEY); } catch {}
}
