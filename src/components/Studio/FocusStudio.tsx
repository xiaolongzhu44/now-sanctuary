import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Maximize2,
  Minimize2,
  Timer,
  Wind,
  Sparkles,
  Volume2,
  VolumeX,
  Star,
  Clock,
  History,
  CloudRain,
  Waves,
  Radio,
  Bell,
  X,
} from 'lucide-react';
import type { FocusSession } from '../../types';
import type { StoreApi } from '../../hooks/useLocalStore';
import { audioEngine, type AmbientTrack } from '../../utils/audioEngine';
import { BreathworkCoach } from './BreathworkCoach';

interface FocusStudioProps {
  store: StoreApi;
}

type StudioSubTab = 'timer' | 'breath';
type CatchKind = 'past' | 'future' | 'distraction';

interface PresetOption {
  id: string;
  label: string;
  sublabel: string;
  minutes: number;
  mode: 'countdown' | 'stopwatch';
}

const PRESETS: PresetOption[] = [
  { id: '25', label: '25 分钟', sublabel: '番茄心流', minutes: 25, mode: 'countdown' },
  { id: '50', label: '50 分钟', sublabel: '深度工作', minutes: 50, mode: 'countdown' },
  { id: '90', label: '90 分钟', sublabel: '昼夜心流', minutes: 90, mode: 'countdown' },
  { id: 'stopwatch', label: '正计时', sublabel: '无压心流', minutes: 0, mode: 'stopwatch' },
];

const INTENTION_SUGGESTIONS = [
  '深度阅读30页',
  '专注写作不切屏',
  '静坐观息',
  '无干扰编程',
];

const CATCH_TOASTS: Record<CatchKind, string> = {
  past: '很好，觉察即回归 · 放下过去，回到此刻呼吸',
  future: '很好，觉察即回归 · 松开担忧，安住眼前一步',
  distraction: '很好，觉察即回归 · 温柔收心，回到此刻呼吸',
};

const RATING_LABELS: Record<number, string> = {
  1: '杂念较多，但坚持完成',
  2: '偶有游移，渐入平静',
  3: '气息安稳，保持觉察',
  4: '心神澄明，深度专注',
  5: '物我两忘，纯粹心流',
};

