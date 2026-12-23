import React, { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { role, RoleId, TEAM_NAMES } from '../engine/roles';
import type { Player } from '../engine/types';
import { AVATAR_COLORS, AVATAR_EMOJI, C, F, teamColor } from './theme';
import { play } from './sound';

export const tap = () => { play('tap'); if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

let uid = 0;
const useId = (p: string) => useMemo(() => `${p}${++uid}`, [p]);

// ───────── pozadina ─────────

export type Tone = 'night' | 'day' | 'blood';

/** Nebo s gradijentom, zvijezdama i siluetom sela na dnu. */
export function Backdrop({ tone = 'night', moon = true }: { tone?: Tone; moon?: boolean }) {
  const id = useId('sky');
  const stars = useRef(Array.from({ length: 70 }, () => ({ x: Math.random() * 400, y: Math.random() * 560, r: Math.random() * 1.4 + 0.25, o: Math.random() * 0.7 + 0.15 }))).current;
  const day = tone === 'day';
  const blood = tone === 'blood';
  const sky = day ? ['#1C2A63', '#6C4F8F', '#F09A6B'] : blood ? ['#0A0308', '#2A0A18', '#6B1626'] : ['#03051A', '#0D1145', '#2C1458'];
  const orb = day ? '#FFE3A1' : blood ? '#FF6B5E' : '#FCE7B0';
  const far = day ? '#3B3F7A' : blood ? '#2A0B16' : '#15194A';
  const mid = day ? '#272B5E' : blood ? '#1C0710' : '#0D1035';
  const near = day ? '#161A40' : blood ? '#0E0308' : '#05071C';
  const win = day ? '#FFD995' : '#FFC864';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky[0]} />
            <Stop offset="0.55" stopColor={sky[1]} />
            <Stop offset="1" stopColor={sky[2]} />
          </LinearGradient>
          <RadialGradient id={`${id}h`} cx="0.74" cy="0.13" r="0.55">
            <Stop offset="0" stopColor={orb} stopOpacity={moon ? (day ? 0.55 : 0.3) : 0.08} />
            <Stop offset="0.45" stopColor={orb} stopOpacity={moon ? 0.08 : 0} />
            <Stop offset="1" stopColor={orb} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#38E8C6" stopOpacity="0" />
            <Stop offset="0.35" stopColor="#38E8C6" stopOpacity={blood ? 0 : day ? 0.05 : 0.16} />
            <Stop offset="0.7" stopColor="#8D6BFF" stopOpacity={blood ? 0 : day ? 0.05 : 0.18} />
            <Stop offset="1" stopColor="#8D6BFF" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={far} />
            <Stop offset="1" stopColor={mid} />
          </LinearGradient>
          <RadialGradient id={`${id}v`} cx="0.5" cy="0.45" r="0.75">
            <Stop offset="0.6" stopColor="#000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.55" />
          </RadialGradient>
          <RadialGradient id={`${id}w`} cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={win} stopOpacity="0.7" />
            <Stop offset="1" stopColor={win} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="800" fill={`url(#${id})`} />
        <Rect x="0" y="0" width="400" height="800" fill={`url(#${id}h)`} />
        {!day && stars.map((st, i) => <Circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#fff" opacity={st.o} />)}
        {/* polarna svjetlost */}
        <Path d="M-20 250 C80 170 160 290 260 200 S400 150 430 190 L430 260 C330 230 280 330 170 300 S30 300 -20 330 Z" fill={`url(#${id}a)`} />
        <Path d="M-20 330 C90 260 190 360 300 280 S420 250 430 280 L430 320 C320 320 260 390 160 360 S20 380 -20 400 Z" fill={`url(#${id}a)`} opacity="0.6" />
        {/* mjesec / sunce */}
        {moon ? (
          <G>
            <Circle cx="296" cy="104" r="78" fill={orb} opacity={day ? 0.1 : 0.05} />
            <Circle cx="296" cy="104" r="56" fill={orb} opacity={day ? 0.14 : 0.07} />
            <Circle cx="296" cy="104" r="40" fill={orb} />
            {!day ? (
              <G opacity={blood ? 0.25 : 0.18}>
                <Circle cx="282" cy="92" r="8" fill="#8A6A3A" />
                <Circle cx="309" cy="118" r="11" fill="#8A6A3A" />
                <Circle cx="312" cy="88" r="5" fill="#8A6A3A" />
                <Circle cx="284" cy="122" r="4" fill="#8A6A3A" />
              </G>
            ) : null}
          </G>
        ) : null}
        {/* daleke planine */}
        <Path d="M-10 610 L50 548 L92 580 L150 512 L214 586 L262 540 L318 590 L366 530 L410 575 L410 800 L-10 800 Z" fill={`url(#${id}f)`} />
        {/* šuma */}
        <G fill={mid}>
          <Path d="M-10 660 Q120 610 230 640 T410 625 L410 800 L-10 800 Z" />
          {[0, 18, 34, 52, 290, 308, 326, 344, 362, 380].map((x, i) => (
            <Path key={i} d={`M${x} 652 L${x + 10} ${600 + (i % 3) * 12} L${x + 20} 652 Z`} />
          ))}
        </G>
        {/* selo */}
        <G fill={near}>
          <Path d="M-10 720 Q100 680 210 700 T410 690 L410 800 L-10 800 Z" />
          <Path d="M96 704 L96 676 L116 658 L136 676 L136 704 Z" />
          <Path d="M146 702 L146 662 L172 638 L198 662 L198 702 Z" />
          <Path d="M184 646 L184 626 L192 626 L192 654 Z" />
          <Path d="M210 704 L210 680 L228 664 L246 680 L246 704 Z" />
          <Path d="M256 700 L256 640 L268 622 L280 640 L280 700 Z" />
        </G>
        <G>
          {[[112, 684], [164, 676], [180, 676], [228, 688], [268, 654]].map(([x, y], i) => (
            <G key={i}>
              <Circle cx={x + 3} cy={y + 4} r="12" fill={`url(#${id}w)`} opacity={day ? 0.3 : 0.9} />
              <Rect x={x} y={y} width="6" height="8" rx="1" fill={win} opacity={day ? 0.5 : 1} />
            </G>
          ))}
        </G>
        <Rect x="0" y="0" width="400" height="800" fill={`url(#${id}v)`} />
      </Svg>
      {!day ? <Twinkles /> : null}
      <Fog tone={tone} />
    </View>
  );
}

/** Magla koja polako plovi iznad sela. */
function Fog({ tone }: { tone: Tone }) {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const la = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 16000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(a, { toValue: 0, duration: 16000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    const lb = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 22000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(b, { toValue: 0, duration: 22000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    la.start(); lb.start();
    return () => { la.stop(); lb.stop(); };
  }, [a, b]);
  const col = tone === 'day' ? '#FFE6D0' : tone === 'blood' ? '#FF9A8A' : '#B8C4FF';
  const band = (v: Animated.Value, top: string, op: number, dx: number) => (
    <Animated.View style={{ position: 'absolute', left: '-30%', width: '160%', top, height: 120, opacity: op,
      transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-dx, dx] }) }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 600 120" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="fogg" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0" stopColor={col} stopOpacity="0.5" />
            <Stop offset="1" stopColor={col} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="90" cy="60" r="70" fill="url(#fogg)" />
        <Circle cx="250" cy="70" r="90" fill="url(#fogg)" />
        <Circle cx="420" cy="55" r="75" fill="url(#fogg)" />
        <Circle cx="540" cy="70" r="80" fill="url(#fogg)" />
      </Svg>
    </Animated.View>
  );
  return (
    <>
      {band(a, '72%', 0.22, 40)}
      {band(b, '80%', 0.16, 60)}
    </>
  );
}

/** Nekoliko zvijezda koje polako trepere, i povremeno zvijezda padalica. */
function Twinkles() {
  const stars = useRef(Array.from({ length: 12 }, (_, i) => ({ x: Math.random() * 96 + 2, y: Math.random() * 55 + 2, d: 1600 + Math.random() * 2400, delay: i * 350, v: new Animated.Value(0) }))).current;
  const shoot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const loops = stars.map((st) => Animated.loop(Animated.sequence([
      Animated.delay(st.delay),
      Animated.timing(st.v, { toValue: 1, duration: st.d, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(st.v, { toValue: 0, duration: st.d, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ])));
    const sh = Animated.loop(Animated.sequence([
      Animated.delay(5200),
      Animated.timing(shoot, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: native }),
      Animated.timing(shoot, { toValue: 0, duration: 0, useNativeDriver: native }),
      Animated.delay(6400),
    ]));
    loops.forEach((l) => l.start());
    sh.start();
    return () => { loops.forEach((l) => l.stop()); sh.stop(); };
  }, [stars, shoot]);
  return (
    <>
      {stars.map((st, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: `${st.x}%`, top: `${st.y}%`, width: 3, height: 3, borderRadius: 2, backgroundColor: '#FFF6DA',
          shadowColor: '#FFF6DA', shadowOpacity: 1, shadowRadius: 4,
          opacity: st.v.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }),
          transform: [{ scale: st.v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.5] }) }],
        }} />
      ))}
      <Animated.View style={{
        position: 'absolute', left: '15%', top: '9%', width: 90, height: 2, borderRadius: 1, backgroundColor: '#FFF6DA',
        opacity: shoot.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 0.9, 0.6, 0] }),
        transform: [
          { translateX: shoot.interpolate({ inputRange: [0, 1], outputRange: [0, 170] }) },
          { translateY: shoot.interpolate({ inputRange: [0, 1], outputRange: [0, 70] }) },
          { rotate: '22deg' },
        ],
      }} />
    </>
  );
}

