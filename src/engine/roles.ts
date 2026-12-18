// Definicije svih uloga. Pravila prema projektnom pravilniku (poglavlje 6),
// opisi su vlastiti tekstovi ove igre.

export type Team = 'village' | 'wolves' | 'solo';
export type Aura = 'good' | 'evil' | 'unknown';

export type RoleId =
  // selo
  | 'villager' | 'seer' | 'auraSeer' | 'apprentice' | 'detective' | 'doctor' | 'bodyguard'
  | 'toughGuy' | 'witch' | 'priest' | 'avenger' | 'gunner' | 'marksman' | 'vigilante'
  | 'beastHunter' | 'redLady' | 'grandma' | 'mayor' | 'pacifist' | 'medium' | 'cupid'
  | 'cursed' | 'graveRobber' | 'president' | 'wiseMan' | 'sister' | 'sibling' | 'drunk'
  | 'idiot' | 'prince' | 'madScientist' | 'naughtyBoy' | 'sectHunter'
  // vukodlaci
  | 'werewolf' | 'juniorWolf' | 'alphaWolf' | 'wolfSeer' | 'sorcerer' | 'nightmareWolf'
  | 'shadowWolf' | 'loneWolf'
  // samostalne
  | 'serialKiller' | 'arsonist' | 'sectLeader' | 'fool' | 'headhunter';

export interface RoleDef {
  id: RoleId;
  name: string;
  team: Team;
  emoji: string;
  aura: Aura;
  /** Jedna rečenica za popis uloga. */
  short: string;
  /** Što igrač vidi kad otkrije ulogu. */
  description: string;
  /** Najviše primjeraka u jednoj igri. */
  max: number;
  /** Pravi vukodlak (glasa za žrtvu noću). Čarobnjak je u timu, ali nije vukodlak. */
  werewolf?: boolean;
  /** Uloga koja skuplja informacije (za Šegrta vidovnjaka). */
  info?: boolean;
  /** Samostalni ubojica: selo ne može pobijediti dok je živ. */
  soloKiller?: boolean;
  /** Ima sposobnost koja se koristi danju. */
  dayAbility?: boolean;
}

const R = (d: RoleDef) => d;

