import { useGameStore } from './engine/gameStore';
import { SetupScreen } from './components/SetupScreen';
import { GameScreen } from './components/GameScreen';

function App() {
  const phase = useGameStore(s => s.phase);

  return (
    <>
      {phase === 'setup' ? <SetupScreen /> : <GameScreen />}
    </>
  );
}

export default App;
