import { ROLES, isWolfRole, roleName } from './roles';
import { nextRandom } from './rng';
import type {
  GameState,
  NightActionInput,
  NightState,
  Pending,
  Player,
  VotePurpose,
  VoteState,
  Winner,
} from './types';

export type Action =
  | { type: 'revealNext' }
  | { type: 'castVote'; target: number | null }
  | { type: 'nightAction'; input: NightActionInput }
  | { type: 'resolvePending'; target: number }
  | { type: 'skipVote' }
  | { type: 'continue' };

// ---------- Pomoćne funkcije ----------

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function player(state: GameState, id: number): Player {
  const p = state.players.find((x) => x.id === id);
  if (!p) throw new Error(`Nepoznat igrač ${id}`);
  return p;
}

export function alivePlayers(state: GameState): Player[] {
  return state.players.filter((p) => p.alive);
}

function isWolf(p: Player): boolean {
  return p.team === 'vukodlaci';
}

export function wolfPack(state: GameState): Player[] {
  return state.players.filter((p) => p.alive && isWolf(p));
}

function addNote(state: GameState, id: number, text: string) {
  (state.privateNotes[id] ??= []).push(text);
}

function describeDeath(state: GameState, p: Player): string {
  return state.settings.revealRoles ? `${p.name} (${roleName(p.role)})` : p.name;
}

// ---------- Smrti i posljedice ----------

/** Eliminira igrače i obrađuje posljedice: smrt zaljubljenih, lovčev hitac, nasljednik gradonačelnika. */
function killPlayers(state: GameState, ids: number[]) {
  const queue = [...ids];
  while (queue.length > 0) {
    const id = queue.shift()!;
    const p = player(state, id);
    if (!p.alive) continue;
    p.alive = false;
    state.announcements.push(`${describeDeath(state, p)} napušta igru.`);
    state.history.push(`${p.name} (${roleName(p.role)}) je eliminiran/a.`);
    if (p.role === 'lovac') state.pending.push({ kind: 'hunter', playerId: p.id });
    if (state.mayorId === p.id) state.pending.push({ kind: 'mayorSuccessor', playerId: p.id });
    if (p.lover !== undefined) {
      const partner = player(state, p.lover);
      if (partner.alive) {
        state.announcements.push(`${partner.name} umire od tuge za ${p.name}.`);
        queue.unshift(partner.id);
      }
    }
  }
  // Odluke bez ijednog mogućeg izbora otpadaju (npr. lovac kad nitko nije živ).
  if (alivePlayers(state).length === 0) {
    state.pending = state.pending.filter((p) => p.kind === 'mayorTiebreak');
  }
}

// ---------- Pobjeda ----------

export function checkWinner(state: GameState): Winner | null {
  const alive = alivePlayers(state);
  if (alive.length === 0) return 'nitko';
  const lovers = alive.filter((p) => p.lover !== undefined && player(state, p.lover).alive);
  const mixedLovers = lovers.length === 2 && lovers[0].team !== lovers[1].team;
  if (mixedLovers && alive.length === 2) return 'zaljubljeni';
  const wolves = alive.filter(isWolf);
  if (wolves.length === 0) return 'selo';
  // Vukodlak u mješovitom paru igra za zaljubljene, ne za čopor.
  const pureWolves = wolves.filter((p) => !(mixedLovers && p.lover !== undefined));
  const others = alive.length - pureWolves.length;
  if (pureWolves.length > 0 && pureWolves.length >= others) return 'vukodlaci';
  return null;
}

export const WINNER_TEXT: Record<Winner, string> = {
  selo: 'Pobijedilo je selo! Svi vukodlaci su eliminirani.',
  vukodlaci: 'Pobijedili su vukodlaci! Selo ih više ne može zaustaviti.',
  zaljubljeni: 'Pobijedili su zaljubljeni! Ostali su posljednji živi.',
  nitko: 'Nitko nije preživio. Nema pobjednika.',
};

