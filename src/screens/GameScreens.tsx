import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import {
  alivePlayers,
  player,
  roleName,
  ROLES,
  tallyVotes,
  voteOptions,
  wolfPack,
  type Action,
  type GameState,
  type Pending,
  type Winner,
} from '../engine';
import { Avatar, BigPlayer, Body, Button, Card, PlayerBadge, PlayerPicker, Row, Screen, Spacer, Subtitle, Title, colors } from '../components/ui';
import { buzz } from '../services';

type Dispatch = (a: Action) => void;

// ---------- Podjela uloga ----------

export function RevealScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  if (state.phase.kind !== 'reveal') return null;
  const me = state.players[state.phase.index];
  return <RevealTurn key={me.id} state={state} meId={me.id} dispatch={dispatch} />;
}

function RevealTurn({ state, meId, dispatch }: { state: GameState; meId: number; dispatch: Dispatch }) {
  const [shown, setShown] = useState(false);
  const me = player(state, meId);
  const role = ROLES[me.role];

  if (!shown) {
    return (
      <Screen center>
        <Body muted style={{ textAlign: 'center' }}>
          Podjela uloga · {me.id + 1} od {state.players.length}
        </Body>
        <Title>Daj mobitel igraču</Title>
        <BigPlayer player={me} />
        <Body muted style={{ textAlign: 'center' }}>
          Ovo je tvoj lik u igri.
        </Body>
        <Spacer size={16} />
        <Button label={`Ja sam ${me.name}, pokaži ulogu`} onPress={() => setShown(true)} />
      </Screen>
    );
  }

  const pack = wolfPack(state).filter((w) => w.id !== me.id);
  return (
    <Screen center>
      <View style={{ alignItems: 'center' }}>
        <Avatar player={me} size={72} />
      </View>
      <Text style={{ fontSize: 64, textAlign: 'center' }}>{role.emoji}</Text>
      <Title>{role.name}</Title>
      <Text style={{ color: role.team === 'vukodlaci' ? colors.wolf : colors.village, textAlign: 'center', fontSize: 18, fontWeight: '700' }}>
        {role.team === 'vukodlaci' ? 'Skupina: vukodlaci' : 'Skupina: selo'}
      </Text>
      <Card>
        <Body>{role.description}</Body>
        {role.team === 'vukodlaci' && (
          <>
            <Body muted>{pack.length ? 'Tvoj čopor:' : 'Ti si jedini vukodlak.'}</Body>
            <Row style={{ flexWrap: 'wrap' }}>
              {pack.map((w) => (
                <PlayerBadge key={w.id} player={w} size={44} />
              ))}
            </Row>
          </>
        )}
      </Card>
      <Button
        label="Zapamtio/la sam, sakrij"
        onPress={() => {
          buzz();
          dispatch({ type: 'revealNext' });
        }}
      />
    </Screen>
  );
}

// ---------- Glasanje ----------

export function VoteScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  if (state.phase.kind !== 'vote') return null;
  const vote = state.phase.vote;
  const voter = player(state, vote.voters[vote.index]);
  const options = voteOptions(state, vote);
  const isMayor = vote.purpose === 'day' && state.mayorId === voter.id;
  const tally = tallyVotes(state, vote);
  const title = vote.purpose === 'mayor' ? 'Izbor gradonačelnika' : `Dan ${state.dayNumber} · glasanje`;

  return (
    <Screen>
      <Title>{title}</Title>
      {vote.round === 2 && <Body style={{ color: colors.accent, textAlign: 'center' }}>Ponovno glasanje između izjednačenih</Body>}
      {state.announcements.length > 0 && vote.index === 0 && (
        <Card>
          {state.announcements.map((a, i) => (
            <Body key={i}>{a}</Body>
          ))}
        </Card>
      )}
      <Body muted style={{ textAlign: 'center' }}>
        Glasanje je javno. Glas {vote.index + 1} od {vote.voters.length}.
      </Body>
      <View style={{ alignItems: 'center' }}>
        <Avatar player={voter} size={84} />
      </View>
      <Text style={{ color: colors.text, fontSize: 26, fontWeight: '800', textAlign: 'center' }}>
        {voter.name} glasa za{isMayor ? ' (dvostruki glas)' : ''}:
      </Text>
      <PlayerPicker
        options={options.map((id) => ({ id, avatar: player(state, id).avatar, label: player(state, id).name, hint: tally[id] ? `${tally[id]} gl.` : undefined }))}
        selected={[]}
        onSelect={(id) => dispatch({ type: 'castVote', target: id })}
      />
      {state.settings.allowAbstain && <Button label="Suzdržan/a" variant="secondary" onPress={() => dispatch({ type: 'castVote', target: null })} />}
      {vote.purpose === 'day' && (
        <Button label="Selo preskače glasanje (nitko ne ispada)" variant="secondary" onPress={() => dispatch({ type: 'skipVote' })} />
      )}
    </Screen>
  );
}

// ---------- Jutro i rezultat glasanja ----------

export function AnnouncementScreen({
  state,
  dispatch,
  title,
  emoji,
  continueLabel,
}: {
  state: GameState;
  dispatch: Dispatch;
  title: string;
  emoji: string;
  continueLabel: string;
}) {
  return (
    <Screen center>
      <Text style={{ fontSize: 64, textAlign: 'center' }}>{emoji}</Text>
      <Title>{title}</Title>
      <Card>
        {state.announcements.length ? state.announcements.map((a, i) => <Body key={i}>{a}</Body>) : <Body>Ništa novo.</Body>}
      </Card>
      {state.pending.length > 0 ? (
        <PendingView state={state} pending={state.pending[0]} dispatch={dispatch} />
      ) : (
        <Button label={continueLabel} onPress={() => dispatch({ type: 'continue' })} />
      )}
      <AliveList state={state} />
    </Screen>
  );
}

