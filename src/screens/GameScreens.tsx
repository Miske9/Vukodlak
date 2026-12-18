import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';
import { daySteps, nightSteps, packVotes } from '../engine/actions';
import {
  afterDiscussion, alivePlayers, canVote, castVote, isMuted, isWolfTeam, nextRevealTurn, P as getP, privateInfo,
  startDiscussion, startNight, startVote, submitDay, submitNight, toEnd, voteWeight,
} from '../engine/game';
import { role } from '../engine/roles';
import type { Game, Player } from '../engine/types';
import { StepRunner } from '../ui/StepRunner';
import {
  Avatar, Btn, Bullet, Card, Divider, H1, H2, Kicker, P, PassCover, PlayerPicker, RoleCard, RoleIcon, Row, Screen,
  SkyBadge, TeamTag, TimerRing, Tone,
} from '../ui/components';
import { C, F, teamColor } from '../ui/theme';

type Props = { g: Game; setG: (g: Game) => void; onExit: () => void; onRematch: () => void };

export function GameView(props: Props) {
  const { g } = props;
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
    <View style={{ gap: 6 }}>
      <Kicker>{label}</Kicker>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {g.turnOrder.map((_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= g.turnIndex ? C.moon : 'rgba(255,255,255,0.12)', maxWidth: 400 / n }} />
        ))}
      </View>
    </View>
  );
}

function RoleHeader({ g, p }: { g: Game; p: Player }) {
  const r = role(p.role);
  const info = privateInfo(g, p.id);
  return (
    <Card accent={p.sect ? C.sect : teamColor(r.team)}>
      <Row>
        <RoleIcon id={p.role} size={60} sect={p.sect} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ color: C.dim, fontSize: 13, fontFamily: F.semi }}>{p.name}, tvoja uloga je</Text>
          <Text style={{ color: C.text, fontSize: 22, fontFamily: F.displayBlack }}>{r.name}</Text>
          <TeamTag id={p.role} sect={p.sect} />
        </View>
      </Row>
      {info.length ? <View style={{ marginTop: 6 }}>{info.map((line, i) => <Bullet key={i}>{line}</Bullet>)}</View> : null}
    </Card>
  );
}

function Notices({ p }: { p: Player }) {
  if (!p.notices.length) return null;
  return (
    <Card accent={C.moon} glow style={{ backgroundColor: 'rgba(58,46,16,0.85)' }}>
      <Kicker>📜 Tajna poruka samo za tebe</Kicker>
      {p.notices.map((n, i) => <P key={i} style={{ fontFamily: F.semi }}>{n}</P>)}
    </Card>
  );
}

// ───────── Podjela uloga (način "samo uloge") ─────────

function RevealTurn({ g, setG, onExit }: Props) {
  const p = current(g);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  if (!shown) return <PassCover player={p} title={`Podjela uloga · ${g.turnIndex + 1}/${g.turnOrder.length}`} onReady={() => setShown(true)} />;
  const info = privateInfo(g, p.id);
  return (
    <Screen footer={<><Btn title="Sakrij i dodaj dalje" disabled={!open} onPress={() => setG(nextRevealTurn(g))} /><ExitLink onExit={onExit} /></>}>
      <TurnBar label="Podjela uloga" g={g} />
      <RoleCard player={p} onRevealed={() => setOpen(true)}>
        {info.length ? <View style={{ alignSelf: 'stretch', marginTop: 6 }}>{info.map((l, i) => <Bullet key={i}>{l}</Bullet>)}</View> : null}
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
  if (!shown) {
    return <PassCover player={p} title={firstNight ? `🌙 Prva noć · uloge · ${g.turnIndex + 1}/${g.turnOrder.length}` : `🌙 Noć ${g.day} · ${g.turnIndex + 1}/${g.turnOrder.length}`} onReady={() => setShown(true)} />;
  }

  // Prva noć: igrač najprije okrene kartu uloge, a zatim odmah igra svoj potez.
  if (!acting) {
    const info = privateInfo(g, p.id);
    return (
      <Screen footer={<><Btn title="Kreni u noć →" disabled={!cardOpen} onPress={() => setActing(true)} /><ExitLink onExit={onExit} /></>}>
        <TurnBar label="Prva noć · tvoja uloga" g={g} />
        <RoleCard player={p} onRevealed={() => setCardOpen(true)}>
          {info.length ? <View style={{ alignSelf: 'stretch', marginTop: 6 }}>{info.map((l, i) => <Bullet key={i}>{l}</Bullet>)}</View> : null}
        </RoleCard>
      </Screen>
    );
  }

  const votes = isWolfTeam(p) ? packVotes(g) : [];
  return (
    <Screen footer={<ExitLink onExit={onExit} />}>
      <TurnBar label={`Noć ${g.day}`} g={g} />
      <Notices p={p} />
      <RoleHeader g={g} p={p} />
      {isWolfTeam(p) ? (
        <Card accent={C.wolves}>
          <Kicker style={{ color: C.wolves }}>🐺 Glasovi čopora ove noći</Kicker>
          {votes.length ? votes.map((v, i) => <P key={i}>{v}</P>) : <P dim>Još nitko nije glasao.</P>}
        </Card>
      ) : null}
      <StepRunner g={g} actor={p.id} steps={steps} onDone={(acts) => setG(submitNight(g, p.id, acts))} />
    </Screen>
  );
}

// ───────── Objave ─────────

function DeathCard({ g, p }: { g: Game; p: Player }) {
  const r = role(p.role);
  const shown = g.settings.revealOnDeath;
  return (
    <Card accent={C.danger} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Avatar player={p} size={56} dead />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: C.text, fontFamily: F.displayBlack, fontSize: 20 }}>{p.name}</Text>
        <Text style={{ color: C.blood, fontFamily: F.semi, fontSize: 14 }}>{p.deathCause}</Text>
        {shown ? <Text style={{ color: teamColor(r.team), fontFamily: F.black, fontSize: 14 }}>{r.emoji} {r.name}{p.sect ? ' · sekta' : ''}</Text> : null}
      </View>
      {shown ? <RoleIcon id={p.role} size={44} /> : null}
    </Card>
  );
}

