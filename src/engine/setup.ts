import { ROLES, RoleId } from './roles';

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 30;

export type RoleCounts = Partial<Record<RoleId, number>>;

const VILLAGE_ORDER: RoleId[] = [
  'seer', 'doctor', 'avenger', 'witch', 'mayor', 'bodyguard', 'gunner', 'cupid', 'auraSeer',
  'redLady', 'priest', 'detective', 'cursed', 'beastHunter', 'prince', 'grandma', 'medium', 'toughGuy',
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