function PendingView({ state, pending, dispatch }: { state: GameState; pending: Pending; dispatch: Dispatch }) {
  let actor: string;
  let question: string;
  let options: number[];
  if (pending.kind === 'hunter') {
    actor = player(state, pending.playerId).name;
    question = `🏹 Lovac ${actor} umire i odabire koga će ustrijeliti:`;
    options = alivePlayers(state).map((p) => p.id);
  } else if (pending.kind === 'mayorSuccessor') {
    actor = player(state, pending.playerId).name;
    question = `🎖️ Gradonačelnik ${actor} je eliminiran i bira nasljednika:`;
    options = alivePlayers(state).map((p) => p.id);
  } else {
    actor = state.mayorId !== null ? player(state, state.mayorId).name : 'Gradonačelnik';
    question = `🎖️ Gradonačelnik ${actor} odlučuje tko ispada:`;
    options = pending.candidates;
  }
  return (
    <Card style={{ borderColor: colors.accent }}>
      <Body>{question}</Body>
      <PlayerPicker
        options={options.map((id) => ({ id, avatar: player(state, id).avatar, label: player(state, id).name }))}
        selected={[]}
        onSelect={(id) => {
          buzz();
          dispatch({ type: 'resolvePending', target: id });
        }}
      />
    </Card>
  );
}

function AliveList({ state }: { state: GameState }) {
  const dead = state.players.filter((p) => !p.alive);
  return (
    <Card>
      <Body muted>Živi igrači ({alivePlayers(state).length}):</Body>
      <Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {alivePlayers(state).map((p) => (
          <PlayerBadge key={p.id} player={p} size={44} caption={p.id === state.mayorId ? '🎖️ gradonačelnik' : undefined} />
        ))}
      </Row>
      {dead.length > 0 && (
        <>
          <Body muted>Eliminirani:</Body>
          <Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
            {dead.map((p) => (
              <PlayerBadge key={p.id} player={p} size={36} dead caption={state.settings.revealRoles ? roleName(p.role) : undefined} />
            ))}
          </Row>
        </>
      )}
    </Card>
  );
}

// ---------- Rasprava ----------

export function DiscussionScreen({ state, dispatch, onQuit }: { state: GameState; dispatch: Dispatch; onQuit: () => void }) {
  const [left, setLeft] = useState(state.settings.discussionSeconds);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running || left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, running]);

  useEffect(() => {
    if (left === 0) buzz();
  }, [left]);

  const mm = Math.floor(Math.max(left, 0) / 60);
  const ss = String(Math.max(left, 0) % 60).padStart(2, '0');
  return (
    <Screen center>
      <Text style={{ fontSize: 64, textAlign: 'center' }}>☀️</Text>
      <Title>Dan {state.dayNumber} · rasprava</Title>
      <Body muted style={{ textAlign: 'center' }}>
        Raspravljajte, optužujte i branite se. Optuženi ima oko 30 sekundi za obranu.
      </Body>
      <Text style={{ color: left > 0 ? colors.text : colors.danger, fontSize: 72, fontWeight: '800', textAlign: 'center' }}>
        {mm}:{ss}
      </Text>
      <View style={{ gap: 10 }}>
        <Button label={running ? 'Pauza' : 'Nastavi odbrojavanje'} variant="secondary" onPress={() => setRunning((r) => !r)} />
        <Button label="Idemo na glasanje" onPress={() => dispatch({ type: 'continue' })} />
        <Button label="Preskoči glasanje (nitko ne ispada)" variant="secondary" onPress={() => dispatch({ type: 'skipVote' })} />
      </View>
      <AliveList state={state} />
      <Button label="Izađi u izbornik (igra ostaje spremljena)" variant="secondary" onPress={onQuit} />
    </Screen>
  );
}

// ---------- Kraj igre ----------

const WINNER_EMOJI: Record<Winner, string> = { selo: '🏡', vukodlaci: '🐺', zaljubljeni: '💘', nitko: '🪦' };

export function GameOverScreen({ state, onNewGame }: { state: GameState; onNewGame: () => void }) {
  if (state.phase.kind !== 'gameOver') return null;
  const winner = state.phase.winner;
  return (
    <Screen>
      <Text style={{ fontSize: 80, textAlign: 'center' }}>{WINNER_EMOJI[winner]}</Text>
      <Title>Kraj igre</Title>
      <Card>
        {state.announcements.map((a, i) => (
          <Body key={i}>{a}</Body>
        ))}
      </Card>
      <Subtitle>Uloge</Subtitle>
      <Card>
        {state.players.map((p) => (
          <Row key={p.id}>
            <Avatar player={p} size={40} dead={!p.alive} />
            <Body muted={!p.alive} style={{ flex: 1 }}>
              {p.name}: {ROLES[p.role].emoji} {roleName(p.role)}
              {p.infected ? ` (prije: ${roleName(p.originalRole)})` : ''}
              {p.lover !== undefined ? ' 💘' : ''}
              {p.id === state.mayorId ? ' 🎖️' : ''}
            </Body>
          </Row>
        ))}
      </Card>
      <Subtitle>Tijek igre</Subtitle>
      <Card>
        {state.history.map((h, i) => (
          <Body key={i} muted={!h.startsWith('—')}>
            {h}
          </Body>
        ))}
      </Card>
      <Button label="Nova igra" onPress={onNewGame} />
    </Screen>
  );
}
