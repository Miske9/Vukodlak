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
  /** Smrtonosna akcija: sučelje je ističe crvenom. */
  danger?: boolean;
  /** Broj uz igrača (npr. koliko glasova čopora ima). */
  badge?: (p: Player) => number | undefined;
}

export interface Step<A> {
  title: string;
  text?: string;
  modes: Mode<A>[];
  /** Dodaje gumb "Preskoči". */
  optional?: boolean;
  /** Načini su gumbi u jednom redu (vještica); kad ostane jedan, Preskoči je u istom redu. */
  buttons?: boolean;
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

/** Koliko glasova čopora ove noći ima koji igrač (Alfa vukodlak broji se dvostruko). */
export function packTally(g: Game): Map<number, number> {
  const tally = new Map<number, number>();
  for (const x of g.nightActs) {
    if (x.a.t !== 'wolfVote') continue;
    const w = P(g, x.actor).role === 'alphaWolf' ? 2 : 1;
    tally.set(x.a.target, (tally.get(x.a.target) ?? 0) + w);
  }
  return tally;
}

export function nightSteps(g: Game, id: number): Step<NightAction>[] {
  const me = P(g, id);
  const day = g.day;
  const notMe = (p: Player) => p.alive && p.id !== id;

  if (isAsleep(g, id)) {
    return [suspectStep('Uspavan si: ove noći nemaš sposobnost.')];
  }

  const steps: Step<NightAction>[] = [];
  const tally = packTally(g);
  const victimStep: Step<NightAction> = {
    title: 'Koga čopor ubija?',
    text: 'Broj pokazuje glasove čopora.',
    modes: [{ key: 'wolf', label: '🐺 Ubij', pick: 1, danger: true, filter: (p) => p.alive && !isWolfTeam(p), badge: (p) => tally.get(p.id), build: (t) => [{ t: 'wolfVote', target: t[0] }] }],
  };

  const resignMode: Mode<NightAction> = {
    key: 'resign', label: '🐺 Odreci se i ubij', pick: 1, danger: true, filter: (p) => p.alive && !isWolfTeam(p), badge: (p) => tally.get(p.id),
    hint: 'Odaberi žrtvu za koju glasaš.',
    build: (t) => [{ t: 'resign' }, { t: 'wolfVote', target: t[0] }],
  };

  switch (me.role) {
    case 'seer':
    case 'sorcerer':
      steps.push({
        title: 'Čiju ulogu želiš saznati?',
        modes: [{ key: 'see', label: 'Provjeri', pick: 1, filter: notMe, info: true, build: (t) => [{ t: 'see', target: t[0] }] }],
      });
      break;
    case 'wolfSeer':
      if (canWolfVote(g, me) && me.st.resigned) steps.push(victimStep);
      else {
        steps.push({
          title: 'Vuk vidovnjak',
          text: 'Provjeri ulogu ili se odrekni vidovitosti i glasaj.',
          modes: [
            { key: 'see', label: 'Provjeri ulogu', pick: 1, filter: (p) => notMe(p) && !isWolfTeam(p), info: true, build: (t) => [{ t: 'see', target: t[0] }] },
            ...(canWolfVote(g, me) ? [] : [resignMode]),
          ],
        });
        if (canWolfVote(g, me)) steps.push(victimStep);
      }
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
    case 'toughGuy':
      steps.push({
        title: 'Koga štitiš ove noći?',
        modes: [{ key: 'protect', label: 'Štiti', pick: 1, filter: notMe, build: (t) => [{ t: 'protect', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'witch': {
      const modes: Mode<NightAction>[] = [];
      // Oba napitka su dostupna od prve noći; iskorišteni napitak se više ne prikazuje.
      if (!me.st.protectPotion) modes.push({ key: 'wp', label: '✨ Eliksir', pick: 0, hint: 'Štiti cijelo selo ove noći.', build: () => [{ t: 'witchElixir' }] });
      if (!me.st.poisonPotion) modes.push({ key: 'wk', label: '☠️ Otrov', pick: 1, danger: true, filter: notMe, hint: 'Nitko ga ne može spasiti.', build: (t) => [{ t: 'witchPoison', target: t[0] }] });
      steps.push({ title: 'Vještičji napici', modes, optional: true, buttons: true });
      break;
    }
    case 'avenger':
    case 'juniorWolf':
      if (me.role === 'juniorWolf' && canWolfVote(g, me)) steps.push(victimStep);
      steps.push({
        title: 'Koga vodiš sa sobom u smrt?',
        text: me.st.avenge !== undefined && P(g, me.st.avenge).alive ? `Trenutno: ${P(g, me.st.avenge).name}.` : undefined,
        modes: [{ key: 'avenge', label: 'Odaberi', pick: 1, filter: (p) => notMe(p) && !(me.role === 'juniorWolf' && isWolfTeam(p)), build: (t) => [{ t: 'avenge', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'marksman': {
      if ((me.st.arrows ?? 0) <= 0) break;
      const modes: Mode<NightAction>[] = [];
      const mark = me.st.mark;
      if (mark !== undefined && P(g, mark).alive && (me.st.markNight ?? day) < day) {
        modes.push({ key: 'shoot', label: `🏹 Pucaj u: ${P(g, mark).name}`, pick: 0, danger: true, build: () => [{ t: 'shoot' }] });
      }
      modes.push({ key: 'mark', label: mark !== undefined ? 'Promijeni metu' : 'Označi metu', pick: 1, filter: notMe, build: (t) => [{ t: 'mark', target: t[0] }] });
      steps.push({ title: 'Strijelac', text: 'Ako pogodiš nekoga iz sela, umireš ti.', modes, optional: true });
      break;
    }
    case 'beastHunter':
      steps.push({
        title: 'Gdje postavljaš zamku?',
        text: 'Aktivna je od sljedeće noći.',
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
          text: 'Samo jednom u igri.',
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
          text: 'Samo jednom. Vrijedi od sljedeće noći.',
          modes: [{ key: 'swap', label: 'Zamijeni', pick: 2, filter: aliveF, build: (t) => [{ t: 'swap', a: t[0], b: t[1] }] }],
          optional: true,
        });
      }
      break;
    case 'sectHunter':
      steps.push({
        title: 'Koga loviš?',
        modes: [{ key: 'hunt', label: 'Lovi', pick: 1, danger: true, filter: notMe, build: (t) => [{ t: 'sectHunt', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'serialKiller':
      steps.push({
        title: 'Koga ubijaš ove noći?',
        modes: [{ key: 'kill', label: '🔪 Ubij', pick: 1, danger: true, filter: notMe, build: (t) => [{ t: 'kill', target: t[0] }] }],
        optional: true,
      });
      break;
    case 'arsonist': {
      const modes: Mode<NightAction>[] = [
        { key: 'douse', label: 'Polij dvoje', pick: 2, filter: (p) => notMe(p) && !p.doused, build: (t) => [{ t: 'douse', a: t[0], b: t[1] }] },
      ];
      if (g.players.some((p) => p.alive && p.doused)) modes.push({ key: 'ignite', label: '🔥 Zapali', pick: 0, danger: true, build: () => [{ t: 'ignite' }] });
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

  if (!steps.length) steps.push(suspectStep('Nemaš noćnu sposobnost. Odabir nema učinka.'));
  return steps;
}

export function daySteps(g: Game, id: number): Step<DayAction>[] {
  const me = P(g, id);
  const notMe = (p: Player) => p.alive && p.id !== id;
  if (!hasDayAction(g, me)) return [];
  const s = me.st;
  switch (me.role) {
    case 'priest':
      return [{ title: 'Sveta voda', text: 'Ako je vukodlak, umire. Ako nije, umireš ti.', optional: true,
        modes: [{ key: 'water', label: 'Poprskaj', pick: 1, filter: notMe, build: (t) => [{ t: 'water', target: t[0] }] }] }];
    case 'mayor':
      return [{ title: 'Otkrij se kao Gradonačelnik?', text: 'Od tada ti glas vrijedi dvostruko.', optional: true,
        modes: [{ key: 'mayor', label: '🎩 Otkrij se', pick: 0, build: () => [{ t: 'mayorReveal' }] }] }];
    case 'pacifist':
      return [{ title: 'Pacifist', text: 'Saznaj nečiju ulogu. Tog dana selo neće glasati.', optional: true,
        modes: [{ key: 'pacify', label: 'Proglasi mir', pick: 1, filter: notMe, info: true, build: (t) => [{ t: 'pacify', target: t[0] }] }] }];
    case 'nightmareWolf':
      return [{ title: 'Uspavaj igrača', text: `Sljedeće noći neće moći koristiti sposobnost. Preostalo: ${2 - (s.sleeps ?? 0)}.`, optional: true,
        modes: [{ key: 'nm', label: 'Uspavaj', pick: 1, filter: (p) => notMe(p) && !isWolfTeam(p), build: (t) => [{ t: 'nightmare', target: t[0] }] }] }];
    case 'shadowWolf':
      return [{ title: 'Sjena', text: 'Danas glasovi vukodlaka na glasanju vrijede dvostruko.', optional: true,
        modes: [{ key: 'sh', label: '🌑 Spusti sjenu', pick: 0, build: () => [{ t: 'shadow' }] }] }];
  }
  return [];
}

export { alivePlayers };
