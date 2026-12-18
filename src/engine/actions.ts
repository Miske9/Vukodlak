// Opis onoga što igrač smije napraviti na svom potezu (noću ili danju).
// Sučelje iz ovoga crta gumbe i odabir igrača.

import { alivePlayers, canWolfVote, isAsleep, isWerewolf, isWolfTeam, P, hasDayAction } from './game';
import { role } from './roles';
import type { DayAction, Game, NightAction, Player } from './types';

export interface Mode<A> {
  key: string;
  label: string;
  /** Koliko igrača treba odabrati. */
  pick: 0 | 1 | 2;
  filter?: (p: Player) => boolean;
  build: (targets: number[]) => A[];
  /** Nakon potvrde prikaži rezultat (Vidovnjak i sl.). */
  info?: boolean;
  hint?: string;
}

export interface Step<A> {
  title: string;
  text?: string;
  modes: Mode<A>[];
  /** Dodaje gumb "Preskoči". */
  optional?: boolean;
}

const aliveF = (p: Player) => p.alive;

function suspectStep(text: string): Step<NightAction> {
  return {
    title: 'Koga sumnjaš?',
    text,
    optional: true,
    modes: [{ key: 'suspect', label: 'Označi sumnjivca', pick: 1, filter: aliveF, build: (t) => [{ t: 'suspect', target: t[0] }] }],
  };
}

/** Trenutni glasovi čopora ove noći. */
export function packVotes(g: Game): string[] {
  return g.nightActs
    .filter((x) => x.a.t === 'wolfVote')
    .map((x) => `${P(g, x.actor).name} → ${P(g, (x.a as { target: number }).target).name}${P(g, x.actor).role === 'alphaWolf' ? ' (×2)' : ''}`);
}