function VoteTally({ g }: { g: Game }) {
  if (g.shadowDay === g.day) return <Card><P dim style={{ textAlign: 'center' }}>🌑 Sjena je sakrila glasanje.</P></Card>;
  const tally = new Map<number | null, number>();
  for (const [v, t] of Object.entries(g.votes)) tally.set(t, (tally.get(t) ?? 0) + voteWeight(g, getP(g, Number(v))));
  const rows = [...tally].sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return null;
  return (
    <Card>
      <Kicker style={{ color: C.dim }}>Broj glasova (glasanje je tajno)</Kicker>
      {rows.map(([t, w]) => (
        <View key={String(t)} style={{ gap: 4, marginTop: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontFamily: F.bold, fontSize: 15 }}>{t === null ? '🤷 Suzdržani' : getP(g, t).name}</Text>
            <Text style={{ color: C.moon, fontFamily: F.black, fontSize: 15 }}>{w}</Text>
          </Row>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <View style={{ width: `${(w / max) * 100}%`, height: 8, borderRadius: 4, backgroundColor: t === null ? C.faint : t === g.lynched ? C.danger : C.moon }} />
          </View>
        </View>
      ))}
    </Card>
  );
}

function Announce({ g, setG, onExit }: Props) {
  const ph = g.phase;
  const deaths = g.recentDeaths.map((id) => getP(g, id));
  const messages = g.announce.filter((a) => !a.startsWith('💀') && !a.startsWith('🗳️') && !a.startsWith('🌑 Sjena je sakrila'));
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
    <Screen tone={tone} footer={<><Btn title={label} onPress={next} /><ExitLink onExit={onExit} /></>}>
      {ph === 'morning' ? <SkyBadge kind="day" /> : null}
      <Kicker style={{ textAlign: 'center' }}>{ph === 'morning' ? 'Pročitajte naglas' : ph === 'voteResult' ? `Dan ${g.day}` : 'Objava'}</Kicker>
      <H1 style={{ textAlign: 'center' }}>{title}</H1>
      {ph === 'voteResult' ? <VoteTally g={g} /> : null}
      {deaths.length ? <Divider label={ph === 'voteResult' ? 'IZBAČEN' : 'STRADALI'} color={C.blood} /> : null}
      {deaths.map((p) => <DeathCard key={p.id} g={g} p={p} />)}
      {messages.length ? (
        <Card>
          {messages.map((a, i) => <P key={i} style={{ fontFamily: F.semi }}>{a}</P>)}
        </Card>
      ) : null}
      {ph === 'morning' && deaths.length ? <P dim style={{ textAlign: 'center' }}>Mrtvi od sada šute i ne glasaju.</P> : null}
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
      <P dim style={{ textAlign: 'center' }}>Optužujte, branite se, lažite. Na kraju selo glasa.</P>
      <Divider label={`ŽIVI · ${alive.length}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
        {alive.map((p) => (
          <View key={p.id} style={{ alignItems: 'center', width: 76, gap: 3 }}>
            <Avatar player={p} size={52} ring={p.revealed ? C.moon : undefined} />
            <Text style={{ color: C.text, fontSize: 13, fontFamily: F.bold }} numberOfLines={1}>{p.name}</Text>
            {p.revealed ? <Text style={{ color: C.moon, fontSize: 11, fontFamily: F.bold }} numberOfLines={1}>{role(p.role).name}</Text> : null}
            {isMuted(g, p.id) ? <Text style={{ color: C.danger, fontSize: 11, fontFamily: F.bold }}>🤐 šuti</Text> : null}
          </View>
        ))}
      </View>
      {dead.length ? (
        <>
          <Divider label="GROBLJE" color={C.faint} />
          <Card>
            {dead.map((p) => (
              <Row key={p.id} style={{ paddingVertical: 2 }}>
                <Avatar player={p} size={32} />
                <Text style={{ color: C.dim, fontFamily: F.bold, flex: 1 }}>{p.name}</Text>
                {g.settings.revealOnDeath ? <Text style={{ color: teamColor(role(p.role).team), fontFamily: F.bold, fontSize: 13 }}>{role(p.role).emoji} {role(p.role).name}</Text> : null}
              </Row>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function DayTurn({ g, setG, onExit }: Props) {
  const p = current(g);
  const [shown, setShown] = useState(false);
  const steps = useMemo(() => daySteps(g, p.id), [g, p.id]);
  if (!shown) return <PassCover tone="day" player={p} title={`☀️ Dnevni krug · ${g.turnIndex + 1}/${g.turnOrder.length}`} onReady={() => setShown(true)} />;
  return (
    <Screen tone="day" footer={<ExitLink onExit={onExit} />}>
      <TurnBar label="Dnevni krug" g={g} />
      <Notices p={p} />
      <RoleHeader g={g} p={p} />
      {steps.length ? (
        <StepRunner g={g} actor={p.id} steps={steps} onDone={(acts) => setG(submitDay(g, p.id, acts))} />
      ) : (
        <>
          <P dim>Danas nemaš dnevnu sposobnost.</P>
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
  if (!shown) return <PassCover tone="day" player={p} title={`🗳️ Glasanje · ${g.turnIndex + 1}/${g.turnOrder.length}`} onReady={() => setShown(true)} />;
  const silent = g.players.filter((o) => o.alive && !canVote(g, o));
  return (
    <Screen tone="day" footer={<><Btn title={sel.length ? `⚖️ Glasaj protiv: ${getP(g, sel[0]).name}` : 'Odaberi igrača'} disabled={!sel.length} onPress={() => setG(castVote(g, p.id, sel[0]))} /><Btn title="Suzdržan" kind="ghost" onPress={() => setG(castVote(g, p.id, null))} /><ExitLink onExit={onExit} /></>}>
      <TurnBar label="Tajno glasanje" g={g} />
      <Notices p={p} />
      <H1>Koga izbacujete iz sela?</H1>
      <P dim>{p.name}, nitko neće vidjeti za koga si glasao.{p.role === 'mayor' && p.revealed ? ' Kao Gradonačelnik imaš dvostruki glas.' : ''}</P>
      <PlayerPicker players={g.players.filter((o) => o.alive)} selected={sel} onChange={setSel} max={1} filter={(o) => o.alive && o.id !== p.id} note={(o) => (o.revealed ? role(o.role).name : undefined)} />
      {silent.length ? <P dim>Ne glasaju: {silent.map((o) => o.name).join(', ')}</P> : null}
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
      <Row key={p.id} style={{ paddingVertical: 5 }}>
        <Avatar player={p} size={42} ring={won ? C.moon : undefined} dead={false} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 16, fontFamily: won ? F.black : F.bold }}>{p.name}{p.alive ? '' : ' 🪦'}</Text>
          <Text style={{ color: C.dim, fontSize: 12, fontFamily: F.semi }}>
            {p.startRole !== p.role ? `${role(p.startRole).name} → ` : ''}{p.sect ? 'sekta · ' : ''}{p.lover ? '💘 · ' : ''}{p.alive ? 'preživio' : p.deathCause ?? ''}
          </Text>
        </View>
        <RoleIcon id={p.role} size={36} />
        <Text style={{ color: teamColor(r.team), fontFamily: F.black, fontSize: 13, width: 92 }} numberOfLines={2}>{r.name}</Text>
      </Row>
    );
  };
  return (
    <Screen tone={w.key === 'village' ? 'day' : w.key === 'wolves' ? 'blood' : 'night'} footer={<><Btn title="Nova igra s istom ekipom" onPress={onRematch} /><Btn title="Početni ekran" kind="ghost" onPress={onExit} /></>}>
      <Text style={{ fontSize: 72, textAlign: 'center' }}>🏆</Text>
      <H1 style={{ textAlign: 'center', color: C.moon, fontSize: 32 }}>{w.title}</H1>
      <P style={{ textAlign: 'center' }}>{w.text}</P>
      {winners.length ? <><Divider label="POBJEDNICI" /><Card accent={C.moon} glow>{winners.map((p) => row(p, true))}</Card></> : null}
      {losers.length ? <><Divider label="OSTALI" color={C.faint} /><Card>{losers.map((p) => row(p, false))}</Card></> : null}
      <Btn small kind="ghost" title={log ? 'Sakrij tijek igre' : '📖 Prikaži tijek igre'} onPress={() => setLog(!log)} />
      {log ? <Card>{g.log.length ? g.log.map((l, i) => <P key={i} dim style={{ fontSize: 14 }}>{l}</P>) : <P dim>Nema zapisa.</P>}</Card> : null}
    </Screen>
  );
}

export { H2 };
