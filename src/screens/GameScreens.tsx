import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { daySteps, nightSteps } from '../engine/actions';
import {
  afterDiscussion, alivePlayers, canVote, castVote, isMuted, isWolfTeam, markFor, nextRevealTurn, P as getP,
  startDiscussion, startNight, startVote, submitDay, submitNight, toEnd, voteWeight,
} from '../engine/game';
import { role } from '../engine/roles';
import type { Game, Player } from '../engine/types';
import { StepRunner } from '../ui/StepRunner';
import { play } from '../ui/sound';
import {
  Avatar, Btn, Bullet, Card, Compact, Confetti, FadeIn, RoleHero, Divider, H1, H2, Kicker, P, PassCover, PlayerPicker, RoleCard, RoleIcon, Row, Screen,
  SkyBadge, TeamTag, TimerRing, Tone,
} from '../ui/components';
import { C, F, teamColor } from '../ui/theme';

type Props = { g: Game; setG: (g: Game) => void; onExit: () => void; onRematch: () => void };

/** Svi ekrani igre koriste manja slova i razmake. */
export function GameView(props: Props) {
  return <Compact.Provider value><Phase {...props} /></Compact.Provider>;
}

/** Zvuk pri prijelazu u novu fazu igre. */
function usePhaseSound(g: Game) {
  const sig = `${g.phase}-${g.day}`;
  useEffect(() => {
    const deaths = g.recentDeaths.length;
    const later: ReturnType<typeof setTimeout>[] = [];
    if (g.phase === 'night' && g.turnIndex === 0) play('night');
    if (g.phase === 'morning' || g.phase === 'dayResults') {
      play('day');
      if (deaths) later.push(setTimeout(() => play('death'), 900));
    }
    if (g.phase === 'voteResult') {
      play('vote');
      if (deaths) later.push(setTimeout(() => play('death'), 500));
    }
    if (g.phase === 'end') play(g.winner?.key === 'village' ? 'win' : 'wolves');
    return () => later.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
}

function Phase(props: Props) {
  const { g } = props;
  usePhaseSound(g);
  const key = `${g.phase}-${g.day}-${g.turnIndex}`;
  switch (g.phase) {
    case 'reveal': return <RevealTurn key={key} {...props} />;
    case 'intro': return <Intro {...props} />;
    case 'narrator': return <NarratorSheet {...props} />;
    case 'night': return <NightTurn key={key} {...props} />;
    case 'morning':
    case 'dayResults':
    case 'voteResult': return <Announce key={key} {...props} />;
    case 'discussion': return <Discussion key={key} {...props} />;
    case 'dayActions': return <DayTurn key={key} {...props} />;
    case 'vote': return <VoteTurn key={key} {...props} />;
    case 'end': return <EndScreen {...props} />;
  }
}

const current = (g: Game) => getP(g, g.turnOrder[g.turnIndex]);

function ExitLink({ onExit }: { onExit: () => void }) {
  const ask = () => {
    if (Platform.OS === 'web') return onExit();
    Alert.alert('Prekinuti igru?', 'Igra ostaje spremljena i možeš je nastaviti s početnog ekrana.', [
      { text: 'Odustani', style: 'cancel' },
      { text: 'Izađi', onPress: onExit },
    ]);
  };
  return <Text onPress={ask} style={{ color: C.faint, textAlign: 'center', paddingVertical: 4, fontFamily: F.bold, fontSize: 13 }}>☰ Izbornik</Text>;
}

function TurnBar({ label, g }: { label: string; g: Game }) {
  const n = g.turnOrder.length;
  return (
    <View style={{ gap: 7, alignItems: 'center' }}>
      <Kicker style={{ textAlign: 'center', letterSpacing: 3 }}>✦ {label} ✦</Kicker>
      <View style={{ flexDirection: 'row', gap: 5, alignSelf: 'stretch', justifyContent: 'center' }}>
        {g.turnOrder.map((_, i) => {
          const done = i < g.turnIndex, now = i === g.turnIndex;
          return (
            <View key={i} style={{ flex: 1, maxWidth: 400 / n, height: now ? 5 : 3, borderRadius: 3, marginTop: now ? 0 : 1,
              backgroundColor: now ? C.moon : done ? C.gold + 'AA' : 'rgba(255,255,255,0.12)',
              shadowColor: C.moon, shadowOpacity: now ? 0.9 : 0, shadowRadius: 6 }} />
          );
        })}
      </View>
    </View>
  );
}

/** Uloga igrača na sredini, iznad poteza (bez okvira). */
function RoleHeader({ p }: { g?: Game; p: Player }) {
  return <View style={{ marginBottom: 4 }}><RoleHero player={p} size={84} /></View>;
}

function Notices({ p }: { p: Player }) {
  if (!p.notices.length) return null;
  return (
    <Card accent={C.moon} glow style={{ backgroundColor: 'rgba(58,46,16,0.85)' }}>
      <Kicker>📜 Samo za tebe</Kicker>
      {p.notices.map((n, i) => <P key={i} style={{ fontFamily: F.semi }}>{n}</P>)}
    </Card>
  );
}

// ───────── Podjela uloga (način "samo uloge") ─────────

function RevealTurn({ g, setG, onExit }: Props) {
  const p = current(g);
  const [open, setOpen] = useState(false);
  return (
    <Screen moon={!open} top={<TurnBar label="Podjela uloga" g={g} />} footer={<>{open ? <Btn title="Sakrij i dodaj dalje" onPress={() => setG(nextRevealTurn(g))} /> : <Btn title="🃏 Okreni kartu" onPress={() => setOpen(true)} />}<ExitLink onExit={onExit} /></>}>
      <RoleCard player={p} open={open} onFlip={() => setOpen(true)}>
      </RoleCard>
    </Screen>
  );
}

function Intro({ g, setG, onExit }: Props) {
  return (
    <Screen scroll={false} footer={<><Btn title="🌙 Pada noć" onPress={() => setG(startNight(g))} /><ExitLink onExit={onExit} /></>}>
      <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
        <SkyBadge kind="night" />
        <H1 style={{ textAlign: 'center' }}>Uloge su podijeljene</H1>
      </View>
    </Screen>
  );
}

function NarratorSheet({ g, onExit, onRematch }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Screen footer={<><Btn title="Nova podjela (isti igrači)" onPress={onRematch} /><Btn title="Početni ekran" kind="ghost" onPress={onExit} /></>}>
      <SkyBadge kind="night" />
      <H1 style={{ textAlign: 'center' }}>Igru vodi narator</H1>
      <P dim style={{ textAlign: 'center' }}>Uloge su podijeljene. Od sada igru vodi živi narator. Popis uloga smije vidjeti samo on.</P>
      {!open ? (
        <Btn title="🔒 Prikaži popis naratoru" kind="ghost" onPress={() => setOpen(true)} />
      ) : (
        <Card>
          {g.players.map((p) => (
            <Row key={p.id} style={{ paddingVertical: 4 }}>
              <Avatar player={p} size={38} />
              <Text style={{ color: C.text, flex: 1, fontSize: 16, fontFamily: F.bold }}>{p.name}</Text>
              <Text style={{ color: teamColor(role(p.role).team), fontFamily: F.black }}>{role(p.role).emoji} {role(p.role).name}</Text>
            </Row>
          ))}
          {g.players.filter((p) => p.st.target !== undefined).map((p) => (
            <P key={p.id} dim>{role(p.role).name} ({p.name}) ima metu: {getP(g, p.st.target!).name}</P>
          ))}
          <Btn small kind="ghost" title="Sakrij" onPress={() => setOpen(false)} />
        </Card>
      )}
    </Screen>
  );
}

// ───────── Noć ─────────

function NightTurn({ g, setG, onExit }: Props) {
  const p = current(g);
  const firstNight = g.day === 1;
  const [shown, setShown] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [acting, setActing] = useState(!firstNight);
  const steps = useMemo(() => nightSteps(g, p.id), [g, p.id]);
  if (!shown && !firstNight) {
    return <PassCover player={p} title={`🌙 Noć ${g.day} · ${g.turnIndex + 1}/${g.turnOrder.length}`} action="🌙 Otkrij svoj potez" onReady={() => setShown(true)} />;
  }

  // Prva noć: kartica s imenom; igrač je okrene, vidi ulogu i odmah igra svoj potez.
  if (!acting) {
    return (
      <Screen moon={!cardOpen} top={<TurnBar label={`🌙 Prva noć · ${g.turnIndex + 1}/${g.turnOrder.length}`} g={g} />} footer={<>{cardOpen ? <Btn title="Kreni u noć →" onPress={() => setActing(true)} /> : <Btn title="🃏 Okreni kartu" onPress={() => setCardOpen(true)} />}<ExitLink onExit={onExit} /></>}>
        <RoleCard player={p} open={cardOpen} onFlip={() => setCardOpen(true)}>
        </RoleCard>
      </Screen>
    );
  }

  return (
    <Screen top={<TurnBar label={`Noć ${g.day}`} g={g} />} footer={<ExitLink onExit={onExit} />}>
      <Notices p={p} />
      <RoleHeader g={g} p={p} />
      <StepRunner g={g} actor={p.id} steps={steps} onDone={(acts) => setG(submitNight(g, p.id, acts))} />
    </Screen>
  );
}

// ───────── Objave ─────────

/** Portret poginulog: veliki medaljon s crvenim sjajem, ime i (po postavci) uloga. */
function DeathCard({ g, p }: { g: Game; p: Player }) {
  const r = role(p.role);
  const shown = g.settings.revealOnDeath;
  return (
    <View style={{ alignItems: 'center', gap: 6, width: 140 }}>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 118, height: 118, borderRadius: 59, backgroundColor: C.danger, opacity: 0.16 }} />
        <Avatar player={p} size={88} ring={C.danger} dead={false} />
        <View style={{ position: 'absolute', bottom: -6, right: 4 }}><Text style={{ fontSize: 26 }}>🪦</Text></View>
      </View>
      <Text style={{ color: C.text, fontFamily: F.displayBlack, fontSize: 20, letterSpacing: 1, textAlign: 'center' }} numberOfLines={1}>{p.name}</Text>
      {shown ? (
        <Row style={{ gap: 6, justifyContent: 'center' }}>
          <RoleIcon id={p.role} size={26} sect={p.sect} />
          <Text style={{ color: teamColor(r.team), fontFamily: F.black, fontSize: 13 }}>{r.name}{p.sect ? ' · sekta' : ''}</Text>
        </Row>
      ) : null}
    </View>
  );
}

