import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  ROLES,
  checkWinner,
  createGame,
  currentNightPlayer,
  emptyCounts,
  girlPeekResult,
  nightTask,
  reduce,
  suggestRoles,
  totalRoles,
  validateSetup,
  wolfTarget,
  type Action,
  type GameState,
  type NightActionInput,
  type RoleId,
  type Settings,
} from '../index';

const NAMES = ['Ana', 'Bruno', 'Cvita', 'Dino', 'Ema', 'Filip', 'Goran', 'Hana', 'Ivo', 'Jana'];

/** Igra s točno zadanim ulogama (redom po sjedenju). */
function makeGame(roles: RoleId[], settings: Partial<Settings> = {}): GameState {
  const counts = emptyCounts();
  for (const r of roles) counts[r]++;
  const g = createGame(NAMES.slice(0, roles.length), counts, { ...DEFAULT_SETTINGS, useMayor: false, ...settings }, 1);
  g.players.forEach((p, i) => {
    p.role = roles[i];
    p.originalRole = roles[i];
    p.team = ROLES[roles[i]].team;
  });
  return g;
}

function run(g: GameState, ...actions: Action[]): GameState {
  return actions.reduce(reduce, g);
}

function revealAll(g: GameState): GameState {
  while (g.phase.kind === 'reveal') g = reduce(g, { type: 'revealNext' });
  return g;
}

type Plan = Record<number, NightActionInput>;

/** Odigra cijelu noć: lap1 i lap2 su planovi po id-u igrača, ostali spavaju. */
function playNight(g: GameState, lap1: Plan, lap2: Plan = {}): GameState {
  expect(g.phase.kind).toBe('night');
  while (g.phase.kind === 'night') {
    const p = currentNightPlayer(g)!;
    const plan = g.night!.lap === 1 ? lap1 : lap2;
    g = reduce(g, { type: 'nightAction', input: plan[p.id] ?? { kind: 'none' } });
  }
  return g;
}

/** Jedan krug glasanja: svi glasaju prema mapi birač -> meta. */
function playVote(g: GameState, votes: Record<number, number | null>): GameState {
  if (g.phase.kind !== 'vote') throw new Error('Nije glasanje');
  const round = g.phase.vote.round;
  while (g.phase.kind === 'vote' && g.phase.vote.round === round && g.phase.vote.index < g.phase.vote.voters.length) {
    const v = g.phase.vote;
    const voter = v.voters[v.index];
    const next = reduce(g, { type: 'castVote', target: votes[voter] ?? null });
    if (next === g) throw new Error(`Glas igrača ${voter} odbijen`);
    g = next;
  }
  return g;
}

const t = (target: number): NightActionInput => ({ kind: 'target', target });

describe('postavke igre', () => {
  it('preporuka uloga odgovara broju igrača', () => {
    for (let n = 5; n <= 20; n++) {
      const c = suggestRoles(n);
      expect(totalRoles(c)).toBe(n);
      expect(c.vukodlak + c.alfa).toBeGreaterThanOrEqual(1);
      expect(validateSetup(Array.from({ length: n }, (_, i) => `I${i}`), c)).toEqual([]);
    }
  });

  it('odbija premalo igrača, ista imena i krivi broj uloga', () => {
    const c = suggestRoles(5);
    expect(validateSetup(['A', 'B', 'C', 'D'], c).length).toBeGreaterThan(0);
    expect(validateSetup(['A', 'a', 'C', 'D', 'E'], c)).toContain('Imena igrača moraju biti različita.');
    const bad = { ...c, seljanin: c.seljanin + 1 };
    expect(validateSetup(['A', 'B', 'C', 'D', 'E'], bad).length).toBeGreaterThan(0);
  });

  it('dijeli točno odabrane uloge', () => {
    const c = suggestRoles(10);
    const g = createGame(NAMES, c, DEFAULT_SETTINGS, 42);
    const dealt = emptyCounts();
    g.players.forEach((p) => dealt[p.role]++);
    expect(dealt).toEqual(c);
  });
});