// ───────── osnovni elementi ─────────

/** U igri su slova i razmaci manji, da se što manje skrola. */
export const Compact = createContext(false);

export function FadeIn({ children, style, delay = 0 }: { children: ReactNode; style?: ViewStyle | ViewStyle[]; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function Screen({ children, scroll = true, footer, tone = 'night', moon = false, top }: { children: ReactNode; top?: ReactNode; scroll?: boolean; footer?: ReactNode; tone?: Tone; moon?: boolean }) {
  const fid = useId('ft');
  const k = useContext(Compact);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop tone={tone} moon={moon} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        {top ? <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>{top}</View> : null}
        {scroll ? (
          <ScrollView contentContainerStyle={[s.scroll, k && s.scrollK]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <FadeIn style={{ gap: k ? 9 : 14 }}>{children}</FadeIn>
          </ScrollView>
        ) : (
          <FadeIn style={{ ...s.scroll, flex: 1 }}>{children}</FadeIn>
        )}
        {footer ? (
          <View style={[s.footer, k && { gap: 7, paddingTop: 4, paddingBottom: 6 }]}>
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
  const k = useContext(Compact);
  return <Text style={[s.h1, k && { fontSize: 23 }, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: TextStyle }) {
  const k = useContext(Compact);
  return <Text style={[s.h2, k && { fontSize: 17, marginTop: 0 }, style]}>{children}</Text>;
}
export function P({ children, style, dim }: { children: ReactNode; style?: TextStyle; dim?: boolean }) {
  const k = useContext(Compact);
  return <Text style={[s.p, k && s.pK, dim && { color: C.dim }, style]}>{children}</Text>;
}
export function Kicker({ children, style }: { children: ReactNode; style?: TextStyle }) {
  const k = useContext(Compact);
  return <Text style={[s.kicker, k && { fontSize: 11, letterSpacing: 1.6 }, style]}>{children}</Text>;
}

/** Ukrasni naslov odjeljka: ── tekst ── */
export function Divider({ label, color = C.moon }: { label: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: color, opacity: 0.4 }} />
      <Text style={{ color, fontSize: 10, opacity: 0.8 }}>◆</Text>
      <Text style={{ color, fontFamily: F.display, fontSize: 15, letterSpacing: 3 }}>{label}</Text>
      <Text style={{ color, fontSize: 10, opacity: 0.8 }}>◆</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: color, opacity: 0.4 }} />
    </View>
  );
}

/** Ukrašena kartica: tamni gradijent, zlatni rub i dijamanti u kutovima. */
export function Card({ children, style, accent, glow }: { children: ReactNode; style?: ViewStyle; accent?: string; glow?: boolean }) {
  const k = useContext(Compact);
  const id = useId('cd');
  const col = accent ?? C.gold;
  return (
    <View style={[s.card, k && { padding: 12, gap: 4, borderRadius: 18 }, { borderColor: col + '66' }, glow ? { shadowColor: col, shadowOpacity: 0.5, shadowRadius: 18 } : null, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: k ? 18 : 22, overflow: 'hidden' }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#1E2358" stopOpacity="0.92" />
              <Stop offset="1" stopColor="#0A0C26" stopOpacity="0.94" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
          <Rect x="0" y="0" width="100%" height="1.5" fill="#FFFFFF" opacity="0.12" />
        </Svg>
      </View>
      <Corner col={col} pos={{ top: -4, left: -4 }} />
      <Corner col={col} pos={{ top: -4, right: -4 }} />
      <Corner col={col} pos={{ bottom: -4, left: -4 }} />
      <Corner col={col} pos={{ bottom: -4, right: -4 }} />
      {children}
    </View>
  );
}

function Corner({ col, pos }: { col: string; pos: ViewStyle }) {
  return <View pointerEvents="none" style={[{ position: 'absolute', width: 8, height: 8, backgroundColor: col, transform: [{ rotate: '45deg' }], opacity: 0.85 }, pos]} />;
}

type BtnKind = 'primary' | 'ghost' | 'danger' | 'wolf';
// Boje i prozirnost odvojeno: react-native-svg na mobitelu ne razumije rgba() u gradijentu.
const GRAD: Record<BtnKind, [string, number, string, number]> = {
  primary: ['#FFEDB5', 1, '#D99A36', 1],
  danger: ['#F0675C', 1, '#8E1E26', 1],
  wolf: ['#F0675C', 1, '#8E1E26', 1],
  ghost: ['#1C2156', 0.9, '#0E1134', 0.9],
};

export function Btn({ title, onPress, kind = 'primary', disabled, style, small }: {
  title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; style?: ViewStyle; small?: boolean;
}) {
  const id = useId('btn');
  const k = useContext(Compact);
  const [a, ao, b, bo] = disabled ? ['#2C3160', 0.9, '#1D2147', 0.9] as const : GRAD[kind];
  const color = disabled ? '#6F76A3' : kind === 'ghost' ? C.moon : kind === 'primary' ? '#2A1904' : '#FFF4F0';
  const border = disabled ? '#3A4078' : kind === 'ghost' ? C.gold + '88' : kind === 'primary' ? '#FFF3C4' : '#FFB3A8';
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [
        s.btn, k && { paddingVertical: 14 }, small && s.btnSmall, { borderColor: border },
        kind === 'primary' && !disabled && s.btnGlow,
        (kind === 'danger' || kind === 'wolf') && !disabled && s.btnGlowRed,
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 }, style,
      ]}
    >
      <View style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={a} stopOpacity={ao} />
              <Stop offset="1" stopColor={b} stopOpacity={bo} />
            </LinearGradient>
            <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={kind === 'ghost' || disabled ? 0.06 : 0.35} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
          <Rect x="0" y="0" width="100%" height="50%" fill={`url(#${id}s)`} />
        </Svg>
      </View>
      <Text style={[s.btnText, k && { fontSize: 15 }, small && { fontSize: 14, letterSpacing: 0.6 }, { color }]} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, color = C.moon }: { label: string; active?: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [s.chip, active && { backgroundColor: color + '2E', borderColor: color, shadowColor: color, shadowOpacity: 0.5, shadowRadius: 10 }, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      <Text style={{ color: active ? color : C.text, fontFamily: F.black, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
}

export function Bullet({ children, color }: { children: ReactNode; color?: string }) {
  const k = useContext(Compact);
  return (
    <View style={{ flexDirection: 'row', gap: k ? 6 : 8, marginVertical: k ? 0 : 2 }}>
      <Text style={{ color: color ?? C.moon, fontFamily: F.black, fontSize: k ? 10 : 14, lineHeight: k ? 18 : undefined }}>◆</Text>
      <Text style={[s.p, { flex: 1, marginVertical: 0, fontSize: k ? 13 : 15 }, k && { lineHeight: 18 }]}>{children}</Text>
    </View>
  );
}

// ───────── likovi ─────────

/** Lik igrača kao medaljon: zlatni prsten, obojena sredina i životinja. */
export function Avatar({ player, size = 44, dead, ring }: { player: Player; size?: number; dead?: boolean; ring?: string }) {
  const id = useId('av');
  const isDead = dead ?? !player.alive;
  const [a, b] = AVATAR_COLORS[player.avatar % AVATAR_COLORS.length];
  const R = size / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: isDead ? 0.55 : 1 }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={id} cx="0.35" cy="0.28" r="0.85">
            <Stop offset="0" stopColor={isDead ? '#55596F' : a} />
            <Stop offset="1" stopColor={isDead ? '#1E2029' : b} />
          </RadialGradient>
          <LinearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={ring ?? '#FFF1C2'} />
            <Stop offset="0.5" stopColor={ring ?? C.gold} />
            <Stop offset="1" stopColor={ring ?? '#7A5622'} />
          </LinearGradient>
        </Defs>
        <Circle cx={R} cy={R} r={R - 1} fill={`url(#${id}r)`} opacity={ring ? 1 : isDead ? 0.4 : 0.85} />
        <Circle cx={R} cy={R} r={R - Math.max(2.5, size / 16)} fill={`url(#${id})`} />
        <Circle cx={R} cy={R * 0.72} r={R * 0.55} fill="#FFFFFF" opacity="0.06" />
      </Svg>
      <Text style={{ fontSize: size * 0.5 }}>{isDead ? '🪦' : AVATAR_EMOJI[player.avatar % AVATAR_EMOJI.length]}</Text>
    </View>
  );
}

/** Medaljon uloge: emoji u krugu boje tima. */
/** Medaljon uloge: emoji u svjetlucavom krugu boje tima. */
export function RoleIcon({ id, size = 64, sect }: { id: RoleId; size?: number; sect?: boolean }) {
  const gid = useId('ri');
  const r = role(id);
  const col = sect ? C.sect : teamColor(r.team);
  const R = size / 2;
  return (
    <View style={{ width: size, height: size, borderRadius: R, alignItems: 'center', justifyContent: 'center', shadowColor: col, shadowOpacity: 0.7, shadowRadius: size / 4, shadowOffset: { width: 0, height: 0 } }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={gid} cx="0.5" cy="0.38" r="0.62">
            <Stop offset="0" stopColor={col} stopOpacity="0.6" />
            <Stop offset="0.7" stopColor="#0B0E2A" stopOpacity="1" />
            <Stop offset="1" stopColor="#05061A" stopOpacity="1" />
          </RadialGradient>
          <LinearGradient id={`${gid}r`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF1C2" />
            <Stop offset="0.5" stopColor={col} />
            <Stop offset="1" stopColor="#3A2A12" />
          </LinearGradient>
        </Defs>
        <Circle cx={R} cy={R} r={R - 1} fill={`url(#${gid}r)`} />
        <Circle cx={R} cy={R} r={R - Math.max(2.5, size / 18)} fill={`url(#${gid})`} />
        <Circle cx={R} cy={R} r={R - size / 8} fill="none" stroke={col} strokeOpacity="0.45" strokeWidth={1} strokeDasharray="2 4" />
      </Svg>
      <Text style={{ fontSize: size * 0.48 }}>{r.emoji}</Text>
    </View>
  );
}

/** Velika uloga na sredini ekrana: medaljon s okretnim prstenom, ime i tim. */
export function RoleHero({ player, size = 104 }: { player: Player; size?: number }) {
  const r = role(player.role);
  const col = player.sect ? C.sect : teamColor(r.team);
  const spin = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: native }).start();
    return () => loop.stop();
  }, [spin, pop]);
  const ring = size + 38;
  return (
    <Animated.View style={{ alignItems: 'center', gap: 4, opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
      <View style={{ width: ring, height: ring, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: ring, height: ring, borderRadius: ring / 2, backgroundColor: col, opacity: 0.1 }} />
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
          <Svg width={ring} height={ring}>
            <Circle cx={ring / 2} cy={ring / 2} r={ring / 2 - 3} fill="none" stroke={col} strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="1 7" strokeLinecap="round" />
            <Circle cx={ring / 2} cy={ring / 2} r={ring / 2 - 10} fill="none" stroke={C.gold} strokeOpacity="0.35" strokeWidth="1" />
            {[0, 90, 180, 270].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const cx = ring / 2 + Math.cos(rad) * (ring / 2 - 10);
              const cy = ring / 2 + Math.sin(rad) * (ring / 2 - 10);
              return <Rect key={deg} x={cx - 3} y={cy - 3} width="6" height="6" fill={C.gold} transform={`rotate(45 ${cx} ${cy})`} />;
            })}
          </Svg>
        </Animated.View>
        <RoleIcon id={player.role} size={size} sect={player.sect} />
      </View>
      <Kicker style={{ color: C.dim, textAlign: 'center' }}>{player.name}</Kicker>
      <Text style={{ color: col, fontFamily: F.displayBlack, fontSize: 30, textAlign: 'center', letterSpacing: 1, textShadowColor: col, textShadowRadius: 18 }}>{r.name}</Text>
      <TeamTag id={player.role} sect={player.sect} center />
    </Animated.View>
  );
}