const AMBIENT_QUICK_ITEMS: { track: AmbientTrack; label: string; icon: React.ReactNode }[] = [
  { track: 'rain', label: '檐下细雨', icon: <CloudRain className="w-3.5 h-3.5" /> },
  { track: 'wind', label: '松林清风', icon: <Wind className="w-3.5 h-3.5" /> },
  { track: 'brown', label: '深沉白噪', icon: <Waves className="w-3.5 h-3.5" /> },
  { track: 'drone', label: '禅音共鸣', icon: <Radio className="w-3.5 h-3.5" /> },
  { track: 'woodfish', label: '清静木鱼', icon: <Bell className="w-3.5 h-3.5" /> },
];

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatSessionDate(iso: string): string {
  try {
    const d = new Date(iso);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${month}月${day}日 ${hh}:${mm}`;
  } catch {
    return iso;
  }
}

export const FocusStudio: React.FC<FocusStudioProps> = ({ store }) => {
  const [subTab, setSubTab] = useState<StudioSubTab>('timer');

  // Timer configuration
  const [mode, setMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [targetMinutes, setTargetMinutes] = useState<number>(25);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('35');
  const [showCustomInput, setShowCustomInput] = useState<boolean>(false);
  const [intention, setIntention] = useState<string>('');

  // Timer runtime state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);

  // Mind-Wandering Catcher state
  const [catches, setCatches] = useState<{ past: number; future: number; distraction: number }>({
    past: 0,
    future: 0,
    distraction: 0,
  });
  const [chimeOnCatch, setChimeOnCatch] = useState<boolean>(true);
  const [catchToast, setCatchToast] = useState<string | null>(null);
  const [rippleKind, setRippleKind] = useState<CatchKind | null>(null);

  // Zen Fullscreen & Ambient Quick Controls
  const [isZenFullscreen, setIsZenFullscreen] = useState<boolean>(false);
  const [ambientVolumes, setAmbientVolumes] = useState<Record<AmbientTrack, number>>(() =>
    audioEngine.getAmbientVolumes()
  );

  // Completion Modal state
  const [showCompletionModal, setShowCompletionModal] = useState<boolean>(false);
  const [completionMinutes, setCompletionMinutes] = useState<number>(0);
  const [postRating, setPostRating] = useState<number>(4);

  const toastTimerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);
  const targetSeconds = targetMinutes * 60;

  const openCompletionSummary = useCallback(
    (finalElapsedSec: number, playFullBowl: boolean) => {
      setIsRunning(false);
      setIsZenFullscreen(false);
      const mins = Math.max(1, Math.round(finalElapsedSec / 60));
      setCompletionMinutes(mins);
      setPostRating(4);
      setShowCompletionModal(true);
      if (playFullBowl) {
        audioEngine.playSingingBowl('full');
      }
    },
    []
  );

  // Tick interval
  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        if (mode === 'countdown' && prev >= targetSeconds) {
          return targetSeconds;
        }
        return prev + 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, mode, targetSeconds]);

  // Trigger completion cleanly outside state updater (StrictMode-safe)
  useEffect(() => {
    if (isRunning && mode === 'countdown' && targetSeconds > 0 && elapsedSeconds >= targetSeconds) {
      openCompletionSummary(targetSeconds, true);
    }
  }, [isRunning, mode, targetSeconds, elapsedSeconds, openCompletionSummary]);

  // Mind-Wandering Catch handler
  const handleCatchWandering = useCallback(
    (kind: CatchKind) => {
      setCatches((prev) => ({
        ...prev,
        [kind]: prev[kind] + 1,
      }));
      if (chimeOnCatch) {
        audioEngine.playGentleChime();
      }

      setRippleKind(kind);
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
      rippleTimerRef.current = window.setTimeout(() => setRippleKind(null), 650);

      setCatchToast(CATCH_TOASTS[kind]);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setCatchToast(null), 2800);
    },
    [chimeOnCatch]
  );

  // Keyboard shortcuts: M for quick mind-wandering catch while running, Escape to exit Zen Fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isZenFullscreen) {
        setIsZenFullscreen(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (
        !isInputFocused &&
        subTab === 'timer' &&
        isRunning &&
        !showCompletionModal &&
        (e.key === 'm' || e.key === 'M')
      ) {
        e.preventDefault();
        handleCatchWandering('distraction');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isZenFullscreen, subTab, isRunning, showCompletionModal, handleCatchWandering]);

  // Sync ambient volumes when entering fullscreen
  useEffect(() => {
    if (isZenFullscreen) {
      setAmbientVolumes(audioEngine.getAmbientVolumes());
    }
  }, [isZenFullscreen]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (rippleTimerRef.current) window.clearTimeout(rippleTimerRef.current);
    };
  }, []);

  const handleSelectPreset = (preset: PresetOption) => {
    if (isRunning) return;
    setShowCustomInput(false);
    setMode(preset.mode);
    if (preset.mode === 'countdown') {
      setTargetMinutes(preset.minutes);
    }
    setElapsedSeconds(0);
    setHasStarted(false);
  };

  const handleApplyCustomMinutes = () => {
    const parsed = parseInt(customMinutesInput, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 180) {
      setMode('countdown');
      setTargetMinutes(parsed);
      setElapsedSeconds(0);
      setHasStarted(false);
    }
  };

  const handleStartOrPause = () => {
    if (!isRunning) {
      if (!hasStarted) {
        setHasStarted(true);
        setSessionStartedAt(new Date().toISOString());
        audioEngine.playSingingBowl('soft');
      }
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setHasStarted(false);
    setElapsedSeconds(0);
    setSessionStartedAt(null);
    setCatches({ past: 0, future: 0, distraction: 0 });
    setCatchToast(null);
  };

  const handleFinishEarly = () => {
    if (!hasStarted && elapsedSeconds === 0) return;
    openCompletionSummary(Math.max(60, elapsedSeconds), true);
  };

  const handleSaveSession = () => {
    const newSession: Omit<FocusSession, 'id'> = {
      startedAt: sessionStartedAt ?? new Date().toISOString(),
      durationMinutes: completionMinutes,
      intention: intention.trim() || '静心当下专注',
      mode,
      wanderingCatches: { ...catches },
      postPresenceRating: postRating,
    };
    store.addFocusSession(newSession);
    setShowCompletionModal(false);
    handleReset();
  };

  const handleToggleAmbientTrack = (track: AmbientTrack) => {
    const current = ambientVolumes[track] ?? 0;
    const nextVol = current > 0.02 ? 0 : 0.35;
    audioEngine.setAmbientVolume(track, nextVol);
    setAmbientVolumes(audioEngine.getAmbientVolumes());
  };

  // Display calculations
  const displaySeconds =
    mode === 'countdown' ? Math.max(0, targetSeconds - elapsedSeconds) : elapsedSeconds;

  const progressRatio =
    mode === 'countdown'
      ? targetSeconds > 0
        ? Math.min(1, elapsedSeconds / targetSeconds)
        : 0
      : (elapsedSeconds % 60) / 60;

  const totalCatches = catches.past + catches.future + catches.distraction;
  const ringRadius = 118;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progressRatio);

  const renderCatcherPanel = (compact = false) => (
    <div
      className={compact ? 'w-full max-w-xl mx-auto' : 'rounded-3xl p-6 transition-all'}
      style={
        compact
          ? undefined
          : {
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-soft)',
            }
      }
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
            <h3
              className="font-serif-zh text-base font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              神游捕捉器
            </h3>
            {totalCatches > 0 && (
              <span
                className="font-mono-num text-xs px-2 py-0.5 rounded-full font-medium"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                已回神 {totalCatches} 次
              </span>
            )}
          </div>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            觉察到自己走神的那一瞬间，就是回到当下的胜利。
          </p>
        </div>

        <button
          type="button"
          onClick={() => setChimeOnCatch((prev) => !prev)}
          className="p-2 rounded-xl transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: chimeOnCatch ? 'var(--accent-soft)' : 'var(--bg-subtle)',
            color: chimeOnCatch ? 'var(--accent-primary)' : 'var(--text-muted)',
          }}
          title={chimeOnCatch ? '回神清音已开启' : '回神清音已静音'}
        >
          {chimeOnCatch ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* 3 Instant Tap Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
        {(
          [
            {
              kind: 'past' as CatchKind,
              title: '拉回：神游过去',
              sub: '反刍懊悔 / 回忆',
              count: catches.past,
            },
            {
              kind: 'future' as CatchKind,
              title: '拉回：忧虑未来',
              sub: '计划焦虑 / 担忧',
              count: catches.future,
            },
            {
              kind: 'distraction' as CatchKind,
              title: '拉回：外界分心',
              sub: '消息杂念 / 切屏冲动',
              count: catches.distraction,
            },
          ] as const
        ).map((item) => {
          const isRippling = rippleKind === item.kind;
          return (
            <button
              key={item.kind}
              type="button"
              onClick={() => handleCatchWandering(item.kind)}
              disabled={!hasStarted && !isRunning}
              className="relative overflow-hidden text-left rounded-2xl p-3.5 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: isRippling
                  ? 'var(--accent-soft)'
                  : 'var(--bg-surface-elevated)',
                border: isRippling
                  ? '1.5px solid var(--accent-primary)'
                  : '1px solid var(--border-subtle)',
                transform: isRippling ? 'scale(0.98)' : 'scale(1)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.title}
                </span>
                <span
                  className="font-mono-num text-xs px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor:
                      item.count > 0 ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    color:
                      item.count > 0 ? 'var(--accent-primary)' : 'var(--text-muted)',
                  }}
                >
                  {item.count}
                </span>
              </div>
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {item.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Micro-Toast or Shortcut Hint */}
      <div className="mt-3 min-h-[34px] flex items-center justify-between gap-2">
        {catchToast ? (
          <div
            className="w-full rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2 animate-zen-fade-up"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            />
            <span>{catchToast}</span>
          </div>
        ) : (
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            {hasStarted
              ? '专注运行中，也可直接按键盘 M 键快速完成一次觉察回神。'
              : '点击「开始专注」后，神游捕捉器即刻激活。'}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-zen-fade-up">
      {/* Header & Sub-Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1
            className="font-serif-zh text-2xl sm:text-3xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            专注与呼吸工坊
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            以单点意图入定，以温柔觉察收心，在呼吸与专注中安住此刻。
          </p>
        </div>

        <div
          className="inline-flex p-1 rounded-2xl self-start sm:self-auto"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setSubTab('timer')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer"
            style={{
              backgroundColor:
                subTab === 'timer' ? 'var(--bg-surface-elevated)' : 'transparent',
              color: subTab === 'timer' ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: subTab === 'timer' ? 'var(--shadow-soft)' : 'none',
            }}
          >
            <Timer className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            心流专注计时
          </button>
          <button
            type="button"
            onClick={() => setSubTab('breath')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer"
            style={{
              backgroundColor:
                subTab === 'breath' ? 'var(--bg-surface-elevated)' : 'transparent',
              color: subTab === 'breath' ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: subTab === 'breath' ? 'var(--shadow-soft)' : 'none',
            }}
          >
            <Wind className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            可视化呼吸引导
          </button>
        </div>
      </div>

      {subTab === 'breath' ? (
        <BreathworkCoach />
      ) : (
        <div className="space-y-6">
          {/* Main Focus Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left/Center Column: Intention + Timer Ring */}
            <div
              className="xl:col-span-7 rounded-3xl p-6 sm:p-8 space-y-6"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-soft)',
              }}
            >
              {/* Single-Task Intention Input */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="focus-intention-input"
                    className="text-xs font-medium tracking-wide"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    单任务意图锚定
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsZenFullscreen(true)}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    沉浸禅定模式
                  </button>
                </div>

                <input
                  id="focus-intention-input"
                  type="text"
                  value={intention}
                  onChange={(e) => setIntention(e.target.value)}
                  placeholder="此刻我唯一专注的事情是…"
                  className="w-full px-4 py-3 rounded-2xl text-base font-serif-zh outline-none transition-all"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-strong)',
                  }}
                />

                <div className="flex flex-wrap gap-2">
                  {INTENTION_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setIntention(s)}
                      className="text-xs px-3 py-1 rounded-full transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          intention === s ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        color:
                          intention === s
                            ? 'var(--accent-primary)'
                            : 'var(--text-secondary)',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Presets & Custom Duration */}
              <div className="flex flex-wrap items-center gap-2">
                {PRESETS.map((preset) => {
                  const active =
                    !showCustomInput &&
                    mode === preset.mode &&
                    (preset.mode === 'stopwatch' || targetMinutes === preset.minutes);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleSelectPreset(preset)}
                      className="px-3.5 py-2 rounded-xl text-left transition-all cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: active
                          ? 'var(--accent-soft)'
                          : 'var(--bg-subtle)',
                        border: active
                          ? '1px solid var(--accent-primary)'
                          : '1px solid transparent',
                      }}
                    >
                      <div
                        className="text-xs font-semibold font-mono-num"
                        style={{
                          color: active ? 'var(--accent-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {preset.label}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {preset.sublabel}
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => setShowCustomInput((v) => !v)}
                  className="px-3.5 py-2 rounded-xl text-left transition-all cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: showCustomInput
                      ? 'var(--accent-soft)'
                      : 'var(--bg-subtle)',
                    border: showCustomInput
                      ? '1px solid var(--accent-primary)'
                      : '1px solid transparent',
                  }}
                >
                  <div
                    className="text-xs font-semibold"
                    style={{
                      color: showCustomInput
                        ? 'var(--accent-primary)'
                        : 'var(--text-primary)',
                    }}
                  >
                    自定义
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    自由设定分钟
                  </div>
                </button>
              </div>

              {showCustomInput && !isRunning && (
                <div
                  className="flex items-center gap-2.5 p-3 rounded-2xl animate-zen-fade-up"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    专注时长（1–180 分钟）：
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={customMinutesInput}
                    onChange={(e) => setCustomMinutesInput(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-xl font-mono-num text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface-elevated)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-strong)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomMinutes}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--bg-surface-elevated)',
                    }}
                  >
                    应用
                  </button>
                </div>
              )}

              {/* Circular SVG Progress Ring */}
              <div className="flex flex-col items-center justify-center py-2">
                <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
                  {/* Breathing Halo while running */}
                  {isRunning && (
                    <div
                      className="absolute inset-4 rounded-full pointer-events-none animate-zen-breathe"
                      style={{
                        background:
                          'radial-gradient(circle, var(--accent-soft) 0%, transparent 70%)',
                      }}
                    />
                  )}

                  <svg
                    className="w-full h-full -rotate-90"
                    viewBox="0 0 264 264"
                    aria-label="专注进度环"
                  >
                    <circle
                      cx="132"
                      cy="132"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--bg-subtle)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="132"
                      cy="132"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                    <span
                      className="text-xs tracking-widest uppercase mb-1.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {mode === 'stopwatch'
                        ? '正计时 · 无压心流'
                        : isRunning
                          ? '心流进行中'
                          : hasStarted
                            ? '已暂停'
                            : `${targetMinutes} 分钟专注`}
                    </span>
                    <div
                      className="font-mono-num text-5xl sm:text-6xl font-medium tracking-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {formatTimer(displaySeconds)}
                    </div>
                    <div
                      className="text-xs mt-2 max-w-[180px] truncate font-serif-zh"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {intention.trim() || '安住此刻，只做一事'}
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={handleStartOrPause}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm font-medium transition-all cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--bg-surface-elevated)',
                      boxShadow: 'var(--shadow-soft)',
                    }}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-4 h-4" />
                        暂停
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        {hasStarted ? '继续专注' : '开始专注'}
                      </>
                    )}
                  </button>

                  {hasStarted && (
                    <button
                      type="button"
                      onClick={handleFinishEarly}
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full text-sm font-medium transition-all cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Check className="w-4 h-4" />
                      结束并记录
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-sm transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <RotateCcw className="w-4 h-4" />
                    重置
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Mind-Wandering Catcher + Quick Wisdom */}
            <div className="xl:col-span-5 space-y-5">
              {renderCatcherPanel(false)}

              {/* Zen Guide Card */}
              <div
                className="rounded-3xl p-6 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <h3
                    className="font-serif-zh text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    专注修行心法
                  </h3>
                </div>
                <ul
                  className="space-y-2 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <li>• 走神不是失败；每次轻点“拉回”，都是前额叶神经通路的一次强健锻炼。</li>
                  <li>• 颂钵轻响时，先做一次缓慢呼气，让身体先于头脑沉入当下。</li>
                  <li>• 若想隔绝界面干扰，可随时切换右上角「沉浸禅定模式」。</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Recent Focus Sessions History */}
          <div
            className="rounded-3xl p-6"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-soft)',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                <h2
                  className="font-serif-zh text-lg font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  近期专注记录
                </h2>
              </div>
              <span className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
                累计 {store.state.focusSessions.length} 次心流
              </span>
            </div>

            {store.state.focusSessions.length === 0 ? (
              <div
                className="rounded-2xl p-8 text-center text-sm"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                尚无专注记录。设定一个单点意图，开启你的第一次沉浸心流吧。
              </div>
            ) : (
              <div className="space-y-2.5">
                {store.state.focusSessions.slice(0, 8).map((session) => {
                  const catchSum =
                    session.wanderingCatches.past +
                    session.wanderingCatches.future +
                    session.wanderingCatches.distraction;
                  return (
                    <div
                      key={session.id}
                      className="rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="font-serif-zh text-sm font-semibold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {session.intention}
                          </span>
                          <span
                            className="text-[11px] px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {session.mode === 'stopwatch' ? '正计时心流' : '定时专注'}
                          </span>
                        </div>
                        <div
                          className="text-xs mt-1 flex items-center gap-3 flex-wrap"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span>{formatSessionDate(session.startedAt)}</span>
                          <span>觉察回神 {catchSum} 次</span>
                          {catchSum > 0 && (
                            <span className="text-[11px]">
                              (过去 {session.wanderingCatches.past} · 未来{' '}
                              {session.wanderingCatches.future} · 分心{' '}
                              {session.wanderingCatches.distraction})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="flex items-center gap-0.5" title="当下澄明度">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className="w-3.5 h-3.5"
                              fill={
                                star <= session.postPresenceRating
                                  ? 'var(--accent-secondary)'
                                  : 'none'
                              }
                              style={{
                                color:
                                  star <= session.postPresenceRating
                                    ? 'var(--accent-secondary)'
                                    : 'var(--border-strong)',
                              }}
                            />
                          ))}
                        </div>
                        <div
                          className="font-mono-num text-sm font-semibold px-3 py-1 rounded-xl"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          {session.durationMinutes} min
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Zen Fullscreen Mode Overlay */}
      {isZenFullscreen && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between p-6 sm:p-10 overflow-y-auto animate-zen-fade-up"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between max-w-4xl w-full mx-auto">
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              />
              <span>沉浸禅定模式 · 按 Esc 退出</span>
            </div>
            <button
              type="button"
              onClick={() => setIsZenFullscreen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <Minimize2 className="w-3.5 h-3.5" />
              退出全屏
            </button>
          </div>

          {/* Center Serene Focus View */}
          <div className="flex flex-col items-center justify-center my-8 space-y-6 max-w-2xl w-full mx-auto text-center">
            <div
              className="font-serif-zh text-2xl sm:text-3xl font-semibold tracking-wide"
              style={{ color: 'var(--text-primary)' }}
            >
              {intention.trim() || '安住此刻，只做一事'}
            </div>

            <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
              {isRunning && (
                <div
                  className="absolute inset-2 rounded-full pointer-events-none animate-zen-breathe"
                  style={{
                    background:
                      'radial-gradient(circle, var(--accent-soft) 0%, transparent 72%)',
                  }}
                />
              )}
              <svg className="w-full h-full -rotate-90" viewBox="0 0 264 264">
                <circle
                  cx="132"
                  cy="132"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="4"
                />
                <circle
                  cx="132"
                  cy="132"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div
                  className="font-mono-num text-6xl font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {formatTimer(displaySeconds)}
                </div>
                <span className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  {isRunning ? '静心安住' : '暂停中'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleStartOrPause}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--bg-surface-elevated)',
                }}
              >
                {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isRunning ? '暂停' : hasStarted ? '继续' : '开始专注'}
              </button>
              {hasStarted && (
                <button
                  type="button"
                  onClick={handleFinishEarly}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full text-sm cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Check className="w-4 h-4" />
                  完成并记录
                </button>
              )}
            </div>

            {/* Ambient Quick Toggles */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {AMBIENT_QUICK_ITEMS.map((item) => {
                const isOn = (ambientVolumes[item.track] ?? 0) > 0.02;
                return (
                  <button
                    key={item.track}
                    type="button"
                    onClick={() => handleToggleAmbientTrack(item.track)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all cursor-pointer"
                    style={{
                      backgroundColor: isOn ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                      color: isOn ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      border: isOn
                        ? '1px solid var(--accent-primary)'
                        : '1px solid transparent',
                    }}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Mind-Wandering Catcher */}
          <div className="pb-2">{renderCatcherPanel(true)}</div>
        </div>
      )}

      {/* Session Completion Summary Modal */}
      {showCompletionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 18, 16, 0.56)', backdropFilter: 'blur(6px)' }}
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 sm:p-7 space-y-5 animate-zen-fade-up"
            style={{
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div
                  className="text-xs font-medium tracking-wider uppercase"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  心流圆满 · 颂钵回响
                </div>
                <h3
                  className="font-serif-zh text-xl font-semibold mt-1"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {intention.trim() || '静心当下专注'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCompletionModal(false)}
                className="p-1.5 rounded-full cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  专注时长
                </div>
                <div
                  className="font-mono-num text-2xl font-semibold mt-1"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {completionMinutes}{' '}
                  <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    分钟
                  </span>
                </div>
              </div>

              <div
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  觉察回神次数
                </div>
                <div
                  className="font-mono-num text-2xl font-semibold mt-1"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {totalCatches}{' '}
                  <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    次回归
                  </span>
                </div>
              </div>
            </div>

            {/* Rating Picker */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                本次专注的当下澄明度（1–5）
              </div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((rating) => {
                  const selected = rating <= postRating;
                  return (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setPostRating(rating)}
                      className="flex-1 py-2.5 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                      style={{
                        backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        border:
                          rating === postRating
                            ? '1.5px solid var(--accent-primary)'
                            : '1px solid transparent',
                      }}
                    >
                      <Star
                        className="w-5 h-5"
                        fill={selected ? 'var(--accent-secondary)' : 'none'}
                        style={{
                          color: selected
                            ? 'var(--accent-secondary)'
                            : 'var(--text-muted)',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
              <div
                className="text-xs text-center font-serif-zh"
                style={{ color: 'var(--text-secondary)' }}
              >
                {RATING_LABELS[postRating]}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleSaveSession}
                className="flex-1 py-3 rounded-full text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--bg-surface-elevated)',
                }}
              >
                保存本次专注记录
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCompletionModal(false);
                  handleReset();
                }}
                className="px-4 py-3 rounded-full text-sm cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                不保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