export function nightSteps(g: Game, id: number): Step<NightAction>[] {
  const me = P(g, id);
  const day = g.day;
  const notMe = (p: Player) => p.alive && p.id !== id;

  if (isAsleep(g, id)) {
    return [suspectStep('Vuk noćne more te uspavao: ove noći ne možeš koristiti svoju sposobnost.')];
  }

  const steps: Step<NightAction>[] = [];
  const victimStep: Step<NightAction> = {
    title: 'Odaberi žrtvu čopora',
    text: 'Vukodlaci zajedno biraju žrtvu. Pobjeđuje većina glasova; kod izjednačenja vrijedi prvi izglasani.',
    modes: [{ key: 'wolf', label: 'Napadni', pick: 1, filter: (p) => p.alive && !isWolfTeam(p), build: (t) => [{ t: 'wolfVote', target: t[0] }] }],
  };

  const resignMode: Mode<NightAction> = {
    key: 'resign', label: 'Odreci se i glasaj', pick: 1, filter: (p) => p.alive && !isWolfTeam(p),
    hint: 'Odaberi žrtvu za koju glasaš.',
    build: (t) => [{ t: 'resign' }, { t: 'wolfVote', target: t[0] }],
  };

  switch (me.role) {
    case 'seer':
    case 'auraSeer':
    case 'sorcerer':
      steps.push({
        title: me.role === 'auraSeer' ? 'Čija aura te zanima?' : 'Čiju ulogu želiš saznati?',
        modes: [{ key: 'see', label: 'Provjeri', pick: 1, filter: notMe, info: true, build: (t) => [{ t: 'see', target: t[0] }] }],
      });
      break;
    case 'wolfSeer':
      if (canWolfVote(g, me) && me.st.resigned) steps.push(victimStep);
      else {
        steps.push({
          title: 'Vuk vidovnjak',
          text: 'Provjeri nečiju ulogu za čopor ili se odrekni vidovitosti i od sada glasaj za žrtvu.',
          modes: [
            { key: 'see', label: 'Provjeri ulogu', pick: 1, filter: (p) => notMe(p) && !isWolfTeam(p), info: true, build: (t) => [{ t: 'see', target: t[0] }] },
            ...(canWolfVote(g, me) ? [] : [resignMode]),
          ],
        });
        if (canWolfVote(g, me)) steps.push(victimStep);
      }
      break;
    case 'detective':
      steps.push({
        title: 'Usporedi dvoje igrača',
        modes: [{ key: 'detect', label: 'Usporedi', pick: 2, filter: notMe, info: true, build: (t) => [{ t: 'detect', a: t[0], b: t[1] }] }],
      });
      break;
    case 'doctor':
      steps.push({
        title: 'Koga štitiš ove noći?',
        modes: [{
          key: 'protect', label: 'Zaštiti', pick: 1,
          filter: (p) => p.alive && (p.id !== id || !me.st.selfHealUsed) && !(me.st.lastProtect === p.id && me.st.lastProtectNight === day - 1),
          build: (t) => [{ t: 'protect', target: t[0] }],
        }],
      });
      break;
    case 'bodyguard':
      steps.push({
        title: 'Koga čuvaš ove noći?',
        text: 'Sebe čuvaš uvijek. Ako napadnu štićenika, napad primaš ti.',
        modes: [{ key: 'protect', label: 'Čuvaj', pick: 1, filter: notMe, build: (t) => [{ t: 'protect', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'toughGuy':
      steps.push({
        title: 'Koga štitiš ove noći?',
        modes: [{ key: 'protect', label: 'Štiti', pick: 1, filter: notMe, build: (t) => [{ t: 'protect', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'witch': {
      const modes: Mode<NightAction>[] = [];
      if (!me.st.protectPotion) modes.push({ key: 'wp', label: '✨ Eliksir za cijelo selo', pick: 0, hint: 'Ove noći nitko u selu ne može biti ubijen. Eliksir imaš samo jednom.', build: () => [{ t: 'witchElixir' }] });
      if (!me.st.poisonPotion && day > 1) modes.push({ key: 'wk', label: '☠️ Otrov', pick: 1, filter: notMe, hint: 'Odaberi jednog igrača. Otrov imaš samo jednom i od njega nitko ne može spasiti.', build: (t) => [{ t: 'witchPoison', target: t[0] }] });
      if (modes.length) steps.push({ title: 'Vještičji napici', text: day === 1 && !me.st.poisonPotion ? 'Otrov ne smiješ koristiti prve noći. Ako ne želiš ništa, preskoči.' : 'Možeš iskoristiti jedan napitak ili preskočiti.', modes, optional: true });
      break;
    }
    case 'avenger':
    case 'juniorWolf':
      if (me.role === 'juniorWolf' && canWolfVote(g, me)) steps.push(victimStep);
      steps.push({
        title: 'Koga vodiš sa sobom u smrt?',
        text: me.st.avenge !== undefined && P(g, me.st.avenge).alive ? `Trenutno: ${P(g, me.st.avenge).name}. Možeš promijeniti ili preskočiti.` : undefined,
        modes: [{ key: 'avenge', label: 'Odaberi', pick: 1, filter: (p) => notMe(p) && !(me.role === 'juniorWolf' && isWolfTeam(p)), build: (t) => [{ t: 'avenge', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'marksman': {
      if ((me.st.arrows ?? 0) <= 0) break;
      const modes: Mode<NightAction>[] = [];
      const mark = me.st.mark;
      if (mark !== undefined && P(g, mark).alive && (me.st.markNight ?? day) < day) {
        modes.push({ key: 'shoot', label: `Pucaj u: ${P(g, mark).name}`, pick: 0, build: () => [{ t: 'shoot' }] });
      }
      modes.push({ key: 'mark', label: mark !== undefined ? 'Promijeni metu' : 'Označi metu', pick: 1, filter: notMe, build: (t) => [{ t: 'mark', target: t[0] }] });
      steps.push({ title: 'Strijelac', text: 'Ako pogodiš nekoga iz sela, umireš ti.', modes, optional: true });
      break;
    }
    case 'beastHunter':
      steps.push({
        title: 'Gdje postavljaš zamku?',
        text: 'Zamka postaje aktivna od sljedeće noći. Ako je premjestiš, opet treba čekati noć.',
        modes: [{ key: 'trap', label: 'Postavi zamku', pick: 1, filter: aliveF, build: (t) => [{ t: 'trap', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'redLady':
      steps.push({
        title: 'Koga posjećuješ?',
        modes: [{ key: 'visit', label: 'Posjeti', pick: 1, filter: notMe, build: (t) => [{ t: 'visit', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'grandma':
      if (day >= 2) {
        steps.push({
          title: 'Koga ušutkavaš za sutra?',
          modes: [{ key: 'mute', label: 'Ušutkaj', pick: 1, filter: notMe, build: (t) => [{ t: 'mute', target: t[0] }] }],
          optional: true,
        });
      }
      break;
    case 'medium': {
      const dead = g.players.filter((p) => !p.alive && role(p.role).team === 'village' && !p.sect);
      if (!me.st.used && dead.length) {
        steps.push({
          title: 'Vrati nekoga u život',
          text: 'Jednom u igri možeš vratiti mrtvog igrača iz sela.',
          modes: [{ key: 'revive', label: 'Oživi', pick: 1, filter: (p) => !p.alive && role(p.role).team === 'village' && !p.sect, build: (t) => [{ t: 'revive', target: t[0] }] }],
          optional: true,
        });
      }
      break;
    }
    case 'cupid':
      if (day === 1) {
        steps.push({
          title: 'Spoji ljubavni par',
          text: 'Odaberi dvoje igrača (smiješ i sebe).',
          modes: [{ key: 'love', label: 'Spoji', pick: 2, filter: aliveF, build: (t) => [{ t: 'love', a: t[0], b: t[1] }] }],
        });
      }
      break;
    case 'naughtyBoy':
      if (!me.st.used) {
        steps.push({
          title: 'Zamijeni uloge',
          text: 'Jednom u igri: odabrani igrači mijenjaju uloge od sljedeće noći.',
          modes: [{ key: 'swap', label: 'Zamijeni', pick: 2, filter: aliveF, build: (t) => [{ t: 'swap', a: t[0], b: t[1] }] }],
          optional: true,
        });
      }
      break;
    case 'sectHunter':
      steps.push({
        title: 'Koga loviš?',
        modes: [{ key: 'hunt', label: 'Provjeri i ubij ako je sekta', pick: 1, filter: notMe, build: (t) => [{ t: 'sectHunt', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'serialKiller':
      steps.push({
        title: 'Koga ubijaš ove noći?',
        modes: [{ key: 'kill', label: 'Ubij', pick: 1, filter: notMe, build: (t) => [{ t: 'kill', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'arsonist': {
      const modes: Mode<NightAction>[] = [
        { key: 'douse', label: 'Polij dvoje', pick: 2, filter: (p) => notMe(p) && !p.doused, build: (t) => [{ t: 'douse', a: t[0], b: t[1] }] },
      ];
      if (g.players.some((p) => p.alive && p.doused)) modes.push({ key: 'ignite', label: '🔥 Zapali sve polivene', pick: 0, build: () => [{ t: 'ignite' }] });
      steps.push({ title: 'Piroman', modes, optional: true });
      break;
    }
    case 'sectLeader':
      steps.push({
        title: 'Koga preobraćuješ?',
        text: 'Vukodlake ne možeš preobratiti.',
        modes: [{ key: 'convert', label: 'Preobrati', pick: 1, filter: (p) => notMe(p) && !p.sect, build: (t) => [{ t: 'convert', target: t[0] }] }],
        optional: true,
      });
      break;
    default:
      if (isWerewolf(me) && canWolfVote(g, me)) steps.push(victimStep);
  }

  if (!steps.length) steps.push(suspectStep('Nemaš noćnu sposobnost. Označi koga sumnjaš (nema učinka) kako nitko ne bi po trajanju poteza pogodio tvoju ulogu.'));
  return steps;
}

export function daySteps(g: Game, id: number): Step<DayAction>[] {
  const me = P(g, id);
  const notMe = (p: Player) => p.alive && p.id !== id;
  if (!hasDayAction(g, me)) return [];
  const s = me.st;
  switch (me.role) {
    case 'gunner':
      return [{ title: `Topnik: ${s.bullets} metka`, text: 'Pucanj je javan i otkriva tvoju ulogu.', optional: true,
        modes: [{ key: 'gun', label: 'Pucaj', pick: 1, filter: notMe, build: (t) => [{ t: 'gun', target: t[0] }] }] }];
    case 'priest':
      return [{ title: 'Sveta voda', text: 'Ako je vukodlak, umire. Ako nije, umireš ti.', optional: true,
        modes: [{ key: 'water', label: 'Poprskaj', pick: 1, filter: notMe, build: (t) => [{ t: 'water', target: t[0] }] }] }];
    case 'mayor':
      return [{ title: 'Otkrij se kao Gradonačelnik?', text: 'Od tada ti glas vrijedi dvostruko.', optional: true,
        modes: [{ key: 'mayor', label: '🎩 Otkrij se', pick: 0, build: () => [{ t: 'mayorReveal' }] }] }];
    case 'pacifist':
      return [{ title: 'Pacifist', text: 'Saznaj nečiju ulogu. Tog dana selo neće glasati.', optional: true,
        modes: [{ key: 'pacify', label: 'Proglasi mir', pick: 1, filter: notMe, info: true, build: (t) => [{ t: 'pacify', target: t[0] }] }] }];
    case 'vigilante': {
      const modes: Mode<DayAction>[] = [];
      if (!s.shotUsed) modes.push({ key: 'vs', label: 'Pucaj', pick: 1, filter: notMe, build: (t) => [{ t: 'vigShoot', target: t[0] }] });
      if (!s.checkUsed) modes.push({ key: 'vc', label: 'Tajno provjeri', pick: 1, filter: notMe, info: true, build: (t) => [{ t: 'vigCheck', target: t[0] }] });
      return [{ title: 'Osvetnik iz sjene', text: 'Jednom pucaš, jednom provjeravaš, ali ne istog dana.', optional: true, modes }];
    }
    case 'nightmareWolf':
      return [{ title: 'Uspavaj igrača', text: `Sljedeće noći neće moći koristiti sposobnost. Preostalo: ${2 - (s.sleeps ?? 0)}.`, optional: true,
        modes: [{ key: 'nm', label: 'Uspavaj', pick: 1, filter: (p) => notMe(p) && !isWolfTeam(p), build: (t) => [{ t: 'nightmare', target: t[0] }] }] }];
    case 'shadowWolf':
      return [{ title: 'Sjena', text: 'Danas glasovi vukodlaka vrijede dvostruko i glasanje je tajno.', optional: true,
        modes: [{ key: 'sh', label: '🌑 Spusti sjenu', pick: 0, build: () => [{ t: 'shadow' }] }] }];
  }
  return [];
}

export { alivePlayers };
