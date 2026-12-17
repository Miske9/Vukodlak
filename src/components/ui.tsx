import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { avatarOf } from '../engine/avatars';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  bg: '#0f1420',
  card: '#1a2233',
  cardLight: '#243049',
  text: '#eef1f7',
  muted: '#9aa6bd',
  accent: '#d9a441',
  danger: '#c2453d',
  wolf: '#b33a3a',
  village: '#3f8f5a',
  selected: '#d9a441',
  border: '#2e3a54',
};

export function Screen({ children, scroll = true, center = false }: { children: ReactNode; scroll?: boolean; center?: boolean }) {
  const content = <View style={[styles.inner, center && styles.center]}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.scroll, center && styles.grow]} keyboardShouldPersistTaps="handled">
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: object }) {
  return <Text style={[styles.body, muted && { color: colors.muted }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  onPressIn,
  onPressOut,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  onPressIn?: () => void;
  onPressOut?: () => void;
}) {
  const bg = variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : colors.cardLight;
  const fg = variant === 'primary' ? '#1b1405' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Animirani lik igrača (lagano se njiše i diše). */
export function Avatar({ player, size = 56, dead = false }: { player: { id: number; avatar?: number }; size?: number; dead?: boolean }) {
  const a = avatarOf(player);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (dead) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay((player.id * 170) % 900),
        Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [dead, player.id, t]);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.06] });
  const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] });
  const scale = t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: dead ? '#3a3f4a' : a.color,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: dead ? 0.5 : 1,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.25)',
      }}
    >
      <Animated.Text style={{ fontSize: size * 0.58, transform: [{ translateY }, { rotate }, { scale }] }}>
        {dead ? '💀' : a.emoji}
      </Animated.Text>
    </View>
  );
}

/** Lik s imenom ispod. */
export function PlayerBadge({
  player,
  size = 56,
  dead,
  caption,
}: {
  player: { id: number; name: string; avatar?: number };
  size?: number;
  dead?: boolean;
  caption?: string;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 4, width: size + 28 }}>
      <Avatar player={player} size={size} dead={dead} />
      <Text numberOfLines={1} style={{ color: dead ? colors.muted : colors.text, fontSize: 14, fontWeight: '600' }}>
        {player.name}
      </Text>
      {caption ? (
        <Text numberOfLines={2} style={{ color: colors.muted, fontSize: 11, textAlign: 'center' }}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

export function BigPlayer({ player }: { player: { id: number; name: string; avatar?: number } }) {
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Avatar player={player} size={120} />
      <Text style={{ color: colors.accent, fontSize: 34, fontWeight: '800', textAlign: 'center' }}>{player.name}</Text>
    </View>
  );
}

export interface PickOption {
  id: number;
  label: string;
  disabled?: boolean;
  hint?: string;
  avatar?: number;
}

/** Mreža igrača za odabir. */
export function PlayerPicker({
  options,
  selected,
  onSelect,
}: {
  options: PickOption[];
  selected: number[];
  onSelect: (id: number) => void;
}) {
  return (
    <View style={styles.grid}>
      {options.map((o) => {
        const isSel = selected.includes(o.id);
        return (
          <Pressable
            key={o.id}
            disabled={o.disabled}
            onPress={() => onSelect(o.id)}
            style={[
              styles.pick,
              isSel && { borderColor: colors.selected, backgroundColor: '#3a3220' },
              o.disabled && { opacity: 0.35 },
            ]}
          >
            <Avatar player={{ id: o.id, avatar: o.avatar }} size={52} />
            <Text style={styles.pickText} numberOfLines={1}>
              {o.label}
            </Text>
            {o.hint ? <Text style={styles.pickHint}>{o.hint}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Spacer({ size = 16 }: { size?: number }) {
  return <View style={{ height: size }} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 20, paddingBottom: 40 },
  grow: { flexGrow: 1 },
  inner: { gap: 12 },
  center: { flex: 1, justifyContent: 'center' },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: colors.accent, fontSize: 20, fontWeight: '700', marginTop: 8 },
  body: { color: colors.text, fontSize: 17, lineHeight: 24 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.border },
  button: { borderRadius: 12, paddingVertical: 16, paddingHorizontal: 18, alignItems: 'center' },
  buttonText: { fontSize: 18, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pick: {
    width: '30.5%',
    gap: 6,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  pickText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  pickHint: { color: colors.muted, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
