// Osnovni tipovi igre Vukodlak (klasični set, poglavlje 14 pravilnika).

export type RoleId =
  | 'seljanin'
  | 'vukodlak'
  | 'alfa'
  | 'vidovnjak'
  | 'vjestica'
  | 'lovac'
  | 'zastitnik'
  | 'kupid'
  | 'djevojcica';

export type Team = 'selo' | 'vukodlaci';

export type Winner = 'selo' | 'vukodlaci' | 'zaljubljeni' | 'nitko';

export interface Player {
  id: number;
  name: string;
  /** Trenutna uloga (alfa može pretvoriti igrača u običnog vukodlaka). */
  role: RoleId;
  /** Uloga dodijeljena na početku igre. */
  originalRole: RoleId;
  team: Team;
  alive: boolean;
  /** Id partnera ako je igrač zaljubljen (Kupid). */
  lover?: number;
  /** Igrač je pretvoren u vukodlaka (alfa). */
  infected?: boolean;
  /** Indeks automatski dodijeljenog lika (vidi avatars.ts). */
  avatar?: number;
}

export interface Settings {
  /** Otkrivaju li se uloge eliminiranih igrača. */
  revealRoles: boolean;
  /** Je li dopušteno suzdržavanje pri glasanju. */
  allowAbstain: boolean;
  /** Bira li se gradonačelnik na početku igre. */
  useMayor: boolean;
  /** Trajanje dnevne rasprave u sekundama. */
  discussionSeconds: number;
  /** Glasovna naracija. */
  narration: boolean;
}

export type NightActionInput =
  | { kind: 'none' }
  | { kind: 'target'; target: number }
  | { kind: 'cupid'; a: number; b: number }
  | { kind: 'witch'; save: boolean; poison: number | null }
  | { kind: 'alpha'; infect: boolean }
  | { kind: 'girl'; peek: boolean };

export interface NightState {
  number: number;
  /** 1: glavni krug (zaštita, provjere, Kupid, napad), 2: posljedični krug (vještica, alfa, zaljubljeni, djevojčica). */
  lap: 1 | 2;
  order: number[];
  index: number;
  guardTarget?: number;
  seerTarget?: number;
  /** Glasovi vukodlaka: id vukodlaka -> id žrtve. */
  wolfVotes: Record<number, number>;
  witchSave?: boolean;
  witchPoison?: number;
  alphaInfect?: boolean;
  girlPeeked?: boolean;
}

export type VotePurpose = 'mayor' | 'day';

export interface VoteState {
  purpose: VotePurpose;
  round: 1 | 2;
  /** Kandidati (null = svi živi igrači). */
  candidates: number[] | null;
  /** Birači redom (živi igrači s pravom glasa). */
  voters: number[];
  index: number;
  /** Birač -> kandidat (null = suzdržan). */
  votes: Record<number, number | null>;
}

export type Pending =
  | { kind: 'hunter'; playerId: number }
  | { kind: 'mayorSuccessor'; playerId: number }
  | { kind: 'mayorTiebreak'; candidates: number[] };

export type Phase =
  | { kind: 'reveal'; index: number }
  | { kind: 'vote'; vote: VoteState }
  | { kind: 'night' }
  | { kind: 'morning' }
  | { kind: 'discussion' }
  | { kind: 'voteResult' }
  | { kind: 'gameOver'; winner: Winner };

export interface GameState {
  version: 1;
  players: Player[];
  settings: Settings;
  seed: number;
  phase: Phase;
  /** Broj trenutne ili posljednje noći. */
  nightNumber: number;
  dayNumber: number;
  night: NightState | null;
  mayorId: number | null;
  witchLifeUsed: boolean;
  witchDeathUsed: boolean;
  alphaUsed: boolean;
  /** Igrač kojeg je zaštitnik štitio prethodne noći. */
  guardLast: number | null;
  /** Odluke koje se moraju donijeti odmah (lovac, nasljednik gradonačelnika...). */
  pending: Pending[];
  /** Javne obavijesti za trenutni ekran (jutro, rezultat glasanja). */
  announcements: string[];
  /** Tajne poruke koje igrač vidi na početku svog sljedećeg poteza. */
  privateNotes: Record<number, string[]>;
  /** Povijest igre (prikazuje se na kraju). */
  history: string[];
}
