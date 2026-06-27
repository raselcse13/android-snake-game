import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Position, Direction, GameTheme, GameMode } from '../types';

interface GameBoardProps {
  snake: Position[];
  fruit: Position;
  fruitType: 'CLASSIC' | 'GOLDEN';
  goldenTimer: number; // in seconds
  obstacles: Position[];
  direction: Direction;
  theme: GameTheme;
  mode: GameMode;
  isPaused: boolean;
  isGameOver: boolean;
  isPlaying: boolean;
  onDirectionChange: (dir: Direction) => void;
  onPauseToggle: () => void;
  onReset: () => void;
}

export default function GameBoard({
  snake,
  fruit,
  fruitType,
  goldenTimer,
  obstacles,
  direction,
  theme,
  mode,
  isPaused,
  isGameOver,
  isPlaying,
  onDirectionChange,
  onPauseToggle,
  onReset,
}: GameBoardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boardSize, setBoardSize] = useState<number>(340); // Default fallback

  // Touch swipe handling
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const GRID_COUNT = 20;

  // Track resizing to fit screen perfectly on mobile
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        // Find smallest dimensions to keep it a perfect square
        const { width, height } = entry.contentRect;
        const squareSize = Math.min(width, height, 400); // Max size of 400px
        if (squareSize > 100) {
          setBoardSize(squareSize);
        }
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Handle Swipe start
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  // Handle Swipe end
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;

    const start = touchStartRef.current;
    const end = {
      x: e.changedTouches[0].clientX,
      y: e.changedTouches[0].clientY,
    };

    const dx = end.x - start.x;
    const dy = end.y - start.y;

    const minSwipeDistance = 30; // Minimum distance in px to detect swipe

    if (Math.max(Math.abs(dx), Math.abs(dy)) > minSwipeDistance) {
      if (Math.abs(dx) > Math.abs(dy)) {
        // Horizontal swipe
        if (dx > 0 && direction !== 'LEFT') {
          onDirectionChange('RIGHT');
        } else if (dx < 0 && direction !== 'RIGHT') {
          onDirectionChange('LEFT');
        }
      } else {
        // Vertical swipe
        if (dy > 0 && direction !== 'UP') {
          onDirectionChange('DOWN');
        } else if (dy < 0 && direction !== 'DOWN') {
          onDirectionChange('UP');
        }
      }
    }
    touchStartRef.current = null;
  };

  // Canvas Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = boardSize * dpr;
    canvas.height = boardSize * dpr;
    ctx.scale(dpr, dpr);

    // Clear and draw background
    ctx.fillStyle = theme.canvasBg;
    ctx.fillRect(0, 0, boardSize, boardSize);

    const cellSize = boardSize / GRID_COUNT;

    // 1. Draw grid lines (subtle check pattern or standard grid)
    ctx.strokeStyle = theme.gridLineColor;
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_COUNT; i++) {
      // Vertical lines
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, boardSize);
      ctx.stroke();

      // Horizontal lines
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(boardSize, i * cellSize);
      ctx.stroke();
    }

    // 2. Draw Obstacles (if in obstacles mode)
    if (mode === 'OBSTACLES') {
      ctx.fillStyle = theme.obstacleBg;
      obstacles.forEach((obs) => {
        // Draw brick-like pattern
        ctx.fillRect(obs.x * cellSize + 1, obs.y * cellSize + 1, cellSize - 2, cellSize - 2);
        
        // Brick cracks / patterns for nice aesthetics
        ctx.strokeStyle = theme.id === 'RETRO_CLASSIC' ? '#1b301b' : 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(obs.x * cellSize + 1, obs.y * cellSize + cellSize / 2);
        ctx.lineTo(obs.x * cellSize + cellSize - 1, obs.y * cellSize + cellSize / 2);
        ctx.moveTo(obs.x * cellSize + cellSize / 2, obs.y * cellSize + 1);
        ctx.lineTo(obs.x * cellSize + cellSize / 2, obs.y * cellSize + cellSize / 2);
        ctx.stroke();
      });
    }

    // 3. Draw Fruit
    const fruitX = fruit.x * cellSize + cellSize / 2;
    const fruitY = fruit.y * cellSize + cellSize / 2;
    const fruitRadius = (cellSize / 2) * 0.85;

    // Golden glow or classic glow
    if (theme.glowClass || fruitType === 'GOLDEN') {
      ctx.shadowColor = fruitType === 'GOLDEN' ? 'rgba(251, 191, 36, 0.9)' : theme.fruitGlow;
      ctx.shadowBlur = fruitType === 'GOLDEN' ? 14 : 8;
    } else {
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = fruitType === 'GOLDEN' ? '#fbbf24' : theme.fruitBg;
    ctx.beginPath();
    ctx.arc(fruitX, fruitY, fruitRadius, 0, Math.PI * 2);
    ctx.fill();

    // Draw a small leaf or crown on food
    ctx.shadowBlur = 0; // reset shadow
    ctx.fillStyle = fruitType === 'GOLDEN' ? '#b45309' : '#16a34a';
    ctx.beginPath();
    ctx.ellipse(
      fruitX + (fruitType === 'GOLDEN' ? 0 : 2), 
      fruitY - fruitRadius + 1, 
      2, 4, 
      Math.PI / 4, 0, Math.PI * 2
    );
    ctx.fill();

    // 4. Draw Snake
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      const isCobraHood = theme.id === 'KING_COBRA' && index === 1;
      const x = segment.x * cellSize;
      const y = segment.y * cellSize;
      const size = cellSize;

      ctx.fillStyle = isHead ? theme.snakeHead : theme.snakeBody;

      if (isHead) {
        ctx.beginPath();
        // Rounded corners on the front depending on current direction
        const radius = size * 0.45;
        ctx.roundRect(x + 1, y + 1, size - 2, size - 2, radius);
        ctx.fill();

        // Draw cute snake eyes!
        ctx.fillStyle = theme.snakeEye;
        const eyeSize = size * 0.15;
        const offset = size * 0.25;

        let leftEye = { x: 0, y: 0 };
        let rightEye = { x: 0, y: 0 };

        if (direction === 'UP') {
          leftEye = { x: x + offset, y: y + offset };
          rightEye = { x: x + size - offset, y: y + offset };
        } else if (direction === 'DOWN') {
          leftEye = { x: x + offset, y: y + size - offset };
          rightEye = { x: x + size - offset, y: y + size - offset };
        } else if (direction === 'LEFT') {
          leftEye = { x: x + offset, y: y + offset };
          rightEye = { x: x + offset, y: y + size - offset };
        } else if (direction === 'RIGHT') {
          leftEye = { x: x + size - offset, y: y + offset };
          rightEye = { x: x + size - offset, y: y + size - offset };
        }

        ctx.beginPath();
        ctx.arc(leftEye.x, leftEye.y, eyeSize, 0, Math.PI * 2);
        ctx.arc(rightEye.x, rightEye.y, eyeSize, 0, Math.PI * 2);
        ctx.fill();

        // Small black pupil
        ctx.fillStyle = '#000000';
        if (theme.snakeEye !== '#000000') {
          ctx.beginPath();
          ctx.arc(leftEye.x, leftEye.y, eyeSize * 0.5, 0, Math.PI * 2);
          ctx.arc(rightEye.x, rightEye.y, eyeSize * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Add small angry eyebrow lines if King Cobra to make it look aggressive!
        if (theme.id === 'KING_COBRA') {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (direction === 'UP' || direction === 'DOWN') {
            ctx.moveTo(leftEye.x - 2, leftEye.y - 3);
            ctx.lineTo(leftEye.x + 2, leftEye.y - 2);
            ctx.moveTo(rightEye.x + 2, rightEye.y - 3);
            ctx.lineTo(rightEye.x - 2, rightEye.y - 2);
          } else {
            ctx.moveTo(leftEye.x - 3, leftEye.y - 2);
            ctx.lineTo(leftEye.x - 2, leftEye.y + 2);
            ctx.moveTo(rightEye.x - 3, rightEye.y + 2);
            ctx.lineTo(rightEye.x - 2, rightEye.y - 2);
          }
          ctx.stroke();

          // Draw a small red forked tongue sticking out!
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const cx = x + size / 2;
          const cy = y + size / 2;
          if (direction === 'UP') {
            ctx.moveTo(cx, y + 1);
            ctx.lineTo(cx, y - 5);
            // left fork
            ctx.moveTo(cx, y - 5);
            ctx.lineTo(cx - 3, y - 9);
            // right fork
            ctx.moveTo(cx, y - 5);
            ctx.lineTo(cx + 3, y - 9);
          } else if (direction === 'DOWN') {
            ctx.moveTo(cx, y + size - 1);
            ctx.lineTo(cx, y + size + 5);
            // left fork
            ctx.moveTo(cx, y + size + 5);
            ctx.lineTo(cx - 3, y + size + 9);
            // right fork
            ctx.moveTo(cx, y + size + 5);
            ctx.lineTo(cx + 3, y + size + 9);
          } else if (direction === 'LEFT') {
            ctx.moveTo(x + 1, cy);
            ctx.lineTo(x - 5, cy);
            // top fork
            ctx.moveTo(x - 5, cy);
            ctx.lineTo(x - 9, cy - 3);
            // bottom fork
            ctx.moveTo(x - 5, cy);
            ctx.lineTo(x - 9, cy + 3);
          } else if (direction === 'RIGHT') {
            ctx.moveTo(x + size - 1, cy);
            ctx.lineTo(x + size + 5, cy);
            // top fork
            ctx.moveTo(x + size + 5, cy);
            ctx.lineTo(x + size + 9, cy - 3);
            // bottom fork
            ctx.moveTo(x + size + 5, cy);
            ctx.lineTo(x + size + 9, cy + 3);
          }
          ctx.stroke();
        }
      } else if (isCobraHood) {
        // Flare out the neck segment to resemble a real King Cobra hood!
        ctx.beginPath();
        const flare = size * 0.35; // Generous hood flare size extension
        let hX = x + 1;
        let hY = y + 1;
        let hW = size - 2;
        let hH = size - 2;

        if (direction === 'UP' || direction === 'DOWN') {
          hX -= flare;
          hW += flare * 2;
        } else {
          hY -= flare;
          hH += flare * 2;
        }

        // Draw the outer dark hood flaps
        ctx.fillStyle = '#4c3f32'; // Deep scaly brownish-charcoal matching the back hood
        ctx.beginPath();
        ctx.roundRect(hX, hY, hW, hH, size * 0.5);
        ctx.fill();

        // Draw the lighter underbelly throat plates in the center (from the photo!)
        ctx.fillStyle = '#eadecc'; // Light cream/tan throat
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, size - 2, size - 2, size * 0.2);
        ctx.fill();

        // Draw the distinct horizontal zebra-stripes on the creamy throat plates (from the photo!)
        ctx.fillStyle = '#312a22'; // Dark charcoal bars
        for (let i = 1; i <= 3; i++) {
          const step = (size / 4) * i;
          if (direction === 'UP' || direction === 'DOWN') {
            ctx.fillRect(x + 2, y + step - 1, size - 4, 1.5);
          } else {
            ctx.fillRect(x + step - 1, y + 2, 1.5, size - 4);
          }
        }

        // Draw the signature dark "eyespots" / markings on the flared outer wings (from the photo!)
        ctx.fillStyle = '#221a15'; // Dark spot core
        ctx.strokeStyle = '#e69a35'; // Golden outline for spots
        ctx.lineWidth = 1;

        if (direction === 'UP' || direction === 'DOWN') {
          // Left wing spot
          ctx.beginPath();
          ctx.arc(hX + flare / 2, hY + hH / 2, size * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Right wing spot
          ctx.beginPath();
          ctx.arc(hX + hW - flare / 2, hY + hH / 2, size * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // Upper wing spot
          ctx.beginPath();
          ctx.arc(hX + hW / 2, hY + flare / 2, size * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Lower wing spot
          ctx.beginPath();
          ctx.arc(hX + hW / 2, hY + hH - flare / 2, size * 0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

      } else {
        // Standard body segment - draw rounded rect
        ctx.beginPath();
        const radius = size * 0.25;
        ctx.roundRect(x + 1.5, y + 1.5, size - 3, size - 3, radius);
        ctx.fill();

        // Retro blocky scale pattern
        if (theme.id === 'RETRO_CLASSIC') {
          ctx.fillStyle = theme.canvasBg;
          ctx.fillRect(x + size / 2 - 1, y + size / 2 - 1, 2, 2);
        }

        // Exotic banded stripe scale pattern for Desert King Cobra (from photo)
        if (theme.id === 'KING_COBRA') {
          ctx.fillStyle = '#4c3f32'; // Alternating darker scaly bands
          if (index % 2 === 0) {
            ctx.beginPath();
            if (direction === 'UP' || direction === 'DOWN') {
              ctx.fillRect(x + 1.5, y + size / 2 - 1.5, size - 3, 3);
            } else {
              ctx.fillRect(x + size / 2 - 1.5, y + 1.5, 3, size - 3);
            }
          }
        }
      }
    });

  }, [snake, fruit, fruitType, obstacles, direction, theme, mode, boardSize]);

  return (
    <div className="flex flex-col items-center w-full select-none">
      {/* Golden Fruit Countdown Bar */}
      {fruitType === 'GOLDEN' && isPlaying && !isPaused && !isGameOver && (
        <div className="w-full max-w-[400px] mb-2 px-1">
          <div className="flex justify-between items-center text-xs font-semibold text-amber-500 mb-1">
            <span className="flex items-center gap-1">
              ✨ GOLDEN CHERRY SPAWNED!
            </span>
            <span>{goldenTimer}s</span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-amber-400 h-full transition-all duration-1000 ease-linear"
              style={{ width: `${(goldenTimer / 8) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Canvas Container */}
      <div 
        ref={containerRef}
        className="relative w-full aspect-square max-w-[400px] max-h-[400px] flex items-center justify-center rounded-3xl overflow-hidden shadow-xl"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ backgroundColor: theme.canvasBg }}
      >
        <canvas 
          ref={canvasRef} 
          style={{ width: boardSize, height: boardSize }}
          className="block touch-none"
        />

        {/* Start Game Overlay */}
        {!isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] flex flex-col items-center justify-center text-center p-6">
            <button
              onClick={onPauseToggle}
              className="w-16 h-16 flex items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-400 active:scale-95 transition-all shadow-lg hover:shadow-emerald-500/20"
            >
              <Play className="w-8 h-8 fill-current ml-1" />
            </button>
            <span className="mt-4 text-white text-sm font-semibold tracking-wider uppercase animate-blink">
              Tap to Play
            </span>
            <span className="mt-2 text-slate-300 text-xs max-w-[220px]">
              Swipe screen or use buttons/arrow keys to navigate
            </span>
          </div>
        )}

        {/* Paused Overlay */}
        {isPlaying && isPaused && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[3px] flex flex-col items-center justify-center text-center p-6">
            <button
              onClick={onPauseToggle}
              className="w-16 h-16 flex items-center justify-center rounded-full bg-amber-500 text-white hover:bg-amber-400 active:scale-95 transition-all shadow-lg"
            >
              <Play className="w-8 h-8 fill-current ml-1" />
            </button>
            <span className="mt-4 text-white text-lg font-bold uppercase tracking-widest">
              PAUSED
            </span>
            <span className="mt-1 text-slate-300 text-xs">
              Press play or pause key to resume
            </span>
          </div>
        )}

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-[4px] flex flex-col items-center justify-center text-center p-6">
            <span className="text-red-500 text-2xl font-display font-extrabold uppercase tracking-widest animate-float">
              GAME OVER
            </span>
            <p className="mt-2 text-slate-300 text-sm">
              Snake crashed into {mode === 'CLASSIC' ? 'a wall or itself' : mode === 'OBSTACLES' ? 'a blockade' : 'itself'}!
            </p>
            <button
              onClick={onReset}
              className="mt-6 px-6 py-2.5 rounded-full bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-2 shadow-lg active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
