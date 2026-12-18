// Pravila igre: čiste funkcije bez sučelja. Svaka funkcija koja mijenja igru
// vraća novu kopiju stanja, pa se lako sprema i testira.

import { AURA_NAMES, ROLES, RoleId, role } from './roles';
import type { DayAction, Game, GameMode, NightAction, Player, RoleState, Settings, Winner } from './types';

export type Rng = () => number;

export const DEFAULT_SETTINGS: Settings = { revealOnDeath: true, discussionSec: 180 };

const clone = (g: Game): Game => JSON.parse(JSON.stringify(g));

export const P = (g: Game, id: number): Player => g.players[id];
export const alivePlayers = (g: Game) => g.players.filter((p) => p.alive);
export const roleName = (p: Player) => role(p.role).name;

/** Pravi vukodlak (ne član sekte). */
export const isWerewolf = (p: Player) => !p.sect && !!role(p.role).werewolf;
/** Član tima vukodlaka (uključuje Čarobnjaka). */
export const isWolfTeam = (p: Player) => !p.sect && role(p.role).team === 'wolves';
export const isVillageTeam = (p: Player) => !p.sect && role(p.role).team === 'village';

/** Oznaka tima za usporedbu (Detektiv). Svaka samostalna uloga je svoj tim. */
export function teamKey(p: Player): string {
  if (p.sect || p.role === 'sectLeader') return 'sect';
  const t = role(p.role).team;
  return t === 'solo' ? `solo:${p.id}` : t;
}

export function defaultState(r: RoleId): RoleState {
  if (r === 'gunner') return { bullets: 2 };
  if (r === 'marksman') return { arrows: 2 };
  return {};
}

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ───────────────────────── Priprema ─────────────────────────

export function createGame(
  names: string[],
  roles: RoleId[],
  mode: GameMode,
  settings: Settings,
  rng: Rng = Math.random,
): Game {
  if (roles.length !== names.length) throw new Error('Broj uloga mora biti jednak broju igrača.');
  const dealt = shuffle(roles, rng);
  const avatars = shuffle([...Array(24).keys()], rng);
  const players: Player[] = names.map((name, id) => ({
    id,
    name,
    avatar: avatars[id % avatars.length],
    role: dealt[id],
    startRole: dealt[id],
    alive: true,
    revealed: dealt[id] === 'president',
    sect: false,
    lover: false,
    doused: false,
    noVote: false,
    princeUsed: false,
    st: defaultState(dealt[id]),
    notices: [],
  }));
  for (const p of players) {
    if (p.role === 'graveRobber') {
      const others = players.filter((o) => o.id !== p.id);
      p.st.target = others[Math.floor(rng() * others.length)].id;
    }
    if (p.role === 'headhunter') {
      let pool = players.filter((o) => o.id !== p.id && role(o.role).team === 'village' && o.role !== 'president');
      if (!pool.length) pool = players.filter((o) => o.id !== p.id);
      p.st.target = pool[Math.floor(rng() * pool.length)].id;
    }
  }
  const g: Game = {
    mode,
    settings,
    players,
    day: 0,
    phase: 'reveal',
    turnOrder: players.map((p) => p.id),
    turnIndex: 0,
    nightActs: [],
    dayActs: [],
    votes: {},
    announce: [],
    log: [],
    wolfIntel: [],
    lovers: null,
    pendingSwap: null,
    sleepNext: [],
    sleepingNow: [],
    mutedDay: null,
    noVoteDay: null,
    shadowDay: null,
    toughGuyDeath: null,
    lynched: null,
    recentDeaths: [],
    winner: null,
  };
  // U načinu "narator" podjela uloga je ujedno prva noć.
  return mode === 'narrator' ? startNight(g) : g;
}

