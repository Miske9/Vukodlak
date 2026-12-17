import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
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

export interface PickOption {
  id: number;
  label: string;
  disabled?: boolean;
  hint?: string;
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
            <Text style={styles.pickText}>{o.label}</Text>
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
    minWidth: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  pickText: { color: colors.text, fontSize: 17, fontWeight: '600' },
  pickHint: { color: colors.muted, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
