import type { RoleId, Team } from './types';

export interface RoleDef {
  id: RoleId;
  name: string;
  team: Team;
  /** Smije li u igri biti više igrača s ovom ulogom. */
  multiple: boolean;
  /** Kratki opis za igrača (iz pravilnika). */
  description: string;
  emoji: string;
}

export const ROLES: Record<RoleId, RoleDef> = {
  seljanin: {
    id: 'seljanin',
    name: 'Seljanin',
    team: 'selo',
    multiple: true,
    emoji: '🧑‍🌾',
    description:
      'Nemaš posebnu sposobnost. Noću spavaš, danju raspravljaš i glasaš. Pomoću razgovora i ponašanja drugih otkrivaš vukodlake. Smiješ lagati o svojoj ulozi. Pobjeđuješ sa selom.',
  },
  vukodlak: {
    id: 'vukodlak',
    name: 'Vukodlak',
    team: 'vukodlaci',
    multiple: true,
    emoji: '🐺',
    description:
      'Svake noći s čoporom biraš jednu žrtvu. Znaš tko su ostali vukodlaci. Danju se pretvaraš da si seljanin, smiješ lagati i glasati i protiv drugih vukodlaka. Ne smijete napasti člana čopora.',
  },
  alfa: {
    id: 'alfa',
    name: 'Alfa vukodlak',
    team: 'vukodlaci',
    multiple: false,
    emoji: '🐺👑',
    description:
      'Sudjeluješ u napadu čopora. Jednom tijekom igre možeš napadnutog igrača pretvoriti u vukodlaka umjesto da umre. Pretvoreni prelazi u čopor i gubi svoju sposobnost. Zaštita sprječava pretvaranje.',
  },
  vidovnjak: {
    id: 'vidovnjak',
    name: 'Vidovnjak',
    team: 'selo',
    multiple: false,
    emoji: '🔮',
    description:
      'Svake noći odabireš jednog živog igrača i saznaješ njegovu stvarnu ulogu. Danju možeš otkriti ono što znaš ili to zadržati za sebe. Vukodlaci ne znaju tko si.',
  },
  vjestica: {
    id: 'vjestica',
    name: 'Vještica',
    team: 'selo',
    multiple: false,
    emoji: '🧪',
    description:
      'Imaš napitak života i napitak smrti. Napitak života baciš na cijelo selo i on spašava svakoga koga su vukodlaci te noći napali, ali ne znaš koga. Napitak smrti eliminira igrača kojeg odabereš. Svake noći možeš upotrijebiti jedan napitak ili preskočiti, a svaki vrijedi samo jednom u igri.',
  },
  lovac: {
    id: 'lovac',
    name: 'Lovac',
    team: 'selo',
    multiple: false,
    emoji: '🏹',
    description:
      'Kada umreš, bez obzira na uzrok, odabireš jednog živog igrača kojeg također eliminiraš. Možeš pogoditi bilo koga.',
  },
  zastitnik: {
    id: 'zastitnik',
    name: 'Zaštitnik',
    team: 'selo',
    multiple: false,
    emoji: '🛡️',
    description:
      'Svake noći štitiš jednog živog igrača od napada vukodlaka. Smiješ zaštititi sebe, ali ne istu osobu dvije noći zaredom. Zaštita ne vrijedi protiv glasanja, otrova ni lovčeva hitca.',
  },
  kupid: {
    id: 'kupid',
    name: 'Kupid',
    team: 'selo',
    multiple: false,
    emoji: '💘',
    description:
      'Prve noći biraš dva zaljubljena igrača (smiješ odabrati i sebe). Zaljubljeni se upoznaju, a ako jedan umre, drugi umire od tuge. Poslije nemaš posebnih sposobnosti.',
  },
  djevojcica: {
    id: 'djevojcica',
    name: 'Djevojčica',
    team: 'selo',
    multiple: false,
    emoji: '👧',
    description:
      'Dok su vukodlaci budni, smiješ potajno provirivati. Ako proviriš, vidjet ćeš jednog vukodlaka, ali te vukodlaci mogu primijetiti i tada saznaju tko si.',
  },
};

export const ROLE_ORDER: RoleId[] = [
  'seljanin',
  'vukodlak',
  'alfa',
  'vidovnjak',
  'vjestica',
  'lovac',
  'zastitnik',
  'kupid',
  'djevojcica',
];

export function roleName(id: RoleId): string {
  return ROLES[id].name;
}

export function isWolfRole(id: RoleId): boolean {
  return ROLES[id].team === 'vukodlaci';
}