/** Tajne informacije koje igrač vidi uz svoju ulogu. */
export function privateInfo(g: Game, id: number): string[] {
  const p = P(g, id);
  const out: string[] = [];
  const names = (ps: Player[]) => ps.map((o) => `${o.name}${o.alive ? '' : ' †'}`).join(', ');
  if (isWolfTeam(p)) {
    const pack = g.players.filter((o) => o.id !== id && isWolfTeam(o));
    out.push(pack.length ? `Tvoj čopor: ${pack.map((o) => `${o.name} (${roleName(o)})${o.alive ? '' : ' †'}`).join(', ')}` : 'Ti si jedini u čoporu.');
  }
  if (p.role === 'sister' || p.role === 'sibling') {
    const same = g.players.filter((o) => o.id !== id && o.role === p.role);
    out.push(same.length ? `${p.role === 'sister' ? 'Ostale sestre' : 'Ostala braća'}: ${names(same)}` : 'Nemaš nikoga s istom ulogom.');
  }
  if ((p.role === 'graveRobber' || p.role === 'headhunter') && p.st.target !== undefined) {
    out.push(`Tvoja meta: ${P(g, p.st.target).name}`);
  }
  if (p.role === 'sectLeader') {
    const members = g.players.filter((o) => o.sect && o.alive);
    out.push(members.length ? `Članovi sekte: ${names(members)}` : 'Sekta još nema članova.');
  }
  if (p.sect) {
    const leader = g.players.find((o) => o.role === 'sectLeader');
    const others = g.players.filter((o) => o.sect && o.id !== id && o.alive);
    out.push(`Član si sekte${leader ? ` (vođa: ${leader.name})` : ''}. Pobjeđuješ sa sektom.${others.length ? ` Ostali članovi: ${names(others)}` : ''}`);
  }
  if (p.lover && g.lovers) {
    const other = g.lovers[0] === id ? g.lovers[1] : g.lovers[0];
    out.push(`💘 Zaljubljen si u: ${P(g, other).name}`);
  }
  if (p.role === 'arsonist') {
    const d = g.players.filter((o) => o.doused && o.alive);
    if (d.length) out.push(`Poliveni benzinom: ${names(d)}`);
  }
  if (p.role === 'doctor') {
    out.push(p.st.selfHealUsed ? 'Sebe si već zaštitio.' : 'Sebe možeš zaštititi još jednom.');
    if (p.st.lastProtect !== undefined && p.st.lastProtectNight === g.day - 1 && g.phase === 'night') out.push(`Prošle noći si štitio: ${P(g, p.st.lastProtect).name} (ove noći ne možeš)`);
  }
  if (p.role === 'bodyguard') out.push(p.st.hits ? 'Već si primio jedan napad: sljedeći te ubija.' : 'Možeš preživjeti jedan napad.');
  if (p.role === 'witch') {
    out.push(`Eliksir za selo: ${p.st.protectPotion ? 'iskorišten' : 'imaš'} · Otrov: ${p.st.poisonPotion ? 'iskorišten' : 'imaš'}`);
  }
  if (p.role === 'gunner') out.push(`Preostalo metaka: ${p.st.bullets ?? 0}`);
  if (p.role === 'marksman') {
    out.push(`Preostalo strijela: ${p.st.arrows ?? 0}${p.st.mark !== undefined ? ` · Meta: ${P(g, p.st.mark).name}` : ''}`);
  }
  if ((p.role === 'avenger' || p.role === 'juniorWolf') && p.st.avenge !== undefined) {
    out.push(`Ako umreš, sa sobom vodiš: ${P(g, p.st.avenge).name}`);
  }
  if (p.role === 'beastHunter' && p.st.trap !== undefined) out.push(`Zamka je kod: ${P(g, p.st.trap).name}`);
  if (p.role === 'nightmareWolf') out.push(`Preostalo uspavljivanja: ${2 - (p.st.sleeps ?? 0)}`);
  if (p.st.history?.length) out.push(`Tvoja saznanja: ${p.st.history.join(' · ')}`);
  if (isWolfTeam(p) && g.wolfIntel.length) out.push(`Vuk vidovnjak je otkrio: ${g.wolfIntel.join('; ')}`);
  return out;
}

export function publicFacts(g: Game): string[] {
  return g.players
    .filter((p) => p.revealed && p.alive)
    .map((p) => `${role(p.role).emoji} ${p.name} je ${roleName(p)}${p.role === 'idiot' && p.noVote ? ' (ne glasa)' : ''}`);
}

export function nextRevealTurn(g0: Game): Game {
  const g = clone(g0);
  g.turnIndex++;
  if (g.turnIndex >= g.turnOrder.length) {
    g.phase = g.mode === 'rolesOnly' ? 'narrator' : 'intro';
  }
  return g;
}

// ───────────────────────── Noć ─────────────────────────

export function startNight(g0: Game): Game {
  const g = clone(g0);
  g.day += 1;
  g.nightActs = [];
  g.announce = [];
  g.sleepingNow = g.sleepNext;
  g.sleepNext = [];
  if (g.pendingSwap) {
    const [a, b] = g.pendingSwap.map((id) => P(g, id));
    if (a.alive && b.alive) {
      const ra = a.role, rb = b.role;
      const ta = a.st.target, tb = b.st.target;
      a.role = rb; a.st = { ...defaultState(rb), target: tb };
      b.role = ra; b.st = { ...defaultState(ra), target: ta };
      a.revealed = a.role === 'president';
      b.revealed = b.role === 'president';
      a.notices.push(`Nestašni dječak ti je zamijenio ulogu! Sada si ${roleName(a)}.`);
      b.notices.push(`Nestašni dječak ti je zamijenio ulogu! Sada si ${roleName(b)}.`);
      g.log.push(`Noć ${g.day}: ${a.name} i ${b.name} zamijenili su uloge.`);
    }
    g.pendingSwap = null;
  }
  g.turnOrder = alivePlayers(g).map((p) => p.id);
  g.turnIndex = 0;
  g.phase = 'night';
  return g;
}