function finishIfWon(state: GameState): boolean {
  const winner = checkWinner(state);
  if (!winner) return false;
  state.phase = { kind: 'gameOver', winner };
  state.announcements = [WINNER_TEXT[winner]];
  state.history.push(WINNER_TEXT[winner]);
  return true;
}

// ---------- Glasanje ----------

function startVote(state: GameState, purpose: VotePurpose, round: 1 | 2, candidates: number[] | null) {
  const voters = alivePlayers(state).map((p) => p.id);
  const vote: VoteState = { purpose, round, candidates, voters, index: 0, votes: {} };
  state.phase = { kind: 'vote', vote };
}

/** Kandidati za kojeg trenutni birač smije glasati. */
export function voteOptions(state: GameState, vote: VoteState): number[] {
  const voter = vote.voters[vote.index];
  const pool = vote.candidates ?? alivePlayers(state).map((p) => p.id);
  return pool.filter((id) => id !== voter);
}

export function tallyVotes(state: GameState, vote: VoteState): Record<number, number> {
  const tally: Record<number, number> = {};
  for (const [voterStr, target] of Object.entries(vote.votes)) {
    if (target === null) continue;
    const weight = vote.purpose === 'day' && state.mayorId === Number(voterStr) ? 2 : 1;
    tally[target] = (tally[target] ?? 0) + weight;
  }
  return tally;
}

function leaders(tally: Record<number, number>): number[] {
  const entries = Object.entries(tally);
  if (entries.length === 0) return [];
  const max = Math.max(...entries.map(([, v]) => v));
  return entries.filter(([, v]) => v === max).map(([k]) => Number(k));
}

function tallyText(state: GameState, tally: Record<number, number>): string {
  const parts = Object.entries(tally)
    .sort((a, b) => b[1] - a[1])
    .map(([id, n]) => `${player(state, Number(id)).name}: ${n}`);
  return parts.length ? `Glasovi – ${parts.join(', ')}` : 'Nitko nije dobio glas.';
}

function finishVote(state: GameState, vote: VoteState) {
  const tally = tallyVotes(state, vote);
  const top = leaders(tally);
  state.announcements = [tallyText(state, tally)];

  if (vote.purpose === 'mayor') {
    if (top.length > 1 && vote.round === 1) {
      state.announcements.push('Izjednačeno! Ponovno glasanje između izjednačenih.');
      startVote(state, 'mayor', 2, top);
      return;
    }
    let mayor: number;
    if (top.length === 0) {
      const alive = alivePlayers(state);
      const r = nextRandom(state.seed);
      state.seed = r.seed;
      mayor = alive[Math.floor(r.value * alive.length)].id;
      state.announcements.push('Nitko nije dobio glas, gradonačelnik je izvučen nasumično.');
    } else if (top.length > 1) {
      const r = nextRandom(state.seed);
      state.seed = r.seed;
      mayor = top[Math.floor(r.value * top.length)];
      state.announcements.push('Opet izjednačeno, gradonačelnik je izvučen nasumično između izjednačenih.');
    } else {
      mayor = top[0];
    }
    state.mayorId = mayor;
    state.announcements.push(`Novi gradonačelnik je ${player(state, mayor).name}. Glas mu vrijedi dvostruko.`);
    state.history.push(`Gradonačelnik: ${player(state, mayor).name}.`);
    state.phase = { kind: 'voteResult' };
    return;
  }

  // Dnevno glasanje
  if (top.length === 0) {
    state.announcements.push('Nitko ne ispada.');
    state.history.push(`Dan ${state.dayNumber}: nitko nije izglasan.`);
    state.phase = { kind: 'voteResult' };
    return;
  }
  if (top.length > 1) {
    if (vote.round === 1) {
      state.announcements.push('Izjednačeno! Ponovno glasanje između izjednačenih.');
      startVote(state, 'day', 2, top);
      return;
    }
    const mayor = state.mayorId !== null ? player(state, state.mayorId) : null;
    if (mayor && mayor.alive) {
      state.announcements.push(`Opet izjednačeno. Gradonačelnik ${mayor.name} odlučuje tko ispada.`);
      state.pending.push({ kind: 'mayorTiebreak', candidates: top });
    } else {
      state.announcements.push('Opet izjednačeno. Nitko ne ispada.');
      state.history.push(`Dan ${state.dayNumber}: izjednačeno, nitko nije izglasan.`);
    }
    state.phase = { kind: 'voteResult' };
    return;
  }
  state.history.push(`Dan ${state.dayNumber}: selo je izglasalo ${player(state, top[0]).name}.`);
  state.phase = { kind: 'voteResult' };
  killPlayers(state, [top[0]]);
}

