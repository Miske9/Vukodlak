import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { useFonts } from 'expo-font';
import { Cinzel_700Bold, Cinzel_900Black } from '@expo-google-fonts/cinzel';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { createGame, DEFAULT_SETTINGS } from './src/engine/game';
import { buildRoleList, fairDeal, randomRoleList, recordDeal, RoleChoice, RoleHistory } from './src/engine/setup';
import type { Game, GameMode, Settings } from './src/engine/types';
import { HomeScreen, PlayersScreen, RolesScreen } from './src/screens/SetupScreens';
import { RulesScreen } from './src/screens/RulesScreen';
import { GameView } from './src/screens/GameScreens';
import { C } from './src/ui/theme';
import { initSound } from './src/ui/sound';

const SAVE_KEY = 'vukodlak.igra.v2';
const SETUP_KEY = 'vukodlak.postava.v1';

type Route = 'home' | 'players' | 'roles' | 'rules' | 'game';
interface Saved { names: string[]; counts?: RoleChoice['counts']; pool?: RoleChoice['pool']; random?: boolean; mode?: GameMode; settings?: Settings }

export default function App() {
  useKeepAwake();
  const [fontsLoaded, fontError] = useFonts({ Cinzel_700Bold, Cinzel_900Black, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  const [route, setRoute] = useState<Route>('home');
  const [game, setGame] = useState<Game | null>(null);
  const [saved, setSaved] = useState<Saved>({ names: [] });
  const [loaded, setLoaded] = useState(false);
  // Tko je što bio u ovom nizu igara ("Igraj ponovno"); izlaskom se briše.
  const [history, setHistory] = useState<RoleHistory>({});

  useEffect(() => { initSound(); }, []);
  useEffect(() => {
    (async () => {
      try {
        const [g, s] = await Promise.all([AsyncStorage.getItem(SAVE_KEY), AsyncStorage.getItem(SETUP_KEY)]);
        if (g) setGame(JSON.parse(g));
        if (s) setSaved(JSON.parse(s));
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const updateGame = (g: Game | null) => {
    setGame(g);
    if (g && g.phase !== 'end') AsyncStorage.setItem(SAVE_KEY, JSON.stringify(g)).catch(() => {});
    else AsyncStorage.removeItem(SAVE_KEY).catch(() => {});
  };

  const updateSaved = (s: Saved) => {
    setSaved(s);
    AsyncStorage.setItem(SETUP_KEY, JSON.stringify(s)).catch(() => {});
  };

  const start = (choice: RoleChoice, mode: GameMode, settings: Settings) => {
    const names = saved.names;
    updateSaved({ ...saved, ...choice, mode, settings });
    const list = choice.random ? randomRoleList(choice.pool, names.length) : buildRoleList(choice.counts, names.length);
    const roles = fairDeal(names, list, history);
    setHistory(recordDeal(history, names, roles));
    updateGame(createGame(names, roles, 'narrator', settings, Math.random, true));
    setRoute('game');
  };

  if (!loaded || (!fontsLoaded && !fontError)) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  let screen: React.ReactNode;
  switch (route) {
    case 'home':
      screen = (
        <HomeScreen
          canResume={!!game && game.phase !== 'end'}
          onResume={() => setRoute('game')}
          onNew={() => { setHistory({}); setRoute('players'); }}
          onRules={() => setRoute('rules')}
        />
      );
      break;
    case 'rules':
      screen = <RulesScreen onBack={() => setRoute('home')} />;
      break;
    case 'players':
      screen = (
        <PlayersScreen
          initial={saved.names}
          onBack={() => setRoute('home')}
          onNext={(names) => { updateSaved({ ...saved, names }); setRoute('roles'); }}
        />
      );
      break;
    case 'roles':
      screen = (
        <RolesScreen
          names={saved.names}
          initial={saved}
          initialSettings={saved.settings ?? DEFAULT_SETTINGS}
          onBack={() => setRoute('players')}
          onStart={start}
        />
      );
      break;
    case 'game':
      screen = game ? (
        <GameView
          g={game}
          setG={updateGame}
          onExit={() => { if (game.phase === 'end' || game.phase === 'narrator') { updateGame(null); setHistory({}); } setRoute('home'); }}
          onRematch={() => { updateGame(null); setRoute('roles'); }}
        />
      ) : null;
      break;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>{screen}</View>
    </SafeAreaProvider>
  );
}