export const ROLES: Record<RoleId, RoleDef> = {
  villager: R({ id: 'villager', name: 'Seljak', team: 'village', emoji: '🧑‍🌾', aura: 'good', max: 30,
    short: 'Nema posebnih moći, ali ima glas i razum.',
    description: 'Nemaš posebnih sposobnosti. Slušaj, zaključuj i glasaj pametno: selo pobjeđuje kad nestanu svi vukodlaci i samostalni ubojice.' }),
  seer: R({ id: 'seer', name: 'Vidovnjak', team: 'village', emoji: '🔮', aura: 'good', max: 1, info: true,
    short: 'Svake noći sazna točnu ulogu jednog igrača.',
    description: 'Svake noći odaberi jednog igrača i saznat ćeš njegovu točnu ulogu. Pazi kome to otkrivaš.' }),
  auraSeer: R({ id: 'auraSeer', name: 'Vidovnjak aure', team: 'village', emoji: '🌈', aura: 'good', max: 1, info: true,
    short: 'Svake noći vidi je li nečija aura dobra, zla ili nepoznata.',
    description: 'Svake noći odaberi igrača i saznaj je li njegova aura dobra (selo), zla (vukodlaci) ili nepoznata (samostalne uloge i oni koji mogu ubijati).' }),
  apprentice: R({ id: 'apprentice', name: 'Šegrt vidovnjaka', team: 'village', emoji: '📜', aura: 'good', max: 1,
    short: 'Preuzima ulogu kad pogine Vidovnjak, Vidovnjak aure ili Detektiv.',
    description: 'Dok si šegrt, običan si seljak. Kad pogine igrač s informacijskom ulogom (Vidovnjak, Vidovnjak aure ili Detektiv), preuzimaš njegovu ulogu.' }),
  detective: R({ id: 'detective', name: 'Detektiv', team: 'village', emoji: '🕵️', aura: 'good', max: 1, info: true,
    short: 'Svake noći usporedi dvoje igrača: jesu li u istom timu?',
    description: 'Svake noći odaberi dvoje igrača i saznaj jesu li u istom timu.' }),
  doctor: R({ id: 'doctor', name: 'Doktor', team: 'village', emoji: '🩺', aura: 'good', max: 1,
    short: 'Svake noći štiti jednog igrača od smrti.',
    description: 'Svake noći odaberi igrača kojeg štitiš: te noći ga nitko ne može ubiti (osim otrova). Istog igrača ne smiješ štititi dvije noći zaredom, a sebe samo jednom u igri.' }),
  bodyguard: R({ id: 'bodyguard', name: 'Tjelohranitelj', team: 'village', emoji: '🛡️', aura: 'good', max: 1,
    short: 'Prima napad umjesto štićenika; prvi napad preživi.',
    description: 'Svake noći štitiš jednog igrača. Ako njega (ili tebe) napadnu, napad primaš ti. Prvi napad preživiš, drugi te ubija.' }),
  toughGuy: R({ id: 'toughGuy', name: 'Snagator', team: 'village', emoji: '💪', aura: 'good', max: 1,
    short: 'Upija napad, otkrije napadača i umire dan kasnije.',
    description: 'Svake noći štitiš jednog igrača. Ako tebe ili štićenika napadnu, nitko ne umire odmah: ti i napadač saznajete jedan drugome ulogu, a ti umireš od rana na kraju sljedećeg dana.' }),
  witch: R({ id: 'witch', name: 'Vještica', team: 'village', emoji: '🧪', aura: 'unknown', max: 1,
    short: 'Jednom eliksirom štiti cijelo selo, jednom otruje igrača.',
    description: 'Imaš dva napitka, svaki samo jednom u igri. Eliksir baciš na cijelo selo: te noći nitko ne može biti ubijen. Otrovom ubiješ jednog igrača (ne prve noći) i od otrova ga ništa ne može spasiti, ni Doktor. Jedne noći koristiš najviše jedan napitak, a možeš i preskočiti.' }),
  priest: R({ id: 'priest', name: 'Svećenik', team: 'village', emoji: '✝️', aura: 'unknown', max: 1, dayAbility: true,
    short: 'Jednom danju poprska nekoga svetom vodom.',
    description: 'Jednom u igri, danju, poprskaj nekoga svetom vodom. Ako je vukodlak, umire on. Ako nije, umireš ti.' }),
  avenger: R({ id: 'avenger', name: 'Osvetnik', team: 'village', emoji: '🏹', aura: 'unknown', max: 1,
    short: 'Kad umre, odabrani igrač umire s njim.',
    description: 'Svake noći možeš odabrati (ili promijeniti) igrača koji umire zajedno s tobom kad ti umreš, bilo noću ili danju.' }),
  gunner: R({ id: 'gunner', name: 'Topnik', team: 'village', emoji: '🔫', aura: 'unknown', max: 1, dayAbility: true,
    short: 'Ima dva metka; danju puca, prvim pucnjem se otkriva.',
    description: 'Imaš dva metka. Danju možeš ustrijeliti jednog igrača, najviše jednim metkom dnevno. Prvim pucnjem svi saznaju da si Topnik.' }),
  marksman: R({ id: 'marksman', name: 'Strijelac', team: 'village', emoji: '🎯', aura: 'unknown', max: 1,
    short: 'Noću označi metu, a nakon dana može je ustrijeliti.',
    description: 'Noću označiš metu. Nakon što prođe barem jedan dan, sljedeće noći možeš je ustrijeliti ili promijeniti metu. Ako pogodiš nekoga iz sela, umireš ti. Imaš dvije strijele.' }),
  vigilante: R({ id: 'vigilante', name: 'Osvetnik iz sjene', team: 'village', emoji: '🗡️', aura: 'unknown', max: 1, dayAbility: true,
    short: 'Danju jednom puca i jednom tajno provjeri ulogu.',
    description: 'Danju možeš jednom u igri ustrijeliti igrača i jednom tajno saznati nečiju ulogu, ali ne oboje istog dana. Pucanj ne otkriva tko si.' }),
  beastHunter: R({ id: 'beastHunter', name: 'Lovac na zvijeri', team: 'village', emoji: '🪤', aura: 'unknown', max: 1,
    short: 'Postavlja zamku koja ubija vukodlaka.',
    description: 'Noću postavljaš zamku na igrača (može i na sebe). Zamka postaje aktivna sljedeće noći. Ako vukodlaci napadnu igrača sa zamkom, on preživi, a umire najslabiji vukodlak.' }),
  redLady: R({ id: 'redLady', name: 'Gospa u crvenom', team: 'village', emoji: '💃', aura: 'good', max: 1,
    short: 'Noću posjećuje igrače; opasno je posjetiti krivu osobu.',
    description: 'Noću posjećuješ drugog igrača. Ako tebe napadnu dok si u posjetu, preživiš. Ako posjetiš igrača kojeg napadnu, vukodlaka ili samostalnog ubojicu, umireš.' }),
  grandma: R({ id: 'grandma', name: 'Mrzovoljna baka', team: 'village', emoji: '👵', aura: 'good', max: 1,
    short: 'Ušutka igrača: sutra ne smije govoriti ni glasati.',
    description: 'Od druge noći nadalje, svake noći odaberi igrača koji sljedeći dan ne smije govoriti ni glasati.' }),
  mayor: R({ id: 'mayor', name: 'Gradonačelnik', team: 'village', emoji: '🎩', aura: 'good', max: 1, dayAbility: true,
    short: 'Može se javno otkriti; tada mu glas vrijedi dvostruko.',
    description: 'Danju se možeš otkriti cijelom selu. Od tada se tvoj glas broji dvostruko.' }),
  pacifist: R({ id: 'pacifist', name: 'Pacifist', team: 'village', emoji: '🕊️', aura: 'good', max: 1, dayAbility: true,
    short: 'Jednom sazna nečiju ulogu i zabrani glasanje tog dana.',
    description: 'Jednom u igri, danju, saznaš nečiju ulogu. Tog dana selo ne smije glasati.' }),
  medium: R({ id: 'medium', name: 'Medij', team: 'village', emoji: '🕯️', aura: 'good', max: 1,
    short: 'Jednom u igri vrati u život mrtvog seljaka.',
    description: 'Jednom u igri, noću, možeš vratiti u život jednog mrtvog igrača iz sela. Vraća se ujutro.' }),
  cupid: R({ id: 'cupid', name: 'Kupid', team: 'village', emoji: '💘', aura: 'good', max: 1,
    short: 'Prve noći spoji dvoje igrača u ljubavni par.',
    description: 'Prve noći spoji dvoje igrača u ljubavni par (smiješ i sebe). Ako jedno umre, umire i drugo. Ako ostanu sami (uz tebe), pobjeđuju zajedno s tobom.' }),
  cursed: R({ id: 'cursed', name: 'Prokleti', team: 'village', emoji: '🌘', aura: 'good', max: 1,
    short: 'Ako ga napadnu vukodlaci, postaje vukodlak.',
    description: 'Počinješ kao seljak. Ako te vukodlaci napadnu, ne umireš, nego postaješ jedan od njih.' }),
  graveRobber: R({ id: 'graveRobber', name: 'Pljačkaš grobova', team: 'village', emoji: '⚰️', aura: 'good', max: 1,
    short: 'Kad mu meta umre, preuzima njezinu ulogu.',
    description: 'Imaš metu. Kad ona umre, preuzimaš njezinu ulogu i sposobnosti, pa možeš promijeniti i tim.' }),
  president: R({ id: 'president', name: 'Predsjednik', team: 'village', emoji: '🏛️', aura: 'good', max: 1,
    short: 'Svi znaju tko je on; Serijski ubojica ga mora ubiti.',
    description: 'Cijelo selo zna da si Predsjednik. Tvoja smrt ne znači poraz sela, ali Serijski ubojica ne može pobijediti dok si živ.' }),
  wiseMan: R({ id: 'wiseMan', name: 'Mudrac', team: 'village', emoji: '🧙', aura: 'good', max: 1,
    short: 'Vukodlaci ga ne mogu ubiti.',
    description: 'Nosiš drevnu zaštitu: vukodlaci te ne mogu ubiti. Druge opasnosti ipak vrebaju.' }),
  sister: R({ id: 'sister', name: 'Sestra', team: 'village', emoji: '👭', aura: 'good', max: 4,
    short: 'Zna tko su ostale sestre.',
    description: 'Običan si seljak, ali znaš tko su ostale sestre.' }),
  sibling: R({ id: 'sibling', name: 'Brat', team: 'village', emoji: '👬', aura: 'good', max: 4,
    short: 'Zna tko su ostala braća.',
    description: 'Običan si seljak, ali znaš tko su ostala braća.' }),
  drunk: R({ id: 'drunk', name: 'Pijanac', team: 'village', emoji: '🍺', aura: 'good', max: 1,
    short: 'Danju ne smije govoriti, ali smije glasati.',
    description: 'Danju ne smiješ govoriti, ali smiješ glasati. Gestikuliraj mudro!' }),
  idiot: R({ id: 'idiot', name: 'Idiot', team: 'village', emoji: '🤪', aura: 'good', max: 1,
    short: 'Kad ga izglasaju, preživi, ali više ne glasa.',
    description: 'Kad te selo izglasa, ne umireš nego ti se otkrije uloga. Do kraja igre više ne možeš glasati.' }),
  prince: R({ id: 'prince', name: 'Zgodni princ', team: 'village', emoji: '🤴', aura: 'good', max: 1,
    short: 'Prvo izglasavanje preživi i otkrije se.',
    description: 'Prvi put kad te selo pokuša linčovati, preživiš i svi saznaju tko si.' }),
  madScientist: R({ id: 'madScientist', name: 'Ludi znanstvenik', team: 'village', emoji: '🧫', aura: 'good', max: 1,
    short: 'Kad umre, otrov ubija susjede lijevo i desno.',
    description: 'Kad umreš, ispuštaš otrov koji ubija živog igrača s tvoje lijeve i s tvoje desne strane (po redu sjedenja).' }),
  naughtyBoy: R({ id: 'naughtyBoy', name: 'Nestašni dječak', team: 'village', emoji: '👦', aura: 'good', max: 1,
    short: 'Jednom zamijeni uloge dvoje igrača.',
    description: 'Jednom u igri, noću, odaberi dvoje igrača koji će zamijeniti uloge. Zamjena vrijedi od sljedeće noći, a jednokratne sposobnosti se obnavljaju.' }),
  sectHunter: R({ id: 'sectHunter', name: 'Lovac na sektu', team: 'village', emoji: '🔦', aura: 'unknown', max: 1,
    short: 'Svake noći lovi sektu: član sekte umire.',
    description: 'Svake noći odaberi igrača. Ako je Vođa sekte ili član sekte, umire.' }),

  werewolf: R({ id: 'werewolf', name: 'Vukodlak', team: 'wolves', emoji: '🐺', aura: 'evil', max: 10, werewolf: true,
    short: 'S čoporom svake noći bira žrtvu.',
    description: 'Svake noći s ostalim vukodlacima biraš žrtvu. Danju se pretvaraj da si nevin seljak.' }),
  juniorWolf: R({ id: 'juniorWolf', name: 'Mladi vukodlak', team: 'wolves', emoji: '🐾', aura: 'evil', max: 1, werewolf: true,
    short: 'Kad umre, odabrani igrač umire s njim.',
    description: 'Glasaš s čoporom kao obični vukodlak. Uz to biraš igrača koji umire zajedno s tobom kad ti umreš.' }),
  alphaWolf: R({ id: 'alphaWolf', name: 'Alfa vukodlak', team: 'wolves', emoji: '🌕', aura: 'evil', max: 1, werewolf: true,
    short: 'Glas za žrtvu mu vrijedi dvostruko.',
    description: 'Vođa čopora: tvoj noćni glas za žrtvu broji se dvostruko.' }),
  wolfSeer: R({ id: 'wolfSeer', name: 'Vuk vidovnjak', team: 'wolves', emoji: '👁️', aura: 'evil', max: 1, werewolf: true,
    short: 'Otkriva uloge za čopor, ali ne glasa za žrtvu.',
    description: 'Svake noći saznaš nečiju ulogu, a čopor to vidi. Ne glasaš za žrtvu dok se ne odrekneš vidovitosti i postaneš obični vukodlak.' }),
  sorcerer: R({ id: 'sorcerer', name: 'Čarobnjak', team: 'wolves', emoji: '🪄', aura: 'evil', max: 1,
    short: 'Pomaže vukodlacima provjeravajući igrače.',
    description: 'U timu si vukodlaka, ali nisi vukodlak i ne glasaš za žrtvu. Znaš tko su vukodlaci i svake noći saznaješ nečiju ulogu.' }),
  nightmareWolf: R({ id: 'nightmareWolf', name: 'Vuk noćne more', team: 'wolves', emoji: '😱', aura: 'evil', max: 1, werewolf: true, dayAbility: true,
    short: 'Dvaput danju uspava igrača za sljedeću noć.',
    description: 'Glasaš s čoporom. Dvaput u igri, danju, uspavaj igrača: sljedeće noći ne može koristiti svoju sposobnost.' }),
  shadowWolf: R({ id: 'shadowWolf', name: 'Vuk sjene', team: 'wolves', emoji: '🌑', aura: 'evil', max: 1, werewolf: true, dayAbility: true,
    short: 'Jednom udvostruči glasove vukodlaka i sakrije glasanje.',
    description: 'Glasaš s čoporom. Jednom u igri, danju, udvostruči glasove vukodlaka na glasanju i sakrij tko je za koga glasao.' }),
  loneWolf: R({ id: 'loneWolf', name: 'Usamljeni vuk', team: 'wolves', emoji: '🐺', aura: 'evil', max: 1, werewolf: true,
    short: 'Vukodlak koji pobjeđuje samo kao posljednji vuk.',
    description: 'Glasaš s čoporom kao obični vukodlak, ali pobjeđuješ samo ako na kraju ostaneš jedini živi vukodlak.' }),

  serialKiller: R({ id: 'serialKiller', name: 'Serijski ubojica', team: 'solo', emoji: '🔪', aura: 'unknown', max: 1, soloKiller: true,
    short: 'Svake noći ubije jednog igrača.',
    description: 'Svake noći ubiješ jednog igrača. Pobjeđuješ kad nema živih vukodlaka, kad je Predsjednik (ako ga ima) mrtav i kad ostaneš sam ili u dvoje.' }),
  arsonist: R({ id: 'arsonist', name: 'Piroman', team: 'solo', emoji: '🔥', aura: 'unknown', max: 1, soloKiller: true,
    short: 'Polijeva igrače benzinom i pali ih.',
    description: 'Svake noći ili poliješ dvoje igrača benzinom, ili zapališ sve polivene. Pobjeđuješ kad ostaneš posljednji (ili u dvoje bez drugih ubojica).' }),
  sectLeader: R({ id: 'sectLeader', name: 'Vođa sekte', team: 'solo', emoji: '🕍', aura: 'unknown', max: 1, soloKiller: true,
    short: 'Svake noći preobrati igrača u sektu.',
    description: 'Svake noći preobratiš jednog igrača u sektu (vukodlake ne možeš). Ako umreš, umiru i svi članovi sekte. Pobjeđuješ kad su svi preživjeli u sekti.' }),
  fool: R({ id: 'fool', name: 'Luda', team: 'solo', emoji: '🃏', aura: 'unknown', max: 1,
    short: 'Pobjeđuje ako ga selo linčuje.',
    description: 'Nemaš sposobnosti. Pobjeđuješ ako te selo izglasa na linču. Budi sumnjiv, ali ne previše!' }),
  headhunter: R({ id: 'headhunter', name: 'Lovac na glave', team: 'solo', emoji: '💰', aura: 'unknown', max: 1,
    short: 'Pobjeđuje ako selo linčuje njegovu metu.',
    description: 'Dobivaš metu. Pobjeđuješ ako je selo izglasa na linču. Ako meta umre na drugi način, postaješ obični seljak.' }),
};

export const ROLE_LIST: RoleDef[] = Object.values(ROLES);

export const TEAM_NAMES: Record<Team, string> = {
  village: 'Selo',
  wolves: 'Vukodlaci',
  solo: 'Samostalne uloge',
};

export const AURA_NAMES: Record<Aura, string> = {
  good: 'dobra',
  evil: 'zla',
  unknown: 'nepoznata',
};

export const role = (id: RoleId) => ROLES[id];