function Announce({ g, setG, onExit }: Props) {
  const ph = g.phase;
  const deaths = g.recentDeaths.map((id) => getP(g, id));
  // Uz izbačenog mogu pasti i drugi (npr. ljubavni par); oni nisu izglasani.
  const lynched = ph === 'voteResult' ? deaths.filter((p) => p.id === g.lynched) : [];
  const others = deaths.filter((p) => !lynched.includes(p));
  const messages = g.announce.filter((a) => !a.startsWith('💀'));
  const next = () => {
    if (g.winner) return setG(toEnd(g));
    if (ph === 'morning') return setG(startDiscussion(g));
    if (ph === 'dayResults') return setG(startVote(g));
    return setG(startNight(g));
  };
  const label = g.winner ? '🏆 Kraj igre' : ph === 'morning' ? '☀️ Počni raspravu' : ph === 'dayResults' ? '🗳️ Na glasanje' : '🌙 Pada noć';
  const tone: Tone = ph === 'voteResult' ? (deaths.length ? 'blood' : 'night') : 'day';
  const title = ph === 'morning' ? `Svanuo je dan ${g.day}` : ph === 'dayResults' ? 'Događaji dana' : 'Presuda sela';
  return (
    <Screen tone={tone} moon footer={<><Btn title={label} onPress={next} /><ExitLink onExit={onExit} /></>}>
      <Kicker style={{ textAlign: 'center' }}>{ph === 'morning' ? 'Pročitajte naglas' : ph === 'voteResult' ? `Dan ${g.day}` : 'Objava'}</Kicker>
      <H1 style={{ textAlign: 'center' }}>{title}</H1>
      {lynched.length ? <Divider label="IZBAČEN" color={C.blood} /> : null}
      {lynched.length ? <View style={st.deaths}>{lynched.map((p, i) => <FadeIn key={p.id} delay={350 + i * 250}><DeathCard g={g} p={p} /></FadeIn>)}</View> : null}
      {others.length ? <Divider label="STRADALI" color={C.blood} /> : null}
      {others.length ? <View style={st.deaths}>{others.map((p, i) => <FadeIn key={p.id} delay={350 + (lynched.length + i) * 250}><DeathCard g={g} p={p} /></FadeIn>)}</View> : null}
      {messages.length ? (
        <Card>
          {messages.map((a, i) => <P key={i} style={{ fontFamily: F.semi }}>{a}</P>)}
        </Card>
      ) : null}
    </Screen>
  );
}

