import { describe, expect, it } from 'vitest';
import {
  afterDiscussion, alivePlayers, canWolfVote, castVote, createGame, DEFAULT_SETTINGS, hasDayAction,
  isAsleep, isWerewolf, isWolfTeam, nextRevealTurn, P, startDiscussion, startNight, submitDay, submitNight,
} from '../game';
import { ROLE_LIST, RoleId } from '../roles';
import { daySteps, nightSteps, Step } from '../actions';
import { buildRoleList, suggestRoles } from '../setup';
import type { DayAction, Game, NightAction } from '../types';

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(a: T[], r: () => number) => a[Math.floor(r() * a.length)];

function runSteps<A>(g: Game, steps: Step<A>[], r: () => number): A[] {
  const out: A[] = [];
  for (const st of steps) {
    if (st.optional && r() < 0.2) continue;
    const m = pick(st.modes, r);
    const pool = g.players.filter((p) => (m.filter ? m.filter(p) : true)).map((p) => p.id).sort(() => r() - 0.5);
    if (pool.length < m.pick) continue;
    out.push(...m.build(pool.slice(0, m.pick)));
  }
  return out;
}
const botNight = (g: Game, id: number, r: () => number): NightAction[] => runSteps(g, nightSteps(g, id), r);
const botDay = (g: Game, id: number, r: () => number): DayAction[] => runSteps(g, daySteps(g, id), r);

function playGame(roles: RoleId[], seed: number) {
  const r = mulberry(seed);
  const names = roles.map((_, i) => `Igrač ${i + 1}`);
  let g = createGame(names, roles, 'narrator', DEFAULT_SETTINGS, r);
  expect(g.phase).toBe('night');
  for (let guard = 0; guard < 60 && !g.winner; guard++) {
    if (g.phase !== 'night') g = startNight(g);
    while (g.phase === 'night') g = submitNight(g, g.turnOrder[g.turnIndex], botNight(g, g.turnOrder[g.turnIndex], r));
    if (g.winner) break;
    g = startDiscussion(g);
    g = afterDiscussion(g);
    while (g.phase === 'dayActions') g = submitDay(g, g.turnOrder[g.turnIndex], botDay(g, g.turnOrder[g.turnIndex], r));
    if (g.winner) break;
    if (g.phase === 'dayResults') g = afterDiscussionVote(g);
    while (g.phase === 'vote') {
      const alive = alivePlayers(g).map((p) => p.id);
      g = castVote(g, g.turnOrder[g.turnIndex], r() < 0.15 ? null : pick(alive, r));
    }
    expect(['voteResult']).toContain(g.phase);
  }
  return g;
}

import { startVote } from '../game';
const afterDiscussionVote = (g: Game) => startVote(g);

describe('nasumične simulacije', () => {
  it('predloženi rasporedi uvijek završe s pobjednikom', () => {
    for (let n = 4; n <= 20; n++) {
      for (let seed = 1; seed <= 40; seed++) {
        const g = playGame(buildRoleList(suggestRoles(n), n), seed * 100 + n);
        expect(g.winner, `n=${n} seed=${seed}`).not.toBeNull();
      }
    }
  });

  it('sve uloge zajedno rade bez greške', () => {
    const all = ROLE_LIST.map((x) => x.id);
    for (let seed = 1; seed <= 400; seed++) {
      const r = mulberry(seed);
      const pool = [...all].sort(() => r() - 0.5);
      const n = 8 + Math.floor(r() * 16);
      const roles = pool.slice(0, n);
      if (!roles.some((x) => ['werewolf', 'serialKiller'].includes(x))) roles[0] = 'werewolf';
      const g = playGame(roles, seed);
      for (const p of g.players) expect(p.role).toBeDefined();
      if (g.winner) expect(Array.isArray(g.winner.ids)).toBe(true);
    }
  });

  it('suggestRoles daje točan broj uloga', () => {
    for (let n = 4; n <= 30; n++) {
      const list = buildRoleList(suggestRoles(n), n);
      expect(list.length).toBe(n);
      expect(list.some((x) => x.includes('olf'))).toBe(true);
    }
  });
});

export { isWerewolf };