/** Smije li vukodlak glasati za žrtvu. */
export function canWolfVote(g: Game, p: Player): boolean {
  if (!p.alive || !isWerewolf(p)) return false;
  if (p.role !== 'wolfSeer' || p.st.resigned) return true;
  // posljednji vukodlak uvijek smije glasati
  return !g.players.some((o) => o.id !== p.id && o.alive && isWerewolf(o) && o.role !== 'wolfSeer');
}

export const isAsleep = (g: Game, id: number) => g.sleepingNow.includes(id);

/** Rezultat informacijske akcije, prikazuje se odmah igraču. */
export function infoText(g: Game, actor: number, a: NightAction | DayAction): string {
  const me = P(g, actor);
  if (a.t === 'see' || a.t === 'vigCheck' || a.t === 'pacify') {
    const t = P(g, a.target);
    if (me.role === 'auraSeer') return `Aura igrača ${t.name} je ${AURA_NAMES[role(t.role).aura].toUpperCase()}.`;
    return `${t.name} je ${role(t.role).emoji} ${roleName(t)}${t.sect ? ' (član sekte)' : ''}.`;
  }
  if (a.t === 'detect') {
    const x = P(g, a.a), y = P(g, a.b);
    return teamKey(x) === teamKey(y)
      ? `${x.name} i ${y.name} su u ISTOM timu.`
      : `${x.name} i ${y.name} su u RAZLIČITIM timovima.`;
  }
  return '';
}

/** Spremi akcije igrača za ovu noć i prijeđi na idućeg. */
export function submitNight(g0: Game, actor: number, acts: NightAction[]): Game {
  const g = clone(g0);
  const me = P(g, actor);
  for (const a of acts) {
    if (a.t === 'resign') me.st.resigned = true;
    if (a.t === 'see' || a.t === 'detect') me.st.history = [...(me.st.history ?? []), `Noć ${g.day}: ${infoText(g, actor, a)}`];
    if (a.t === 'see' && me.role === 'wolfSeer') {
      const t = P(g, a.target);
      g.wolfIntel.push(`${t.name} je ${roleName(t)}`);
    }
    g.nightActs.push({ actor, a });
  }
  me.notices = [];
  g.turnIndex++;
  if (g.turnIndex >= g.turnOrder.length) return resolveNight(g);
  return g;
}

const WEAKEST: RoleId[] = ['werewolf', 'loneWolf', 'juniorWolf', 'nightmareWolf', 'shadowWolf', 'wolfSeer', 'alphaWolf'];

interface Death { id: number; cause: string; lynch?: boolean }

/** Ubija igrače i lančano rješava posljedice (ljubav, osveta, otrov, sekta, nasljeđivanje). */
function killChain(g: Game, list: Death[], ann: string[]) {
  const queue = [...list];
  while (queue.length) {
    const d = queue.shift()!;
    const p = P(g, d.id);
    if (!p.alive) continue;
    p.alive = false;
    g.recentDeaths.push(p.id);
    p.deathDay = g.day;
    p.deathCause = d.cause;
    const shown = g.settings.revealOnDeath ? ` (${role(p.role).emoji} ${roleName(p)}${p.sect ? ', član sekte' : ''})` : '';
    ann.push(`💀 ${p.name}${shown}: ${d.cause}`);
    g.log.push(`${g.phase === 'night' ? 'Noć' : 'Dan'} ${g.day}: umire ${p.name} (${roleName(p)}): ${d.cause}`);

    if (p.lover && g.lovers) {
      const other = g.lovers[0] === p.id ? g.lovers[1] : g.lovers[0];
      queue.push({ id: other, cause: 'umire od slomljenog srca' });
    }
    if ((p.role === 'avenger' || p.role === 'juniorWolf') && p.st.avenge !== undefined) {
      queue.push({ id: p.st.avenge, cause: `odveden u smrt (${roleName(p)})` });
    }
    if (p.role === 'madScientist') {
      const n = g.players.length;
      for (const dir of [1, -1]) {
        for (let k = 1; k < n; k++) {
          const o = g.players[(p.id + dir * k + n * n) % n];
          if (o.alive) { queue.push({ id: o.id, cause: 'otrov ludog znanstvenika' }); break; }
        }
      }
    }
    if (p.role === 'sectLeader') {
      for (const o of g.players) if (o.sect && o.alive) queue.push({ id: o.id, cause: 'sekta je pala zajedno s vođom' });
    }
    // Šegrt preuzima informacijsku ulogu
    if (role(p.role).info) {
      const ap = g.players.find((o) => o.alive && o.role === 'apprentice');
      if (ap) {
        ap.role = p.role;
        ap.st = defaultState(p.role);
        ap.notices.push(`Tvoj učitelj je mrtav. Sada si ${roleName(ap)}!`);
      }
    }
    // Pljačkaš grobova preuzima ulogu mete
    for (const r of g.players) {
      if (r.alive && r.role === 'graveRobber' && r.st.target === p.id) {
        r.role = p.role;
        r.st = { ...defaultState(p.role), target: p.st.target };
        r.notices.push(`Tvoja meta ${p.name} je mrtva. Preuzeo si njezinu ulogu: ${role(r.role).emoji} ${roleName(r)}.`);
      }
    }
    // Lovac na glave ostaje bez mete
    if (!d.lynch) {
      for (const h of g.players) {
        if (h.alive && h.role === 'headhunter' && h.st.target === p.id) {
          h.role = 'villager';
          h.st = {};
          h.notices.push(`Tvoja meta ${p.name} umrla je izvan linča. Sada si obični Seljak i pobjeđuješ sa selom.`);
        }
      }
    }
  }
}

