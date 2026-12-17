import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import type { GameState } from './engine';

const GAME_KEY = 'vukodlak.game.v1';
const NAMES_KEY = 'vukodlak.names.v1';

export async function saveGame(state: GameState | null): Promise<void> {
  try {
    if (state) await AsyncStorage.setItem(GAME_KEY, JSON.stringify(state));
    else await AsyncStorage.removeItem(GAME_KEY);
  } catch {
    // Spremanje nije ključno za igru.
  }
}

export async function loadGame(): Promise<GameState | null> {
  try {
    const raw = await AsyncStorage.getItem(GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    return parsed.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveNames(names: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(NAMES_KEY, JSON.stringify(names));
  } catch {
    // ignore
  }
}

export async function loadNames(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(NAMES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function speak(text: string, enabled: boolean) {
  if (!enabled) return;
  Speech.stop();
  Speech.speak(text, { language: 'hr-HR', rate: 0.95 });
}

export function stopSpeaking() {
  Speech.stop();
}

export function buzz() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
