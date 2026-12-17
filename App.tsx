import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createGame, randomSeed, reduce, type Action, type GameState, type RoleCounts, type Settings } from './src/engine';
import { AnnouncementScreen, DiscussionScreen, GameOverScreen, RevealScreen, VoteScreen } from './src/screens/GameScreens';
import { NightScreen } from './src/screens/NightScreen';
import { HomeScreen, PlayersScreen, RolesScreen, RulesScreen } from './src/screens/SetupScreens';
import { loadGame, loadNames, saveGame, saveNames, speak, stopSpeaking } from './src/services';

type Menu = 'home' | 'players' | 'roles' | 'rules' | 'game';

/** Tekst koji pripovjedač izgovara naglas kad igra uđe u novu fazu. */
function narration(state: GameState): string | null {
  const ph = state.phase;
  switch (ph.kind) {
    case 'vote':
      if (ph.vote.index !== 0) return null;
      if (ph.vote.round === 2) return 'Izjednačeno. Ponovno glasanje između izjednačenih.';
      return ph.vote.purpose === 'mayor' ? 'Izaberite gradonačelnika.' : 'Vrijeme je za glasanje.';
    case 'night':
      if (state.night && state.night.index === 0 && state.night.lap === 1)
        return 'Pada noć. Mobitel ide u krug, a ostali neka ne gledaju u ekran.';
      return null;
    case 'morning':
      return `Selo se budi. ${state.announcements.join(' ')}`;
    case 'voteResult':
    case 'gameOver':
      return state.announcements.join(' ');
    default:
      return null;
  }
}

function phaseKey(state: GameState): string {
  const ph = state.phase;
  if (ph.kind === 'vote') return `vote-${ph.vote.purpose}-${state.dayNumber}-${ph.vote.round}-${ph.vote.index}`;
  if (ph.kind === 'night') return `night-${state.nightNumber}-${state.night?.lap}-${state.night?.index}`;
  return `${ph.kind}-${state.dayNumber}-${state.announcements.length}`;
}

export default function App() {
  const [menu, setMenu] = useState<Menu>('home');
  const [game, setGame] = useState<GameState | null>(null);
  const [savedGame, setSavedGame] = useState<GameState | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const lastSpoken = useRef<string>('');

  useEffect(() => {
    loadGame().then((g) => {
      if (g && g.phase.kind !== 'gameOver') setSavedGame(g);
    });
    loadNames().then(setNames);
  }, []);

  useEffect(() => {
    if (!game) return;
    saveGame(game);
    const key = phaseKey(game);
    if (key !== lastSpoken.current) {
      lastSpoken.current = key;
      const text = narration(game);
      if (text) speak(text, game.settings.narration);
    }
  }, [game]);

  const dispatch = useCallback((action: Action) => {
    setGame((g) => (g ? reduce(g, action) : g));
  }, []);

  const startGame = (counts: RoleCounts, settings: Settings) => {
    const g = createGame(names, counts, settings, randomSeed());
    setGame(g);
    setMenu('game');
  };

  const quitToMenu = () => {
    stopSpeaking();
    setSavedGame(game && game.phase.kind !== 'gameOver' ? game : null);
    setGame(null);
    setMenu('home');
  };

  const newGame = () => {
    stopSpeaking();
    saveGame(null);
    setSavedGame(null);
    setGame(null);
    setMenu('players');
  };

  let screen;
  if (menu === 'game' && game) {
    switch (game.phase.kind) {
      case 'reveal':
        screen = <RevealScreen state={game} dispatch={dispatch} />;
        break;
      case 'vote':
        screen = <VoteScreen state={game} dispatch={dispatch} />;
        break;
      case 'night':
        screen = <NightScreen state={game} dispatch={dispatch} />;
        break;
      case 'morning':
        screen = <AnnouncementScreen state={game} dispatch={dispatch} title={`Jutro, dan ${game.dayNumber}`} emoji="🌅" continueLabel="Počni raspravu" />;
        break;
      case 'discussion':
        screen = <DiscussionScreen state={game} dispatch={dispatch} onQuit={quitToMenu} />;
        break;
      case 'voteResult':
        screen = <AnnouncementScreen state={game} dispatch={dispatch} title="Rezultat glasanja" emoji="🗳️" continueLabel="Pada noć" />;
        break;
      case 'gameOver':
        screen = <GameOverScreen state={game} onNewGame={newGame} />;
        break;
    }
  } else if (menu === 'players') {
    screen = (
      <PlayersScreen
        initialNames={names}
        onBack={() => setMenu('home')}
        onNext={(n) => {
          setNames(n);
          saveNames(n);
          setMenu('roles');
        }}
      />
    );
  } else if (menu === 'roles') {
    screen = <RolesScreen names={names} onBack={() => setMenu('players')} onStart={startGame} />;
  } else if (menu === 'rules') {
    screen = <RulesScreen onBack={() => setMenu('home')} />;
  } else {
    screen = (
      <HomeScreen
        canResume={savedGame !== null}
        onNew={newGame}
        onResume={() => {
          setGame(savedGame);
          setMenu('game');
        }}
        onRules={() => setMenu('rules')}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {screen}
    </SafeAreaProvider>
  );
}
