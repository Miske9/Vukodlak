import React, { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import type { Step } from '../engine/actions';
import { infoText } from '../engine/game';
import type { DayAction, Game, NightAction } from '../engine/types';
import { Btn, Card, Chip, H2, Kicker, P, PlayerPicker, Row } from './components';
import { C } from './theme';

/** Vodi igrača kroz korake njegova poteza i na kraju vraća odabrane akcije. */
export function StepRunner<A extends NightAction | DayAction>({ g, actor, steps, onDone, doneLabel = 'Gotovo, dodaj dalje' }: {
  g: Game; actor: number; steps: Step<A>[]; onDone: (acts: A[]) => void; doneLabel?: string;
}) {
  const [idx, setIdx] = useState(0);
  const [modeKey, setModeKey] = useState<string | null>(null);
  const [sel, setSel] = useState<number[]>([]);
  const [acts, setActs] = useState<A[]>([]);
  const [info, setInfo] = useState<string | null>(null);
  const pendingInfo = useRef<A[]>([]);

  const step = steps[idx];
  const mode = useMemo(() => {
    if (!step) return null;
    if (step.modes.length === 1) return step.modes[0];
    return step.modes.find((m) => m.key === modeKey) ?? null;
  }, [step, modeKey]);

  const advance = (newActs: A[]) => {
    const all = [...acts, ...newActs];
    setActs(all);
    setSel([]);
    setModeKey(null);
    if (idx + 1 >= steps.length) onDone(all);
    else setIdx(idx + 1);
  };

  if (info !== null) {
    return (
      <View style={{ gap: 12 }}>
        <Card accent={C.moon} glow style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Kicker>🔮 Otkriveno</Kicker>
          <H2 style={{ marginTop: 4, textAlign: 'center', fontSize: 22 }}>{info}</H2>
          <P dim style={{ textAlign: "center" }}>Ovo ostaje zapisano u tvojim saznanjima.</P>
        </Card>
        <Btn title="U redu" onPress={() => { const pending = pendingInfo.current; setInfo(null); advance(pending); }} />
      </View>
    );
  }

  if (!step) return <Btn title={doneLabel} onPress={() => onDone(acts)} />;

  const ready = mode && sel.length === mode.pick;
  const last = idx + 1 >= steps.length;

  return (
    <View style={{ gap: 12 }}>
      <H2>{step.title}</H2>
      {step.text ? <P dim>{step.text}</P> : null}
      {step.modes.length > 1 ? (
        <Row style={{ flexWrap: 'wrap' }}>
          {step.modes.map((m) => (
            <Chip key={m.key} active={modeKey === m.key} label={m.label} onPress={() => { setModeKey(m.key); setSel([]); }} />
          ))}
        </Row>
      ) : null}
      {mode?.hint ? <P dim>{mode.hint}</P> : null}
      {mode && mode.pick > 0 ? (
        <>
          <Kicker style={{ color: C.dim }}>{mode.pick === 2 ? `Odaberi dvoje igrača · ${sel.length}/2` : 'Odaberi igrača'}</Kicker>
          <PlayerPicker players={g.players} selected={sel} onChange={setSel} max={mode.pick} filter={mode.filter} />
        </>
      ) : null}
      {mode ? (
        <Btn
          title={mode.info || !last ? mode.label : `${mode.label} i dodaj dalje`}
          disabled={!ready}
          onPress={() => {
            const built = mode.build(sel);
            if (mode.info) {
              pendingInfo.current = built;
              setInfo(infoText(g, actor, built[0]));
            } else advance(built);
          }}
        />
      ) : null}
      {step.optional ? <Btn kind="ghost" title={last ? 'Preskoči i dodaj dalje' : 'Preskoči'} onPress={() => advance([])} /> : null}
    </View>
  );
}
