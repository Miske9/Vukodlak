import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { ROLE_LIST, RoleId, ROLES, Team, TEAM_NAMES } from '../engine/roles';
import { countTotal, MAX_PLAYERS, MIN_PLAYERS, randomWolfCount, RoleChoice, RoleCounts, suggestRoles, validateSetup } from '../engine/setup';
import type { GameMode, Settings } from '../engine/types';
import { Btn, Card, Chip, Divider, H1, H2, Kicker, Logo, P, RoleIcon, RoleInfo, Row, Screen, tap } from '../ui/components';
import { isMuted as isSoundMuted, onMuteChange, play, setMuted } from '../ui/sound';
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
        <SoundToggle />
      </View>
    </Screen>
  );
}

function SoundToggle() {
  const [m, setM] = useState(isSoundMuted());
  useEffect(() => onMuteChange(setM), []);
  return (
    <Text onPress={() => { setMuted(!m); if (m) play('select'); }} style={{ color: C.dim, textAlign: 'center', fontFamily: F.bold, fontSize: 14, paddingVertical: 4 }}>
      {m ? '🔇 Zvuk je isključen' : '🔊 Zvuk je uključen'}
    </Text>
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
  names: string[]; initial: Partial<RoleChoice>; initialSettings: Settings;
  onBack: () => void; onStart: (choice: RoleChoice, mode: GameMode, settings: Settings) => void;
}) {
  const n = names.length;
  const [counts, setCounts] = useState<RoleCounts>(() => (initial.counts && countTotal(initial.counts) <= n ? initial.counts : suggestRoles(n)));
  const [random, setRandom] = useState(initial.random ?? false);
  const [pool, setPool] = useState<RoleId[]>(() => initial.pool ?? (Object.keys(suggestRoles(n)) as RoleId[]));
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [open, setOpen] = useState<RoleId | null>(null);
  const total = countTotal(counts);
  const error = validateSetup(names, random ? { werewolf: 1 } : counts);
  const wolves = randomWolfCount(n);
  const toggle = (r: RoleId) => setPool(pool.includes(r) ? pool.filter((x) => x !== r) : [...pool, r]);
  const wolvesText = `${wolves} ${wolves === 1 ? 'vukodlak' : 'vukodlaka'}`;
  const villagersText = `${wolves} ${wolves === 1 ? 'seljak' : 'seljaka'}`;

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
            {error ?? (random ? `🎲 ${wolvesText}, barem ${villagersText}, ostalo nasumično.` : total < n ? `Odabrano ${total}/${n}: ostatak (${n - total}) bit će Seljaci.` : `Odabrano ${total}/${n} uloga.`)}
          </P>
          <Row>
            <Btn title="Natrag" kind="ghost" onPress={onBack} style={{ flex: 1 }} />
            <Btn title="🌙 Započni igru" disabled={!!error} onPress={() => onStart({ random, counts, pool }, 'narrator', settings)} style={{ flex: 2 }} />
          </Row>
        </>
      }
    >
      <Kicker>Korak 2 od 2 · {n} igrača</Kicker>
      <H1>Uloge</H1>

      <Card>
        <H2 style={{ marginTop: 0 }}>Odabir uloga</H2>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip active={!random} label="🔢 Točan broj" onPress={() => setRandom(false)} />
          <Chip active={random} label="🎲 Nasumično" onPress={() => setRandom(true)} />
        </Row>
        {!random ? (
          <Row style={{ flexWrap: 'wrap' }}>
            <Chip label="✨ Predloži raspored" onPress={() => setCounts(suggestRoles(n))} />
          </Row>
        ) : null}
        <Row style={{ justifyContent: 'space-between' }}>
          <P style={{ flex: 1 }}>Otkrij ulogu mrtvih</P>
          <Switch value={settings.revealOnDeath} onValueChange={(v) => setSettings({ ...settings, revealOnDeath: v })} trackColor={{ true: C.moonDeep, false: C.line }} />
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <P style={{ flex: 1 }}>Rasprava: {settings.discussionSec ? `${Math.round(settings.discussionSec / 60)} min` : 'bez sata'}</P>
          <Btn small kind="ghost" title="−" onPress={() => setSettings({ ...settings, discussionSec: Math.max(0, settings.discussionSec - 60) })} />
          <Btn small kind="ghost" title="+" onPress={() => setSettings({ ...settings, discussionSec: Math.min(900, settings.discussionSec + 60) })} />
        </Row>
      </Card>

      {byTeam.map(({ t, roles }) => (
        <View key={t} style={{ gap: 8 }}>
          <Divider label={TEAM_NAMES[t].toUpperCase()} color={teamColor(t)} />
          <View style={st.grid}>
            {roles.map((r) => {
              const locked = random && r.id === 'villager';
              const marked = locked || pool.includes(r.id);
              const c = random ? (marked ? 1 : 0) : counts[r.id] ?? 0;
              const col = teamColor(t);
              return (
                <Pressable key={r.id} onPress={() => { tap(); setOpen(r.id); }}
                  style={[st.roleCard, c > 0 && { borderColor: col, backgroundColor: col + '1F' }]}>
                  <RoleIcon id={r.id} size={48} />
                  <Text style={st.roleName} numberOfLines={2}>{r.name}</Text>
                  {random ? (
                    <Pressable
                      hitSlop={10}
                      disabled={locked}
                      accessibilityRole="checkbox"
                      accessibilityLabel={r.name}
                      accessibilityState={{ checked: marked, disabled: locked }}
                      onPress={() => { tap(); toggle(r.id); }}
                      style={[st.cnt, marked && { backgroundColor: col, borderColor: col }]}
                    >
                      <Text style={[st.cntT, { color: '#0B0F24' }]}>{locked ? '🔒' : marked ? '✓' : ''}</Text>
                    </Pressable>
                  ) : (
                    <View style={st.counter}>
                      <Pressable hitSlop={6} accessibilityLabel={`Manje: ${r.name}`} onPress={() => { tap(); change(r.id, -1); }} style={st.cnt}><Text style={st.cntT}>−</Text></Pressable>
                      <Text style={[st.count, c > 0 && { color: C.moon }]}>{c}</Text>
                      <Pressable hitSlop={6} accessibilityLabel={`Više: ${r.name}`} onPress={() => { tap(); change(r.id, 1); }} style={st.cnt}><Text style={st.cntT}>+</Text></Pressable>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <RoleInfo id={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}

const st = StyleSheet.create({
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  num: { color: C.moon, width: 22, textAlign: 'right', fontFamily: F.display, fontSize: 16 },
  input: { flex: 1, backgroundColor: 'rgba(12,15,46,0.88)', color: C.text, borderRadius: 99, paddingHorizontal: 18, paddingVertical: 13, fontSize: 17, borderWidth: 1, borderColor: 'rgba(232,193,112,0.35)', fontFamily: F.bold },
  icon: { width: 32, height: 42, alignItems: 'center', justifyContent: 'center' },
  iconT: { color: C.dim, fontSize: 18, fontFamily: F.black },
  // Uloge kao kartice, 3 u redu
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleCard: { width: '31.5%', flexGrow: 0, backgroundColor: 'rgba(12,15,46,0.88)', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 4, borderWidth: 1, borderColor: 'rgba(232,193,112,0.25)', alignItems: 'center', gap: 7 },
  roleName: { color: C.text, fontSize: 13, fontFamily: F.black, textAlign: 'center', minHeight: 34, lineHeight: 17 },
  roleNameBig: { color: C.text, fontSize: 16, fontFamily: F.black },
  roleShort: { color: C.dim, fontSize: 13, marginTop: 2, fontFamily: F.semi, lineHeight: 18 },
  detail: { backgroundColor: C.glass, borderRadius: 16, padding: 12, borderWidth: 1 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  cnt: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: C.glassLine, alignItems: 'center', justifyContent: 'center' },
  cntT: { color: C.text, fontSize: 20, fontFamily: F.black, lineHeight: 22 },
  count: { color: C.faint, fontSize: 17, fontFamily: F.black, width: 22, textAlign: 'center' },
});
