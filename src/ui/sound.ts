// Zvučni efekti igre. Zvukovi su vlastiti, sintetizirani (assets/sounds).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

const FILES = {
  tap: require('../../assets/sounds/tap.wav'),
  select: require('../../assets/sounds/select.wav'),
  flip: require('../../assets/sounds/flip.wav'),
  night: require('../../assets/sounds/night.wav'),
  day: require('../../assets/sounds/day.wav'),
  death: require('../../assets/sounds/death.wav'),
  vote: require('../../assets/sounds/vote.wav'),
  win: require('../../assets/sounds/win.wav'),
  wolves: require('../../assets/sounds/wolves.wav'),
};

export type SoundName = keyof typeof FILES;

const KEY = 'vukodlak.zvuk.v1';
const VOLUME: Partial<Record<SoundName, number>> = { tap: 0.35, select: 0.5, flip: 0.6 };
const players: Partial<Record<SoundName, AudioPlayer>> = {};
let muted = false;
let ready = false;
const listeners = new Set<(m: boolean) => void>();

export async function initSound() {
  if (ready) return;
  ready = true;
  try {
    muted = (await AsyncStorage.getItem(KEY)) === 'off';
    await setAudioModeAsync({ playsInSilentMode: true });
  } catch {}
}

function player(name: SoundName): AudioPlayer | null {
  try {
    if (!players[name]) {
      const p = createAudioPlayer(FILES[name]);
      p.volume = VOLUME[name] ?? 0.9;
      players[name] = p;
    }
    return players[name]!;
  } catch {
    return null;
  }
}

export function play(name: SoundName) {
  if (muted) return;
  const p = player(name);
  if (!p) return;
  try {
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {}
}

export const isMuted = () => muted;

export function setMuted(m: boolean) {
  muted = m;
  AsyncStorage.setItem(KEY, m ? 'off' : 'on').catch(() => {});
  listeners.forEach((l) => l(m));
}

export function onMuteChange(l: (m: boolean) => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
