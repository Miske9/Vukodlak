import { describe, expect, it } from 'vitest';
import { nightSteps } from '../actions';
import { castVote, createGame, DEFAULT_SETTINGS, markFor, nextRevealTurn, P, startNight, startVote, submitNight } from '../game';
import type { RoleId } from '../roles';
import type { Game, NightAction } from '../types';

const noShuffle = () => 0.999999; // Fisher-Yates s r≈1 ostavlja redoslijed

function game(roles: RoleId[]): Game {
  let g = createGame(roles.map((_, i) => `P${i}`), roles, 'narrator', DEFAULT_SETTINGS, noShuffle);
  roles.forEach((r, i) => expect(g.players[i].role).toBe(r));
  while (g.phase === 'reveal') g = nextRevealTurn(g);
  return g;
}

function night(g: Game, acts: Record<number, NightAction[]>): Game {
  if (g.phase !== 'night') g = startNight(g);
  while (g.phase === 'night') {
    const id = g.turnOrder[g.turnIndex];
    g = submitNight(g, id, acts[id] ?? [{ t: 'suspect' }]);
  }
  return g;
}

function vote(g: Game, target: number | null): Game {
  g = startVote(g);
  while (g.phase === 'vote') g = castVote(g, g.turnOrder[g.turnIndex], g.turnOrder[g.turnIndex] === target ? null : target);
  return g;
}

