import { describe, expect, it } from 'vitest';
import {
  afterDiscussion, alivePlayers, canWolfVote, castVote, createGame, DEFAULT_SETTINGS, hasDayAction,
  isAsleep, isWerewolf, isWolfTeam, nextRevealTurn, P, startDiscussion, startNight, submitDay, submitNight,
} from '../game';
import { ROLE_LIST, RoleId, ROLES } from '../roles';
import { daySteps, nightSteps, Step } from '../actions';
import { buildRoleList, fairDeal, randomRoleList, recordDeal, RoleHistory, suggestRoles } from '../setup';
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
    if (!st.modes.length) continue;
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

describe('nasumične uloge', () => {
  const all = ROLE_LIST.map((x) => x.id);
  const wolvesIn = (l: RoleId[]) => l.filter((x) => ROLES[x].team === 'wolves').length;
  const villagersIn = (l: RoleId[]) => l.filter((x) => x === 'villager').length;

  it('broj vukodlaka ovisi o broju igrača, a seljaka je barem toliko', () => {
    const expected = (n: number) => (n <= 6 ? 1 : n <= 11 ? 2 : n <= 15 ? 3 : 4);
    for (let n = 4; n <= 30; n++) {
      for (let seed = 1; seed <= 60; seed++) {
        const r = mulberry(seed * 31 + n);
        const pool = all.filter(() => r() < 0.4);
        const l = randomRoleList(pool, n, r);
        expect(l.length).toBe(n);
        expect(wolvesIn(l)).toBe(expected(n));
        expect(villagersIn(l)).toBeGreaterThanOrEqual(expected(n));
        expect(l.some((x) => ROLES[x].werewolf)).toBe(true);
        for (const x of l) if (x !== 'villager' && x !== 'werewolf') expect(pool).toContain(x);
      }
    }
  });

  it('označena uloga se može ponoviti ili izostati', () => {
    const r = mulberry(5);
    const pool: RoleId[] = ['doctor', 'seer', 'witch', 'mayor', 'werewolf', 'villager'];
    const lists = Array.from({ length: 500 }, () => randomRoleList(pool, 6, r));
    const doctors = lists.map((l) => l.filter((x) => x === 'doctor').length);
    expect(doctors).toContain(0);
    expect(doctors).toContain(3);
  });

  it('bez označenih uloga ostaju obični vukodlaci i seljaci', () => {
    expect(randomRoleList([], 7).sort()).toEqual([...Array(5).fill('villager'), 'werewolf', 'werewolf']);
    expect(randomRoleList(['sorcerer'], 7)).toContain('werewolf');
  });

  it('igre s ponovljenim ulogama rade bez greške', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const r = mulberry(seed);
      const pool = all.filter(() => r() < 0.25);
      const g = playGame(randomRoleList(pool, 4 + Math.floor(r() * 20), r), seed);
      for (const p of g.players) expect(p.role).toBeDefined();
    }
  });
});

describe('pravedna podjela', () => {
  it('kroz više igara nitko nije stalno vukodlak ili stalno seljak', () => {
    const names = Array.from({ length: 8 }, (_, i) => `Igrač ${i}`);
    const roles: RoleId[] = ['werewolf', 'werewolf', 'seer', 'doctor', 'witch', 'villager', 'villager', 'villager'];
    const r = mulberry(11);
    let h: RoleHistory = {};
    for (let game = 0; game < 8; game++) {
      const dealt = fairDeal(names, roles, h, r);
      expect([...dealt].sort()).toEqual([...roles].sort());
      h = recordDeal(h, names, dealt);
    }
    // 8 igara × 2 vukodlaka = 16 vukodlaka na 8 igrača: svatko točno dvaput
    for (const n of names) expect(h[n].werewolf ?? 0).toBe(2);
    for (const n of names) expect(h[n].villager ?? 0).toBeLessThanOrEqual(4);
    for (const n of names) for (const k of ['seer', 'doctor', 'witch'] as RoleId[]) expect(h[n][k] ?? 0).toBeLessThanOrEqual(2);
  });

  it('bez povijesti je podjela nasumična', () => {
    const names = ['A', 'B', 'C', 'D'];
    const roles: RoleId[] = ['werewolf', 'seer', 'villager', 'villager'];
    const r = mulberry(3);
    const firsts = new Set(Array.from({ length: 50 }, () => fairDeal(names, roles, {}, r)[0]));
    expect(firsts.size).toBe(3);
  });
});

export { isWerewolf };

