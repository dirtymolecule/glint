import glimpse from './glimpse.js';
import track from './track.js';
import angle from './angle.js';
import beat from './beat.js';
import cut from './cut.js';
import path from './path.js';
import area from './area.js';
import mirror from './mirror.js';
import change from './change.js';
import sudoku from './sudoku.js';
import pattern from './pattern.js';
import turn from './turn.js';

export const GAMES = [path, change, track, glimpse, cut, angle, area, mirror, turn, beat, sudoku, pattern];
export const byId = id => GAMES.find(g => g.id === id);
export const primary = g => Object.entries(g.skills).sort((a, b) => b[1] - a[1])[0][0];
