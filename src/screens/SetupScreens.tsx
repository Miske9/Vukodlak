import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  DEFAULT_SETTINGS,
  MIN_PLAYERS,
  ROLES,
  ROLE_ORDER,
  suggestRoles,
  totalRoles,
  validateSetup,
  type RoleCounts,
  type Settings,
} from '../engine';
import { Body, Button, Card, Row, Screen, Spacer, Subtitle, Title, colors } from '../components/ui';

// ---------- Početni ekran ----------

export function HomeScreen({
  canResume,
  onNew,
  onResume,
  onRules,
}: {
  canResume: boolean;
  onNew: () => void;
  onResume: () => void;
  onRules: () => void;
}) {
  return (
    <Screen center>
      <Text style={styles.logo}>🐺🌕</Text>
      <Title>Vukodlak</Title>
      <Body muted style={{ textAlign: 'center' }}>
        Igra skrivanja identiteta za jedan mobitel koji ide u krug. Aplikacija je pripovjedač.
      </Body>
      <Spacer size={24} />
      {canResume && <Button label="Nastavi igru" onPress={onResume} />}
      <Button label="Nova igra" variant={canResume ? 'secondary' : 'primary'} onPress={onNew} />
      <Button label="Uloge i pravila" variant="secondary" onPress={onRules} />
    </Screen>
  );
}

// ---------- Igrači ----------

