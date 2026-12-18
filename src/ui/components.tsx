import React, { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { role, RoleId, TEAM_NAMES } from '../engine/roles';
import type { Player } from '../engine/types';
import { AVATAR_COLORS, AVATAR_EMOJI, C, F, teamColor } from './theme';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

let uid = 0;
const useId = (p: string) => useMemo(() => `${p}${++uid}`, [p]);

// ───────── pozadina ─────────

export type Tone = 'night' | 'day' | 'blood';

/** Nebo s gradijentom, zvijezdama i siluetom sela na dnu. */
export function Backdrop({ tone = 'night', moon = true }: { tone?: Tone; moon?: boolean }) {
  const id = useId('sky');
  const stars = useRef(Array.from({ length: 46 }, () => ({ x: Math.random() * 400, y: Math.random() * 520, r: Math.random() * 1.3 + 0.3, o: Math.random() * 0.6 + 0.2 }))).current;
  const sky = tone === 'day'
    ? ['#27457E', '#5D6FA8', '#E9A979']
    : tone === 'blood' ? ['#12060C', '#2E0F1E', '#5A1A26'] : ['#060A1A', '#121A3D', '#2A1D4C'];
  const hill = tone === 'day' ? '#1B2650' : '#0A0D20';
  const hill2 = tone === 'day' ? '#26346A' : '#111632';
  const win = tone === 'day' ? '#F7D79A' : '#FFCF6B';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky[0]} />
            <Stop offset="0.55" stopColor={sky[1]} />
            <Stop offset="1" stopColor={sky[2]} />
          </LinearGradient>
          <RadialGradient id={`${id}g`} cx="0.82" cy="0.1" r="0.5">
            <Stop offset="0" stopColor={tone === 'day' ? '#FFE3A3' : C.moon} stopOpacity={!moon ? 0 : tone === 'day' ? 0.4 : 0.12} />
            <Stop offset="1" stopColor={C.moon} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="800" fill={`url(#${id})`} />
        <Rect x="0" y="0" width="400" height="800" fill={`url(#${id}g)`} />
        {tone !== 'day' && stars.map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
        {!moon ? null : tone === 'day' ? <Circle cx="336" cy="62" r="26" fill="#FFE7A8" opacity="0.9" /> : (
          <G>
            <Circle cx="336" cy="62" r="24" fill={tone === 'blood' ? '#E0605A' : C.moon} opacity="0.95" />
            <Circle cx="328" cy="56" r="4" fill="#000" opacity="0.08" />
            <Circle cx="344" cy="70" r="5" fill="#000" opacity="0.07" />
          </G>
        )}
        {/* brda */}
        <Path d="M0 690 Q80 640 170 668 T400 650 L400 800 L0 800 Z" fill={hill2} />
        {/* šuma */}
        <G fill={hill2}>
          {[8, 28, 300, 322, 346, 370].map((x, i) => (
            <Path key={i} d={`M${x} 690 L${x + 13} ${628 + (i % 3) * 10} L${x + 26} 690 Z`} />
          ))}
        </G>
        {/* selo */}
        <G fill={hill}>
          <Path d="M0 740 Q100 700 200 718 T400 708 L400 800 L0 800 Z" />
          <Path d="M110 718 L110 690 L128 674 L146 690 L146 718 Z" />
          <Path d="M156 716 L156 682 L178 662 L200 682 L200 716 Z" />
          <Path d="M186 668 L186 650 L193 650 L193 676 Z" />
          <Path d="M212 718 L212 694 L228 680 L244 694 L244 718 Z" />
          <Path d="M252 714 L252 660 L262 646 L272 660 L272 714 Z" />
        </G>
        <G fill={win} opacity={tone === 'day' ? 0.35 : 0.9}>
          <Rect x="122" y="696" width="6" height="7" rx="1" />
          <Rect x="170" y="690" width="7" height="8" rx="1" />
          <Rect x="182" y="690" width="7" height="8" rx="1" />
          <Rect x="225" y="700" width="6" height="7" rx="1" />
          <Rect x="259" y="672" width="6" height="9" rx="3" />
        </G>
      </Svg>
    </View>
  );
}

// ───────── osnovni elementi ─────────

