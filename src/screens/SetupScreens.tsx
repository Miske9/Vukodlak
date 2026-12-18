import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ROLE_LIST, RoleId, ROLES, Team, TEAM_NAMES } from '../engine/roles';
import { countTotal, MAX_PLAYERS, MIN_PLAYERS, RoleCounts, suggestRoles, validateSetup } from '../engine/setup';
import type { GameMode, Settings } from '../engine/types';
import { Btn, Card, Chip, Divider, H1, H2, Kicker, Logo, P, RoleIcon, Row, Screen, tap } from '../ui/components';
import { C, F, teamColor } from '../ui/theme';

// ───────── Početni ekran ─────────

export function HomeScreen({ canResume, onNew, onResume, onRules }: { canResume: boolean; onNew: () => void; onResume: () => void; onRules: () => void }) {
  return (
    <Screen scroll={false} moon={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Logo size={270} />
        <Text style={{ fontSize: 46, color: C.moon, letterSpacing: 4, fontFamily: F.displayBlack, textShadowColor: C.moonDeep, textShadowRadius: 18 }}>VUKODLAK</Text>
        <Kicker style={{ color: C.dim }}>društvena igra za jedan mobitel</Kicker>
        <P dim style={{ textAlign: 'center', marginTop: 10 }}>Noć pada nad selom. Netko od vas nije{'\n'}ono što tvrdi da jest.</P>
      </View>
      <View style={{ gap: 10 }}>
        {canResume ? <Btn title="Nastavi igru" onPress={onResume} /> : null}
        <Btn title="Nova igra" kind={canResume ? 'ghost' : 'primary'} onPress={onNew} />
        <Btn title="Uloge i pravila" kind="ghost" onPress={onRules} />
      </View>
    </Screen>
  );
}

// ───────── Igrači ─────────

export function PlayersScreen({ initial, onBack, onNext }: { initial: string[]; onBack: () => void; onNext: (names: string[]) => void }) {
  const [names, setNames] = useState<string[]>(initial.length ? initial : ['', '', '', '', '']);
  const set = (i: number, v: string) => setNames(names.map((n, j) => (j === i ? v : n)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= names.length) return;
    const a = [...names];
    [a[i], a[j]] = [a[j], a[i]];
    setNames(a);
  };
  const clean = names.map((n) => n.trim());
  const filled = clean.filter(Boolean);
  const dupes = new Set(filled.map((n) => n.toLowerCase())).size !== filled.length;
  const error = filled.length < MIN_PLAYERS ? `Upiši barem ${MIN_PLAYERS} igrača.` : dupes ? 'Imena moraju biti različita.' : clean.some((n) => !n) ? 'Popuni ili ukloni prazna polja.' : null;

  return (
    <Screen
      footer={
        <>
          {error ? <P dim style={{ textAlign: 'center' }}>{error}</P> : null}
          <Row>
            <Btn title="Natrag" kind="ghost" onPress={onBack} style={{ flex: 1 }} />
            <Btn title={`Dalje (${filled.length})`} disabled={!!error} onPress={() => onNext(clean)} style={{ flex: 2 }} />
          </Row>
        </>
      }
    >
      <Kicker>Korak 1 od 2</Kicker>
      <H1>Tko igra?</H1>
      <P dim>Upiši imena redom kako sjedite u krugu. Mobitel uvijek ide tim redom, a redoslijed je važan i za Ludog znanstvenika.</P>
      {names.map((n, i) => (
        <View key={i} style={st.nameRow}>
          <Text style={st.num}>{i + 1}</Text>
          <TextInput
            value={n}
            onChangeText={(v) => set(i, v)}
            placeholder={`Igrač ${i + 1}`}
            placeholderTextColor={C.dim}
            style={st.input}
            maxLength={16}
            autoCapitalize="words"
            returnKeyType="next"
          />
          <Pressable onPress={() => move(i, -1)} style={st.icon}><Text style={st.iconT}>↑</Text></Pressable>
          <Pressable onPress={() => move(i, 1)} style={st.icon}><Text style={st.iconT}>↓</Text></Pressable>
          <Pressable onPress={() => setNames(names.filter((_, j) => j !== i))} style={st.icon}><Text style={[st.iconT, { color: C.danger }]}>✕</Text></Pressable>
        </View>
      ))}
      {names.length < MAX_PLAYERS ? <Btn title="+ Dodaj igrača" kind="ghost" onPress={() => setNames([...names, ''])} /> : null}
    </Screen>
  );
}

// ───────── Uloge i postavke ─────────

const TEAMS: Team[] = ['village', 'wolves', 'solo'];

export function RolesScreen({ names, initial, initialSettings, onBack, onStart }: {
  names: string[]; initial?: RoleCounts; initialSettings: Settings;
  onBack: () => void; onStart: (counts: RoleCounts, mode: GameMode, settings: Settings) => void;
}) {
  const n = names.length;
  const [counts, setCounts] = useState<RoleCounts>(() => (initial && countTotal(initial) <= n ? initial : suggestRoles(n)));
  const [mode, setMode] = useState<GameMode>('narrator');
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [open, setOpen] = useState<RoleId | null>(null);
  const total = countTotal(counts);
  const error = validateSetup(names, counts);

  const change = (r: RoleId, d: number) => {
    const cur = counts[r] ?? 0;
    const next = Math.max(0, Math.min(ROLES[r].max, cur + d));
    if (d > 0 && total >= n) return;
    setCounts({ ...counts, [r]: next });
  };

  const byTeam = useMemo(() => TEAMS.map((t) => ({ t, roles: ROLE_LIST.filter((r) => r.team === t) })), []);

  return (
    <Screen
      footer={
        <>
          <P style={{ textAlign: 'center', color: error ? C.danger : C.dim }}>
            {error ?? (total < n ? `Odabrano ${total}/${n}: ostatak (${n - total}) bit će Seljaci.` : `Odabrano ${total}/${n} uloga.`)}
          </P>
          <Row>
            <Btn title="Natrag" kind="ghost" onPress={onBack} style={{ flex: 1 }} />
            <Btn title="🌙 Započni igru" disabled={!!error} onPress={() => onStart(counts, mode, settings)} style={{ flex: 2 }} />
          </Row>
        </>
      }
    >
      <Kicker>Korak 2 od 2 · {n} igrača</Kicker>
      <H1>Uloge i način igre</H1>
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label="✨ Predloži raspored" onPress={() => setCounts(suggestRoles(n))} />
        <Chip label="🧹 Očisti" onPress={() => setCounts({})} />
      </Row>

      <Card>
        <H2 style={{ marginTop: 0 }}>Način igre</H2>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip active={mode === 'narrator'} label="📱 Mobitel je narator" onPress={() => setMode('narrator')} />
          <Chip active={mode === 'rolesOnly'} label="🎭 Samo uloge" onPress={() => setMode('rolesOnly')} />
        </Row>
        <P dim>
          {mode === 'narrator'
            ? 'Mobitel ide u krug: u prvoj noći svatko otkrije ulogu i odmah odigra potez. Rasprava je uživo, a glasanje tajno.'
            : 'Mobitel služi samo za podjelu uloga. Igru vodi živi narator koji ne igra.'}
        </P>
        {mode === 'narrator' ? (
          <>
            <Row style={{ justifyContent: 'space-between' }}>
              <P style={{ flex: 1 }}>Otkrij ulogu mrtvih</P>
              <Switch value={settings.revealOnDeath} onValueChange={(v) => setSettings({ ...settings, revealOnDeath: v })} trackColor={{ true: C.moonDeep, false: C.line }} />
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <P style={{ flex: 1 }}>Rasprava: {settings.discussionSec ? `${Math.round(settings.discussionSec / 60)} min` : 'bez sata'}</P>
              <Btn small kind="ghost" title="−" onPress={() => setSettings({ ...settings, discussionSec: Math.max(0, settings.discussionSec - 60) })} />
              <Btn small kind="ghost" title="+" onPress={() => setSettings({ ...settings, discussionSec: Math.min(900, settings.discussionSec + 60) })} />
            </Row>
          </>
        ) : null}
      </Card>

      {byTeam.map(({ t, roles }) => (
        <View key={t} style={{ gap: 8 }}>
          <Divider label={TEAM_NAMES[t].toUpperCase()} color={teamColor(t)} />
          {roles.map((r) => {
            const c = counts[r.id] ?? 0;
            return (
              <Pressable key={r.id} onPress={() => { tap(); setOpen(open === r.id ? null : r.id); }} style={[st.roleRow, c > 0 && { borderColor: teamColor(t), backgroundColor: teamColor(t) + '1F' }]}>
                <Row>
                  <RoleIcon id={r.id} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={st.roleName}>{r.name}</Text>
                    <Text style={st.roleShort} numberOfLines={open === r.id ? undefined : 1}>{open === r.id ? r.description : r.short}</Text>
                  </View>
                  <Pressable hitSlop={8} onPress={() => { tap(); change(r.id, -1); }} style={st.cnt}><Text style={st.cntT}>−</Text></Pressable>
                  <Text style={[st.count, c > 0 && { color: C.moon }]}>{c}</Text>
                  <Pressable hitSlop={8} onPress={() => { tap(); change(r.id, 1); }} style={st.cnt}><Text style={st.cntT}>+</Text></Pressable>
                </Row>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  num: { color: C.moon, width: 22, textAlign: 'right', fontFamily: F.black },
  input: { flex: 1, backgroundColor: C.glass, color: C.text, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 13, fontSize: 17, borderWidth: 1, borderColor: C.glassLine, fontFamily: F.bold },
  icon: { width: 32, height: 42, alignItems: 'center', justifyContent: 'center' },
  iconT: { color: C.dim, fontSize: 18, fontFamily: F.black },
  roleRow: { backgroundColor: C.glass, borderRadius: 18, padding: 10, borderWidth: 1, borderColor: C.glassLine },
  roleName: { color: C.text, fontSize: 16, fontFamily: F.black },
  roleShort: { color: C.dim, fontSize: 13, marginTop: 2, fontFamily: F.semi, lineHeight: 18 },
  cnt: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: C.glassLine, alignItems: 'center', justifyContent: 'center' },
  cntT: { color: C.text, fontSize: 20, fontFamily: F.black, lineHeight: 22 },
  count: { color: C.faint, fontSize: 19, fontFamily: F.black, width: 24, textAlign: 'center' },
});