// ---------- Noć ----------

function startNight(state: GameState) {
  state.nightNumber += 1;
  state.announcements = [];
  const alive = alivePlayers(state).map((p) => p.id);
  const start = (state.nightNumber - 1) % alive.length;
  const order = [...alive.slice(start), ...alive.slice(0, start)];
  state.night = { number: state.nightNumber, lap: 1, order, index: 0, wolfVotes: {} };
  state.phase = { kind: 'night' };
}

export function currentNightPlayer(state: GameState): Player | null {
  const n = state.night;
  if (!n || state.phase.kind !== 'night') return null;
  return player(state, n.order[n.index]);
}

/** Što igrač radi na svom noćnom potezu. */
export type NightTask =
  | 'guard'
  | 'seer'
  | 'cupid'
  | 'wolf'
  | 'witch'
  | 'alpha'
  | 'girl'
  | 'lovers'
  | 'wolfInfo'
  | 'sleep';

export function nightTask(state: GameState, p: Player): NightTask {
  const n = state.night!;
  if (n.lap === 1) {
    if (isWolf(p)) return 'wolf';
    if (p.role === 'zastitnik') return 'guard';
    if (p.role === 'vidovnjak') return 'seer';
    if (p.role === 'kupid' && n.number === 1) return 'cupid';
    return 'sleep';
  }
  if (p.role === 'alfa' && !state.alphaUsed) return 'alpha';
  if (isWolf(p)) return 'wolfInfo';
  if (p.role === 'vjestica') return 'witch';
  if (p.role === 'djevojcica') return 'girl';
  if (n.number === 1 && p.lover !== undefined) return 'lovers';
  return 'sleep';
}

/** Igrači koje zaštitnik smije zaštititi ove noći. */
export function guardOptions(state: GameState): number[] {
  return alivePlayers(state)
    .filter((p) => p.id !== state.guardLast)
    .map((p) => p.id);
}

/** Žrtva čopora prema dosadašnjim glasovima vukodlaka. */
export function wolfTarget(state: GameState, night: NightState | null = state.night): number | null {
  if (!night) return null;
  const tally: Record<number, number> = {};
  for (const target of Object.values(night.wolfVotes)) tally[target] = (tally[target] ?? 0) + 1;
  const top = leaders(tally);
  if (top.length === 0) return null;
  if (top.length === 1) return top[0];
  // Izjednačeno: odlučuje glas prvog vukodlaka u redoslijedu poteza.
  for (const wolfId of night.order) {
    const vote = night.wolfVotes[wolfId];
    if (vote !== undefined && top.includes(vote)) return vote;
  }
  return top[0];
}

/** Rezultat provirivanja djevojčice (deterministički iz trenutnog sjemena). */
export function girlPeekResult(state: GameState): { wolfId: number; noticed: boolean; seed: number } | null {
  const wolves = wolfPack(state);
  if (wolves.length === 0) return null;
  const a = nextRandom(state.seed);
  const b = nextRandom(a.seed);
  return { wolfId: wolves[Math.floor(a.value * wolves.length)].id, noticed: b.value < 0.5, seed: b.seed };
}