function FadeIn({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function Screen({ children, scroll = true, footer, tone = 'night', moon = false }: { children: ReactNode; scroll?: boolean; footer?: ReactNode; tone?: Tone; moon?: boolean }) {
  const fid = useId('ft');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop tone={tone} moon={moon} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {scroll ? (
          <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <FadeIn style={{ gap: 14 }}>{children}</FadeIn>
          </ScrollView>
        ) : (
          <FadeIn style={{ ...s.scroll, flex: 1 }}>{children}</FadeIn>
        )}
        {footer ? (
          <View style={s.footer}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: -28 }]}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={fid} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#05070F" stopOpacity="0" />
                    <Stop offset="0.3" stopColor="#05070F" stopOpacity="0.75" />
                    <Stop offset="1" stopColor="#05070F" stopOpacity="0.92" />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${fid})`} />
              </Svg>
            </View>
            {footer}
          </View>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[s.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[s.h2, style]}>{children}</Text>;
}
export function P({ children, style, dim }: { children: ReactNode; style?: TextStyle; dim?: boolean }) {
  return <Text style={[s.p, dim && { color: C.dim }, style]}>{children}</Text>;
}
export function Kicker({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[s.kicker, style]}>{children}</Text>;
}

/** Ukrasni naslov odjeljka: ── tekst ── */
export function Divider({ label, color = C.moon }: { label: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: color, opacity: 0.35 }} />
      <Text style={{ color, fontFamily: F.display, fontSize: 16, letterSpacing: 1.5 }}>{label}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: color, opacity: 0.35 }} />
    </View>
  );
}

export function Card({ children, style, accent, glow }: { children: ReactNode; style?: ViewStyle; accent?: string; glow?: boolean }) {
  return (
    <View style={[s.card, accent ? { borderColor: accent + '99' } : null, glow && accent ? { shadowColor: accent, shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } } : null, style]}>
      {children}
    </View>
  );
}

type BtnKind = 'primary' | 'ghost' | 'danger' | 'wolf';
// Boje i prozirnost odvojeno: react-native-svg na mobitelu ne razumije rgba() u gradijentu.
const GRAD: Record<BtnKind, [string, number, string, number]> = {
  primary: ['#FFE9A8', 1, '#E3A948', 1],
  danger: ['#FF8A7A', 1, '#C9403A', 1],
  wolf: ['#FF8A7A', 1, '#C9403A', 1],
  ghost: ['#2A3266', 0.85, '#1A2048', 0.85],
};

export function Btn({ title, onPress, kind = 'primary', disabled, style, small }: {
  title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; style?: ViewStyle; small?: boolean;
}) {
  const id = useId('btn');
  const [a, ao, b, bo] = disabled ? ['#3A4066', 1, '#2C3152', 1] as const : GRAD[kind];
  const color = disabled ? '#8A90B4' : kind === 'ghost' ? C.text : kind === 'primary' ? '#2A1C05' : '#fff';
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [
        s.btn, small && s.btnSmall,
        kind === 'ghost' && { borderWidth: 1, borderColor: '#4A5490' },
        kind === 'primary' && !disabled && s.btnGlow,
        disabled && { borderWidth: 1, borderColor: '#3F4670' }, pressed && { transform: [{ scale: 0.97 }] }, style,
      ]}
    >
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={a} stopOpacity={ao} />
              <Stop offset="1" stopColor={b} stopOpacity={bo} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      <Text style={[s.btnText, small && { fontSize: 14 }, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, color = C.moon }: { label: string; active?: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable
      onPress={() => { tap(); onPress(); }}
      style={[s.chip, active && { backgroundColor: color + '2E', borderColor: color }]}
    >
      <Text style={{ color: active ? color : C.text, fontFamily: F.bold, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
}

export function Bullet({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginVertical: 2 }}>
      <Text style={{ color: color ?? C.moon, fontFamily: F.black }}>◆</Text>
      <Text style={[s.p, { flex: 1, marginVertical: 0, fontSize: 15 }]}>{children}</Text>
    </View>
  );
}

// ───────── likovi ─────────

export function Avatar({ player, size = 44, dead, ring }: { player: Player; size?: number; dead?: boolean; ring?: string }) {
  const id = useId('av');
  const isDead = dead ?? !player.alive;
  const [a, b] = AVATAR_COLORS[player.avatar % AVATAR_COLORS.length];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: isDead ? 0.55 : 1 }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id} cx="0.35" cy="0.3" r="0.8">
            <Stop offset="0" stopColor={isDead ? '#4A4E63' : a} />
            <Stop offset="1" stopColor={isDead ? '#22242F' : b} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 1.5} fill={`url(#${id})`} stroke={ring ?? '#FFFFFF'} strokeOpacity={ring ? 1 : 0.18} strokeWidth={ring ? 3 : 1.5} />
      </Svg>
      <Text style={{ fontSize: size * 0.5 }}>{isDead ? '🪦' : AVATAR_EMOJI[player.avatar % AVATAR_EMOJI.length]}</Text>
    </View>
  );
}

