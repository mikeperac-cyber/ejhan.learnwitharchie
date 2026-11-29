import { useState, useEffect, useRef, type ReactElement } from 'react';
import { ArchieMascot } from './ArchieMascot';
import { recordPomodoroCompletion } from '../lib/plannerStore';
import type { MascotState } from '../types';

export function TimerView(): ReactElement {
  const [mode, setMode] = useState<'pomodoro' | 'deep' | 'stopwatch'>('pomodoro');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [mascotState, setMascotState] = useState<MascotState>('idle');
  const initialSecondsRef = useRef(25 * 60);

  const playAudio = (src: string) => {
    try {
      const audio = new Audio(src);
      void audio.play();
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isRunning) {
      interval = setInterval(() => {
        setSecondsLeft(prev => {
          if (mode === 'stopwatch') {
            return prev + 1;
          }
          if (prev <= 1) {
            // Timer complete
            playAudio('/sounds/zamanlayicibitti.mp3');
            setIsRunning(false);
            setMascotState('success');

            const completedMins = Math.round(initialSecondsRef.current / 60);
            if (!isBreak) {
              recordPomodoroCompletion(completedMins);
              // Award pearls
              const cur = Number.parseInt(localStorage.getItem('archie_pearls') || '0', 10);
              localStorage.setItem('archie_pearls', (cur + completedMins).toString());
            }

            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, mode, isBreak]);

  const selectPreset = (newMode: 'pomodoro' | 'deep' | 'stopwatch') => {
    setIsRunning(false);
    setIsBreak(false);
    setMode(newMode);
    setMascotState('idle');
    playAudio('/sounds/tustiklama.mp3');

    if (newMode === 'pomodoro') {
      initialSecondsRef.current = 25 * 60;
      setSecondsLeft(25 * 60);
    } else if (newMode === 'deep') {
      initialSecondsRef.current = 50 * 60;
      setSecondsLeft(50 * 60);
    } else {
      initialSecondsRef.current = 0;
      setSecondsLeft(0);
    }
  };

  const toggleStart = () => {
    playAudio(isRunning ? '/sounds/tustiklama.mp3' : '/sounds/zamanlayicibasladi.mp3');
    setIsRunning(!isRunning);
    setMascotState(isRunning ? 'idle' : 'focus');
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(initialSecondsRef.current);
    setMascotState('idle');
    playAudio('/sounds/tustiklama.mp3');
  };

  const formatDisplayTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="timer-view-container">
      <div className="timer-card">
        {/* Preset Mode Tabs */}
        <div className="timer-mode-tabs">
          <button
            type="button"
            className={`timer-tab ${mode === 'pomodoro' ? 'active' : ''}`}
            onClick={() => selectPreset('pomodoro')}
          >
            🍅 Pomodoro (25 dk)
          </button>
          <button
            type="button"
            className={`timer-tab ${mode === 'deep' ? 'active' : ''}`}
            onClick={() => selectPreset('deep')}
          >
            🌊 Derin Dalış (50 dk)
          </button>
          <button
            type="button"
            className={`timer-tab ${mode === 'stopwatch' ? 'active' : ''}`}
            onClick={() => selectPreset('stopwatch')}
          >
            ⏱️ Kronometre
          </button>
        </div>

        {/* Big Circular/Digital Clock Display */}
        <div className="timer-display-wrap">
          <div className="timer-mascot-row">
            <ArchieMascot state={mascotState} size={84} />
          </div>

          <div className="timer-big-digits">{formatDisplayTime(secondsLeft)}</div>
          <span className="timer-status-hint">
            {isRunning ? (isBreak ? '☕ Mola Zamanı' : '🎯 Archie ile Odaktasın!') : 'Hazır olduğunda başlat'}
          </span>
        </div>

        {/* Control Buttons */}
        <div className="timer-controls">
          <button
            type="button"
            className={`timer-main-btn ${isRunning ? 'pause' : 'start'}`}
            onClick={toggleStart}
          >
            {isRunning ? '⏸️ Duraklat' : '▶️ Odaklanmaya Başla'}
          </button>
          <button type="button" className="timer-reset-btn" onClick={resetTimer}>
            🔄 Sıfırla
          </button>
        </div>

        <div className="timer-pearl-note">
          💡 Her 1 dakikalık kesintisiz odaklanma hesabına <strong>1 İnci</strong> kazandırır!
        </div>
      </div>
    </div>
  );
}
