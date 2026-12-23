import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Step } from '../engine/actions';
import { infoText, markFor, P } from '../engine/game';
import type { DayAction, Game, NightAction } from '../engine/types';
import { Btn, Card, H2, Kicker, P as Para, PlayerPicker, Row, tap } from './components';
import { play } from './sound';
import { C, F } from './theme';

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
    if (step.modes.length === 1 && !step.buttons) return step.modes[0];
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
      <View style={{ gap: 8 }}>
        <Card accent={C.moon} glow style={{ alignItems: 'center', paddingVertical: 16 }}>
          <Kicker>🔮 Otkriveno</Kicker>
          <H2 style={{ marginTop: 4, textAlign: 'center', fontSize: 18 }}>{info}</H2>
        </Card>
        <Btn title="U redu" onPress={() => { const pending = pendingInfo.current; setInfo(null); advance(pending); }} />
      </View>
    );
  }

  if (!step) return <Btn title={doneLabel} onPress={() => onDone(acts)} />;

  const ready = mode && sel.length === mode.pick;
  // Vještica s jednim preostalim napitkom: [Napitak] [Preskoči] u istom redu.
  const inlineSkip = !!step.buttons && !!step.optional && step.modes.length === 1;
  const accent = mode?.danger ? C.wolves : C.moon;
  const names = sel.map((id) => P(g, id).name);
  const confirm = !mode ? '' : mode.pick === 0 ? `${mode.label} · potvrdi` : names.length === mode.pick ? `${mode.label} · ${names.join(' i ')}` : mode.label;

  return (
    <View style={{ gap: 10 }}>
      <H2 style={{ textAlign: 'center' }}>{step.title}</H2>
      {step.text ? <Para dim style={{ textAlign: 'center' }}>{step.text}</Para> : null}
      {step.modes.length > 1 || (step.buttons && step.modes.length) ? (
        <Row style={{ gap: 8 }}>
          {step.modes.map((m) => {
            const on = modeKey === m.key;
            const col = m.danger ? C.wolves : C.moon;
            return (
              <Pressable key={m.key} onPress={() => { tap(); setModeKey(on ? null : m.key); setSel([]); }}
                style={({ pressed }) => [st.mode, on && { borderColor: col, backgroundColor: col + '26', shadowColor: col, shadowOpacity: 0.6, shadowRadius: 12 }, pressed && { transform: [{ scale: 0.96 }] }]}>
                <Text style={[st.modeT, on && { color: col }]} numberOfLines={2}>{m.label}</Text>
              </Pressable>
            );
          })}
          {inlineSkip ? (
            <Pressable onPress={() => { tap(); advance([]); }} style={({ pressed }) => [st.mode, pressed && { transform: [{ scale: 0.96 }] }]}>
              <Text style={[st.modeT, { color: C.dim }]}>Preskoči</Text>
            </Pressable>
          ) : null}
        </Row>
      ) : null}
      {mode?.hint ? <Para dim style={{ textAlign: 'center' }}>{mode.hint}</Para> : null}
      {mode && mode.pick > 0 ? (
        <>
          {mode.pick === 2 ? <Kicker style={{ color: C.dim, textAlign: 'center' }}>{`Odaberi dvoje · ${sel.length}/2`}</Kicker> : null}
          <PlayerPicker players={g.players.filter((p) => p.alive || mode.filter?.(p))} selected={sel} onChange={setSel} max={mode.pick}
            filter={mode.filter} badge={mode.badge} mark={(p) => markFor(g, actor, p)} accent={accent} />
        </>
      ) : null}
      {mode ? (
        <Btn
          title={confirm}
          kind={mode.danger ? 'danger' : 'primary'}
          disabled={!ready}
          onPress={() => {
            const built = mode.build(sel);
            if (mode.info) {
              play('select');
              pendingInfo.current = built;
              setInfo(infoText(g, actor, built[0]));
            } else advance(built);
          }}
        />
      ) : null}
      {step.optional && !inlineSkip ? <Btn kind="ghost" title="Preskoči" onPress={() => advance([])} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  mode: {
    flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 10, borderRadius: 99,
    backgroundColor: 'rgba(14,17,52,0.85)', borderWidth: 1.5, borderColor: 'rgba(232,193,112,0.35)', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0,
  },
  modeT: { color: C.text, fontFamily: F.display, fontSize: 15, letterSpacing: 1, textAlign: 'center' },
});