function applyNightAction(state: GameState, input: NightActionInput) {
  const n = state.night!;
  const p = player(state, n.order[n.index]);
  const task = nightTask(state, p);
  delete state.privateNotes[p.id];

  switch (task) {
    case 'guard':
      if (input.kind === 'target' && guardOptions(state).includes(input.target)) n.guardTarget = input.target;
      break;
    case 'seer':
      if (input.kind === 'target') n.seerTarget = input.target;
      break;
    case 'cupid':
      if (input.kind === 'cupid' && input.a !== input.b) {
        const a = player(state, input.a);
        const b = player(state, input.b);
        a.lover = b.id;
        b.lover = a.id;
        state.history.push(`Kupid je spojio ${a.name} i ${b.name}.`);
      }
      break;
    case 'wolf':
      if (input.kind === 'target' && !isWolf(player(state, input.target))) n.wolfVotes[p.id] = input.target;
      break;
    case 'witch':
      // Vještica svake noći bira jedno: napitak života, napitak smrti ili ništa.
      if (input.kind === 'witch') {
        if (input.save && !state.witchLifeUsed && wolfTarget(state) !== null) n.witchSave = true;
        else if (input.poison !== null && !state.witchDeathUsed && player(state, input.poison).alive) n.witchPoison = input.poison;
      }
      break;
    case 'alpha':
      if (input.kind === 'alpha') n.alphaInfect = input.infect;
      break;
    case 'girl':
      if (input.kind === 'girl' && input.peek) {
        const res = girlPeekResult(state);
        if (res) {
          state.seed = res.seed;
          n.girlPeeked = true;
          state.history.push(`Djevojčica ${p.name} je provirila i vidjela ${player(state, res.wolfId).name}.`);
          if (res.noticed) {
            for (const w of wolfPack(state)) addNote(state, w.id, `Primijetili ste djevojčicu koja je provirivala: ${p.name}.`);
            state.history.push('Vukodlaci su je primijetili.');
          }
        }
      }
      break;
    default:
      break;
  }

  n.index += 1;
  if (n.index >= n.order.length) {
    if (n.lap === 1) {
      n.lap = 2;
      n.index = 0;
    } else {
      resolveNight(state);
    }
  }
}

function resolveNight(state: GameState) {
  const n = state.night!;
  state.announcements = [];
  const deaths: number[] = [];
  const victim = wolfTarget(state);
  state.history.push(`— Noć ${n.number} —`);

  if (victim !== null) {
    const v = player(state, victim);
    state.history.push(`Vukodlaci su napali ${v.name}.`);
    const protectedByGuard = n.guardTarget === victim;
    const saved = n.witchSave === true;
    if (protectedByGuard) state.history.push(`Zaštitnik je zaštitio ${v.name}.`);
    if (saved) state.history.push(`Vještica je spasila ${v.name}.`);
    const alpha = state.players.find((p) => p.role === 'alfa' && p.alive);
    if (!protectedByGuard && !saved) {
      if (n.alphaInfect && alpha && !state.alphaUsed) {
        state.alphaUsed = true;
        const former = v.role;
        v.role = 'vukodlak';
        v.team = 'vukodlaci';
        v.infected = true;
        addNote(state, v.id, `Alfa vukodlak te pretvorio. Sada si VUKODLAK i pobjeđuješ s čoporom. Gubiš sposobnost uloge ${roleName(former)}.`);
        for (const w of wolfPack(state)) if (w.id !== v.id) addNote(state, w.id, `${v.name} je pretvoren/a i sada je član čopora.`);
        state.history.push(`Alfa vukodlak je pretvorio ${v.name} (${roleName(former)}) u vukodlaka.`);
      } else {
        deaths.push(victim);
      }
    }
  }
  if (n.witchSave) state.witchLifeUsed = true;
  if (n.witchPoison !== undefined) {
    state.witchDeathUsed = true;
    state.history.push(`Vještica je otrovala ${player(state, n.witchPoison).name}.`);
    if (!deaths.includes(n.witchPoison)) deaths.push(n.witchPoison);
  }
  state.guardLast = n.guardTarget ?? null;
  state.dayNumber += 1;
  state.night = null;
  state.phase = { kind: 'morning' };
  killPlayers(state, deaths);
  if (deaths.length === 0) state.announcements.push('Noćas nitko nije stradao.');
}

