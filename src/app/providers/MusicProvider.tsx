import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  vietnameseMusicEngine,
  type MusicStyleId,
} from '@/src/shared/lib/audio/vietnameseMusicEngine';

interface MusicContextValue {
  playing: boolean;
  style: MusicStyleId;
  volume: number;
  togglePlay: () => void;
  setStyle: (style: MusicStyleId) => void;
  setVolume: (volume: number) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const [playing, setPlaying] = useState(false);
  const [style, setStyleState] = useState<MusicStyleId>('spa_lotus');
  const [volume, setVolumeState] = useState(0.45);

  useEffect(() => {
    return () => {
      vietnameseMusicEngine.stop();
    };
  }, []);

  const togglePlay = () => {
    if (playing) {
      vietnameseMusicEngine.stop();
      setPlaying(false);
    } else {
      vietnameseMusicEngine.start(style);
      setPlaying(true);
    }
  };

  const setStyle = (next: MusicStyleId) => {
    setStyleState(next);
    vietnameseMusicEngine.setStyle(next);
    if (!playing) {
      vietnameseMusicEngine.start(next);
      setPlaying(true);
    }
  };

  const setVolume = (next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setVolumeState(clamped);
    vietnameseMusicEngine.setVolume(clamped);
  };

  return (
    <MusicContext.Provider value={{ playing, style, volume, togglePlay, setStyle, setVolume }}>
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) {
    throw new Error('useMusic must be used inside MusicProvider');
  }
  return ctx;
}
