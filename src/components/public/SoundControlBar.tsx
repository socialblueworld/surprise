import { useEffect, useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { ThemePalette } from '../../constants/themes';
import { soundEngine } from '../../utils/soundEngine';

interface SoundControlBarProps {
  theme: ThemePalette;
  hasInteracted: boolean;
}

export function SoundControlBar({ theme, hasInteracted }: SoundControlBarProps) {
  const [audioState, setAudioState] = useState(() => soundEngine.getState());

  useEffect(() => {
    return soundEngine.subscribe(() => {
      setAudioState(soundEngine.getState());
    });
  }, []);

  if (!hasInteracted) return null;

  return (
    <div
      className="fixed top-4 right-4 z-40 flex items-center gap-2 px-3 py-2 rounded-2xl border shadow-lg"
      style={{
        backgroundColor: theme.cardBg,
        borderColor: theme.cardBorder,
        color: theme.textPrimary,
      }}
      role="region"
      aria-label="Audio controls"
    >
      <button
        type="button"
        onClick={() => soundEngine.toggleBgMusic()}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
        style={{
          backgroundColor: 'rgba(255,255,255,0.08)',
          color: theme.textPrimary,
        }}
        aria-label={audioState.isBgPlaying ? 'Pause background music' : 'Play background music'}
      >
        {audioState.isBgPlaying ? (
          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <Music className="w-3.5 h-3.5 hidden sm:inline" aria-hidden="true" />
        <span className="hidden sm:inline">
          {audioState.isBgPlaying ? 'Pause' : 'Music'}
        </span>
      </button>

      <div className="hidden sm:flex items-center gap-1.5 px-1">
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={audioState.bgVolume}
          onChange={(e) => soundEngine.setBgVolume(parseFloat(e.target.value))}
          className="w-16 accent-pink-300 cursor-pointer"
          aria-label="Background music volume"
        />
      </div>

      <button
        type="button"
        onClick={() => soundEngine.toggleMute()}
        className="p-2 rounded-xl transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white shrink-0"
        style={{
          backgroundColor: audioState.isMuted
            ? 'rgba(244, 63, 94, 0.28)'
            : 'rgba(255,255,255,0.08)',
          color: theme.textPrimary,
        }}
        aria-label={audioState.isMuted ? 'Unmute all sounds' : 'Mute all sounds'}
        title={audioState.isMuted ? 'Unmute sounds' : 'Mute sounds'}
      >
        {audioState.isMuted ? (
          <VolumeX className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Volume2 className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