export function TeamTag({ id, sect, center }: { id: RoleId; sect?: boolean; center?: boolean }) {
  const r = role(id);
  const col = sect ? C.sect : teamColor(r.team);
  return (
    <View style={{ alignSelf: center ? 'center' : 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99, backgroundColor: col + '22', borderWidth: 1, borderColor: col + 'AA' }}>
      <View style={{ width: 5, height: 5, backgroundColor: col, transform: [{ rotate: '45deg' }] }} />
      <Text style={{ color: col, fontFamily: F.black, fontSize: 11, letterSpacing: 1.6 }}>{(sect ? 'Sekta' : TEAM_NAMES[r.team]).toUpperCase()}</Text>
      <View style={{ width: 5, height: 5, backgroundColor: col, transform: [{ rotate: '45deg' }] }} />
    </View>
  );
}

/** Mreža igrača za odabir mete. */
/** Mreža igrača za odabir: lik, ime, tajna oznaka (🐺 za čopor...) i broj glasova. */
export function PlayerPicker({ players, selected, onChange, max, filter, note, badge, mark, accent = C.moon }: {
  players: Player[]; selected: number[]; onChange: (ids: number[]) => void; max: number;
  filter?: (p: Player) => boolean; note?: (p: Player) => string | undefined;
  badge?: (p: Player) => number | undefined;
  mark?: (p: Player) => string | undefined;
  accent?: string;
}) {
  const many = players.length > 6; // više od 6 igrača: četiri u redu, inače tri
  return (
    <View style={s.grid}>
      {players.map((p) => {
        const ok = filter ? filter(p) : p.alive;
        const on = selected.includes(p.id);
        return (
          <PickTile key={p.id} p={p} ok={ok} on={on} many={many} accent={accent} note={note?.(p)} badge={badge?.(p)} mark={mark?.(p)}
            onPress={() => {
              tap();
              if (on) onChange(selected.filter((x) => x !== p.id));
              else {
                play('select');
                if (max === 1) onChange([p.id]);
                else if (selected.length < max) onChange([...selected, p.id]);
              }
            }} />
        );
      })}
    </View>
  );
}