// ---------- Glavni reducer ----------

export function canContinue(state: GameState): boolean {
  return state.pending.length === 0;
}

export function reduce(prev: GameState, action: Action): GameState {
  const state = clone(prev);
  const phase = state.phase;

  switch (action.type) {
    case 'revealNext': {
      if (phase.kind !== 'reveal') return prev;
      const next = phase.index + 1;
      if (next < state.players.length) {
        state.phase = { kind: 'reveal', index: next };
      } else if (state.settings.useMayor) {
        state.announcements = [];
        startVote(state, 'mayor', 1, null);
      } else {
        startNight(state);
      }
      return state;
    }

    case 'castVote': {
      if (phase.kind !== 'vote' || state.pending.length) return prev;
      const vote = phase.vote;
      if (action.target === null) {
        if (!state.settings.allowAbstain) return prev;
      } else if (!voteOptions(state, vote).includes(action.target)) {
        return prev;
      }
      vote.votes[vote.voters[vote.index]] = action.target;
      vote.index += 1;
      if (vote.index >= vote.voters.length) finishVote(state, vote);
      return state;
    }

    case 'nightAction': {
      if (phase.kind !== 'night' || !state.night) return prev;
      applyNightAction(state, action.input);
      return state;
    }

    case 'resolvePending': {
      const pending: Pending | undefined = state.pending[0];
      if (!pending) return prev;
      const target = player(state, action.target);
      if (pending.kind === 'hunter') {
        if (!target.alive) return prev;
        state.pending.shift();
        state.announcements.push(`Lovac ${player(state, pending.playerId).name} puca u ${target.name}.`);
        state.history.push(`Lovac je ustrijelio ${target.name}.`);
        killPlayers(state, [target.id]);
      } else if (pending.kind === 'mayorSuccessor') {
        if (!target.alive) return prev;
        state.pending.shift();
        state.mayorId = target.id;
        state.announcements.push(`Novi gradonačelnik je ${target.name}.`);
        state.history.push(`Novi gradonačelnik: ${target.name}.`);
      } else {
        if (!pending.candidates.includes(target.id)) return prev;
        state.pending.shift();
        state.history.push(`Dan ${state.dayNumber}: gradonačelnik je odlučio da ispada ${target.name}.`);
        killPlayers(state, [target.id]);
      }
      // Novi gradonačelnik ne može biti mrtav igrač: makni zastarjele odluke.
      state.pending = state.pending.filter((p) => p.kind !== 'mayorSuccessor' || state.mayorId === p.playerId);
      return state;
    }

    case 'skipVote': {
      if ((phase.kind !== 'discussion' && phase.kind !== 'vote') || state.pending.length) return prev;
      if (phase.kind === 'vote' && phase.vote.purpose !== 'day') return prev;
      state.announcements = ['Selo je odlučilo preskočiti glasanje. Danas nitko ne ispada.'];
      state.history.push(`Dan ${state.dayNumber}: selo je preskočilo glasanje.`);
      state.phase = { kind: 'voteResult' };
      return state;
    }

    case 'continue': {
      if (state.pending.length) return prev;
      if (phase.kind === 'morning') {
        if (finishIfWon(state)) return state;
        state.announcements = [];
        state.phase = { kind: 'discussion' };
        return state;
      }
      if (phase.kind === 'discussion') {
        state.announcements = [];
        startVote(state, 'day', 1, null);
        return state;
      }
      if (phase.kind === 'voteResult') {
        if (finishIfWon(state)) return state;
        startNight(state);
        return state;
      }
      return prev;
    }
  }
}

export { ROLES, isWolfRole };