const CAUSE: Record<string, string> = {
  wolves: 'rastrgali su ga vukodlaci',
  sk: 'ubio ga je Serijski ubojica',
  poison: 'otrovan je',
  arrow: 'pogođen je strijelom',
  hunt: 'Lovac na sektu ga je razotkrio',
  fire: 'izgorio je u požaru',
};

export function resolveNight(g: Game): Game {
  const day = g.day;
  g.recentDeaths = [];
  const ann: string[] = [];
  const acts = g.nightActs.filter((x) => P(g, x.actor).alive && !isAsleep(g, x.actor));
  const of = <T extends NightAction['t']>(t: T) =>
    acts.filter((x) => x.a.t === t) as { actor: number; a: Extract<NightAction, { t: T }> }[];
  const actorRole = (x: { actor: number }) => P(g, x.actor).role;

  // stanja koja se samo pamte
  for (const x of of('avenge')) P(g, x.actor).st.avenge = x.a.target;
  for (const x of of('mark')) { const s = P(g, x.actor).st; s.mark = x.a.target; s.markNight = day; }
  for (const x of of('trap')) { const s = P(g, x.actor).st; s.trap = x.a.target; s.trapNight = day; }
  for (const x of of('douse')) { P(g, x.a.a).doused = true; P(g, x.a.b).doused = true; }
  for (const x of of('mute')) if (day >= 2) g.mutedDay = { id: x.a.target, day };
  for (const x of of('swap')) {
    const me = P(g, x.actor);
    if (!me.st.used) { me.st.used = true; g.pendingSwap = [x.a.a, x.a.b]; }
  }
  for (const x of of('love')) {
    if (day !== 1 || g.lovers) continue;
    g.lovers = [x.a.a, x.a.b];
    const [a, b] = g.lovers.map((id) => P(g, id));
    a.lover = b.lover = true;
    a.notices.push(`💘 Kupidova strijela te pogodila: zaljubljen si u ${b.name}. Ako jedno od vas umre, umire i drugo.`);
    b.notices.push(`💘 Kupidova strijela te pogodila: zaljubljen si u ${a.name}. Ako jedno od vas umre, umire i drugo.`);
    g.log.push(`Noć 1: Kupid spaja ${a.name} i ${b.name}.`);
  }

  // zaštite
  const doctorProt = new Set<number>();
  for (const x of of('protect').filter((x) => actorRole(x) === 'doctor')) {
    const me = P(g, x.actor);
    // Isti igrač ne može biti zaštićen dvije noći zaredom.
    if (me.st.lastProtect === x.a.target && me.st.lastProtectNight === day - 1) continue;
    if (x.a.target === x.actor) {
      if (me.st.selfHealUsed) continue;
      me.st.selfHealUsed = true;
    }
    me.st.lastProtect = x.a.target;
    me.st.lastProtectNight = day;
    doctorProt.add(x.a.target);
  }
  const guard = (r: RoleId) => {
    const m = new Map<number, number>();
    for (const p of g.players) if (p.alive && p.role === r) m.set(p.id, p.id);
    for (const x of of('protect').filter((x) => actorRole(x) === r)) m.set(x.a.target, x.actor);
    return m;
  };
  const bodyguard = guard('bodyguard');
  const tough = guard('toughGuy');
  // Eliksir: jednom u igri, cijelo selo je te noći zaštićeno od napada.
  let elixir = false;
  for (const x of of('witchElixir')) {
    const me = P(g, x.actor);
    if (me.st.protectPotion) continue;
    me.st.protectPotion = true;
    elixir = true;
    g.log.push(`Noć ${day}: Vještica baca eliksir na cijelo selo.`);
  }
  const visiting = new Map<number, number>();
  for (const x of of('visit')) visiting.set(x.actor, x.a.target);

  // napadi
  type Atk = { target: number; src: keyof typeof CAUSE; by: number[] };
  const attacks: Atk[] = [];
  const direct: Death[] = [];

  const wolfVotes = of('wolfVote').filter((x) => canWolfVote(g, P(g, x.actor)));
  if (wolfVotes.length) {
    const tally = new Map<number, number>();
    for (const x of wolfVotes) tally.set(x.a.target, (tally.get(x.a.target) ?? 0) + (actorRole(x) === 'alphaWolf' ? 2 : 1));
    let victim = -1, best = 0;
    for (const [t, w] of tally) if (w > best) { best = w; victim = t; } // izjednačeno: prvi izglasani
    const v = P(g, victim);
    const trapper = g.players.find((o) => o.alive && o.role === 'beastHunter' && o.st.trap === victim && (o.st.trapNight ?? day) < day);
    if (trapper) {
      const wolves = g.players.filter((o) => o.alive && isWerewolf(o));
      wolves.sort((a, b) => WEAKEST.indexOf(a.role) - WEAKEST.indexOf(b.role));
      if (wolves[0]) direct.push({ id: wolves[0].id, cause: 'uhvaćen u zamku Lovca na zvijeri' });
      trapper.st.trap = undefined;
      trapper.notices.push('Tvoja zamka je uhvatila vukodlaka!');
    } else if (v.role !== 'wiseMan' && !isWolfTeam(v)) {
      attacks.push({ target: victim, src: 'wolves', by: wolfVotes.map((x) => x.actor) });
    }
  }
  for (const x of of('kill')) if (actorRole(x) === 'serialKiller') attacks.push({ target: x.a.target, src: 'sk', by: [x.actor] });
  for (const x of of('witchPoison')) {
    const me = P(g, x.actor);
    if (me.st.poisonPotion || day < 2) continue;
    me.st.poisonPotion = true;
    // Otrov se ne može spriječiti nikakvom zaštitom.
    if (P(g, x.a.target).alive) direct.push({ id: x.a.target, cause: CAUSE.poison });
  }
  for (const x of of('shoot')) {
    const me = P(g, x.actor);
    const t = me.st.mark;
    if (t === undefined || !(me.st.arrows! > 0) || (me.st.markNight ?? day) >= day || !P(g, t).alive) continue;
    me.st.arrows = me.st.arrows! - 1;
    me.st.mark = undefined;
    if (isVillageTeam(P(g, t))) direct.push({ id: me.id, cause: 'strijela je pogodila nevinog, a Strijelac je platio glavom' });
    else attacks.push({ target: t, src: 'arrow', by: [me.id] });
  }
  for (const x of of('sectHunt')) {
    const t = P(g, x.a.target);
    if (t.sect || t.role === 'sectLeader') attacks.push({ target: t.id, src: 'hunt', by: [x.actor] });
  }
  for (const x of of('ignite')) {
    for (const o of g.players) {
      if (o.alive && o.doused && o.id !== x.actor) attacks.push({ target: o.id, src: 'fire', by: [x.actor] });
      o.doused = false;
    }
  }

  const attacked = new Set(attacks.map((a) => a.target));
  for (const atk of attacks) {
    const t = P(g, atk.target);
    if (!t.alive) continue;
    if (t.role === 'redLady' && visiting.has(t.id)) continue;
    if (elixir) continue;
    if (doctorProt.has(t.id)) continue;
    const bg = bodyguard.get(t.id);
    if (bg !== undefined && P(g, bg).alive) {
      const b = P(g, bg);
      b.st.hits = (b.st.hits ?? 0) + 1;
      if (b.st.hits >= 2) direct.push({ id: bg, cause: 'poginuo je štiteći druge' });
      else b.notices.push(`Primio si napad${bg !== t.id ? ` umjesto igrača ${t.name}` : ''} i preživio. Sljedeći te ubija.`);
      continue;
    }
    const tg = tough.get(t.id);
    if (tg !== undefined && P(g, tg).alive && !g.toughGuyDeath) {
      const guy = P(g, tg);
      g.toughGuyDeath = { id: tg, day };
      const attacker = P(g, atk.by[0]);
      guy.notices.push(`Teško si ranjen! Napadač je ${attacker.name} (${roleName(attacker)}). Umrijet ćeš na kraju dana.`);
      const watchers = atk.src === 'wolves' ? g.players.filter((o) => isWolfTeam(o)) : [attacker];
      for (const w of watchers) w.notices.push(`Napad nije uspio: ${guy.name} je Snagator i upio je udarac.`);
      continue;
    }
    if (atk.src === 'wolves' && t.role === 'cursed') {
      t.role = 'werewolf';
      t.st = {};
      t.notices.push('Vukodlaci su te napali, ali nisi umro... sada si i ti 🐺 VUKODLAK! Od sada loviš s čoporom.');
      g.log.push(`Noć ${day}: ${t.name} (Prokleti) postaje vukodlak.`);
      continue;
    }
    direct.push({ id: t.id, cause: CAUSE[atk.src] });
  }

  // Gospa u crvenom
  for (const [lady, target] of visiting) {
    const tp = P(g, target);
    if (attacked.has(target) || isWerewolf(tp) || tp.role === 'serialKiller' || tp.role === 'arsonist') {
      direct.push({ id: lady, cause: 'posjetila je krivu osobu u krivo vrijeme' });
    }
  }

  const dying = new Set(direct.map((d) => d.id));
  // sekta
  for (const x of of('convert')) {
    if (dying.has(x.actor)) continue;
    const t = P(g, x.a.target);
    if (!t.alive || dying.has(t.id) || isWolfTeam(t) || t.sect || t.role === 'sectLeader') continue;
    t.sect = true;
    t.notices.push(`Preobraćen si u sektu! Vođa je ${P(g, x.actor).name}. Od sada pobjeđuješ sa sektom.`);
    g.log.push(`Noć ${day}: ${t.name} ulazi u sektu.`);
  }

  killChain(g, direct, ann);

  // Medij
  for (const x of of('revive')) {
    const me = P(g, x.actor);
    const t = P(g, x.a.target);
    if (me.st.used || !me.alive || t.alive || role(t.role).team !== 'village' || t.sect) continue;
    me.st.used = true;
    t.alive = true;
    t.deathCause = undefined;
    t.deathDay = undefined;
    t.notices.push('Medij te vratio među žive!');
    ann.push(`🕯️ ${t.name} se vratio iz mrtvih!`);
    g.log.push(`Noć ${day}: Medij vraća ${t.name} u život.`);
  }

  if (!ann.some((a) => a.startsWith('💀'))) ann.unshift('🌄 Noć je prošla mirno. Nitko nije stradao.');
  if (day === 1) for (const f of publicFacts(g)) ann.push(f);
  if (g.mutedDay && g.mutedDay.day === day && P(g, g.mutedDay.id).alive) {
    ann.push(`👵 Mrzovoljna baka je ušutkala igrača ${P(g, g.mutedDay.id).name}: danas ne smije govoriti ni glasati.`);
  }
  g.announce = ann;
  g.phase = 'morning';
  g.winner = checkWin(g);
  return g;
}

