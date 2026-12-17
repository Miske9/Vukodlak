import { useState } from 'react';
import { Text } from 'react-native';
import {
  alivePlayers,
  currentNightPlayer,
  girlPeekResult,
  guardOptions,
  nightTask,
  player,
  roleName,
  ROLES,
  wolfPack,
  wolfTarget,
  type Action,
  type GameState,
  type NightActionInput,
  type Player,
} from '../engine';
import { BigPlayer, Body, Button, Card, PlayerBadge, PlayerPicker, Row, Screen, Spacer, Subtitle, Title, colors } from '../components/ui';
import { buzz } from '../services';

type Dispatch = (a: Action) => void;

export function NightScreen({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const p = currentNightPlayer(state);
  if (!p || !state.night) return null;
  // Ključ osigurava da se lokalno stanje očisti za svakog igrača.
  return <NightTurn key={`${state.night.number}-${state.night.lap}-${state.night.index}`} state={state} me={p} dispatch={dispatch} />;
}

function NightTurn({ state, me, dispatch }: { state: GameState; me: Player; dispatch: Dispatch }) {
  const [revealed, setRevealed] = useState(false);
  const night = state.night!;
  const done = (input: NightActionInput) => {
    buzz();
    dispatch({ type: 'nightAction', input });
  };

  if (!revealed) {
    return (
      <Screen center>
        <Text style={{ fontSize: 40, textAlign: 'center' }}>🌙</Text>
        <Body muted style={{ textAlign: 'center' }}>
          Noć {night.number} · krug {night.lap} od 2 · potez {night.index + 1} od {night.order.length}
        </Body>
        <Title>Daj mobitel igraču</Title>
        <BigPlayer player={me} />
        <Body muted style={{ textAlign: 'center' }}>
          Ostali neka ne gledaju u ekran.
        </Body>
        <Spacer size={24} />
        <Button label={`Ja sam ${me.name}`} onPress={() => setRevealed(true)} />
      </Screen>
    );
  }

  const notes = state.privateNotes[me.id] ?? [];
  return (
    <Screen>
      <Row>
        <PlayerBadge player={me} size={44} />
        <Body muted>
          {ROLES[me.role].emoji} {roleName(me.role)}
        </Body>
      </Row>
      {notes.map((n, i) => (
        <Card key={i} style={{ borderColor: colors.accent }}>
          <Body>{n}</Body>
        </Card>
      ))}
      <TaskView state={state} me={me} done={done} />
    </Screen>
  );
}

function others(state: GameState, me: Player) {
  return alivePlayers(state).filter((p) => p.id !== me.id);
}

function TaskView({ state, me, done }: { state: GameState; me: Player; done: (i: NightActionInput) => void }) {
  const task = nightTask(state, me);
  const [sel, setSel] = useState<number[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const single = (id: number) => setSel([id]);
  const victimId = wolfTarget(state);
  const victim = victimId !== null ? player(state, victimId) : null;

  switch (task) {
    case 'guard': {
      const allowed = guardOptions(state);
      return (
        <>
          <Subtitle>🛡️ Koga štitiš noćas?</Subtitle>
          <Body muted>Smiješ zaštititi sebe, ali ne istu osobu kao prošle noći.</Body>
          <PlayerPicker
            options={alivePlayers(state).map((p) => ({
              id: p.id,
              avatar: p.avatar,
              label: p.id === me.id ? `${p.name} (ja)` : p.name,
              disabled: !allowed.includes(p.id),
            }))}
            selected={sel}
            onSelect={single}
          />
          <Button label="Potvrdi" disabled={!sel.length} onPress={() => done({ kind: 'target', target: sel[0] })} />
        </>
      );
    }

    case 'seer':
      if (result) {
        return (
          <>
            <Subtitle>🔮 Vizija</Subtitle>
            <Card style={{ alignItems: 'center' }}>
              <PlayerBadge player={player(state, sel[0])} size={72} />
              <Body>{result}</Body>
            </Card>
            <Button label="Gotovo, sakrij" onPress={() => done({ kind: 'target', target: sel[0] })} />
          </>
        );
      }
      return (
        <>
          <Subtitle>🔮 Čiju ulogu želiš saznati?</Subtitle>
          <PlayerPicker options={others(state, me).map((p) => ({ id: p.id, avatar: p.avatar, label: p.name }))} selected={sel} onSelect={single} />
          <Button
            label="Pogledaj"
            disabled={!sel.length}
            onPress={() => {
              const t = player(state, sel[0]);
              setResult(`${t.name} je: ${ROLES[t.role].emoji} ${roleName(t.role)}`);
            }}
          />
        </>
      );

    case 'cupid':
      return (
        <>
          <Subtitle>💘 Odaberi dva zaljubljena</Subtitle>
          <Body muted>Smiješ odabrati i sebe.</Body>
          <PlayerPicker
            options={alivePlayers(state).map((p) => ({ id: p.id, avatar: p.avatar, label: p.id === me.id ? `${p.name} (ja)` : p.name }))}
            selected={sel}
            onSelect={(id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(-2)))}
          />
          <Button label="Spoji ih" disabled={sel.length !== 2} onPress={() => done({ kind: 'cupid', a: sel[0], b: sel[1] })} />
        </>
      );

    case 'wolf': {
      const pack = wolfPack(state).filter((w) => w.id !== me.id);
      const votes = Object.entries(state.night!.wolfVotes);
      return (
        <>
          <Subtitle>🐺 Odaberite žrtvu</Subtitle>
          <Card>
            <Body>{pack.length ? 'Tvoj čopor:' : 'Ti si jedini vukodlak.'}</Body>
            {pack.length > 0 && (
              <Row style={{ flexWrap: 'wrap' }}>
                {pack.map((w) => (
                  <PlayerBadge key={w.id} player={w} size={44} caption={roleName(w.role)} />
                ))}
              </Row>
            )}
            {votes.length > 0 && (
              <Body muted>
                Dosadašnji glasovi: {votes.map(([w, t]) => `${player(state, Number(w)).name} → ${player(state, t).name}`).join(', ')}
              </Body>
            )}
          </Card>
          <Body muted>Kod izjednačenja odlučuje glas vukodlaka koji je prvi glasao za jednog od izjednačenih.</Body>
          <PlayerPicker
            options={alivePlayers(state)
              .filter((p) => p.team !== 'vukodlaci')
              .map((p) => ({ id: p.id, avatar: p.avatar, label: p.name }))}
            selected={sel}
            onSelect={single}
          />
          <Button label="Glasaj" disabled={!sel.length} onPress={() => done({ kind: 'target', target: sel[0] })} />
        </>
      );
    }

    case 'alpha':
      return (
        <>
          <Subtitle>🐺👑 Alfa vukodlak</Subtitle>
          <Card>
            <Body>{victim ? 'Čopor je odabrao:' : 'Čopor nije odabrao žrtvu.'}</Body>
            {victim && <PlayerBadge player={victim} size={64} />}
          </Card>
          {victim ? (
            <>
              <Body muted>
                Želiš li žrtvu pretvoriti u vukodlaka umjesto da umre? To možeš samo jednom u igri. Ako je žrtva zaštićena ili
                spašena, pretvaranje ne uspijeva.
              </Body>
              <Button label="Pretvori u vukodlaka" onPress={() => done({ kind: 'alpha', infect: true })} />
              <Button label="Ne, neka umre" variant="secondary" onPress={() => done({ kind: 'alpha', infect: false })} />
            </>
          ) : (
            <Button label="Gotovo" onPress={() => done({ kind: 'alpha', infect: false })} />
          )}
        </>
      );

    case 'wolfInfo':
      return (
        <>
          <Subtitle>🐺 Odluka čopora</Subtitle>
          <Card>
            <Body>{victim ? 'Žrtva ove noći:' : 'Čopor nije odabrao žrtvu.'}</Body>
            {victim && <PlayerBadge player={victim} size={64} />}
          </Card>
          <Button label="Gotovo" onPress={() => done({ kind: 'none' })} />
        </>
      );

    case 'witch':
      return <WitchView state={state} me={me} done={done} />;

    case 'girl':
      if (result) {
        return (
          <>
            <Subtitle>👧 Provirila si…</Subtitle>
            <Card>
              <Body>{result}</Body>
            </Card>
            <Button label="Gotovo, sakrij" onPress={() => done({ kind: 'girl', peek: true })} />
          </>
        );
      }
      return (
        <>
          <Subtitle>👧 Želiš li provirivati?</Subtitle>
          <Body muted>Vidjet ćeš jednog vukodlaka, ali te vukodlaci mogu primijetiti i saznati tko si.</Body>
          <Button
            label="Proviri"
            onPress={() => {
              const res = girlPeekResult(state);
              setResult(res ? `Vidjela si vukodlaka: ${player(state, res.wolfId).name}.` : 'Nisi vidjela nikoga.');
            }}
          />
          <Button label="Ne, spavam" variant="secondary" onPress={() => done({ kind: 'girl', peek: false })} />
        </>
      );

    case 'lovers': {
      const partner = player(state, me.lover!);
      return (
        <>
          <Subtitle>💘 Zaljubljen/a si!</Subtitle>
          <Card>
            <PlayerBadge player={partner} size={72} />
            <Body>
              Kupid te spojio s igračem: {partner.name}. Ne znaš njegovu ulogu. Ako jedno od vas umre, umire i drugo. Ne smijete
              glasati jedno protiv drugoga.
            </Body>
          </Card>
          <Button label="Gotovo" onPress={() => done({ kind: 'none' })} />
        </>
      );
    }

    case 'sleep':
    default:
      return (
        <>
          <Subtitle>😴 Spavaš</Subtitle>
          <Body muted>Noć prolazi. Pritisni Gotovo i dodaj mobitel dalje.</Body>
          <Button label="Gotovo" onPress={() => done({ kind: 'none' })} />
        </>
      );
  }
}

function WitchView({ state, me, done }: { state: GameState; me: Player; done: (i: NightActionInput) => void }) {
  const [choice, setChoice] = useState<'save' | 'poison' | null>(null);
  const [poison, setPoison] = useState<number | null>(null);
  const victimId = wolfTarget(state);
  const victim = victimId !== null ? player(state, victimId) : null;
  const canSave = !state.witchLifeUsed && victim !== null;
  const canPoison = !state.witchDeathUsed;
  const skip = () => done({ kind: 'witch', save: false, poison: null });

  return (
    <>
      <Subtitle>🧪 Vještica</Subtitle>
      <Card>
        {victim ? (
          <>
            <Body>Vukodlaci su noćas napali{victim.id === me.id ? ' tebe' : ''}:</Body>
            <PlayerBadge player={victim} size={64} />
          </>
        ) : (
          <Body>Vukodlaci noćas nisu nikoga napali.</Body>
        )}
        <Body muted>
          Napitak života: {state.witchLifeUsed ? 'potrošen' : 'dostupan'} · Napitak smrti: {state.witchDeathUsed ? 'potrošen' : 'dostupan'}
        </Body>
        <Body muted>Svake noći možeš upotrijebiti jedan napitak ili preskočiti. Svaki napitak vrijedi samo jednom u igri.</Body>
      </Card>

      {choice === null && (
        <>
          {canSave && <Button label={`💚 Napitak života: spasi ${victim!.name}`} onPress={() => setChoice('save')} />}
          {canPoison && <Button label="☠️ Napitak smrti: otruj nekoga" variant="danger" onPress={() => setChoice('poison')} />}
          <Button label="Preskoči ovu noć" variant="secondary" onPress={skip} />
        </>
      )}

      {choice === 'save' && (
        <>
          <Body>Spašavaš {victim!.name}. Napitak života time je potrošen.</Body>
          <Button label="Potvrdi spašavanje" onPress={() => done({ kind: 'witch', save: true, poison: null })} />
          <Button label="Natrag" variant="secondary" onPress={() => setChoice(null)} />
        </>
      )}

      {choice === 'poison' && (
        <>
          <Body>Odaberi koga otrovati:</Body>
          <PlayerPicker
            options={alivePlayers(state).map((p) => ({ id: p.id, avatar: p.avatar, label: p.id === me.id ? `${p.name} (ja)` : p.name }))}
            selected={poison !== null ? [poison] : []}
            onSelect={(id) => setPoison(id)}
          />
          <Button label="Potvrdi trovanje" variant="danger" disabled={poison === null} onPress={() => done({ kind: 'witch', save: false, poison })} />
          <Button
            label="Natrag"
            variant="secondary"
            onPress={() => {
              setPoison(null);
              setChoice(null);
            }}
          />
        </>
      )}
    </>
  );
}