// ───────── Dan ─────────

function Discussion({ g, setG, onExit }: Props) {
  const total = g.settings.discussionSec;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    if (!total) return;
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [total]);
  const alive = alivePlayers(g);
  const dead = g.players.filter((p) => !p.alive);
  return (
    <Screen tone="day" footer={<><Btn title="Završi raspravu" onPress={() => setG(afterDiscussion(g))} /><ExitLink onExit={onExit} /></>}>
      <Kicker style={{ textAlign: 'center' }}>Dan {g.day}</Kicker>
      <H1 style={{ textAlign: 'center' }}>Rasprava</H1>
      {total ? <TimerRing left={left} total={total} /> : null}
      <Divider label={`ŽIVI · ${alive.length}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {alive.map((p) => (
          <View key={p.id} style={{ alignItems: 'center', width: 62, gap: 1 }}>
            <Avatar player={p} size={38} ring={p.revealed ? C.moon : undefined} />
            <Text style={{ color: C.text, fontSize: 12, fontFamily: F.bold }} numberOfLines={1}>{p.name}</Text>
            {p.revealed ? <Text style={{ color: C.moon, fontSize: 11, fontFamily: F.bold }} numberOfLines={1}>{role(p.role).name}</Text> : null}
            {isMuted(g, p.id) ? <Text style={{ color: C.danger, fontSize: 11, fontFamily: F.bold }}>🤐 šuti</Text> : null}
          </View>
        ))}
      </View>
      {dead.length ? (
        <>
          <Divider label="GROBLJE" color={C.dim} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, justifyContent: 'center' }}>
            {dead.map((p) => (
              <Text key={p.id} style={{ color: C.dim, fontFamily: F.bold, fontSize: 12, backgroundColor: C.glass, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 }}>
                🪦 {p.name}{g.settings.revealOnDeath ? <Text style={{ color: teamColor(role(p.role).team) }}> {role(p.role).name}</Text> : null}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

function DayTurn({ g, setG, onExit }: Props) {
  const p = current(g);
  const [shown, setShown] = useState(false);
  const steps = useMemo(() => daySteps(g, p.id), [g, p.id]);
  if (!shown) return <PassCover tone="day" player={p} title={`☀️ Dnevni krug · ${g.turnIndex + 1}/${g.turnOrder.length}`} action="☀️ Otkrij svoj potez" onReady={() => setShown(true)} />;
  return (
    <Screen top={<TurnBar label="Dnevni krug" g={g} />} tone="day" footer={<ExitLink onExit={onExit} />}>
      <Notices p={p} />
      <RoleHeader g={g} p={p} />
      {steps.length ? (
        <StepRunner g={g} actor={p.id} steps={steps} onDone={(acts) => setG(submitDay(g, p.id, acts))} />
      ) : (
        <>
          <P dim style={{ textAlign: 'center' }}>Danas nemaš dnevnu sposobnost.</P>
          <Btn title="Gotovo, dodaj dalje" onPress={() => setG(submitDay(g, p.id, []))} />
        </>
      )}
    </Screen>
  );
}

function VoteTurn({ g, setG, onExit }: Props) {
  const p = current(g);
  const [shown, setShown] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  if (!shown) return <PassCover tone="day" player={p} title={`🗳️ Glasanje · ${g.turnIndex + 1}/${g.turnOrder.length}`} action="🗳️ Glasaj" onReady={() => setShown(true)} />;
  const silent = g.players.filter((o) => o.alive && !canVote(g, o));
  return (
    <Screen top={<TurnBar label="Tajno glasanje" g={g} />} tone="day" footer={<><Btn kind="danger" title={sel.length ? `⚖️ Glasaj · ${getP(g, sel[0]).name}` : 'Odaberi igrača'} disabled={!sel.length} onPress={() => setG(castVote(g, p.id, sel[0]))} /><Btn title="Suzdržan" kind="ghost" onPress={() => setG(castVote(g, p.id, null))} /><ExitLink onExit={onExit} /></>}>
      <Notices p={p} />
      <H1 style={{ textAlign: 'center' }}>Koga izbacujete iz sela?</H1>
      <P dim style={{ textAlign: 'center' }}>{p.name}, glas je tajan{p.role === 'mayor' && p.revealed ? ' i vrijedi dvostruko' : ''}.</P>
      <PlayerPicker players={g.players.filter((o) => o.alive)} selected={sel} onChange={setSel} max={1} filter={(o) => o.alive && o.id !== p.id} mark={(o) => markFor(g, p.id, o)} accent={C.blood} note={(o) => (o.revealed ? role(o.role).name : undefined)} />
      {silent.length ? <P dim style={{ textAlign: 'center' }}>Ne glasaju: {silent.map((o) => o.name).join(', ')}</P> : null}
    </Screen>
  );
}

// ───────── Kraj ─────────

function EndScreen({ g, onExit, onRematch }: Props) {
  const w = g.winner!;
  const [log, setLog] = useState(false);
  const winners = g.players.filter((p) => w.ids.includes(p.id));
  const losers = g.players.filter((p) => !w.ids.includes(p.id));
  const row = (p: Player, won: boolean) => {
    const r = role(p.role);
    return (
      <Row key={p.id} style={{ paddingVertical: 2 }}>
        <Avatar player={p} size={32} ring={won ? C.moon : undefined} dead={false} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 14, fontFamily: won ? F.black : F.bold }}>{p.name}{p.alive ? '' : ' 🪦'}</Text>
          <Text style={{ color: C.dim, fontSize: 11, fontFamily: F.semi }}>
            {p.startRole !== p.role ? `${role(p.startRole).name} → ` : ''}{p.sect ? 'sekta · ' : ''}{p.lover ? '💘 · ' : ''}{p.alive ? 'preživio' : 'mrtav'}
          </Text>
        </View>
        <RoleIcon id={p.role} size={28} />
        <Text style={{ color: teamColor(r.team), fontFamily: F.black, fontSize: 13, width: 92 }} numberOfLines={2}>{r.name}</Text>
      </Row>
    );
  };
  return (
    <Screen tone={w.key === 'village' ? 'day' : w.key === 'wolves' ? 'blood' : 'night'} footer={<><Btn title="🔁 Igraj ponovno" onPress={onRematch} /><Btn title="Početni ekran" kind="ghost" onPress={onExit} /></>}>
      <Text style={{ fontSize: 54, textAlign: 'center', textShadowColor: C.moonDeep, textShadowRadius: 24 }}>{w.key === 'wolves' ? '🐺' : '🏆'}</Text>
      <H1 style={{ textAlign: 'center', color: C.moon, fontSize: 24 }}>{w.title}</H1>
      <P style={{ textAlign: 'center' }}>{w.text}</P>
      {winners.length ? <><Divider label="POBJEDNICI" /><Card accent={C.moon} glow>{winners.map((p) => row(p, true))}</Card></> : null}
      {losers.length ? <><Divider label="OSTALI" color={C.faint} /><Card>{losers.map((p) => row(p, false))}</Card></> : null}
      <Btn small kind="ghost" title={log ? 'Sakrij tijek igre' : '📖 Prikaži tijek igre'} onPress={() => setLog(!log)} />
      {log ? <Card>{g.log.length ? g.log.map((l, i) => <P key={i} dim style={{ fontSize: 13 }}>{l}</P>) : <P dim>Nema zapisa.</P>}</Card> : null}
      <Confetti emoji={w.key === 'wolves' ? ['🐺', '🩸', '🌕'] : w.key === 'village' ? ['✨', '🌟', '🌾', '🎉'] : ['✨', '⭐', '💫']} />
    </Screen>
  );
}

export { H2 };

const st = StyleSheet.create({
  deaths: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginVertical: 6 },
});