// ───────────────────────── Dan ─────────────────────────

export function hasDayAction(g: Game, p: Player): boolean {
  if (!p.alive) return false;
  const s = p.st;
  switch (p.role) {
    case 'gunner': return (s.bullets ?? 0) > 0 && s.lastShotDay !== g.day;
    case 'priest': return !s.used;
    case 'mayor': return !p.revealed;
    case 'pacifist': return !s.used;
    case 'vigilante': return (!s.shotUsed || !s.checkUsed) && s.lastDayAct !== g.day;
    case 'nightmareWolf': return !p.sect && (s.sleeps ?? 0) < 2;
    case 'shadowWolf': return !p.sect && !s.used;
    default: return false;
  }
}

export function startDiscussion(g0: Game): Game {
  const g = clone(g0);
  g.phase = 'discussion';
  g.announce = [];
  g.dayActs = [];
  return g;
}

/** Nakon rasprave: tajni dnevni krug (ako netko ima dnevnu sposobnost) ili glasanje. */
export function afterDiscussion(g0: Game): Game {
  const g = clone(g0);
  if (alivePlayers(g).some((p) => hasDayAction(g, p))) {
    g.phase = 'dayActions';
    g.turnOrder = alivePlayers(g).map((p) => p.id);
    g.turnIndex = 0;
    g.dayActs = [];
    return g;
  }
  return startVote(g);
}

