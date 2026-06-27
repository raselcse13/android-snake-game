export type Position = {
  x: number;
  y: number;
};

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameMode = 'CLASSIC' | 'PORTAL' | 'OBSTACLES';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type ThemeId = 'RETRO_CLASSIC' | 'VIBRANT_PALETTE' | 'CYBERPUNK' | 'FOREST' | 'CHERRY' | 'ROYAL_GOLD' | 'KING_COBRA';

export interface GameTheme {
  id: ThemeId;
  name: string;
  canvasBg: string;
  gridLineColor: string;
  snakeHead: string;
  snakeBody: string;
  snakeEye: string;
  fruitBg: string;
  fruitGlow: string;
  obstacleBg: string;
  accentText: string;
  accentBg: string;
  primaryButton: string;
  primaryButtonHover: string;
  cardBg: string;
  containerBg: string;
  glowClass?: string;
}

export interface GameStats {
  highScore: number;
  totalFruitsEaten: number;
  totalGamesPlayed: number;
  averageScore: number;
}

export const DIFFICULTIES: Record<Difficulty, { label: string; speedMs: number; multiplier: number }> = {
  EASY: { label: 'Easy (Casual)', speedMs: 180, multiplier: 1 },
  MEDIUM: { label: 'Medium (Standard)', speedMs: 110, multiplier: 1.5 },
  HARD: { label: 'Hard (Expert)', speedMs: 70, multiplier: 2.2 },
};

