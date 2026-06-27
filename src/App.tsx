import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Play, 
  Volume2, 
  VolumeX, 
  History, 
  Palette, 
  Gamepad2, 
  Trophy, 
  ChevronLeft, 
  Zap, 
  BarChart3,
  RotateCcw,
  Sparkles,
  Smartphone,
  Info,
  Turtle,
  Rabbit,
  Gauge
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { 
  Position, 
  Direction, 
  GameMode, 
  Difficulty, 
  ThemeId, 
  GameStats, 
  DIFFICULTIES, 
  GAME_THEMES 
} from './types';
import { audio } from './utils/audio';
import GameBoard from './components/GameBoard';
import VirtualDpad from './components/VirtualDpad';

const GRID_SIZE = 20;

const DEFAULT_STATS: GameStats = {
  highScore: 0,
  totalFruitsEaten: 0,
  totalGamesPlayed: 0,
  averageScore: 0,
};

export default function App() {
  // Game state
  const [snake, setSnake] = useState<Position[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const [direction, setDirection] = useState<Direction>('UP');
  const [fruit, setFruit] = useState<Position>({ x: 10, y: 5 });
  const [fruitType, setFruitType] = useState<'CLASSIC' | 'GOLDEN'>('CLASSIC');
  const [goldenTimer, setGoldenTimer] = useState<number>(0);
  const [obstacles, setObstacles] = useState<Position[]>([]);
  
  const [score, setScore] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(true);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);

  // Customization & Settings
  const [activeTab, setActiveTab] = useState<'MODE' | 'SKIN' | 'STATS'>('MODE');
  const [themeId, setThemeId] = useState<ThemeId>('VIBRANT_PALETTE');
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  const [mode, setMode] = useState<GameMode>('CLASSIC');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [vibrateEnabled, setVibrateEnabled] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);

  // Persistent Stats
  const [stats, setStats] = useState<GameStats>(DEFAULT_STATS);

  // Reference trackers to prevent rapid input double-turn collision bug
  const lastExecutedDirectionRef = useRef<Direction>('UP');
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const goldenCountdownRef = useRef<NodeJS.Timeout | null>(null);

  const activeTheme = GAME_THEMES[themeId];

  // Load stats and settings on mount
  useEffect(() => {
    const savedStats = localStorage.getItem('SNAKE_STATS');
    if (savedStats) {
      try {
        setStats(JSON.parse(savedStats));
      } catch (_) {}
    }

    const savedTheme = localStorage.getItem('SNAKE_THEME');
    if (savedTheme && savedTheme in GAME_THEMES) {
      setThemeId(savedTheme as ThemeId);
    }

    const savedDiff = localStorage.getItem('SNAKE_DIFFICULTY');
    if (savedDiff && savedDiff in DIFFICULTIES) {
      setDifficulty(savedDiff as Difficulty);
    }

    const savedMode = localStorage.getItem('SNAKE_MODE');
    if (savedMode) {
      setMode(savedMode as GameMode);
    }

    const savedSound = localStorage.getItem('SNAKE_SOUND');
    if (savedSound !== null) {
      const enabled = savedSound === 'true';
      setSoundEnabled(enabled);
      audio.setEnabled(enabled);
    } else {
      audio.setEnabled(true);
    }

    const savedVibrate = localStorage.getItem('SNAKE_VIBRATE');
    if (savedVibrate !== null) {
      setVibrateEnabled(savedVibrate === 'true');
    }
  }, []);

  // Save Stats Helper
  const saveStats = (newStats: GameStats) => {
    setStats(newStats);
    localStorage.setItem('SNAKE_STATS', JSON.stringify(newStats));
  };

  // Generate safe random positions
  const generateRandomPosition = useCallback((avoidList: Position[]): Position => {
    let position: Position;
    let isOnAvoidList = true;
    
    // Safety counter to prevent infinite loops
    let attempts = 0;
    do {
      position = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      
      isOnAvoidList = avoidList.some(
        (avoid) => avoid.x === position.x && avoid.y === position.y
      );
      attempts++;
    } while (isOnAvoidList && attempts < 200);

    return position;
  }, []);

  // Generate safe obstacles (away from the center spawn area)
  const generateObstacles = useCallback((count: number): Position[] => {
    const newObstacles: Position[] = [];
    const avoidZone: Position[] = [];

    // Avoid spawning obstacles in a 7x7 block around center spawn
    for (let x = 6; x <= 14; x++) {
      for (let y = 6; y <= 14; y++) {
        avoidZone.push({ x, y });
      }
    }

    for (let i = 0; i < count; i++) {
      const obs = generateRandomPosition([...avoidZone, ...newObstacles]);
      newObstacles.push(obs);
    }

    return newObstacles;
  }, [generateRandomPosition]);

  // Handle Input Changes safely
  const handleDirectionChange = useCallback((newDir: Direction) => {
    const opposites = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    };

    // Prevent direct backwards movement using last EXECUTED direction
    if (opposites[newDir] !== lastExecutedDirectionRef.current) {
      setDirection(newDir);
    }
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        handleDirectionChange('UP');
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        handleDirectionChange('DOWN');
      } else if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        e.preventDefault();
        handleDirectionChange('LEFT');
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        handleDirectionChange('RIGHT');
      } else if (['Equal', 'NumpadAdd', 'KeyE'].includes(e.code)) {
        e.preventDefault();
        setSpeedMultiplier((prev) => Math.min(2.5, parseFloat((prev + 0.25).toFixed(2))));
      } else if (['Minus', 'NumpadSubtract', 'KeyQ'].includes(e.code)) {
        e.preventDefault();
        setSpeedMultiplier((prev) => Math.max(0.5, parseFloat((prev - 0.25).toFixed(2))));
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (isPlaying && !isGameOver) {
          handlePauseToggle();
        } else if (!isPlaying && !isGameOver) {
          handleStartGame();
        } else if (isGameOver) {
          handleReset();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isGameOver, isPaused, handleDirectionChange, setSpeedMultiplier]);

  // Sound Toggle
  const toggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    audio.setEnabled(nextVal);
    localStorage.setItem('SNAKE_SOUND', String(nextVal));
    audio.playClick();
  };

  // Vibration Toggle
  const toggleVibrate = () => {
    const nextVal = !vibrateEnabled;
    setVibrateEnabled(nextVal);
    localStorage.setItem('SNAKE_VIBRATE', String(nextVal));
    audio.playClick();
    if (nextVal && navigator.vibrate) {
      try {
        navigator.vibrate(30);
      } catch (_) {}
    }
  };

  // Initialize and Start Game
  const handleStartGame = () => {
    audio.playClick();
    
    // Generate initial elements
    const initialSnake = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ];
    
    let initialObstacles: Position[] = [];
    if (mode === 'OBSTACLES') {
      initialObstacles = generateObstacles(7); // Spawn 7 static bricks
    }

    const initialFruit = generateRandomPosition([...initialSnake, ...initialObstacles]);

    setSnake(initialSnake);
    setObstacles(initialObstacles);
    setFruit(initialFruit);
    setFruitType('CLASSIC');
    setDirection('UP');
    lastExecutedDirectionRef.current = 'UP';
    setScore(0);
    setIsGameOver(false);
    setIsPlaying(true);
    setIsPaused(false);

    // Track total games played
    const totalPlayed = stats.totalGamesPlayed + 1;
    saveStats({
      ...stats,
      totalGamesPlayed: totalPlayed,
    });
  };

  // Pause / Resume
  const handlePauseToggle = () => {
    if (isGameOver) return;
    audio.playClick();
    setIsPaused((prev) => !prev);
  };

  // Reset/Restart Game
  const handleReset = () => {
    handleStartGame();
  };

  // Back to Dashboard Lobby
  const handleBackToLobby = () => {
    audio.playClick();
    setIsPlaying(false);
    setIsPaused(true);
    setIsGameOver(false);
  };

  // Clear all Stats
  const handleResetStats = () => {
    audio.playClick();
    if (window.confirm('Are you sure you want to delete your game history and high scores?')) {
      saveStats(DEFAULT_STATS);
    }
  };

  // Golden fruit active countdown
  useEffect(() => {
    if (fruitType === 'GOLDEN' && !isPaused && !isGameOver && isPlaying) {
      goldenCountdownRef.current = setInterval(() => {
        setGoldenTimer((prev) => {
          if (prev <= 1) {
            // Golden time expired! Revert back to Classic fruit
            clearInterval(goldenCountdownRef.current!);
            setFruitType('CLASSIC');
            // Re-generate classic fruit
            setFruit((currFruit) => generateRandomPosition([...snake, ...obstacles]));
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (goldenCountdownRef.current) clearInterval(goldenCountdownRef.current);
    };
  }, [fruitType, isPaused, isGameOver, isPlaying, snake, obstacles, generateRandomPosition]);

  // Main Core Game Loop Engine
  useEffect(() => {
    if (!isPlaying || isPaused || isGameOver) {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      return;
    }

    const baseSpeed = DIFFICULTIES[difficulty].speedMs;
    // Apply dynamic speed control system multiplier (slower/faster on-the-fly)
    const tickMs = Math.max(35, Math.round(baseSpeed / speedMultiplier));

    gameLoopRef.current = setInterval(() => {
      setSnake((currentSnake) => {
        const head = currentSnake[0];
        let nextHead = { ...head };

        // Direction shift based on state
        switch (direction) {
          case 'UP': nextHead.y -= 1; break;
          case 'DOWN': nextHead.y += 1; break;
          case 'LEFT': nextHead.x -= 1; break;
          case 'RIGHT': nextHead.x += 1; break;
        }

        // Apply last executed state direction to prevent input buffer collisions
        lastExecutedDirectionRef.current = direction;

        // Wrap around borders (snake wall not crashed, always wraps around)
        nextHead.x = (nextHead.x + GRID_SIZE) % GRID_SIZE;
        nextHead.y = (nextHead.y + GRID_SIZE) % GRID_SIZE;

        // Self-collision crash check
        const selfCrash = currentSnake.some(
          (seg) => seg.x === nextHead.x && seg.y === nextHead.y
        );
        if (selfCrash) {
          handleGameOver();
          return currentSnake;
        }

        // Static Obstacle crash check
        if (mode === 'OBSTACLES') {
          const obstacleCrash = obstacles.some(
            (obs) => obs.x === nextHead.x && obs.y === nextHead.y
          );
          if (obstacleCrash) {
            handleGameOver();
            return currentSnake;
          }
        }

        // Check fruit collision
        const ateFruit = nextHead.x === fruit.x && nextHead.y === fruit.y;
        
        if (ateFruit) {
          // Play classic sound
          audio.playEat();
          
          // Trigger mobile haptic
          if (vibrateEnabled && navigator.vibrate) {
            try { navigator.vibrate(20); } catch (_) {}
          }

          // Calculate score added
          const multiplier = DIFFICULTIES[difficulty].multiplier;
          const pointsEarned = fruitType === 'GOLDEN' ? Math.round(30 * multiplier) : Math.round(10 * multiplier);
          setScore((prev) => prev + pointsEarned);

          // Update general fruit counts
          const newFruitsCount = stats.totalFruitsEaten + 1;
          
          // Check for golden fruit spawn luck (15% chance, only if not already golden)
          const spawnGoldenLuck = Math.random() < 0.15 && fruitType === 'CLASSIC';
          
          if (spawnGoldenLuck) {
            setFruitType('GOLDEN');
            setGoldenTimer(8); // 8 seconds countdown
          } else {
            setFruitType('CLASSIC');
          }

          // Generate next position
          const nextFruitPos = generateRandomPosition([...currentSnake, ...obstacles]);
          setFruit(nextFruitPos);

          // Return grown snake (prepend head, do not slice tail)
          return [nextHead, ...currentSnake];
        }

        // Standard slither movement (prepend head, remove tail)
        return [nextHead, ...currentSnake.slice(0, -1)];
      });
    }, tickMs);

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [isPlaying, isPaused, isGameOver, direction, fruit, fruitType, obstacles, mode, difficulty, generateRandomPosition, stats, vibrateEnabled, speedMultiplier]);

  // Handle Game Over
  const handleGameOver = () => {
    setIsGameOver(true);
    audio.playCrash();

    if (vibrateEnabled && navigator.vibrate) {
      try { navigator.vibrate([100, 50, 150]); } catch (_) {}
    }

    // Refresh general user scores
    setScore((finalScore) => {
      const isNewHighScore = finalScore > stats.highScore;
      const updatedHighScore = isNewHighScore ? finalScore : stats.highScore;

      if (isNewHighScore) {
        audio.playHighScore();
      }

      // Safe average score tracker calculation
      const nextAverage = Math.round(
        ((stats.averageScore * (stats.totalGamesPlayed - 1)) + finalScore) / 
        stats.totalGamesPlayed
      );

      saveStats({
        highScore: updatedHighScore,
        totalFruitsEaten: stats.totalFruitsEaten + (finalScore > 0 ? Math.floor(finalScore / 10) : 0),
        totalGamesPlayed: stats.totalGamesPlayed,
        averageScore: isNaN(nextAverage) ? finalScore : nextAverage,
      });

      return finalScore;
    });
  };

  return (
    <div className="min-h-screen w-full bg-zinc-950 flex items-center justify-center font-sans overflow-hidden p-4">
      {/* Physical Android Mobile Shell mimicking Vibrant Palette design */}
      <div className="w-[360px] h-[720px] bg-black rounded-[48px] border-[8px] border-zinc-800 shadow-2xl relative flex flex-col overflow-hidden select-none">
        
        {/* Dynamic Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5.5 bg-black rounded-b-2xl z-40"></div>
        
        {/* Bottom Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-1 bg-white/20 rounded-full z-40 pointer-events-none"></div>

        {/* Inner Content Area mapped with themes */}
        <div className={`flex-1 flex flex-col h-full overflow-hidden relative transition-colors duration-500 ${activeTheme.id === 'VIBRANT_PALETTE' ? 'bg-[#090514]' : activeTheme.containerBg}`}>
          
          {/* Visual Brand Header with top spacer for notch clearance */}
          <header className={`pt-8 pb-3 px-5 flex justify-between items-center border-b transition-colors duration-300 ${
            activeTheme.id === 'VIBRANT_PALETTE' 
              ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg z-10' 
              : 'border-slate-100 dark:border-slate-800/80'
          }`}>
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-md ${
                activeTheme.id === 'VIBRANT_PALETTE' ? 'bg-indigo-950' : 'bg-gradient-to-tr from-emerald-500 to-green-400'
              }`}>
                <span className="font-display font-extrabold text-white text-lg tracking-tighter">S</span>
              </div>
              <div>
                <h1 className={`text-sm font-display font-bold tracking-tight leading-tight ${
                  activeTheme.id === 'VIBRANT_PALETTE' ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                }`}>
                  Snake Arcade
                </h1>
                <span className={`text-[9px] font-medium block -mt-0.5 ${
                  activeTheme.id === 'VIBRANT_PALETTE' ? 'text-indigo-200' : 'text-slate-400'
                }`}>Android Native Mode</span>
              </div>
            </div>

            {/* Quick settings controls */}
            <div className="flex items-center gap-2">
              {/* Audio Toggle */}
              <button
                onClick={toggleSound}
                className={`p-2 rounded-xl transition-colors ${
                  activeTheme.id === 'VIBRANT_PALETTE' 
                    ? 'bg-indigo-700/60 hover:bg-indigo-700 text-white' 
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
                aria-label="Toggle Sound"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 opacity-60" />
                )}
              </button>

              {/* Vibration Toggle */}
              <button
                onClick={toggleVibrate}
                className={`p-2 rounded-xl transition-colors ${
                  activeTheme.id === 'VIBRANT_PALETTE' 
                    ? 'bg-indigo-700/60 hover:bg-indigo-700' 
                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
                aria-label="Toggle Vibration"
              >
                <Smartphone className={`w-4 h-4 transition-colors ${
                  vibrateEnabled 
                    ? activeTheme.id === 'VIBRANT_PALETTE' ? 'text-emerald-400' : 'text-emerald-500' 
                    : 'opacity-40'
                }`} />
              </button>
            </div>
          </header>

        {/* Dynamic Screen Area */}
        <div className="flex-1 flex flex-col p-5 overflow-y-auto">
          <AnimatePresence mode="wait">
            {!isPlaying ? (
              // ---------------- MAIN LOBBY / MENU ----------------
              <motion.div
                key="lobby"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="flex-1 flex flex-col"
              >
                {/* Score Summary Banner */}
                <div className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/50 flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                      <Trophy className="w-5.5 h-5.5 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 font-semibold tracking-wide uppercase">Best Record</p>
                      <p className="text-xl font-display font-extrabold text-slate-800 dark:text-slate-100">
                        {stats.highScore} <span className="text-xs font-normal text-slate-400">pts</span>
                      </p>
                    </div>
                  </div>

                  {/* Speed selection */}
                  <div className="flex flex-col items-end">
                    <span className="text-[11px] text-slate-400 font-semibold tracking-wide uppercase mb-1">Difficulty</span>
                    <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/50 dark:border-slate-700/50">
                      {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((diff) => (
                        <button
                          key={diff}
                          onClick={() => {
                            audio.playClick();
                            setDifficulty(diff);
                            localStorage.setItem('SNAKE_DIFFICULTY', diff);
                          }}
                          className={`text-[10px] px-2 py-1 rounded-md font-bold transition-all ${
                            difficulty === diff
                              ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sub-menu Tabs */}
                <div className="flex bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl mb-4 border border-slate-200/30 dark:border-slate-700/30">
                  <button
                    onClick={() => { audio.playClick(); setActiveTab('MODE'); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                      activeTab === 'MODE'
                        ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Gamepad2 className="w-4 h-4" /> Mode
                  </button>
                  <button
                    onClick={() => { audio.playClick(); setActiveTab('SKIN'); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                      activeTab === 'SKIN'
                        ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Palette className="w-4 h-4" /> Skins
                  </button>
                  <button
                    onClick={() => { audio.playClick(); setActiveTab('STATS'); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                      activeTab === 'STATS'
                        ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4" /> Stats
                  </button>
                </div>

                {/* Tab Content Panels */}
                <div className="flex-1 min-h-[220px]">
                  <AnimatePresence mode="wait">
                    {activeTab === 'MODE' && (
                      <motion.div
                        key="tab-mode"
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 5 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-2.5"
                      >
                        {/* Game Mode choices */}
                        {[
                          { id: 'CLASSIC', title: 'Classic Slither', desc: 'Snake wraps around borders safely. Crash ONLY when touching your own body!', badge: 'Classic' },
                          { id: 'PORTAL', title: 'Borderless Wrap', desc: 'Pass through any walls to warp back on the opposite side.', badge: 'Fun' },
                          { id: 'OBSTACLES', title: 'Tactical Labyrinth', desc: 'Borders wrap safely, but avoid random solid stone obstacles on the board.', badge: 'Hard' }
                        ].map((item) => (
                          <div
                            key={item.id}
                            onClick={() => {
                              audio.playClick();
                              setMode(item.id as GameMode);
                              localStorage.setItem('SNAKE_MODE', item.id);
                            }}
                            className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
                              mode === item.id 
                                ? 'border-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10' 
                                : 'border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/10'
                            }`}
                          >
                            <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${mode === item.id ? 'border-emerald-500' : 'border-slate-300 dark:border-slate-600'}`}>
                              {mode === item.id && <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-sm text-slate-800 dark:text-slate-200">{item.title}</span>
                                <span className="text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                  {item.badge}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeTab === 'SKIN' && (
                      <motion.div
                        key="tab-skin"
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 5 }}
                        transition={{ duration: 0.15 }}
                        className="grid grid-cols-1 gap-2.5"
                      >
                        {Object.values(GAME_THEMES).map((theme) => {
                          const isSelected = themeId === theme.id;
                          return (
                            <div
                              key={theme.id}
                              onClick={() => {
                                audio.playClick();
                                setThemeId(theme.id);
                                localStorage.setItem('SNAKE_THEME', theme.id);
                              }}
                              className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                                isSelected 
                                  ? 'border-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10' 
                                  : 'border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/10'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {/* Theme Swatch Box */}
                                <div 
                                  className="w-12 h-10 rounded-xl flex items-center justify-center gap-0.5 relative overflow-hidden shadow-inner border border-black/10"
                                  style={{ backgroundColor: theme.canvasBg }}
                                >
                                  {/* Grid representation */}
                                  <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `linear-gradient(to right, ${theme.gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${theme.gridLineColor} 1px, transparent 1px)`, backgroundSize: '6px 6px' }} />
                                  
                                  {/* Snake representation */}
                                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.snakeBody }} />
                                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.snakeBody }} />
                                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.snakeHead }} />
                                  
                                  {/* Fruit representation */}
                                  <div className="w-1.5 h-1.5 rounded-full ml-1" style={{ backgroundColor: theme.fruitBg }} />
                                </div>
                                <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">{theme.name}</span>
                              </div>

                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-emerald-500' : 'border-slate-300 dark:border-slate-600'}`}>
                                {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />}
                              </div>
                            </div>
                          );
                        })}
                      </motion.div>
                    )}

                    {activeTab === 'STATS' && (
                      <motion.div
                        key="tab-stats"
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 5 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-3"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                            <span className="text-[10px] text-slate-400 font-extrabold uppercase block tracking-wider mb-0.5">Games Played</span>
                            <span className="text-xl font-display font-extrabold text-slate-800 dark:text-slate-100">{stats.totalGamesPlayed}</span>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                            <span className="text-[10px] text-slate-400 font-extrabold uppercase block tracking-wider mb-0.5">Fruits Consumed</span>
                            <span className="text-xl font-display font-extrabold text-slate-800 dark:text-slate-100">{stats.totalFruitsEaten}</span>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                            <span className="text-[10px] text-slate-400 font-extrabold uppercase block tracking-wider mb-0.5">Average Score</span>
                            <span className="text-xl font-display font-extrabold text-slate-800 dark:text-slate-100">{stats.averageScore} <span className="text-[10px] text-slate-400 font-normal">pts</span></span>
                          </div>
                          <div className="bg-slate-50 dark:bg-slate-800/30 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/50">
                            <span className="text-[10px] text-slate-400 font-extrabold uppercase block tracking-wider mb-0.5">Difficulty Boost</span>
                            <span className="text-xs font-bold text-emerald-500 block mt-1">{DIFFICULTIES[difficulty].multiplier}x multiplier</span>
                          </div>
                        </div>

                        {/* Reset Stats Action */}
                        <div className="flex justify-end pt-1">
                          <button
                            onClick={handleResetStats}
                            className="text-xs text-red-500 hover:text-red-600 font-semibold flex items-center gap-1 bg-red-500/5 hover:bg-red-500/10 px-3.5 py-2 rounded-xl border border-red-500/10 active:scale-95 transition-all"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Reset Game Data
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Big Green Play Button */}
                <div className="mt-6 pt-2 pb-1">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleStartGame}
                    className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-display font-extrabold text-base tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    START MISSION
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              // ---------------- ACTIVE GAMEPLAY SCREEN ----------------
              <motion.div
                key="gameplay"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col justify-between"
              >
                {/* HUD Panel with beautiful high-contrast and themed design */}
                <div className={`flex justify-between items-center mb-4 px-2.5 py-2 rounded-2xl ${
                  activeTheme.id === 'VIBRANT_PALETTE' 
                    ? 'bg-indigo-950/60 border border-indigo-500/20 shadow-md text-white' 
                    : 'bg-slate-50 dark:bg-slate-800/40'
                }`}>
                  {/* Home Button */}
                  <button
                    onClick={handleBackToLobby}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                      activeTheme.id === 'VIBRANT_PALETTE'
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" /> Lobby
                  </button>

                  {/* High Score & Current Score Counter */}
                  <div className="flex gap-4 items-center">
                    <div className="flex flex-col items-end">
                      <span className={`text-[8px] uppercase tracking-widest font-extrabold ${
                        activeTheme.id === 'VIBRANT_PALETTE' ? 'text-indigo-200' : 'text-slate-400'
                      }`}>Best</span>
                      <span className={`text-xs font-black ${
                        activeTheme.id === 'VIBRANT_PALETTE' ? 'text-indigo-200' : 'text-slate-700 dark:text-slate-200'
                      }`}>{stats.highScore}</span>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border ${
                      activeTheme.id === 'VIBRANT_PALETTE'
                        ? 'bg-indigo-600 border-indigo-400/30 shadow-indigo-500/20 text-white animate-pulse-glow'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                    }`}>
                      <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400 animate-pulse-glow" />
                      <span className="text-sm font-display font-black leading-none">
                        {String(score).padStart(3, '0')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Game Board (Canvas + Touch Controls) */}
                <div className="flex-1 flex items-center justify-center py-2">
                  <GameBoard
                    snake={snake}
                    fruit={fruit}
                    fruitType={fruitType}
                    goldenTimer={goldenTimer}
                    obstacles={obstacles}
                    direction={direction}
                    theme={activeTheme}
                    mode={mode}
                    isPaused={isPaused}
                    isGameOver={isGameOver}
                    isPlaying={isPlaying}
                    onDirectionChange={handleDirectionChange}
                    onPauseToggle={handlePauseToggle}
                    onReset={handleReset}
                  />
                </div>

                {/* Real-time Dynamic Speed Control System (Slower / Faster) */}
                <div className={`mx-2.5 px-3 py-1.5 rounded-2xl flex items-center justify-between gap-3 border transition-colors duration-300 ${
                  activeTheme.id === 'VIBRANT_PALETTE'
                    ? 'bg-indigo-950/40 border-indigo-500/20 text-indigo-200'
                    : activeTheme.id === 'KING_COBRA'
                    ? 'bg-[#988773]/10 border-[#6a5948]/25 text-amber-900 dark:text-amber-200'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200/50 dark:border-slate-800/50 text-slate-700 dark:text-slate-300'
                }`}>
                  <div className="flex items-center gap-1 select-none">
                    <Gauge className="w-3.5 h-3.5 opacity-80" />
                    <span className="text-[9px] font-black uppercase tracking-wider">Speed</span>
                  </div>

                  {/* Slower (Turtle) button */}
                  <div className="flex items-center gap-1.5 flex-1 max-w-[170px]">
                    <button
                      onClick={() => {
                        audio.playClick();
                        setSpeedMultiplier((prev) => Math.max(0.5, parseFloat((prev - 0.25).toFixed(2))));
                      }}
                      className={`p-1 rounded-lg hover:scale-105 active:scale-95 transition-all ${
                        speedMultiplier <= 0.5 ? 'opacity-30 cursor-not-allowed' : 'opacity-100'
                      }`}
                      title="Slower"
                    >
                      <Turtle className="w-3.5 h-3.5" />
                    </button>

                    {/* Speed Indicator Slider */}
                    <input
                      type="range"
                      min="0.5"
                      max="2.5"
                      step="0.25"
                      value={speedMultiplier}
                      onChange={(e) => {
                        setSpeedMultiplier(parseFloat(e.target.value));
                      }}
                      className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />

                    {/* Faster (Rabbit) button */}
                    <button
                      onClick={() => {
                        audio.playClick();
                        setSpeedMultiplier((prev) => Math.min(2.5, parseFloat((prev + 0.25).toFixed(2))));
                      }}
                      className={`p-1 rounded-lg hover:scale-105 active:scale-95 transition-all ${
                        speedMultiplier >= 2.5 ? 'opacity-30 cursor-not-allowed' : 'opacity-100'
                      }`}
                      title="Faster"
                    >
                      <Rabbit className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Speed Badge */}
                  <div className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold tracking-tight select-none ${
                    speedMultiplier > 1.25 
                      ? 'bg-rose-500/15 text-rose-500' 
                      : speedMultiplier < 0.8 
                      ? 'bg-sky-500/15 text-sky-500' 
                      : 'bg-emerald-500/15 text-emerald-500'
                  }`}>
                    {speedMultiplier.toFixed(2)}x
                  </div>
                </div>

                {/* Keyboard hints info row */}
                <div className="text-center py-1 select-none">
                  <span className="text-[8px] text-slate-400 font-bold bg-slate-50 dark:bg-slate-800/50 px-2 py-0.5 rounded-md inline-flex items-center gap-1 uppercase">
                    <Info className="w-2.5 h-2.5 text-emerald-500" /> Space: Pause • Swipe: Slither • Q/E: Speed
                  </span>
                </div>

                {/* Mobile Touch Controller (tactile d-pad) */}
                <div className="mt-3">
                  <VirtualDpad
                    currentDirection={direction}
                    onDirectionChange={handleDirectionChange}
                    theme={activeTheme}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  </div>
  );
}
