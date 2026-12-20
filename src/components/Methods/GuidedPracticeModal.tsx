import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import type { MethodItem } from '../../types';
import { audioEngine } from '../../utils/audioEngine';

interface GuidedPracticeModalProps {
  method: MethodItem;
  onClose: () => void;
  onComplete: (methodId: string) => void;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GuidedPracticeModal: React.FC<GuidedPracticeModalProps> = ({
  method,
  onClose,
  onComplete,
}) => {
  const steps = method.steps;
  const totalSteps = steps.length;

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(
    Math.max(1, steps[0]?.durationSeconds ?? 30)
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);

  const completedRecordedRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const currentStep = steps[currentStepIndex];
  const nextStep = currentStepIndex + 1 < totalSteps ? steps[currentStepIndex + 1] : null;
  const stepDuration = Math.max(1, currentStep?.durationSeconds ?? 30);

  // Soft bowl chime on modal open
  useEffect(() => {
    if (soundEnabledRef.current) {
      audioEngine.playSingingBowl('soft');
    }
  }, [method.id]);

  // Reset if method prop changes
  useEffect(() => {
    setCurrentStepIndex(0);
    setTimeLeft(Math.max(1, method.steps[0]?.durationSeconds ?? 30));
    setIsPlaying(true);
    setIsCompleted(false);
    completedRecordedRef.current = false;
  }, [method]);

  const finishPractice = useCallback(() => {
    setIsPlaying(false);
    setIsCompleted(true);
    if (soundEnabledRef.current) {
      audioEngine.playSingingBowl('full');
    }
    if (!completedRecordedRef.current) {
      completedRecordedRef.current = true;
      onComplete(method.id);
    }
  }, [method.id, onComplete]);

  const goToStep = useCallback(
    (index: number, playCue = true) => {
      if (index < 0) return;
      if (index >= totalSteps) {
        finishPractice();
        return;
      }
      setIsCompleted(false);
      setCurrentStepIndex(index);
      setTimeLeft(Math.max(1, steps[index]?.durationSeconds ?? 30));
      if (playCue && soundEnabledRef.current) {
        audioEngine.playSingingBowl('soft');
      }
    },
    [finishPractice, steps, totalSteps]
  );

  // Countdown tick
  useEffect(() => {
    if (!isPlaying || isCompleted || totalSteps === 0) return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPlaying, isCompleted, totalSteps]);

  // Step transition when timer hits 0
  useEffect(() => {
    if (!isPlaying || isCompleted) return;
    if (timeLeft <= 0) {
      if (currentStepIndex + 1 < totalSteps) {
        goToStep(currentStepIndex + 1, true);
      } else {
        finishPractice();
      }
    }
  }, [timeLeft, isPlaying, isCompleted, currentStepIndex, totalSteps, goToStep, finishPractice]);

  // Keyboard shortcuts: Escape closes, Space pauses/resumes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && !isCompleted) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isCompleted]);

  const handleRestart = () => {
    completedRecordedRef.current = false;
    setIsCompleted(false);
    setCurrentStepIndex(0);
    setTimeLeft(Math.max(1, steps[0]?.durationSeconds ?? 30));
    setIsPlaying(true);
    if (soundEnabledRef.current) {
      audioEngine.playSingingBowl('soft');
    }
  };

  // Circular SVG ring math
  const ringRadius = 74;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const elapsedFraction = Math.min(1, Math.max(0, (stepDuration - timeLeft) / stepDuration));
  const strokeDashoffset = ringCircumference * (1 - elapsedFraction);

  const totalPracticeSeconds = steps.reduce((acc, s) => acc + s.durationSeconds, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{
        backgroundColor: 'rgba(15, 18, 16, 0.68)',
        backdropFilter: 'blur(10px)',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`引导练习：${method.name}`}
    >
      <div
        className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
        style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-elevated)',
          maxHeight: '92vh',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div
          className="flex items-center justify-between px-6 py-4 sm:px-8"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{
                  backgroundColor: isCompleted
                    ? 'var(--accent-secondary)'
                    : isPlaying
                      ? 'var(--accent-primary)'
                      : 'var(--text-muted)',
                }}
              />
              <h2
                className="font-serif-zh truncate text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {method.name}
              </h2>
            </div>
            <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
              {method.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: soundEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
              title={soundEnabled ? '关闭颂钵提示音' : '开启颂钵提示音'}
              aria-label={soundEnabled ? '关闭颂钵提示音' : '开启颂钵提示音'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-muted)',
              }}
              aria-label="退出引导练习"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Step Progress Strip */}
        {!isCompleted && totalSteps > 0 && (
          <div className="px-6 pt-5 sm:px-8">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-mono-num font-medium" style={{ color: 'var(--accent-primary)' }}>
                第 {currentStepIndex + 1} / {totalSteps} 步
              </span>
              <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                本步 {currentStep?.durationSeconds ?? 0} 秒
              </span>
            </div>
            <div className="flex gap-1.5">
              {steps.map((s, idx) => {
                const done = idx < currentStepIndex;
                const active = idx === currentStepIndex;
                return (
                  <button
                    key={`${s.title}-${idx}`}
                    type="button"
                    onClick={() => goToStep(idx, true)}
                    className="h-1.5 flex-1 rounded-full transition-all"
                    style={{
                      backgroundColor: done
                        ? 'var(--accent-primary)'
                        : active
                          ? 'var(--accent-secondary)'
                          : 'var(--bg-subtle)',
                      opacity: done ? 0.65 : 1,
                    }}
                    title={`跳转至第 ${idx + 1} 步：${s.title}`}
                    aria-label={`第 ${idx + 1} 步：${s.title}`}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10 sm:py-8">
          {!isCompleted && currentStep ? (
            <div className="flex flex-col items-center text-center">
              {/* Circular SVG Countdown Ring */}
              <div className="relative mb-6 flex h-44 w-44 items-center justify-center">
                {/* Soft breathing aura when playing */}
                <div
                  className="pointer-events-none absolute inset-3 rounded-full transition-opacity duration-700"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    opacity: isPlaying ? 0.9 : 0.25,
                  }}
                />
                <svg className="h-44 w-44 -rotate-90" viewBox="0 0 176 176">
                  {/* Track */}
                  <circle
                    cx="88"
                    cy="88"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="6"
                  />
                  {/* Progress arc */}
                  <circle
                    cx="88"
                    cy="88"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent-primary)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeDashoffset}
                    style={{ transition: 'stroke-dashoffset 0.85s linear' }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="font-mono-num text-3xl font-medium tracking-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatClock(timeLeft)}
                  </span>
                  <span className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {isPlaying ? '正念进行中' : '已暂停'}
                  </span>
                </div>
              </div>

              {/* Current Step Title & Serene Instruction */}
              <h3
                className="font-serif-zh mb-3 text-2xl font-semibold tracking-wide"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentStep.title}
              </h3>

              <p
                className="font-serif-zh max-w-lg text-base leading-[1.95] sm:text-lg"
                style={{ color: 'var(--text-secondary)' }}
              >
                {currentStep.instruction}
              </p>

              {/* Next Step Subtle Hint */}
              {nextStep && (
                <div
                  className="mt-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>下一步</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{nextStep.title}</span>
                  <span className="font-mono-num">({nextStep.durationSeconds}s)</span>
                </div>
              )}

              {/* Player Controls */}
              <div className="mt-8 flex items-center justify-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="flex h-11 w-11 items-center justify-center rounded-full transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                  title="重新开始"
                  aria-label="重新开始"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => goToStep(currentStepIndex - 1, true)}
                  disabled={currentStepIndex === 0}
                  className="flex h-11 w-11 items-center justify-center rounded-full transition-colors disabled:opacity-35"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  title="上一步"
                  aria-label="上一步"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="flex h-14 w-14 items-center justify-center rounded-full transition-transform hover:scale-[1.03] active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--bg-surface-elevated)',
                    boxShadow: 'var(--shadow-soft)',
                  }}
                  title={isPlaying ? '暂停 (Space)' : '继续 (Space)'}
                  aria-label={isPlaying ? '暂停' : '继续'}
                >
                  {isPlaying ? (
                    <Pause className="h-6 w-6" />
                  ) : (
                    <Play className="ml-0.5 h-6 w-6" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => goToStep(currentStepIndex + 1, true)}
                  className="flex h-11 w-11 items-center justify-center rounded-full transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  title={nextStep ? '下一步' : '完成修行'}
                  aria-label={nextStep ? '下一步' : '完成修行'}
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Serene Completion View */
            <div className="flex flex-col items-center py-2 text-center">
              <div
                className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div
                className="mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--accent-primary)',
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>已完成并记入修行履历</span>
              </div>

              <h3
                className="font-serif-zh text-2xl font-semibold tracking-wide sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                此刻归位 · 修行完成
              </h3>

              <p className="mt-2 max-w-md text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                你刚刚完成了「{method.name}」（共 {totalSteps} 步，约{' '}
                {Math.max(1, Math.round(totalPracticeSeconds / 60))} 分钟）。
                停留两秒，感受此刻呼吸与身体的安定感，再轻轻回到日常。
              </p>

              {/* Gentle Pitfalls Reminder */}
              {method.pitfalls.length > 0 && (
                <div
                  className="mt-6 w-full rounded-2xl p-5 text-left"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    className="mb-3 flex items-center gap-2 text-xs font-medium tracking-wider uppercase"
                    style={{ color: 'var(--accent-secondary)' }}
                  >
                    <AlertCircle className="h-4 w-4" />
                    <span>日常延续 · 温和提醒</span>
                  </div>
                  <ul className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {method.pitfalls.map((pitfall, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: 'var(--accent-secondary)' }}
                        />
                        <span>{pitfall}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-7 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>再修习一遍</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-medium transition-all hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--bg-surface-elevated)',
                    boxShadow: 'var(--shadow-soft)',
                  }}
                >
                  <span>安住当下 · 返回</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