describe('pravila', () => {
  it('vukodlaci ubijaju, doktor štiti', () => {
    let g = game(['werewolf', 'doctor', 'villager', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 2 }], 1: [{ t: 'protect', target: 2 }] });
    expect(P(g, 2).alive).toBe(true);
    g = night(g, { 0: [{ t: 'wolfVote', target: 3 }], 1: [{ t: 'protect', target: 2 }] });
    expect(P(g, 3).alive).toBe(false);
  });

  it('doktor ne može štititi istog igrača dvije noći zaredom', () => {
    let g = game(['werewolf', 'doctor', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 2 }], 1: [{ t: 'protect', target: 2 }] });
    expect(P(g, 2).alive).toBe(true);
    g = night(g, { 0: [{ t: 'wolfVote', target: 2 }], 1: [{ t: 'protect', target: 2 }] });
    expect(P(g, 2).alive).toBe(false);
  });

  it('doktor smije štititi sebe, ali ne dvije noći zaredom', () => {
    let g = game(['werewolf', 'doctor', 'villager', 'villager', 'villager', 'villager', 'villager']);
    const canPick = (target: number) => nightSteps(g, 1)[0].modes[0].filter!(P(g, target));
    expect(canPick(1)).toBe(true);
    g = night(g, { 0: [{ t: 'wolfVote', target: 1 }], 1: [{ t: 'protect', target: 1 }] });
    expect(P(g, 1).alive).toBe(true);
    g = startNight(g);
    expect(canPick(1)).toBe(false);
    g = night(g, { 0: [{ t: 'wolfVote', target: 3 }], 1: [{ t: 'protect', target: 3 }] });
    g = startNight(g);
    expect(canPick(1)).toBe(true);
    expect(canPick(3)).toBe(false);
    g = night(g, { 0: [{ t: 'wolfVote', target: 1 }], 1: [{ t: 'protect', target: 1 }] });
    expect(P(g, 1).alive).toBe(true);
  });

  it('prokleti postaje vukodlak', () => {
    let g = game(['werewolf', 'cursed', 'villager', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 1 }] });
    expect(P(g, 1).alive).toBe(true);
    expect(P(g, 1).role).toBe('werewolf');
  });

  it('mudrac preživi vukodlake', () => {
    let g = game(['werewolf', 'wiseMan', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 1 }] });
    expect(P(g, 1).alive).toBe(true);
  });

  it('zgodni princ preživi prvi linč, idiot gubi glas', () => {
    let g = game(['werewolf', 'prince', 'idiot', 'villager', 'villager', 'villager']);
    g = night(g, {});
    g = vote(g, 1);
    expect(P(g, 1).alive).toBe(true);
    expect(P(g, 1).revealed).toBe(true);
    g = night(g, {});
    g = vote(g, 2);
    expect(P(g, 2).alive).toBe(true);
    expect(P(g, 2).noVote).toBe(true);
  });

  it('luda pobjeđuje kad je linčuju', () => {
    let g = game(['werewolf', 'fool', 'villager', 'villager', 'villager']);
    g = night(g, {});
    g = vote(g, 1);
    expect(g.winner?.key).toBe('fool');
  });

  it('ljubavni par umire zajedno', () => {
    let g = game(['werewolf', 'cupid', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, { 1: [{ t: 'love', a: 2, b: 3 }] });
    g = vote(g, 2);
    expect(P(g, 2).alive).toBe(false);
    expect(P(g, 3).alive).toBe(false);
  });

  it('ludi znanstvenik ubija susjede', () => {
    let g = game(['werewolf', 'villager', 'madScientist', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 2 }] });
    expect(P(g, 1).alive).toBe(false);
    expect(P(g, 3).alive).toBe(false);
    expect(P(g, 4).alive).toBe(true);
  });

  it('snagator preživi noć i umire na kraju dana', () => {
    let g = game(['werewolf', 'toughGuy', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 2 }], 1: [{ t: 'protect', target: 2 }] });
    expect(P(g, 2).alive).toBe(true);
    expect(P(g, 1).alive).toBe(true);
    g = vote(g, null);
    expect(P(g, 1).alive).toBe(false);
  });

  it('lovac na zvijeri: zamka se aktivira iduće noći', () => {
    let g = game(['werewolf', 'werewolf', 'beastHunter', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, { 2: [{ t: 'trap', target: 3 }] });
    g = night(g, { 0: [{ t: 'wolfVote', target: 3 }], 1: [{ t: 'wolfVote', target: 3 }] });
    expect(P(g, 3).alive).toBe(true);
    expect([P(g, 0).alive, P(g, 1).alive].filter(Boolean).length).toBe(1);
  });

  it('rezultat glasanja ne otkriva tko je za koga glasao', () => {
    let g = game(['werewolf', 'villager', 'villager', 'villager', 'villager']);
    expect(g.phase).toBe('night');
    g = night(g, {});
    g = vote(g, 2);
    expect(P(g, 2).alive).toBe(false);
    expect(g.announce.some((a) => a.includes('→') || a.startsWith('🗳️') || /glas(a|ova)?\b.*\d|\d.*glas/.test(a))).toBe(false);
    expect(g.announce.some((a) => a.startsWith('💀') && a.includes('P2'))).toBe(true);
    // Ne piše se kako je tko umro.
    expect([...g.announce, ...g.log].some((a) => /linčovan|rastrgali|ubio|otrovan/.test(a))).toBe(false);
  });

  it('vještičji eliksir štiti cijelo selo, ali samo jednom', () => {
    let g = game(['werewolf', 'witch', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 2 }], 1: [{ t: 'witchElixir' }] });
    expect(P(g, 2).alive).toBe(true);
    g = night(g, { 0: [{ t: 'wolfVote', target: 3 }], 1: [{ t: 'witchElixir' }] });
    expect(P(g, 3).alive).toBe(false);
  });

  it('vještica ima oba napitka od prve noći, iskorišteni nestaje', () => {
    let g = game(['werewolf', 'witch', 'villager', 'villager', 'villager', 'villager']);
    const keys = () => nightSteps(g, 1).flatMap((s) => s.modes.map((m) => m.key));
    expect(keys()).toEqual(['wp', 'wk']);
    g = night(g, { 1: [{ t: 'witchPoison', target: 3 }] });
    g = startNight(g);
    expect(keys()).toEqual(['wp']);
  });

  it('vukodlaci vide oznaku uz svoj čopor', () => {
    const g = game(['werewolf', 'werewolf', 'villager', 'villager', 'villager']);
    expect(markFor(g, 0, P(g, 1))).toBe('🐺');
    expect(markFor(g, 0, P(g, 2))).toBeUndefined();
    expect(markFor(g, 2, P(g, 0))).toBeUndefined();
  });

  it('otrov ne može spasiti ni doktor', () => {
    let g = game(['werewolf', 'witch', 'doctor', 'villager', 'villager', 'villager']);
    g = night(g, {});
    g = night(g, { 1: [{ t: 'witchPoison', target: 3 }], 2: [{ t: 'protect', target: 3 }] });
    expect(P(g, 3).alive).toBe(false);
    expect(P(g, 1).st.poisonPotion).toBe(true);
  });

  it('selo pobjeđuje kad nestane vukodlaka', () => {
    let g = game(['werewolf', 'villager', 'villager', 'villager', 'villager']);
    g = night(g, {});
    g = vote(g, 0);
    expect(g.winner?.key).toBe('village');
  });

  it('vukodlaci odmah pobjeđuju kad selo više ne može pobijediti', () => {
    // 1 vukodlak i 1 seljak: izjednačeno
    let g = game(['werewolf', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 1 }] });
    expect(g.winner?.key).toBe('wolves');
    // vukodlak i Luda bez ijednog seljaka: selo ne može pobijediti
    g = game(['werewolf', 'fool', 'fool', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 3 }] });
    expect(g.winner?.key).toBe('wolves');
    // jednako vukodlaka i ostalih iako je živ Serijski ubojica
    g = game(['werewolf', 'werewolf', 'serialKiller', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 3 }], 1: [{ t: 'wolfVote', target: 3 }] });
    expect(g.winner?.key).toBe('wolves');
  });

  it('vukodlaci pobjeđuju kad izjednače broj', () => {
    let g = game(['werewolf', 'villager', 'villager']);
    g = night(g, { 0: [{ t: 'wolfVote', target: 1 }] });
    expect(g.winner?.key).toBe('wolves');
  });
});