/** Medaljon uloge: emoji u krugu boje tima. */
export function RoleIcon({ id, size = 64, sect }: { id: RoleId; size?: number; sect?: boolean }) {
  const gid = useId('ri');
  const r = role(id);
  const col = sect ? C.sect : teamColor(r.team);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', shadowColor: col, shadowOpacity: 0.6, shadowRadius: size / 5, shadowOffset: { width: 0, height: 0 } }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={gid} cx="0.5" cy="0.4" r="0.6">
            <Stop offset="0" stopColor={col} stopOpacity="0.45" />
            <Stop offset="1" stopColor="#0B0F24" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 2} fill={`url(#${gid})`} stroke={col} strokeWidth={Math.max(2, size / 28)} />
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - size / 9} fill="none" stroke={col} strokeOpacity="0.35" strokeWidth={1} strokeDasharray="3 4" />
      </Svg>
      <Text style={{ fontSize: size * 0.46 }}>{r.emoji}</Text>
    </View>
  );
}

export function TeamTag({ id, sect, center }: { id: RoleId; sect?: boolean; center?: boolean }) {
  const r = role(id);
  const col = sect ? C.sect : teamColor(r.team);
  return (
    <View style={{ alignSelf: center ? 'center' : 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, backgroundColor: col + '26', borderWidth: 1, borderColor: col + 'AA' }}>
      <Text style={{ color: col, fontFamily: F.black, fontSize: 12, letterSpacing: 0.6 }}>{(sect ? 'Sekta' : TEAM_NAMES[r.team]).toUpperCase()}</Text>
    </View>
  );
}

/** Mreža igrača za odabir mete. */
export function PlayerPicker({ players, selected, onChange, max, filter, note }: {
  players: Player[]; selected: number[]; onChange: (ids: number[]) => void; max: number;
  filter?: (p: Player) => boolean; note?: (p: Player) => string | undefined;
}) {
  return (
    <View style={s.grid}>
      {players.map((p) => {
        const ok = filter ? filter(p) : p.alive;
        const on = selected.includes(p.id);
        return (
          <Pressable
            key={p.id}
            disabled={!ok}
            onPress={() => {
              tap();
              if (on) onChange(selected.filter((x) => x !== p.id));
              else if (max === 1) onChange([p.id]);
              else if (selected.length < max) onChange([...selected, p.id]);
            }}
            style={({ pressed }) => [s.pick, on && s.pickOn, !ok && { opacity: 0.28 }, pressed && { transform: [{ scale: 0.95 }] }]}
          >
            <Avatar player={p} size={48} ring={on ? C.moon : undefined} />
            <Text style={[s.pickName, on && { color: C.moon }]} numberOfLines={1}>{p.name}</Text>
            {note?.(p) ? <Text style={s.pickNote} numberOfLines={1}>{note(p)}</Text> : null}
            {on ? (
              <View style={s.check}><Text style={{ color: '#2A1C05', fontFamily: F.black, fontSize: 12 }}>✓</Text></View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function Pulse({ children, color }: { children: ReactNode; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: color, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.2] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.08] }) }] }} />
      {children}
    </View>
  );
}

/** Ekran za predaju mobitela: sakriva tajne podatke dok pravi igrač ne preuzme. */
export function PassCover({ player, title, onReady, tone }: { player: Player; title?: string; onReady: () => void; tone?: Tone }) {
  return (
    <Screen scroll={false} tone={tone} moon>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <Kicker>{title ?? 'Dodaj mobitel igraču'}</Kicker>
        <Pulse color={tone === 'day' ? '#FFE3A3' : C.moon}>
          <Avatar player={player} size={124} dead={false} ring={C.moon} />
        </Pulse>
        <Text style={{ color: C.dim, fontFamily: F.semi, fontSize: 15, marginTop: 8 }}>Mobitel preuzima</Text>
        <H1 style={{ textAlign: 'center', fontSize: 38 }}>{player.name}</H1>
        <P dim style={{ textAlign: 'center' }}>Ostali neka skrenu pogled. 🤫</P>
      </View>
      <Btn title={`Ja sam ${player.name}`} onPress={onReady} />
    </Screen>
  );
}