function PickTile({ p, ok, on, many, accent, note, badge, mark, onPress }: {
  p: Player; ok: boolean; on: boolean; many: boolean; accent: string; note?: string; badge?: number; mark?: string; onPress: () => void;
}) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: on ? 1 : 0, friction: 5, tension: 160, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [on, v]);
  const size = many ? 46 : 58;
  return (
    <Pressable disabled={!ok} onPress={onPress} style={[s.pickWrap, many && { width: '23.2%' }, !ok && { opacity: mark ? 0.85 : 0.28 }]}>
      {({ pressed }) => (
        <Animated.View style={[s.pick, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [pressed ? 0.93 : 1, 1.08] }) }] }]}>
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ position: 'absolute', width: size + 22, height: size + 22, borderRadius: (size + 22) / 2, backgroundColor: accent, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 0.28] }) }} />
            <Avatar player={p} size={size} ring={on ? accent : undefined} />
            {mark ? <View style={s.mark}><Text style={{ fontSize: many ? 11 : 13 }}>{mark}</Text></View> : null}
            {badge ? <View style={s.badge}><Text style={{ color: '#fff', fontFamily: F.black, fontSize: 12 }}>{badge}</Text></View> : null}
            {on ? <View style={[s.check, { backgroundColor: accent }]}><Text style={{ color: '#1A1206', fontFamily: F.black, fontSize: 12 }}>✓</Text></View> : null}
          </View>
          <View style={[s.plate, on && { borderColor: accent, backgroundColor: accent + '2A' }]}>
            <Text style={[s.pickName, many && { fontSize: 11 }, on && { color: accent }]} numberOfLines={1}>{p.name}</Text>
          </View>
          {note ? <Text style={s.pickNote} numberOfLines={1}>{note}</Text> : null}
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Skočni prozor s opisom uloge. */
export function RoleInfo({ id, onClose }: { id: RoleId | null; onClose: () => void }) {
  const r = id ? role(id) : null;
  const col = r ? teamColor(r.team) : C.moon;
  return (
    <Modal visible={!!r} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.modalBg} onPress={onClose}>
        {r ? (
          <Pressable onPress={() => {}} style={[s.roleCard, { borderColor: col, shadowColor: col, width: '100%', maxWidth: 380 }]}>
            <RoleIcon id={r.id} size={84} />
            <Text style={{ color: col, fontFamily: F.displayBlack, fontSize: 25, textAlign: 'center', marginTop: 6 }}>{r.name}</Text>
            <TeamTag id={r.id} center />
            <P style={{ textAlign: 'center', marginTop: 4 }}>{r.description}</P>
            <Btn small kind="ghost" title="Zatvori" onPress={onClose} style={{ marginTop: 8, alignSelf: 'stretch' }} />
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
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

/**
 * Predaja mobitela: zatvorena kartica s imenom igrača na redu i gumb ispod nje.
 * Ostali vide samo ime, a igrač gumbom otvara svoj potez.
 */
export function PassCover({ player, title, onReady, tone, action }: { player: Player; title?: string; onReady: () => void; tone?: Tone; action: string }) {
  return (
    <Screen tone={tone} moon footer={<Btn title={action} onPress={onReady} />}>
      {title ? <Kicker style={{ textAlign: 'center' }}>{title}</Kicker> : null}
      <RoleCard player={player} open={false} onFlip={onReady} />
    </Screen>
  );
}

/** Karta uloge: straga ime igrača na redu, sprijeda uloga. Okreće se kad `open` postane true. */
export function RoleCard({ player, open, onFlip, children }: { player: Player; open: boolean; onFlip?: () => void; children?: ReactNode }) {
  const [face, setFace] = useState(open);
  const v = useRef(new Animated.Value(1)).current;
  const r = role(player.role);
  const col = teamColor(r.team);
  useEffect(() => {
    if (open === face) return;
    if (open) play('flip');
    Animated.timing(v, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web' }).start(() => {
      setFace(open);
      Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.6)), useNativeDriver: Platform.OS !== 'web' }).start();
    });
  }, [open, face, v]);
  return (
    <Animated.View style={{ transform: [{ scaleX: v }] }}>
      <Pressable onPress={() => { if (!face && onFlip) { onFlip(); } }}>
        {face ? (
          <View style={[s.roleCard, { borderColor: col, shadowColor: col }]}>
            <Corner col={col} pos={{ top: -5, left: -5 }} />
            <Corner col={col} pos={{ top: -5, right: -5 }} />
            <Corner col={col} pos={{ bottom: -5, left: -5 }} />
            <Corner col={col} pos={{ bottom: -5, right: -5 }} />
            <RoleIcon id={player.role} size={96} />
            <Kicker style={{ marginTop: 8 }}>{player.name}, ti si</Kicker>
            <Text style={{ color: col, fontFamily: F.displayBlack, fontSize: 28, textAlign: 'center', letterSpacing: 1, textShadowColor: col, textShadowRadius: 16 }}>{r.name}</Text>
            <TeamTag id={player.role} center />
            <P style={{ textAlign: 'center', marginTop: 3 }}>{r.description}</P>
            {children}
          </View>
        ) : (
          <View style={[s.roleCard, s.roleBack]}>
            <Corner col={C.gold} pos={{ top: -5, left: -5 }} />
            <Corner col={C.gold} pos={{ top: -5, right: -5 }} />
            <Corner col={C.gold} pos={{ bottom: -5, left: -5 }} />
            <Corner col={C.gold} pos={{ bottom: -5, right: -5 }} />
            <Pulse color={C.moon}>
              <Svg width={150} height={150} viewBox="0 0 150 150" style={StyleSheet.absoluteFill}>
                <Circle cx="75" cy="75" r="70" fill="none" stroke={C.moon} strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4 6" />
              </Svg>
              <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
                <Avatar player={player} size={104} dead={false} ring={C.moon} />
              </View>
            </Pulse>
            <Kicker style={{ marginTop: 4 }}>Na redu je</Kicker>
            <Text style={{ color: C.moon, fontFamily: F.displayBlack, fontSize: 36, textAlign: 'center', letterSpacing: 1.5, textShadowColor: C.moonDeep, textShadowRadius: 20 }}>{player.name}</Text>
            <P dim style={{ textAlign: 'center' }}>Ostali neka ne gledaju 🤫</P>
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
  const size = 118;
  const R = 78;
  const L = 2 * Math.PI * R;
  const frac = total ? left / total : 0;
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const col = left === 0 ? C.danger : left < 30 ? '#FFB061' : C.moon;
  return (
    <View style={{ alignSelf: 'center', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 190 190" style={StyleSheet.absoluteFill}>
        <Circle cx="95" cy="95" r={R} stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="10" fill="#0A0E22" fillOpacity="0.5" />
        <Circle cx="95" cy="95" r={R} stroke={col} strokeWidth="10" fill="none" strokeLinecap="round"
          strokeDasharray={`${L * frac} ${L}`} transform="rotate(-90 95 95)" />
      </Svg>
      <Text style={{ color: col, fontFamily: F.black, fontSize: 29, fontVariant: ['tabular-nums'] }}>{mm}</Text>
      <Text style={{ color: C.dim, fontFamily: F.semi, fontSize: 11 }}>{left === 0 ? 'isteklo' : 'rasprava'}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40, gap: 14 },
  // Sadržaj je na sredini ekrana; kad ne stane, normalno se skrola.
  scrollK: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 16 },
  footer: { paddingHorizontal: 20, paddingBottom: 10, paddingTop: 8, gap: 10 },
  h1: { color: C.moon, fontSize: 30, fontFamily: F.displayBlack, letterSpacing: 1, textShadowColor: 'rgba(246,217,142,0.55)', textShadowRadius: 18 },
  h2: { color: C.text, fontSize: 20, fontFamily: F.display, marginTop: 4, letterSpacing: 1 },
  p: { color: C.text, fontSize: 16, lineHeight: 23, marginVertical: 2, fontFamily: F.body },
  pK: { fontSize: 14, lineHeight: 19, marginVertical: 0 },
  kicker: { color: C.moon, fontFamily: F.black, fontSize: 12, letterSpacing: 2.2, textTransform: 'uppercase' },
  card: {
    borderRadius: 22, padding: 16, borderWidth: 1, gap: 6,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  btn: { borderRadius: 99, borderWidth: 1, paddingVertical: 17, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  btnGlow: { shadowColor: C.moonDeep, shadowOpacity: 0.75, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  btnGlowRed: { shadowColor: '#E0473E', shadowOpacity: 0.7, shadowRadius: 20, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 16 },
  btnText: { fontSize: 16, fontFamily: F.display, letterSpacing: 1.4 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(232,193,112,0.3)', backgroundColor: 'rgba(10,12,38,0.6)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  pickWrap: { width: '31.5%' },
  pick: { alignItems: 'center', paddingVertical: 6, gap: 6 },
  plate: { maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, backgroundColor: 'rgba(8,10,32,0.75)', borderWidth: 1, borderColor: 'rgba(232,193,112,0.28)' },
  pickName: { color: C.text, fontSize: 13, fontFamily: F.black, letterSpacing: 0.2 },
  mark: { position: 'absolute', right: -6, bottom: -4, width: 22, height: 22, borderRadius: 11, backgroundColor: '#2A0F14', borderWidth: 1.5, borderColor: C.wolves, alignItems: 'center', justifyContent: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(3,5,14,0.78)', alignItems: 'center', justifyContent: 'center', padding: 22 },
  pickNote: { color: C.dim, fontSize: 11, fontFamily: F.semi },
  badge: { position: 'absolute', top: -4, left: -6, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', top: -4, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: C.moon, alignItems: 'center', justifyContent: 'center' },
  roleCard: {
    alignItems: 'center', gap: 5, padding: 18, borderRadius: 28, borderWidth: 2, backgroundColor: 'rgba(10,12,36,0.94)',
    shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 0 }, elevation: 8,
  },
  roleBack: { borderColor: C.moon + '88', shadowColor: C.moon, minHeight: 330, justifyContent: 'center' },
});

/** Slavlje na kraju igre: likovi i iskre padaju preko ekrana. */
export function Confetti({ emoji = ['✨', '⭐', '🌟'], count = 18 }: { emoji?: string[]; count?: number }) {
  const bits = useRef(Array.from({ length: count }, (_, i) => ({
    x: Math.random() * 100, delay: Math.random() * 1800, dur: 2600 + Math.random() * 2200, size: 14 + Math.random() * 14,
    drift: (Math.random() - 0.5) * 80, spin: (Math.random() - 0.5) * 720, e: emoji[i % emoji.length], v: new Animated.Value(0),
  }))).current;
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const loops = bits.map((b) => Animated.loop(Animated.sequence([
      Animated.delay(b.delay),
      Animated.timing(b.v, { toValue: 1, duration: b.dur, easing: Easing.linear, useNativeDriver: native }),
      Animated.timing(b.v, { toValue: 0, duration: 0, useNativeDriver: native }),
    ]), { iterations: 3 }));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [bits]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {bits.map((b, i) => (
        <Animated.Text key={i} style={{
          position: 'absolute', left: `${b.x}%`, top: -40, fontSize: b.size,
          opacity: b.v.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateY: b.v.interpolate({ inputRange: [0, 1], outputRange: [0, 900] }) },
            { translateX: b.v.interpolate({ inputRange: [0, 1], outputRange: [0, b.drift] }) },
            { rotate: b.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.spin}deg`] }) },
          ],
        }}>{b.e}</Animated.Text>
      ))}
    </View>
  );
}
