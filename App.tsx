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
import { buildRoleList, RoleCounts } from './src/engine/setup';
import type { Game, GameMode, Settings } from './src/engine/types';
import { HomeScreen, PlayersScreen, RolesScreen } from './src/screens/SetupScreens';
import { RulesScreen } from './src/screens/RulesScreen';
import { GameView } from './src/screens/GameScreens';
import { C } from './src/ui/theme';

const SAVE_KEY = 'vukodlak.igra.v2';
const SETUP_KEY = 'vukodlak.postava.v1';

type Route = 'home' | 'players' | 'roles' | 'rules' | 'game';
interface Saved { names: string[]; counts?: RoleCounts; mode?: GameMode; settings?: Settings }

export default function App() {
  useKeepAwake();
  const [fontsLoaded, fontError] = useFonts({ Cinzel_700Bold, Cinzel_900Black, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  const [route, setRoute] = useState<Route>('home');
  const [game, setGame] = useState<Game | null>(null);
  const [saved, setSaved] = useState<Saved>({ names: [] });
  const [loaded, setLoaded] = useState(false);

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

  const start = (counts: RoleCounts, mode: GameMode, settings: Settings) => {
    const names = saved.names;
    updateSaved({ ...saved, counts, mode, settings });
    updateGame(createGame(names, buildRoleList(counts, names.length), mode, settings));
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
          onNew={() => setRoute('players')}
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
          initial={saved.counts}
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
          onExit={() => { if (game.phase === 'end' || game.phase === 'narrator') updateGame(null); setRoute('home'); }}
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