export function PlayersScreen({
  initialNames,
  onBack,
  onNext,
}: {
  initialNames: string[];
  onBack: () => void;
  onNext: (names: string[]) => void;
}) {
  const [names, setNames] = useState<string[]>(
    initialNames.length >= MIN_PLAYERS ? initialNames : [...initialNames, ...Array(MIN_PLAYERS - initialNames.length).fill('')],
  );

  const update = (i: number, value: string) => setNames((n) => n.map((x, j) => (j === i ? value : x)));
  const move = (i: number, dir: -1 | 1) =>
    setNames((n) => {
      const j = i + dir;
      if (j < 0 || j >= n.length) return n;
      const copy = n.slice();
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  const remove = (i: number) => setNames((n) => n.filter((_, j) => j !== i));

  const trimmed = names.map((n) => n.trim());
  const filled = trimmed.filter(Boolean);
  const duplicate = new Set(filled.map((n) => n.toLowerCase())).size !== filled.length;
  const ok = filled.length === names.length && names.length >= MIN_PLAYERS && !duplicate;

  return (
    <Screen>
      <Title>Igrači</Title>
      <Body muted>
        Upiši imena redom kako sjedite u krugu (u smjeru kazaljke na satu). Najmanje {MIN_PLAYERS} igrača.
      </Body>
      {names.map((name, i) => (
        <Row key={i}>
          <Text style={styles.seat}>{i + 1}.</Text>
          <TextInput
            value={name}
            onChangeText={(v) => update(i, v)}
            placeholder={`Igrač ${i + 1}`}
            placeholderTextColor={colors.muted}
            style={styles.input}
            maxLength={20}
          />
          <Pressable onPress={() => move(i, -1)} style={styles.iconBtn}>
            <Text style={styles.icon}>▲</Text>
          </Pressable>
          <Pressable onPress={() => move(i, 1)} style={styles.iconBtn}>
            <Text style={styles.icon}>▼</Text>
          </Pressable>
          <Pressable onPress={() => remove(i)} style={styles.iconBtn} disabled={names.length <= 1}>
            <Text style={[styles.icon, { color: colors.danger }]}>✕</Text>
          </Pressable>
        </Row>
      ))}
      <Button label="+ Dodaj igrača" variant="secondary" onPress={() => setNames((n) => [...n, ''])} />
      {duplicate && <Body style={{ color: colors.danger }}>Imena moraju biti različita.</Body>}
      <Spacer />
      <Button label={`Dalje (${names.length} igrača)`} disabled={!ok} onPress={() => onNext(trimmed)} />
      <Button label="Natrag" variant="secondary" onPress={onBack} />
    </Screen>
  );
}

// ---------- Uloge i postavke ----------

export function RolesScreen({
  names,
  onBack,
  onStart,
}: {
  names: string[];
  onBack: () => void;
  onStart: (counts: RoleCounts, settings: Settings) => void;
}) {
  const [counts, setCounts] = useState<RoleCounts>(() => suggestRoles(names.length));
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const problems = validateSetup(names, counts);
  const total = totalRoles(counts);

  const change = (role: keyof RoleCounts, delta: number) =>
    setCounts((c) => {
      const next = Math.max(0, c[role] + delta);
      if (!ROLES[role].multiple && next > 1) return c;
      return { ...c, [role]: next };
    });

  const toggle = (key: 'revealRoles' | 'allowAbstain' | 'useMayor' | 'narration') =>
    setSettings((s) => ({ ...s, [key]: !s[key] }));

  return (
    <Screen>
      <Title>Uloge</Title>
      <Body muted>
        Uloge: {total} / igrači: {names.length}
      </Body>
      <Button label="Vrati preporučene uloge" variant="secondary" onPress={() => setCounts(suggestRoles(names.length))} />
      {ROLE_ORDER.map((r) => (
        <Card key={r} style={styles.roleRow}>
          <Text style={styles.roleEmoji}>{ROLES[r].emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.roleName}>{ROLES[r].name}</Text>
            <Text style={{ color: ROLES[r].team === 'vukodlaci' ? colors.wolf : colors.village }}>
              {ROLES[r].team === 'vukodlaci' ? 'Vukodlaci' : 'Selo'}
            </Text>
          </View>
          <Pressable onPress={() => change(r, -1)} style={styles.countBtn}>
            <Text style={styles.icon}>−</Text>
          </Pressable>
          <Text style={styles.count}>{counts[r]}</Text>
          <Pressable onPress={() => change(r, 1)} style={styles.countBtn}>
            <Text style={styles.icon}>+</Text>
          </Pressable>
        </Card>
      ))}

      <Subtitle>Postavke igre</Subtitle>
      <Card>
        <SettingRow label="Gradonačelnik (bira se na početku)" value={settings.useMayor} onToggle={() => toggle('useMayor')} />
        <SettingRow label="Otkrivaj uloge eliminiranih" value={settings.revealRoles} onToggle={() => toggle('revealRoles')} />
        <SettingRow label="Dopušteno suzdržavanje" value={settings.allowAbstain} onToggle={() => toggle('allowAbstain')} />
        <SettingRow label="Glasovna naracija" value={settings.narration} onToggle={() => toggle('narration')} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Body>Rasprava: {Math.round(settings.discussionSeconds / 60)} min</Body>
          <Row>
            <Pressable
              style={styles.countBtn}
              onPress={() => setSettings((s) => ({ ...s, discussionSeconds: Math.max(60, s.discussionSeconds - 60) }))}
            >
              <Text style={styles.icon}>−</Text>
            </Pressable>
            <Pressable
              style={styles.countBtn}
              onPress={() => setSettings((s) => ({ ...s, discussionSeconds: Math.min(900, s.discussionSeconds + 60) }))}
            >
              <Text style={styles.icon}>+</Text>
            </Pressable>
          </Row>
        </Row>
      </Card>

      {problems.map((p) => (
        <Body key={p} style={{ color: colors.danger }}>
          • {p}
        </Body>
      ))}
      <Spacer />
      <Button label="Podijeli uloge" disabled={problems.length > 0} onPress={() => onStart(counts, settings)} />
      <Button label="Natrag" variant="secondary" onPress={onBack} />
    </Screen>
  );
}

function SettingRow({ label, value, onToggle }: { label: string; value: boolean; onToggle: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Body style={{ flex: 1 }}>{label}</Body>
      <Switch value={value} onValueChange={onToggle} trackColor={{ true: colors.accent, false: colors.border }} />
    </Row>
  );
}

// ---------- Pravila ----------

export function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <Title>Uloge i pravila</Title>
      <Card>
        <Body>
          Noću mobitel ide u krug dva puta. Svaki živi igrač ga dobije i obavi svoj potez, a tko nema sposobnost samo
          pritisne Gotovo i doda mobitel dalje. Svaki igrač ima svoj lik koji se prikazuje uz ime. Ujutro aplikacija objavljuje tko je stradao. Danju
          raspravljate, a zatim svatko javno glasa. Selo može i preskočiti glasanje. Ispada igrač s najviše glasova; kod izjednačenja glasa se ponovno
          između izjednačenih, a ako je opet izjednačeno, nitko ne ispada osim ako odluči gradonačelnik.
        </Body>
        <Body>
          Selo pobjeđuje kad su svi vukodlaci eliminirani. Vukodlaci pobjeđuju kad ih je jednako ili više nego ostalih.
          Mješoviti zaljubljeni (vukodlak i seljanin) pobjeđuju ako ostanu posljednja dva živa igrača.
        </Body>
      </Card>
      {ROLE_ORDER.map((r) => (
        <Card key={r}>
          <Text style={styles.roleName}>
            {ROLES[r].emoji} {ROLES[r].name}
          </Text>
          <Body muted>{ROLES[r].description}</Body>
        </Card>
      ))}
      <Card>
        <Text style={styles.roleName}>🎖️ Gradonačelnik</Text>
        <Body muted>
          Dodatna funkcija za bilo kojeg igrača, bira se javnim glasanjem na početku igre. Glas mu vrijedi dvostruko i
          odlučuje kod ponovljenog izjednačenja. Kad umre, bira nasljednika među živima.
        </Body>
      </Card>
      <Button label="Natrag" variant="secondary" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { fontSize: 64, textAlign: 'center' },
  seat: { color: colors.muted, width: 26, fontSize: 16 },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 17,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBtn: { padding: 8 },
  icon: { color: colors.text, fontSize: 20, fontWeight: '700' },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  roleEmoji: { fontSize: 28, width: 44, textAlign: 'center' },
  roleName: { color: colors.text, fontSize: 18, fontWeight: '700' },
  countBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { color: colors.text, fontSize: 20, fontWeight: '700', width: 28, textAlign: 'center' },
});
