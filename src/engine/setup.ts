import { ROLES, ROLE_ORDER } from './roles';
import { AVATARS } from './avatars';
import { shuffle } from './rng';
import type { GameState, Player, RoleId, Settings } from './types';

export const MIN_PLAYERS = 5;

export type RoleCounts = Record<RoleId, number>;

export const DEFAULT_SETTINGS: Settings = {
  revealRoles: true,
  allowAbstain: false,
  useMayor: true,
  discussionSeconds: 300,
  narration: true,
};

export function emptyCounts(): RoleCounts {
  return Object.fromEntries(ROLE_ORDER.map((r) => [r, 0])) as RoleCounts;
}

/** Preporučeni raspored uloga za zadani broj igrača. */
export function suggestRoles(playerCount: number): RoleCounts {
  const counts = emptyCounts();
  const n = Math.max(playerCount, MIN_PLAYERS);
  const wolves = n <= 6 ? 1 : n <= 11 ? 2 : n <= 15 ? 3 : Math.floor(n / 4);
  if (wolves >= 2) {
    counts.alfa = 1;
    counts.vukodlak = wolves - 1;
  } else {
    counts.vukodlak = wolves;
  }
  const specials: [RoleId, number][] = [
    ['vidovnjak', 5],
    ['vjestica', 6],
    ['lovac', 7],
    ['zastitnik', 8],
    ['kupid', 9],
    ['djevojcica', 10],
  ];
  for (const [role, minPlayers] of specials) {
    if (n >= minPlayers) counts[role] = 1;
  }
  const used = ROLE_ORDER.reduce((sum, r) => sum + counts[r], 0);
  counts.seljanin = Math.max(0, n - used);
  return counts;
}

export function totalRoles(counts: RoleCounts): number {
  return ROLE_ORDER.reduce((sum, r) => sum + counts[r], 0);
}

/** Vraća popis problema (prazan popis znači da se igra može pokrenuti). */
export function validateSetup(names: string[], counts: RoleCounts): string[] {
  const problems: string[] = [];
  const trimmed = names.map((n) => n.trim());
  if (trimmed.length < MIN_PLAYERS) problems.push(`Potrebno je najmanje ${MIN_PLAYERS} igrača.`);
  if (trimmed.some((n) => n.length === 0)) problems.push('Svaki igrač mora imati ime.');
  const lower = trimmed.map((n) => n.toLowerCase());
  if (new Set(lower).size !== lower.length) problems.push('Imena igrača moraju biti različita.');
  const total = totalRoles(counts);
  if (total !== trimmed.length)
    problems.push(`Broj uloga (${total}) mora biti jednak broju igrača (${trimmed.length}).`);
  const wolves = counts.vukodlak + counts.alfa;
  if (wolves < 1) problems.push('U igri mora biti barem jedan vukodlak.');
  if (wolves >= trimmed.length - wolves) problems.push('Vukodlaka mora biti manje nego ostalih igrača.');
  for (const r of ROLE_ORDER) {
    if (!ROLES[r].multiple && counts[r] > 1) problems.push(`${ROLES[r].name} može biti samo jedan.`);
  }
  return problems;
}

export function createGame(
  names: string[],
  counts: RoleCounts,
  settings: Settings,
  seed: number,
): GameState {
  const deck: RoleId[] = [];
  for (const r of ROLE_ORDER) for (let i = 0; i < counts[r]; i++) deck.push(r);
  const shuffled = shuffle(deck, seed);
  const faces = shuffle(
    AVATARS.map((_, i) => i),
    shuffled.seed,
  );
  const players: Player[] = names.map((name, id) => {
    const role = shuffled.items[id];
    const avatar = faces.items[id % faces.items.length];
    return { id, name: name.trim(), role, originalRole: role, team: ROLES[role].team, alive: true, avatar };
  });
  return {
    version: 1,
    players,
    settings,
    seed: faces.seed,
    phase: { kind: 'reveal', index: 0 },
    nightNumber: 0,
    dayNumber: 0,
    night: null,
    mayorId: null,
    witchLifeUsed: false,
    witchDeathUsed: false,
    alphaUsed: false,
    guardLast: null,
    pending: [],
    announcements: [],
    privateNotes: {},
    history: [],
  };
}