/** Karta uloge koja se okreće dodirom. */
export function RoleCard({ player, onRevealed, children }: { player: Player; onRevealed?: () => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const v = useRef(new Animated.Value(1)).current;
  const r = role(player.role);
  const col = teamColor(r.team);
  const flip = () => {
    if (open) return;
    tap();
    Animated.timing(v, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(() => {
      setOpen(true);
      onRevealed?.();
      Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.6)), useNativeDriver: Platform.OS !== 'web' }).start();
    });
  };
  return (
    <Animated.View style={{ transform: [{ scaleX: v }] }}>
      <Pressable onPress={flip}>
        {open ? (
          <View style={[s.roleCard, { borderColor: col, shadowColor: col }]}>
            <RoleIcon id={player.role} size={120} />
            <Kicker style={{ marginTop: 6 }}>{player.name}, ti si</Kicker>
            <Text style={{ color: col, fontFamily: F.displayBlack, fontSize: 32, textAlign: 'center' }}>{r.name}</Text>
            <TeamTag id={player.role} center />
            <P style={{ textAlign: 'center', marginTop: 6 }}>{r.description}</P>
            {children}
          </View>
        ) : (
          <View style={[s.roleCard, s.roleBack]}>
            <Svg width={150} height={150} viewBox="0 0 150 150">
              <Circle cx="75" cy="75" r="70" fill="none" stroke={C.moon} strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 6" />
              <Circle cx="75" cy="75" r="46" fill={C.moon} />
              <Circle cx="92" cy="62" r="40" fill="#141A3A" />
              <Path d="M38 120 L58 96 L70 108 L86 86 L112 120 Z" fill="#141A3A" stroke={C.moon} strokeOpacity="0.4" />
            </Svg>
            <Text style={{ color: C.moon, fontFamily: F.display, fontSize: 22, letterSpacing: 2 }}>TVOJA ULOGA</Text>
            <P dim>Dodirni kartu da je okreneš</P>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

// ───────── grafika ─────────

/** Logo igre: mjesec, vuk koji zavija i šuma. */
export function Logo({ size = 220 }: { size?: number }) {
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(glow, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [glow]);
  const scale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] });
  return (
    <Animated.View style={{ width: size, height: size * 0.8, transform: [{ scale }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 200 160">
        <Defs>
          <RadialGradient id="lmoon" cx="50%" cy="45%" r="50%">
            <Stop offset="0" stopColor="#FFF6D6" />
            <Stop offset="0.7" stopColor={C.moon} />
            <Stop offset="1" stopColor={C.moonDeep} />
          </RadialGradient>
          <RadialGradient id="lhalo" cx="50%" cy="45%" r="50%">
            <Stop offset="0" stopColor={C.moon} stopOpacity="0.4" />
            <Stop offset="1" stopColor={C.moon} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="100" cy="64" r="66" fill="url(#lhalo)" />
        <Circle cx="100" cy="64" r="46" fill="url(#lmoon)" />
        <Circle cx="82" cy="50" r="7" fill={C.moonDeep} opacity="0.35" />
        <Circle cx="114" cy="78" r="10" fill={C.moonDeep} opacity="0.3" />
        <Circle cx="118" cy="46" r="4" fill={C.moonDeep} opacity="0.35" />
        <G fill="#070B1C">
          <Path d="M76 130 C66 127 63 116 70 108 C72 116 78 120 84 119 C80 106 84 94 92 86 C95 82 97 76 98 70 L96 54 L102 61 L106 58 L118 47 L121 50 L114 58 L110 64 C110 70 112 76 116 84 C120 94 118 108 116 122 L120 130 Z" />
          <Path d="M58 138 Q100 116 142 138 Z" />
        </G>

      </Svg>
    </Animated.View>
  );
}

/** Animirani mjesec/sunce za prijelaze. */
export function SkyBadge({ kind, size = 96 }: { kind: 'night' | 'day'; size?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.back(1.5)), useNativeDriver: Platform.OS !== 'web' }).start();
    if (kind === 'day') Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' })).start();
  }, [v, spin, kind]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ alignSelf: 'center', opacity: v, transform: [{ translateY }, { rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 90 90">
        {kind === 'night' ? (
          <>
            <Circle cx="45" cy="45" r="32" fill={C.moon} opacity="0.15" />
            <Circle cx="45" cy="45" r="26" fill={C.moon} />
            <Circle cx="56" cy="38" r="22" fill="#121A3D" />
          </>
        ) : (
          <>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              return <Path key={i} d={`M${45 + Math.cos(a) * 29} ${45 + Math.sin(a) * 29} L${45 + Math.cos(a) * 40} ${45 + Math.sin(a) * 40}`} stroke="#FFD36B" strokeWidth={4} strokeLinecap="round" />;
            })}
            <Circle cx="45" cy="45" r="22" fill="#FFD36B" />
            <Circle cx="45" cy="45" r="16" fill="#FFE59E" />
          </>
        )}
      </Svg>
    </Animated.View>
  );
}