export const GAME_THEMES: Record<ThemeId, GameTheme> = {
  RETRO_CLASSIC: {
    id: 'RETRO_CLASSIC',
    name: 'Nokia 3310 Classic',
    canvasBg: '#8fac8f',
    gridLineColor: '#839e83',
    snakeHead: '#1b301b',
    snakeBody: '#223e22',
    snakeEye: '#8fac8f',
    fruitBg: '#0f1c0f',
    fruitGlow: 'rgba(15, 28, 15, 0.4)',
    obstacleBg: '#2f4f2f',
    accentText: 'text-[#1b301b]',
    accentBg: 'bg-[#8fac8f]',
    primaryButton: 'bg-[#1b301b] hover:bg-[#2e4d2e] text-[#8fac8f]',
    primaryButtonHover: 'bg-[#223e22]',
    cardBg: 'bg-[#9cbfa0]/30 border-2 border-[#1b301b]',
    containerBg: 'bg-[#7e9e7e]',
    glowClass: 'retro-glow text-[#1b301b]',
  },
  VIBRANT_PALETTE: {
    id: 'VIBRANT_PALETTE',
    name: 'Vibrant Indigo',
    canvasBg: '#0c0721',
    gridLineColor: '#1a113d',
    snakeHead: '#10b981', // Emerald-500
    snakeBody: '#34d399', // Emerald-400
    snakeEye: '#000000',
    fruitBg: '#f43f5e', // Rose-500
    fruitGlow: 'rgba(244, 63, 94, 0.7)',
    obstacleBg: '#4f46e5', // Indigo-600
    accentText: 'text-indigo-400',
    accentBg: 'bg-indigo-500/10',
    primaryButton: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 font-bold',
    primaryButtonHover: 'bg-indigo-500',
    cardBg: 'bg-indigo-950/40 border border-indigo-500/30 backdrop-blur-md',
    containerBg: 'bg-zinc-900',
    glowClass: 'animate-pulse-glow text-rose-500',
  },
  CYBERPUNK: {
    id: 'CYBERPUNK',
    name: 'Cyberpunk Neon',
    canvasBg: '#0f0c1b',
    gridLineColor: '#1d1533',
    snakeHead: '#ec4899',
    snakeBody: '#db2777',
    snakeEye: '#ffffff',
    fruitBg: '#06b6d4',
    fruitGlow: 'rgba(6, 182, 212, 0.8)',
    obstacleBg: '#4b5563',
    accentText: 'text-pink-500',
    accentBg: 'bg-pink-500/15',
    primaryButton: 'bg-pink-600 hover:bg-pink-500 text-white shadow-pink-500/20 shadow-md',
    primaryButtonHover: 'bg-pink-500',
    cardBg: 'bg-indigo-950/40 border border-indigo-500/30 backdrop-blur-md',
    containerBg: 'bg-slate-950',
    glowClass: 'animate-pulse-glow text-cyan-400',
  },
  FOREST: {
    id: 'FOREST',
    name: 'Material Forest',
    canvasBg: '#f0fbf4',
    gridLineColor: '#dcfce7',
    snakeHead: '#166534',
    snakeBody: '#22c55e',
    snakeEye: '#ffffff',
    fruitBg: '#ef4444',
    fruitGlow: 'rgba(239, 68, 68, 0.5)',
    obstacleBg: '#451a03',
    accentText: 'text-emerald-700',
    accentBg: 'bg-emerald-50',
    primaryButton: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md',
    primaryButtonHover: 'bg-emerald-700',
    cardBg: 'bg-white border border-emerald-100 shadow-sm',
    containerBg: 'bg-emerald-50/50',
  },
  CHERRY: {
    id: 'CHERRY',
    name: 'Sakura Blossom',
    canvasBg: '#fff5f5',
    gridLineColor: '#ffe3e3',
    snakeHead: '#be185d',
    snakeBody: '#f472b6',
    snakeEye: '#ffffff',
    fruitBg: '#991b1b',
    fruitGlow: 'rgba(153, 27, 27, 0.4)',
    obstacleBg: '#5c2d3a',
    accentText: 'text-pink-700',
    accentBg: 'bg-pink-50',
    primaryButton: 'bg-pink-600 hover:bg-pink-700 text-white shadow-sm',
    primaryButtonHover: 'bg-pink-700',
    cardBg: 'bg-white border border-pink-100 shadow-sm',
    containerBg: 'bg-pink-50/30',
  },
  ROYAL_GOLD: {
    id: 'ROYAL_GOLD',
    name: 'Royal Gold & Velvet',
    canvasBg: '#111827',
    gridLineColor: '#1f2937',
    snakeHead: '#fbbf24',
    snakeBody: '#f59e0b',
    snakeEye: '#000000',
    fruitBg: '#dc2626',
    fruitGlow: 'rgba(220, 38, 38, 0.6)',
    obstacleBg: '#4b5563',
    accentText: 'text-amber-500',
    accentBg: 'bg-amber-500/10',
    primaryButton: 'bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold shadow-md',
    primaryButtonHover: 'bg-amber-600',
    cardBg: 'bg-slate-900 border border-amber-500/20',
    containerBg: 'bg-slate-950',
    glowClass: 'text-amber-400',
  },
  KING_COBRA: {
    id: 'KING_COBRA',
    name: 'Desert King Cobra',
    canvasBg: '#d2c6b1', // sandy granite stone color from photo
    gridLineColor: '#c5b8a2', // rock texture lines
    snakeHead: '#6a5948', // scaly grey-brown matching cobra in photo
    snakeBody: '#988773', // lighter sandy-grey banded scales
    snakeEye: '#272522', // deep realistic black cobra eye
    fruitBg: '#962d22', // rustic reddish desert fruit
    fruitGlow: 'rgba(150, 45, 34, 0.4)',
    obstacleBg: '#544637', // dark basalt granite rocks
    accentText: 'text-amber-800 dark:text-amber-200',
    accentBg: 'bg-amber-800/15',
    primaryButton: 'bg-[#6a5948] hover:bg-[#57493a] text-[#f4efe6] font-extrabold shadow-lg',
    primaryButtonHover: 'bg-[#57493a]',
    cardBg: 'bg-[#988773]/20 border border-[#6a5948]/30 backdrop-blur-md',
    containerBg: 'bg-[#ece5d8]',
    glowClass: 'retro-glow text-[#6a5948]',
  },
};