export function submitDay(g0: Game, actor: number, acts: DayAction[]): Game {
  const g = clone(g0);
  const me = P(g, actor);
  for (const a of acts) {
    if (a.t === 'vigCheck' || a.t === 'pacify') me.st.history = [...(me.st.history ?? []), `Dan ${g.day}: ${infoText(g, actor, a)}`];
    g.dayActs.push({ actor, a });
  }
  P(g, actor).notices = [];
  g.turnIndex++;
  if (g.turnIndex >= g.turnOrder.length) return resolveDay(g);
  return g;
}

function resolveDay(g: Game): Game {
  const day = g.day;
  g.recentDeaths = [];
  const ann: string[] = [];
  const deaths: Death[] = [];
  for (const { actor, a } of g.dayActs) {
    const me = P(g, actor);
    const s = me.st;
    switch (a.t) {
      case 'mayorReveal':
        me.revealed = true;
        ann.push(`🎩 ${me.name} se otkrio: on je Gradonačelnik! Glas mu vrijedi dvostruko.`);
        break;
      case 'pacify':
        s.used = true;
        g.noVoteDay = day;
        ann.push('🕊️ Pacifist je proglasio mir: danas nema glasanja.');
        break;
      case 'shadow':
        s.used = true;
        g.shadowDay = day;
        ann.push('🌑 Sjena se spustila na selo: glasanje je danas tajno.');
        break;
      case 'nightmare':
        s.sleeps = (s.sleeps ?? 0) + 1;
        g.sleepNext.push(a.target);
        break;
      case 'vigCheck':
        s.checkUsed = true;
        s.lastDayAct = day;
        break;
      case 'gun': {
        s.bullets = (s.bullets ?? 0) - 1;
        s.lastShotDay = day;
        me.revealed = true;
        const t = P(g, a.target);
        ann.push(`🔫 Topnik ${me.name} puca u igrača ${t.name}!`);
        deaths.push({ id: t.id, cause: 'ustrijelio ga je Topnik' });
        break;
      }
      case 'water': {
        s.used = true;
        const t = P(g, a.target);
        ann.push(`✝️ ${me.name} poprskao je igrača ${t.name} svetom vodom.`);
        if (isWerewolf(t)) deaths.push({ id: t.id, cause: 'sveta voda spalila je vukodlaka' });
        else deaths.push({ id: me.id, cause: 'Svećenik je pogriješio i platio životom' });
        break;
      }
      case 'vigShoot': {
        s.shotUsed = true;
        s.lastDayAct = day;
        ann.push('🗡️ Odjeknuo je pucanj iz sjene!');
        deaths.push({ id: a.target, cause: 'pogođen je iz sjene' });
        break;
      }
    }
  }
  killChain(g, deaths, ann);
  if (!ann.length) ann.push('☀️ Dan prolazi bez iznenađenja.');
  g.announce = ann;
  g.phase = 'dayResults';
  g.winner = checkWin(g);
  return g;
}