/** Kružni sat za raspravu. */
export function TimerRing({ left, total }: { left: number; total: number }) {
  const R = 78;
  const L = 2 * Math.PI * R;
  const frac = total ? left / total : 0;
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const col = left === 0 ? C.danger : left < 30 ? '#FFB061' : C.moon;
  return (
    <View style={{ alignSelf: 'center', width: 190, height: 190, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={190} height={190} style={StyleSheet.absoluteFill}>
        <Circle cx="95" cy="95" r={R} stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="10" fill="#0A0E22" fillOpacity="0.5" />
        <Circle cx="95" cy="95" r={R} stroke={col} strokeWidth="10" fill="none" strokeLinecap="round"
          strokeDasharray={`${L * frac} ${L}`} transform="rotate(-90 95 95)" />
      </Svg>
      <Text style={{ color: col, fontFamily: F.black, fontSize: 46, fontVariant: ['tabular-nums'] }}>{mm}</Text>
      <Text style={{ color: C.dim, fontFamily: F.semi, fontSize: 13 }}>{left === 0 ? 'vrijeme je isteklo' : 'rasprava'}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40, gap: 14 },
  footer: { paddingHorizontal: 20, paddingBottom: 10, paddingTop: 8, gap: 10 },
  h1: { color: C.text, fontSize: 28, fontFamily: F.displayBlack, letterSpacing: 0.5 },
  h2: { color: C.text, fontSize: 20, fontFamily: F.display, marginTop: 4, letterSpacing: 0.3 },
  p: { color: C.text, fontSize: 16, lineHeight: 23, marginVertical: 2, fontFamily: F.body },
  kicker: { color: C.moon, fontFamily: F.black, fontSize: 12, letterSpacing: 2.2, textTransform: 'uppercase' },
  card: {
    backgroundColor: C.glass, borderRadius: 22, padding: 16, borderWidth: 1, borderColor: C.glassLine, gap: 6,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4,
  },
  btn: { borderRadius: 18, paddingVertical: 17, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  btnGlow: { shadowColor: C.moonDeep, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14 },
  btnText: { fontSize: 17, fontFamily: F.black, letterSpacing: 0.3 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 99, borderWidth: 1, borderColor: C.glassLine, backgroundColor: 'rgba(255,255,255,0.05)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pick: { width: '31%', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4, borderRadius: 18, backgroundColor: C.glass, borderWidth: 1.5, borderColor: C.glassLine, gap: 5 },
  pickOn: { borderColor: C.moon, backgroundColor: 'rgba(246,217,142,0.13)' },
  pickName: { color: C.text, fontSize: 14, fontFamily: F.bold },
  pickNote: { color: C.dim, fontSize: 11, fontFamily: F.semi },
  check: { position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: C.moon, alignItems: 'center', justifyContent: 'center' },
  roleCard: {
    alignItems: 'center', gap: 8, padding: 22, borderRadius: 26, borderWidth: 2, backgroundColor: 'rgba(14,18,42,0.92)',
    shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 0 }, elevation: 8,
  },
  roleBack: { borderColor: C.moon + '88', shadowColor: C.moon, minHeight: 330, justifyContent: 'center' },
});
