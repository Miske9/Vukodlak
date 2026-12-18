import type { RoleId } from './roles';

export type GameMode = 'narrator' | 'rolesOnly';

export interface Settings {
  /** Otkriva se uloga mrtvih igrača. */
  revealOnDeath: boolean;
  /** Trajanje rasprave u sekundama (0 = bez odbrojavanja). */
  discussionSec: number;
}

/** Stanje sposobnosti; briše se kad igrač dobije novu ulogu. */
export interface RoleState {
  selfHealUsed?: boolean;      // doktor
  lastProtect?: number;        // doktor: koga je štitio prošle noći
  lastProtectNight?: number;
  hits?: number;               // tjelohranitelj
  protectPotion?: boolean;     // vještica: eliksir iskorišten
  poisonPotion?: boolean;      // vještica: otrov iskorišten
  used?: boolean;              // jednokratne sposobnosti (svećenik, pacifist, medij, dječak, vuk sjene)
  bullets?: number;            // topnik
  lastShotDay?: number;        // topnik
  arrows?: number;             // strijelac
  mark?: number;               // strijelac: meta
  markNight?: number;          // strijelac: noć označavanja
  shotUsed?: boolean;          // osvetnik iz sjene
  checkUsed?: boolean;         // osvetnik iz sjene
  lastDayAct?: number;         // osvetnik iz sjene
  avenge?: number;             // osvetnik, mladi vukodlak
  trap?: number;               // lovac na zvijeri
  trapNight?: number;
  sleeps?: number;             // vuk noćne more: iskorištena uspavljivanja
  resigned?: boolean;          // vuk vidovnjak
  target?: number;             // pljačkaš grobova, lovac na glave
  history?: string[];          // saznanja informacijskih uloga
}

export interface Player {
  id: number;
  name: string;
  avatar: number;
  role: RoleId;
  /** Uloga s kojom je igrač počeo (za završni pregled). */
  startRole: RoleId;
  alive: boolean;
  /** Uloga je javno poznata (gradonačelnik, topnik, princ, idiot, predsjednik...). */
  revealed: boolean;
  sect: boolean;
  lover: boolean;
  doused: boolean;
  /** Idiot nakon izglasavanja. */
  noVote: boolean;
  princeUsed: boolean;
  st: RoleState;
  /** Tajne poruke koje igrač vidi na svom idućem potezu. */
  notices: string[];
  deathDay?: number;
  deathCause?: string;
}

export type NightAction =
  | { t: 'suspect'; target?: number }
  | { t: 'see'; target: number }
  | { t: 'detect'; a: number; b: number }
  | { t: 'protect'; target: number }
  | { t: 'witchElixir' }
  | { t: 'witchPoison'; target: number }
  | { t: 'avenge'; target: number }
  | { t: 'mark'; target: number }
  | { t: 'shoot' }
  | { t: 'trap'; target: number }
  | { t: 'visit'; target: number }
  | { t: 'mute'; target: number }
  | { t: 'revive'; target: number }
  | { t: 'love'; a: number; b: number }
  | { t: 'swap'; a: number; b: number }
  | { t: 'sectHunt'; target: number }
  | { t: 'kill'; target: number }
  | { t: 'douse'; a: number; b: number }
  | { t: 'ignite' }
  | { t: 'convert'; target: number }
  | { t: 'wolfVote'; target: number }
  | { t: 'resign' };

export type DayAction =
  | { t: 'gun'; target: number }
  | { t: 'water'; target: number }
  | { t: 'mayorReveal' }
  | { t: 'pacify'; target: number }
  | { t: 'vigShoot'; target: number }
  | { t: 'vigCheck'; target: number }
  | { t: 'nightmare'; target: number }
  | { t: 'shadow' };

export type Phase =
  | 'reveal'      // podjela uloga
  | 'intro'       // nakon podjele: objava predsjednika, pada prva noć
  | 'narrator'    // način "samo prikaz uloga": pregled za živog naratora
  | 'night'
  | 'morning'
  | 'discussion'
  | 'dayActions'
  | 'dayResults'
  | 'vote'
  | 'voteResult'
  | 'end';

export interface Winner {
  key: string;
  title: string;
  text: string;
  ids: number[];
}

export interface Game {
  mode: GameMode;
  settings: Settings;
  players: Player[];
  /** Broj noći/dana: noć 1 je prije dana 1. */
  day: number;
  phase: Phase;
  turnOrder: number[];
  turnIndex: number;
  nightActs: { actor: number; a: NightAction }[];
  dayActs: { actor: number; a: DayAction }[];
  votes: Record<number, number | null>;
  /** Poruke trenutne objave (jutro, dnevni događaji, rezultat glasanja). */
  announce: string[];
  log: string[];
  /** Što je vuk vidovnjak otkrio čoporu. */
  wolfIntel: string[];
  lovers: [number, number] | null;
  pendingSwap: [number, number] | null;
  /** Igrači uspavani za iduću noć (vuk noćne more). */
  sleepNext: number[];
  sleepingNow: number[];
  mutedDay: { id: number; day: number } | null;
  noVoteDay: number | null;
  shadowDay: number | null;
  toughGuyDeath: { id: number; day: number } | null;
  lynched: number | null;
  /** Igrači koji su umrli u zadnjoj objavi (za prikaz kartica). */
  recentDeaths: number[];
  winner: Winner | null;
}
