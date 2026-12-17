import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  alivePlayers,
  createGame,
  currentNightPlayer,
  guardOptions,
  nightTask,
  reduce,
  suggestRoles,
  voteOptions,
  type GameState,
  type NightActionInput,
} from '../index';
import { nextRandom } from '../rng';

/** Odigra nasumične igre do kraja i provjerava da igra nikad ne zapne. */
describe('nasumične igre', () => {
  it('svaka igra završi s pobjednikom', () => {
    for (let game = 0; game < 300; game++) {
      const n = 5 + (game % 14);
      const names = Array.from({ length: n }, (_, i) => `Igrač${i}`);
      let seed = game * 7919 + 1;
      const rnd = () => {
        const r = nextRandom(seed);
        seed = r.seed;
        return r.value;
      };
      const pick = <T,>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)];
      let g: GameState = createGame(names, suggestRoles(n), { ...DEFAULT_SETTINGS, allowAbstain: game % 2 === 0, useMayor: game % 3 !== 0 }, game);
      let steps = 0;
      while (g.phase.kind !== 'gameOver') {
        expect(steps++).toBeLessThan(5000);
        let next: GameState;
        if (g.pending.length) {
          const p = g.pending[0];
          const options = p.kind === 'mayorTiebreak' ? p.candidates : alivePlayers(g).map((x) => x.id);
          next = reduce(g, { type: 'resolvePending', target: pick(options) });
        } else if (g.phase.kind === 'reveal') {
          next = reduce(g, { type: 'revealNext' });
        } else if (g.phase.kind === 'vote') {
          const opts = voteOptions(g, g.phase.vote);
          const target = g.settings.allowAbstain && rnd() < 0.1 ? null : pick(opts);
          next = reduce(g, { type: 'castVote', target });
        } else if (g.phase.kind === 'night') {
          const me = currentNightPlayer(g)!;
          const task = nightTask(g, me);
          const alive = alivePlayers(g).map((x) => x.id);
          let input: NightActionInput = { kind: 'none' };
          if (task === 'guard') input = { kind: 'target', target: pick(guardOptions(g)) };
          if (task === 'seer') input = { kind: 'target', target: pick(alive) };
          if (task === 'cupid') {
            const a = pick(alive);
            const b = pick(alive.filter((x) => x !== a));
            input = { kind: 'cupid', a, b };
          }
          if (task === 'wolf') input = { kind: 'target', target: pick(alivePlayers(g).filter((x) => x.team !== 'vukodlaci').map((x) => x.id)) };
          if (task === 'witch') input = { kind: 'witch', save: rnd() < 0.3, poison: rnd() < 0.2 ? pick(alive) : null };
          if (task === 'alpha') input = { kind: 'alpha', infect: rnd() < 0.4 };
          if (task === 'girl') input = { kind: 'girl', peek: rnd() < 0.5 };
          next = reduce(g, { type: 'nightAction', input });
        } else {
          next = reduce(g, { type: 'continue' });
        }
        expect(next).not.toBe(g);
        // Mrtav igrač nikad ne smije biti na potezu ili birač.
        if (next.phase.kind === 'night') expect(currentNightPlayer(next)!.alive).toBe(true);
        if (next.phase.kind === 'vote') {
          const v = next.phase.vote;
          expect(next.players[v.voters[v.index]].alive).toBe(true);
        }
        g = next;
      }
    }
  });
});
