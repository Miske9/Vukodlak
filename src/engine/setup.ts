import { ROLES, RoleId } from './roles';

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 30;

export type RoleCounts = Partial<Record<RoleId, number>>;

/** Odabir uloga: točan broj (`counts`) ili nasumično iz označenih (`pool`). */
export interface RoleChoice { random: boolean; counts: RoleCounts; pool: RoleId[] }

const VILLAGE_ORDER: RoleId[] = [
  'seer', 'doctor', 'avenger', 'witch', 'mayor', 'cupid', 'redLady', 'priest',
  'marksman', 'cursed', 'apprentice', 'beastHunter', 'prince', 'grandma', 'medium', 'toughGuy',
];
const WOLF_ORDER: RoleId[] = ['werewolf', 'alphaWolf', 'wolfSeer', 'juniorWolf', 'nightmareWolf', 'werewolf'];

/** Predloženi raspored uloga za zadani broj igrača. */
export function suggestRoles(n: number): RoleCounts {
  const counts: RoleCounts = {};
  const add = (r: RoleId) => { counts[r] = (counts[r] ?? 0) + 1; };
  const wolves = Math.max(1, Math.floor(n / 4));
  for (let i = 0; i < wolves; i++) add(WOLF_ORDER[Math.min(i, WOLF_ORDER.length - 1)]);
  let left = n - wolves;
  if (n >= 12) { add('serialKiller'); left--; } else if (n >= 9) { add('fool'); left--; }
  const villagers = Math.max(1, Math.floor(n / 5));
  const specials = Math.max(0, left - villagers);
  for (let i = 0; i < specials && i < VILLAGE_ORDER.length; i++) add(VILLAGE_ORDER[i]);
  const used = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  if (n - used > 0) counts.villager = (counts.villager ?? 0) + (n - used);
  return counts;
}

export function countTotal(c: RoleCounts) {
  return Object.values(c).reduce((a, b) => a + (b ?? 0), 0);
}

/** Pretvori odabir u popis uloga; ostatak popuni seljacima. */
export function buildRoleList(c: RoleCounts, n: number): RoleId[] {
  const list: RoleId[] = [];
  for (const [r, k] of Object.entries(c)) for (let i = 0; i < (k ?? 0); i++) list.push(r as RoleId);
  while (list.length < n) list.push('villager');
  return list;
}

export function validateSetup(names: string[], c: RoleCounts): string | null {
  const n = names.length;
  if (n < MIN_PLAYERS) return `Potrebno je barem ${MIN_PLAYERS} igrača.`;
  if (names.some((x) => !x.trim())) return 'Svaki igrač mora imati ime.';
  const lower = names.map((x) => x.trim().toLowerCase());
  if (new Set(lower).size !== lower.length) return 'Imena igrača moraju biti različita.';
  const total = countTotal(c);
  if (total > n) return `Odabrano je ${total} uloga, a igrača je ${n}. Makni ${total - n}.`;
  const threats = Object.entries(c).some(([r, k]) => (k ?? 0) > 0 && (ROLES[r as RoleId].werewolf || ROLES[r as RoleId].soloKiller));
  if (!threats) return 'U igri mora biti barem jedan vukodlak ili samostalni ubojica.';
  return null;
}

// ───────── Nasumične uloge ─────────

/** Broj vukodlaka u nasumičnoj podjeli (toliko je i najmanje običnih seljaka). */
export function randomWolfCount(n: number): number {
  if (n <= 6) return 1;
  if (n <= 11) return 2;
  if (n <= 15) return 3;
  return 4;
}

/** Seoske uloge koje pravila podržavaju samo u jednom primjerku (npr. jedan ljubavni par). */
const SINGLE: RoleId[] = ['cupid', 'grandma', 'naughtyBoy', 'president', 'toughGuy'];