export const isMuted = (g: Game, id: number) => !!g.mutedDay && g.mutedDay.id === id && g.mutedDay.day === g.day;

export function canVote(g: Game, p: Player) {
  return p.alive && !p.noVote && !isMuted(g, p.id);
}

export function startVote(g0: Game): Game {
  const g = clone(g0);
  g.votes = {};
  g.lynched = null;
  if (g.noVoteDay === g.day) return endDayNoVote(g);
  g.turnOrder = alivePlayers(g).filter((p) => canVote(g, p)).map((p) => p.id);
  g.turnIndex = 0;
  g.phase = 'vote';
  if (!g.turnOrder.length) return endDayNoVote(g);
  return g;
}

function endDayNoVote(g: Game): Game {
  g.recentDeaths = [];
  const ann = ['Danas se nije glasalo.'];
  finishDay(g, ann);
  g.announce = ann;
  g.phase = 'voteResult';
  g.winner = g.winner ?? checkWin(g);
  return g;
}

export function voteWeight(g: Game, p: Player) {
  return (p.role === 'mayor' && p.revealed ? 2 : 1) * (g.shadowDay === g.day && isWerewolf(p) ? 2 : 1);
}

export function castVote(g0: Game, voter: number, target: number | null): Game {
  const g = clone(g0);
  g.votes[voter] = target;
  P(g, voter).notices = [];
  g.turnIndex++;
  if (g.turnIndex >= g.turnOrder.length) return resolveVote(g);
  return g;
}