describe('noć', () => {
  // 0 vukodlak, 1 zaštitnik, 2 vidovnjak, 3 vještica, 4 seljanin, 5 seljanin
  const base = () => revealAll(makeGame(['vukodlak', 'zastitnik', 'vidovnjak', 'vjestica', 'seljanin', 'seljanin']));

  it('svaki živi igrač dobiva potez u oba kruga', () => {
    let g = base();
    let turns = 0;
    while (g.phase.kind === 'night') {
      turns++;
      g = reduce(g, { type: 'nightAction', input: g.night!.lap === 1 && currentNightPlayer(g)!.id === 0 ? t(4) : { kind: 'none' } });
    }
    expect(turns).toBe(12);
  });

  it('žrtva vukodlaka umire', () => {
    const g = playNight(base(), { 0: t(4) });
    expect(g.phase.kind).toBe('morning');
    expect(g.players[4].alive).toBe(false);
  });

  it('vukodlaci napadnu zaštićenog igrača: preživljava', () => {
    const g = playNight(base(), { 0: t(4), 1: t(4) });
    expect(g.players[4].alive).toBe(true);
    expect(g.announcements).toContain('Noćas nitko nije stradao.');
  });

  it('zaštitnik ne smije štititi istu osobu dvije noći zaredom', () => {
    let g = playNight(base(), { 0: t(4), 1: t(5) });
    g = run(g, { type: 'continue' }, { type: 'continue' });
    g = playVote(g, { 0: 2, 1: 2, 2: 0, 3: 2, 5: 2 });
    expect(g.players[2].alive).toBe(false);
    g = run(g, { type: 'continue' });
    expect(nightTask(g, g.players[1])).toBe('guard');
    g = playNight(g, { 0: t(5), 1: t(5) });
    expect(g.players[5].alive).toBe(false);
  });

  it('vještica spasi žrtvu: preživljava, napitak je potrošen', () => {
    const g = playNight(base(), { 0: t(4) }, { 3: { kind: 'witch', save: true, poison: null } });
    expect(g.players[4].alive).toBe(true);
    expect(g.witchLifeUsed).toBe(true);
  });

  it('vještica otruje zaštićenog igrača: umire', () => {
    const g = playNight(base(), { 0: t(4), 1: t(5) }, { 3: { kind: 'witch', save: false, poison: 5 } });
    expect(g.players[5].alive).toBe(false);
    expect(g.players[4].alive).toBe(false);
    expect(g.witchDeathUsed).toBe(true);
  });

  it('dva napada na istog igrača: umire samo jednom', () => {
    const g = playNight(base(), { 0: t(4) }, { 3: { kind: 'witch', save: false, poison: 4 } });
    expect(g.announcements.filter((a) => a.includes('Ema')).length).toBe(1);
  });

  it('vukodlaci ne mogu napasti člana čopora', () => {
    const g = revealAll(makeGame(['vukodlak', 'vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    const after = playNight(g, { 0: t(1), 1: t(1) });
    expect(after.players[1].alive).toBe(true);
  });

  it('izjednačen glas čopora: odlučuje prvi vukodlak u redu', () => {
    let g = revealAll(makeGame(['vukodlak', 'vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    g = reduce(g, { type: 'nightAction', input: t(3) });
    g = reduce(g, { type: 'nightAction', input: t(4) });
    expect(wolfTarget(g)).toBe(3);
  });
});

describe('alfa vukodlak', () => {
  const base = () => revealAll(makeGame(['alfa', 'vukodlak', 'zastitnik', 'vidovnjak', 'seljanin', 'seljanin', 'seljanin']));

  it('pretvara žrtvu umjesto ubijanja, vidovnjak je vidi kao vukodlaka', () => {
    const g = playNight(base(), { 0: t(3), 1: t(3) }, { 0: { kind: 'alpha', infect: true } });
    const v = g.players[3];
    expect(v.alive).toBe(true);
    expect(v.role).toBe('vukodlak');
    expect(v.team).toBe('vukodlaci');
    expect(g.alphaUsed).toBe(true);
    expect(g.privateNotes[3]?.[0]).toContain('VUKODLAK');
  });

  it('zaštita sprječava pretvaranje', () => {
    const g = playNight(base(), { 0: t(3), 1: t(3), 2: t(3) }, { 0: { kind: 'alpha', infect: true } });
    expect(g.players[3].role).toBe('vidovnjak');
    expect(g.alphaUsed).toBe(false);
  });
});

describe('lovac, zaljubljeni i gradonačelnik', () => {
  it('lovac nakon smrti puca, pogođeni umire i ako je zaštićen', () => {
    let g = revealAll(makeGame(['vukodlak', 'lovac', 'zastitnik', 'seljanin', 'seljanin', 'seljanin']));
    g = playNight(g, { 0: t(1), 2: t(2) });
    expect(g.pending[0]).toEqual({ kind: 'hunter', playerId: 1 });
    expect(reduce(g, { type: 'continue' })).toBe(g);
    g = reduce(g, { type: 'resolvePending', target: 0 });
    expect(g.players[0].alive).toBe(false);
    g = reduce(g, { type: 'continue' });
    expect(g.phase).toEqual({ kind: 'gameOver', winner: 'selo' });
  });

  it('kad jedan zaljubljeni umre, umire i drugi', () => {
    let g = revealAll(makeGame(['vukodlak', 'kupid', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    g = playNight(g, { 0: t(2), 1: { kind: 'cupid', a: 2, b: 3 } });
    expect(g.players[2].alive).toBe(false);
    expect(g.players[3].alive).toBe(false);
  });

  it('zaljubljeni na prvoj noći dobivaju potez upoznavanja', () => {
    let g = revealAll(makeGame(['vukodlak', 'kupid', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    while (g.night!.lap === 1) {
      const p = currentNightPlayer(g)!;
      const input: NightActionInput = p.id === 1 ? { kind: 'cupid', a: 4, b: 5 } : p.id === 0 ? t(2) : { kind: 'none' };
      g = reduce(g, { type: 'nightAction', input });
    }
    expect(nightTask(g, g.players[4])).toBe('lovers');
    expect(nightTask(g, g.players[2])).toBe('sleep');
  });

  it('mješoviti zaljubljeni pobjeđuju kao posljednja dva živa', () => {
    const g = makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin']);
    g.players[0].lover = 1;
    g.players[1].lover = 0;
    for (const i of [2, 3, 4]) g.players[i].alive = false;
    expect(checkWinner(g)).toBe('zaljubljeni');
  });

  it('izbor gradonačelnika i dvostruki glas', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin'], { useMayor: true }));
    expect(g.phase.kind).toBe('vote');
    g = playVote(g, { 0: 1, 1: 2, 2: 1, 3: 1, 4: 1, 5: 1 });
    expect(g.mayorId).toBe(1);
    g = run(g, { type: 'continue' });
    g = playNight(g, { 0: t(5) });
    g = run(g, { type: 'continue' }, { type: 'continue' });
    // Gradonačelnik (1) za 0 vrijedi 2 glasa; 0 za 3, 2 za 3, 3 za 4, 4 za 2 -> 0:2, 3:2 izjednačeno
    g = playVote(g, { 0: 3, 1: 0, 2: 3, 3: 4, 4: 2 });
    expect(g.phase.kind).toBe('vote');
    // Drugi krug: 0 ima 2 + 1 + 1 = 4, 3 ima 2
    g = playVote(g, { 0: 3, 1: 0, 2: 3, 3: 0, 4: 0 });
    expect(g.players[0].alive).toBe(false);
    g = reduce(g, { type: 'continue' });
    expect(g.phase).toEqual({ kind: 'gameOver', winner: 'selo' });
  });

  it('dvostruko izjednačenje: gradonačelnik odlučuje', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin'], { useMayor: true }));
    g = playVote(g, { 0: 1, 1: 2, 2: 1, 3: 1, 4: 1, 5: 1 });
    g = run(g, { type: 'continue' });
    g = playNight(g, { 0: t(5) });
    g = run(g, { type: 'continue' }, { type: 'continue' });
    const votes = { 1: 0, 2: 0, 0: 2, 3: 2, 4: 2 }; // 0:3, 2:3
    g = playVote(g, votes);
    expect(g.phase.kind).toBe('vote');
    g = playVote(g, votes);
    expect(g.pending[0]).toEqual({ kind: 'mayorTiebreak', candidates: [0, 2] });
    expect(reduce(g, { type: 'resolvePending', target: 3 })).toBe(g);
    g = reduce(g, { type: 'resolvePending', target: 0 });
    expect(g.players[0].alive).toBe(false);
  });

  it('umrli gradonačelnik bira nasljednika', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin'], { useMayor: true }));
    g = playVote(g, { 0: 1, 1: 2, 2: 1, 3: 1, 4: 1, 5: 1 });
    g = run(g, { type: 'continue' });
    g = playNight(g, { 0: t(1) });
    expect(g.pending[0]).toEqual({ kind: 'mayorSuccessor', playerId: 1 });
    g = reduce(g, { type: 'resolvePending', target: 3 });
    expect(g.mayorId).toBe(3);
  });
});

describe('glasanje i pobjeda', () => {
  it('izjednačenje dvaput bez gradonačelnika: nitko ne ispada', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin'], { allowAbstain: true }));
    g = playNight(g, { 0: t(5) });
    g = run(g, { type: 'continue' }, { type: 'continue' });
    const votes = { 0: 1, 1: 0, 2: 1, 3: 0, 4: null }; // 0:2, 1:2
    g = playVote(g, votes);
    expect(g.phase.kind).toBe('vote');
    g = playVote(g, votes);
    expect(g.phase.kind).toBe('voteResult');
    expect(g.players.filter((p) => p.alive).length).toBe(5);
    expect(g.announcements).toContain('Opet izjednačeno. Nitko ne ispada.');
  });

  it('suzdržavanje samo ako je dopušteno', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    g = playNight(g, { 0: t(5) });
    g = run(g, { type: 'continue' }, { type: 'continue' });
    expect(reduce(g, { type: 'castVote', target: null })).toBe(g);
    let h = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin'], { allowAbstain: true }));
    h = playNight(h, { 0: t(5) });
    h = run(h, { type: 'continue' }, { type: 'continue' });
    expect(reduce(h, { type: 'castVote', target: null })).not.toBe(h);
  });

  it('ne može se glasati za sebe', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    g = playNight(g, { 0: t(5) });
    g = run(g, { type: 'continue' }, { type: 'continue' });
    expect(reduce(g, { type: 'castVote', target: 0 })).toBe(g);
  });

  it('vukodlaci pobjeđuju kad ih je jednako koliko ostalih', () => {
    let g = revealAll(makeGame(['vukodlak', 'vukodlak', 'seljanin', 'seljanin', 'seljanin']));
    g = playNight(g, { 0: t(2), 1: t(2) });
    g = reduce(g, { type: 'continue' });
    expect(g.phase).toEqual({ kind: 'gameOver', winner: 'vukodlaci' });
  });
});

describe('djevojčica', () => {
  it('provirivanje otkriva vukodlaka, a ako je primijete vukodlaci dobiju poruku', () => {
    let g = revealAll(makeGame(['vukodlak', 'djevojcica', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    // Prvi krug
    while (g.night!.lap === 1) g = reduce(g, { type: 'nightAction', input: currentNightPlayer(g)!.id === 0 ? t(5) : { kind: 'none' } });
    while (currentNightPlayer(g)!.id !== 1) g = reduce(g, { type: 'nightAction', input: { kind: 'none' } });
    const res = girlPeekResult(g)!;
    expect(res.wolfId).toBe(0);
    g = reduce(g, { type: 'nightAction', input: { kind: 'girl', peek: true } });
    expect(Boolean(g.privateNotes[0]?.length)).toBe(res.noticed);
  });
});

describe('izmjene: vještica, preskakanje glasanja, likovi', () => {
  const base = () => revealAll(makeGame(['vukodlak', 'zastitnik', 'vidovnjak', 'vjestica', 'seljanin', 'seljanin']));

  it('vještica u jednoj noći koristi samo jedan napitak', () => {
    const g = playNight(base(), { 0: t(4) }, { 3: { kind: 'witch', save: true, poison: 5 } });
    expect(g.players[4].alive).toBe(true);
    expect(g.players[5].alive).toBe(true);
    expect(g.witchLifeUsed).toBe(true);
    expect(g.witchDeathUsed).toBe(false);
  });

  it('vještica može preskočiti, a potrošeni napitak više ne radi', () => {
    let g = playNight(base(), { 0: t(4) }, { 3: { kind: 'witch', save: false, poison: null } });
    expect(g.players[4].alive).toBe(false);
    expect(g.witchLifeUsed || g.witchDeathUsed).toBe(false);
    g = run(g, { type: 'continue' }, { type: 'skipVote' }, { type: 'continue' });
    g = playNight(g, { 0: t(5) }, { 3: { kind: 'witch', save: false, poison: 2 } });
    expect(g.players[2].alive).toBe(false);
    g = run(g, { type: 'continue' }, { type: 'skipVote' }, { type: 'continue' });
    g = playNight(g, { 0: t(1) }, { 3: { kind: 'witch', save: false, poison: 0 } });
    expect(g.players[0].alive).toBe(true);
  });

  it('selo može preskočiti glasanje', () => {
    let g = playNight(base(), { 0: t(4) });
    g = run(g, { type: 'continue' }, { type: 'skipVote' });
    expect(g.phase.kind).toBe('voteResult');
    expect(alive(g)).toBe(5);
    g = run(g, { type: 'continue' });
    expect(g.phase.kind).toBe('night');
  });

  it('svaki igrač dobije različit lik', () => {
    const g = createGame(NAMES, suggestRoles(10), DEFAULT_SETTINGS, 7);
    const faces = g.players.map((p) => p.avatar);
    expect(new Set(faces).size).toBe(10);
  });
});

function alive(g: GameState) {
  return g.players.filter((p) => p.alive).length;
}

describe('izmjene: redoslijed i slijepi napitak života', () => {
  it('noću se uvijek ide od prvog do zadnjeg živog igrača', () => {
    let g = revealAll(makeGame(['vukodlak', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    expect(g.night!.order).toEqual([0, 1, 2, 3, 4, 5, 6]);
    g = playNight(g, { 0: t(3) });
    g = run(g, { type: 'continue' }, { type: 'skipVote' }, { type: 'continue' });
    expect(g.night!.order).toEqual([0, 1, 2, 4, 5, 6]);
  });

  it('napitak života spašava žrtvu i troši se i kad nitko nije napadnut', () => {
    let g = revealAll(makeGame(['vukodlak', 'vjestica', 'seljanin', 'seljanin', 'seljanin', 'seljanin']));
    g = playNight(g, { 0: t(2) }, { 1: { kind: 'witch', save: true, poison: null } });
    expect(g.players[2].alive).toBe(true);
    expect(g.witchLifeUsed).toBe(true);
  });
});
