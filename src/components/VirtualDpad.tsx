import React from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Direction, GameTheme } from '../types';
import { audio } from '../utils/audio';

interface VirtualDpadProps {
  currentDirection: Direction;
  onDirectionChange: (dir: Direction) => void;
  theme: GameTheme;
}

export default function VirtualDpad({
  currentDirection,
  onDirectionChange,
  theme,
}: VirtualDpadProps) {
  
  const handlePress = (direction: Direction) => {
    onDirectionChange(direction);
    audio.playClick();
    
    // Attempt standard haptic feedback vibration if available (e.g., short 15ms click)
    if (navigator.vibrate) {
      try {
        navigator.vibrate(12);
      } catch (_) {}
    }
  };

  const getButtonStyles = (dir: Direction) => {
    const isActive = currentDirection === dir;
    
    if (theme.id === 'RETRO_CLASSIC') {
      return {
        base: `w-14 h-14 flex items-center justify-center rounded-lg border-2 border-[#1b301b] font-bold select-none active:scale-95 transition-all touch-none`,
        active: 'bg-[#1b301b] text-[#8fac8f]',
        inactive: 'bg-[#8fac8f] text-[#1b301b]',
      };
    }

    if (theme.id === 'CYBERPUNK') {
      return {
        base: `w-14 h-14 flex items-center justify-center rounded-full border border-pink-500/30 select-none active:scale-90 transition-all touch-none backdrop-blur-sm`,
        active: 'bg-pink-600 text-white shadow-[0_0_15px_rgba(236,72,153,0.6)] border-pink-400',
        inactive: 'bg-indigo-950/60 text-pink-400 hover:text-pink-300',
      };
    }

    // Material Forest, Sakura, or Royal Gold defaults
    return {
      base: `w-14 h-14 flex items-center justify-center rounded-2xl shadow-sm border select-none active:scale-90 transition-all touch-none`,
      active: `${theme.primaryButton} scale-95 border-transparent`,
      inactive: `bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300`,
    };
  };

  const Button = ({ dir, icon: Icon, label }: { dir: Direction; icon: any; label: string }) => {
    const styles = getButtonStyles(dir);
    const isActive = currentDirection === dir;

    // Trigger on both TouchStart (mobile low latency) and MouseDown (desktop testing)
    const triggerPress = (e: React.SyntheticEvent) => {
      e.preventDefault();
      handlePress(dir);
    };

    return (
      <button
        type="button"
        onTouchStart={triggerPress}
        onMouseDown={triggerPress}
        className={`${styles.base} ${isActive ? styles.active : styles.inactive}`}
        aria-label={label}
      >
        <Icon className="w-7 h-7" />
      </button>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center gap-1 my-2 select-none">
      {/* Up Button */}
      <div className="flex justify-center w-full">
        <Button dir="UP" icon={ChevronUp} label="Move Up" />
      </div>

      {/* Left, Center Spacing, Right Buttons */}
      <div className="flex items-center justify-center gap-6 w-full">
        <Button dir="LEFT" icon={ChevronLeft} label="Move Left" />
        
        {/* Core pivot point for layout spacing & thumb rest */}
        <div className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all duration-300
          ${theme.id === 'RETRO_CLASSIC' ? 'border-[#1b301b]/40 bg-[#8fac8f]' : 
            theme.id === 'CYBERPUNK' ? 'border-cyan-500/20 bg-cyan-950/20 shadow-[inset_0_0_10px_rgba(6,182,212,0.1)]' :
            'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
          }`}
        >
          <div className={`w-3 h-3 rounded-full 
            ${theme.id === 'RETRO_CLASSIC' ? 'bg-[#1b301b]/60' : 
              theme.id === 'CYBERPUNK' ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.8)]' :
              'bg-slate-300 dark:bg-slate-700'
            }`} 
          />
        </div>

        <Button dir="RIGHT" icon={ChevronRight} label="Move Right" />
      </div>

      {/* Down Button */}
      <div className="flex justify-center w-full">
        <Button dir="DOWN" icon={ChevronDown} label="Move Down" />
      </div>
    </div>
  );
}