function resolveVote(g: Game): Game {
  g.recentDeaths = [];
  const ann: string[] = [];
  const tally = new Map<number, number>();
  let skip = 0;
  for (const [v, t] of Object.entries(g.votes)) {
    const w = voteWeight(g, P(g, Number(v)));
    if (t === null) skip += w;
    else tally.set(t, (tally.get(t) ?? 0) + w);
  }
  let best = 0, top: number[] = [];
  for (const [t, w] of tally) {
    if (w > best) { best = w; top = [t]; } else if (w === best) top.push(t);
  }
  // Tko je za koga glasao ostaje tajna; prikazuje se samo zbroj glasova.
  if (g.shadowDay === g.day) ann.push('🌑 Sjena je sakrila glasanje.');
  else {
    for (const [t, w] of [...tally].sort((a, b) => b[1] - a[1])) ann.push(`🗳️ ${P(g, t).name}: ${w} ${w === 1 ? 'glas' : w < 5 ? 'glasa' : 'glasova'}`);
    if (skip) ann.push(`🗳️ Suzdržani: ${skip}`);
  }
  if (top.length !== 1 || best <= skip) {
    ann.push(top.length > 1 ? '⚖️ Glasovi su izjednačeni: nitko nije linčovan.' : '🤷 Selo nije nikoga linčovalo.');
  } else {
    const t = P(g, top[0]);
    g.lynched = t.id;
    if (t.role === 'prince' && !t.princeUsed) {
      t.princeUsed = true;
      t.revealed = true;
      ann.push(`🤴 ${t.name} je Zgodni princ! Selo ga ovaj put pušta.`);
    } else if (t.role === 'idiot' && !t.noVote) {
      t.noVote = true;
      t.revealed = true;
      ann.push(`🤪 ${t.name} je Idiot! Preživio je, ali do kraja igre više ne glasa.`);
    } else {
      const hh = g.players.find((h) => h.alive && h.role === 'headhunter' && h.st.target === t.id);
      killChain(g, [{ id: t.id, cause: 'linčovan je na glasanju', lynch: true }], ann);
      if (t.role === 'fool') {
        g.winner = { key: 'fool', title: 'Luda je pobijedila!', text: `${t.name} je htio da ga linčujete i uspio je.`, ids: [t.id] };
      } else if (hh) {
        g.winner = { key: 'headhunter', title: 'Lovac na glave je pobijedio!', text: `${hh.name} je naveo selo da linčuje njegovu metu, ${t.name}.`, ids: [hh.id] };
      }
    }
  }
  if (!g.winner) finishDay(g, ann);
  g.announce = ann;
  g.phase = 'voteResult';
  g.winner = g.winner ?? checkWin(g);
  return g;
}

/** Kraj dana: Snagator podliježe ranama. */
function finishDay(g: Game, ann: string[]) {
  if (g.toughGuyDeath && g.toughGuyDeath.day === g.day) {
    killChain(g, [{ id: g.toughGuyDeath.id, cause: 'podlegao je ranama' }], ann);
  }
  if (g.toughGuyDeath && g.toughGuyDeath.day <= g.day) g.toughGuyDeath = null;
}

export function toEnd(g0: Game): Game {
  const g = clone(g0);
  g.phase = 'end';
  return g;
}

// ───────────────────────── Pobjeda ─────────────────────────

export function checkWin(g: Game): Winner | null {
  const alive = alivePlayers(g);
  if (!alive.length) return { key: 'none', title: 'Nitko nije preživio', text: 'Selo je opustjelo. Nema pobjednika.', ids: [] };

  if (g.lovers) {
    const [a, b] = g.lovers.map((id) => P(g, id));
    const cupid = g.players.find((p) => p.startRole === 'cupid' || p.role === 'cupid');
    if (a.alive && b.alive && alive.every((p) => p.lover || p.id === cupid?.id)) {
      return { key: 'lovers', title: 'Ljubav je pobijedila!', text: `${a.name} i ${b.name} ostali su sami u selu.`, ids: [a.id, b.id, ...(cupid ? [cupid.id] : [])].filter((v, i, s) => s.indexOf(v) === i) };
    }
  }

  const leader = alive.find((p) => p.role === 'sectLeader');
  if (leader && alive.every((p) => p.sect || p.role === 'sectLeader')) {
    return { key: 'sect', title: 'Sekta je pobijedila!', text: 'Svi preživjeli služe Vođi sekte.', ids: g.players.filter((p) => p.sect || p.role === 'sectLeader').map((p) => p.id) };
  }

  const werewolves = alive.filter(isWerewolf);
  const soloKillers = alive.filter((p) => role(p.role).soloKiller);

  for (const k of soloKillers) {
    if (k.role === 'sectLeader') continue;
    const presidentAlive = alive.some((p) => p.role === 'president');
    if (alive.length <= 2 && !werewolves.length && soloKillers.length === 1 && !(k.role === 'serialKiller' && presidentAlive)) {
      return { key: k.role, title: `${roleName(k)} je pobijedio!`, text: `${k.name} je nadmudrio cijelo selo.`, ids: [k.id] };
    }
  }

  const wolfTeam = alive.filter(isWolfTeam);
  if (werewolves.length && !soloKillers.length && wolfTeam.length >= alive.length - wolfTeam.length) {
    const lastLone = werewolves.length === 1 && werewolves[0].role === 'loneWolf';
    const ids = g.players.filter((p) => isWolfTeam(p) && (p.role !== 'loneWolf' || lastLone)).map((p) => p.id);
    return { key: 'wolves', title: 'Vukodlaci su pobijedili!', text: 'Čopor je preuzeo selo.', ids };
  }

  if (!werewolves.length && !soloKillers.length) {
    return { key: 'village', title: 'Selo je pobijedilo!', text: 'Sve prijetnje su uklonjene. Selo opet mirno spava.', ids: g.players.filter(isVillageTeam).map((p) => p.id) };
  }
  return null;
}

export { ROLES };