/**
 * Nasumično složi uloge iz označenih. Označena uloga ne mora se pojaviti, a seoske se mogu ponoviti.
 * Tim vukodlaka ima točno `randomWolfCount(n)` igrača, a običnih seljaka je barem toliko.
 */
export function randomRoleList(pool: RoleId[], n: number, rng: () => number = Math.random): RoleId[] {
  const list: RoleId[] = [];
  const draw = (from: RoleId[], fallback: RoleId) => {
    const free = from.filter((r) => {
      const def = ROLES[r];
      const limit = def.team === 'wolves' ? def.max : def.team === 'solo' || SINGLE.includes(r) ? 1 : n;
      return list.filter((x) => x === r).length < limit;
    });
    list.push(free.length ? free[Math.floor(rng() * free.length)] : fallback);
  };
  const picked = [...new Set(pool)];
  const wolves = picked.filter((r) => ROLES[r].team === 'wolves');
  const others = [...new Set<RoleId>(['villager', ...picked.filter((r) => ROLES[r].team !== 'wolves')])];

  const w = randomWolfCount(n);
  // Prvi je uvijek pravi vukodlak: Čarobnjak je u čoporu, ali ne napada.
  draw(wolves.filter((r) => ROLES[r].werewolf), 'werewolf');
  while (list.length < w) draw(wolves, 'werewolf');
  for (let i = 0; i < w; i++) list.push('villager');
  while (list.length < n) draw(others, 'villager');
  return list;
}

// ───────── Pravedna podjela ─────────

/** Koliko je puta koji igrač (po imenu) imao koju ulogu u ovom nizu igara. */
export type RoleHistory = Record<string, Partial<Record<RoleId, number>>>;

/** Koliko "boli" dati igraču ulogu, s obzirom na to što je već imao. */
function dealCost(h: Partial<Record<RoleId, number>> | undefined, r: RoleId): number {
  if (!h) return 0;
  const team = ROLES[r].team;
  let teamCount = 0;
  for (const [x, k] of Object.entries(h)) if (ROLES[x as RoleId]?.team === team) teamCount += k ?? 0;
  const teamWeight = team === 'wolves' ? 3 : team === 'solo' ? 2 : 0.3;
  return (h[r] ?? 0) * 4 + teamCount * teamWeight;
}

/**
 * Rasporedi uloge po igračima tako da se uloge i timovi što manje ponavljaju:
 * tko je često bio vukodlak (ili seljak), sad vjerojatnije dobiva nešto drugo. Podjela ostaje nasumična.
 */
export function fairDeal(names: string[], roles: RoleId[], history: RoleHistory, rng: () => number = Math.random): RoleId[] {
  const n = names.length;
  const cost = (order: RoleId[]) => order.reduce((a, r, i) => a + dealCost(history[names[i]], r), 0);
  let best: RoleId[] = [];
  let bestCost = Infinity;
  for (let attempt = 0; attempt < 6; attempt++) {
    const order = [...roles];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    // Zamjenjuj parove dok god se ukupni trošak smanjuje.
    for (let improved = true; improved;) {
      improved = false;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (order[i] === order[j]) continue;
          const hi = history[names[i]], hj = history[names[j]];
          const delta = dealCost(hi, order[j]) + dealCost(hj, order[i]) - dealCost(hi, order[i]) - dealCost(hj, order[j]);
          if (delta < -1e-9) { [order[i], order[j]] = [order[j], order[i]]; improved = true; }
        }
      }
    }
    const c = cost(order);
    if (c < bestCost) { best = order; bestCost = c; }
  }
  return best;
}

/** Zapiši podjelu u povijest. */
export function recordDeal(history: RoleHistory, names: string[], roles: RoleId[]): RoleHistory {
  const next: RoleHistory = { ...history };
  names.forEach((name, i) => {
    const h = { ...(next[name] ?? {}) };
    h[roles[i]] = (h[roles[i]] ?? 0) + 1;
    next[name] = h;
  });
  return next;
}
