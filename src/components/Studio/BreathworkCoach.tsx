import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { audioEngine } from '../../utils/audioEngine';

type BreathCueType = 'inhale' | 'hold' | 'exhale';

interface BreathPhase {
  id: string;
  label: string;
  sublabel: string;
  durationSec: number;
  cue: BreathCueType;
  fromScale: number;
  toScale: number;
}

interface BreathProtocol {
  id: string;
  name: string;
  englishName: string;
  rhythmBadge: string;
  tagline: string;
  scienceNote: string;
  phases: BreathPhase[];
}

const PROTOCOLS: BreathProtocol[] = [
  {
    id: 'box',
    name: '4-4-4-4 箱式呼吸',
    englishName: 'Box Breathing',
    rhythmBadge: '4 · 4 · 4 · 4',
    tagline: '海豹突击队专注稳定法',
    scienceNote: '均等四拍重塑自主神经平衡，迅速平复思绪杂音，使注意力如静水般澄澈稳定。',
    phases: [
      { id: 'in', label: '缓缓吸气', sublabel: '气息沉入丹田', durationSec: 4, cue: 'inhale', fromScale: 0.56, toScale: 1.0 },
      { id: 'h1', label: '轻柔屏息', sublabel: '安住于充盈此刻', durationSec: 4, cue: 'hold', fromScale: 1.0, toScale: 1.0 },
      { id: 'out', label: '悠长呼气', sublabel: '松开双肩与眉宇', durationSec: 4, cue: 'exhale', fromScale: 1.0, toScale: 0.56 },
      { id: 'h2', label: '静默停顿', sublabel: '感受片刻空明', durationSec: 4, cue: 'hold', fromScale: 0.56, toScale: 0.56 },
    ],
  },
  {
    id: '478',
    name: '4-7-8 安神呼吸',
    englishName: '4-7-8 Relaxing Breath',
    rhythmBadge: '4 · 7 · 8',
    tagline: '迅速平息焦虑、激活副交感神经',
    scienceNote: '呼气时长达到吸气的两倍，温和刺激迷走神经，降低皮质醇与心率，适合焦虑、紧绷或睡前归位。',
    phases: [
      { id: 'in', label: '缓缓吸气', sublabel: '经由鼻腔轻柔吸入', durationSec: 4, cue: 'inhale', fromScale: 0.54, toScale: 1.0 },
      { id: 'h1', label: '轻柔屏息', sublabel: '让宁静在胸腔延展', durationSec: 7, cue: 'hold', fromScale: 1.0, toScale: 1.0 },
      { id: 'out', label: '悠长呼气', sublabel: '轻声呼出全部紧绷', durationSec: 8, cue: 'exhale', fromScale: 1.0, toScale: 0.54 },
    ],
  },
  {
    id: 'sigh',
    name: '生理叹息',
    englishName: 'Physiological Sigh',
    rhythmBadge: '2 + 1 · 6',
    tagline: '2s吸气 + 1s再补吸 + 6s长呼气 · 神经科学最快降压法',
    scienceNote: '斯坦福神经科学验证：双段吸气能撑开肺部塌陷的肺泡，随后长呼气高效排出二氧化碳，1–3轮即可显著降温情绪。',
    phases: [
      { id: 'in1', label: '缓缓吸气', sublabel: '鼻腔深吸至八分满', durationSec: 2, cue: 'inhale', fromScale: 0.54, toScale: 0.85 },
      { id: 'in2', label: '再补吸一口', sublabel: '短促补吸撑开肺泡', durationSec: 1, cue: 'inhale', fromScale: 0.85, toScale: 1.0 },
      { id: 'out', label: '悠长呼气', sublabel: '经口缓慢释放如叹息', durationSec: 6, cue: 'exhale', fromScale: 1.0, toScale: 0.54 },
    ],
  },
  {
    id: 'coherence',
    name: '5.5秒共振呼吸',
    englishName: 'Coherence Breathing',
    rhythmBadge: '5.5 · 5.5',
    tagline: '5.5s吸气 + 5.5s呼气，进入心脑同频',
    scienceNote: '每分钟约 5.5 次深呼吸能最大化心率变异性（HRV），让呼吸节律与心血管振荡进入共振同频状态。',
    phases: [
      { id: 'in', label: '缓缓吸气', sublabel: '绵长均匀如潮汐涌起', durationSec: 5.5, cue: 'inhale', fromScale: 0.56, toScale: 1.0 },
      { id: 'out', label: '悠长呼气', sublabel: '柔和退潮回归静谧', durationSec: 5.5, cue: 'exhale', fromScale: 1.0, toScale: 0.56 },
    ],
  },
];

const TARGET_CYCLE_OPTIONS = [
  { label: '3 轮', value: 3 },
  { label: '5 轮', value: 5 },
  { label: '8 轮', value: 8 },
  { label: '自由无限', value: 0 },
];

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export const BreathworkCoach: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('box');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [phaseIndex, setPhaseIndex] = useState<number>(0);
  const [phaseProgress, setPhaseProgress] = useState<number>(0);
  const [completedCycles, setCompletedCycles] = useState<number>(0);
  const [targetCycles, setTargetCycles] = useState<number>(5);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  const protocol = PROTOCOLS.find((p) => p.id === selectedId) ?? PROTOCOLS[0];
  const currentPhase = protocol.phases[phaseIndex] ?? protocol.phases[0];

  // Refs for smooth requestAnimationFrame loop
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const phaseElapsedMsRef = useRef<number>(0);
  const phaseIndexRef = useRef<number>(0);
  const cyclesRef = useRef<number>(0);
  const totalElapsedMsRef = useRef<number>(0);
  const audioEnabledRef = useRef<boolean>(audioEnabled);
  const targetCyclesRef = useRef<number>(targetCycles);
  const protocolRef = useRef<BreathProtocol>(protocol);

  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  useEffect(() => {
    targetCyclesRef.current = targetCycles;
  }, [targetCycles]);

  useEffect(() => {
    protocolRef.current = protocol;
  }, [protocol]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameRef.current = null;
  }, []);

  const resetPractice = useCallback(() => {
    stopLoop();
    setIsRunning(false);
    setIsFinished(false);
    setPhaseIndex(0);
    setPhaseProgress(0);
    setCompletedCycles(0);
    setElapsedSec(0);
    phaseElapsedMsRef.current = 0;
    phaseIndexRef.current = 0;
    cyclesRef.current = 0;
    totalElapsedMsRef.current = 0;
  }, [stopLoop]);

  const handleSelectProtocol = (id: string) => {
    if (id === selectedId) return;
    resetPractice();
    setSelectedId(id);
  };

  useEffect(() => {
    if (!isRunning) {
      stopLoop();
      return;
    }

    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const prev = lastFrameRef.current ?? now;
      const dt = Math.min(now - prev, 100);
      lastFrameRef.current = now;

      const activeProtocol = protocolRef.current;
      let idx = phaseIndexRef.current;
      let phase = activeProtocol.phases[idx];
      let phaseDurationMs = phase.durationSec * 1000;

      phaseElapsedMsRef.current += dt;
      totalElapsedMsRef.current += dt;

      if (phaseElapsedMsRef.current >= phaseDurationMs) {
        phaseElapsedMsRef.current -= phaseDurationMs;
        idx += 1;
        if (idx >= activeProtocol.phases.length) {
          idx = 0;
          cyclesRef.current += 1;
          setCompletedCycles(cyclesRef.current);

          if (targetCyclesRef.current > 0 && cyclesRef.current >= targetCyclesRef.current) {
            setIsRunning(false);
            setIsFinished(true);
            setPhaseIndex(0);
            setPhaseProgress(0);
            phaseElapsedMsRef.current = 0;
            phaseIndexRef.current = 0;
            if (audioEnabledRef.current) {
              audioEngine.playSingingBowl('soft');
            }
            return;
          }
        }
        phaseIndexRef.current = idx;
        phase = activeProtocol.phases[idx];
        phaseDurationMs = phase.durationSec * 1000;
        setPhaseIndex(idx);
        if (audioEnabledRef.current) {
          audioEngine.playBreathCue(phase.cue);
        }
      }

      const progress = Math.min(1, Math.max(0, phaseElapsedMsRef.current / phaseDurationMs));
      setPhaseProgress(progress);
      setElapsedSec(Math.floor(totalElapsedMsRef.current / 1000));

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      stopLoop();
    };
  }, [isRunning, stopLoop]);

  const handleToggleStart = () => {
    if (isFinished) {
      resetPractice();
      setIsRunning(true);
      if (audioEnabled) {
        audioEngine.playBreathCue(protocol.phases[0].cue);
      }
      return;
    }

    if (!isRunning) {
      if (phaseElapsedMsRef.current === 0 && cyclesRef.current === 0 && audioEnabled) {
        audioEngine.playBreathCue(protocol.phases[0].cue);
      }
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  // Compute organic orb scale & remaining phase seconds
  const eased = easeInOutSine(phaseProgress);
  const orbScale = isRunning || phaseProgress > 0
    ? currentPhase.fromScale + (currentPhase.toScale - currentPhase.fromScale) * eased
    : 0.62;

  const remainingPhaseSec = Math.max(
    0,
    currentPhase.durationSec * (1 - phaseProgress)
  );

  const cycleTotalSec = protocol.phases.reduce((acc, p) => acc + p.durationSec, 0);
  const ringRadius = 114;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - phaseProgress);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Protocol Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {PROTOCOLS.map((item) => {
          const active = item.id === protocol.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectProtocol(item.id)}
              className="text-left rounded-2xl p-4 transition-all duration-300 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--bg-surface-elevated)' : 'var(--bg-surface)',
                border: active
                  ? '1.5px solid var(--accent-primary)'
                  : '1px solid var(--border-subtle)',
                boxShadow: active ? 'var(--shadow-soft)' : 'none',
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className="font-mono-num text-xs px-2.5 py-0.5 rounded-full font-medium"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {item.rhythmBadge}
                </span>
                {active && (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                )}
              </div>
              <div
                className="font-serif-zh text-base font-semibold mb-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {item.name}
              </div>
              <div
                className="text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {item.tagline}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Breathing Sanctuary Canvas */}
      <div
        className="rounded-3xl p-6 sm:p-10 transition-all duration-300"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left / Center: Animated Breathing Orb */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center select-none">
              {/* Outer Progress SVG Ring */}
              <svg
                className="absolute inset-0 w-full h-full -rotate-90"
                viewBox="0 0 260 260"
                aria-hidden="true"
              >
                {/* Ambient ripple rings */}
                <circle
                  cx="130"
                  cy="130"
                  r={114 * (0.68 + orbScale * 0.28)}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeOpacity={isRunning ? 0.1 : 0.05}
                  strokeWidth="1"
                />
                <circle
                  cx="130"
                  cy="130"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="3"
                />
                <circle
                  cx="130"
                  cy="130"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={isRunning || phaseProgress > 0 ? ringOffset : ringCircumference}
                  style={{ transition: isRunning ? 'none' : 'stroke-dashoffset 0.3s ease' }}
                />
              </svg>

              {/* Concentric Organic Breathing Layers */}
              <div
                className="absolute rounded-full pointer-events-none"
                style={{
                  width: 210,
                  height: 210,
                  transform: `scale(${orbScale})`,
                  background:
                    'radial-gradient(circle, var(--accent-soft) 0%, transparent 72%)',
                  opacity: isRunning ? 0.95 : 0.55,
                  transition: isRunning ? 'none' : 'transform 0.5s ease',
                }}
              />
              <div
                className="absolute rounded-full pointer-events-none"
                style={{
                  width: 174,
                  height: 174,
                  transform: `scale(${0.86 * orbScale + 0.1})`,
                  border: '1px solid var(--accent-primary)',
                  opacity: isRunning ? 0.24 : 0.14,
                  transition: isRunning ? 'none' : 'transform 0.5s ease',
                }}
              />
              <div
                className="relative rounded-full flex flex-col items-center justify-center text-center px-5"
                style={{
                  width: 158,
                  height: 158,
                  transform: `scale(${0.74 + orbScale * 0.28})`,
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1.5px solid var(--border-strong)',
                  boxShadow: isRunning
                    ? '0 0 36px var(--accent-soft), var(--shadow-soft)'
                    : 'var(--shadow-soft)',
                  transition: isRunning ? 'none' : 'transform 0.5s ease',
                }}
              >
                {isFinished ? (
                  <>
                    <CheckCircle2
                      className="w-7 h-7 mb-1.5"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                    <div
                      className="font-serif-zh text-lg font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      呼吸归位
                    </div>
                    <div
                      className="text-xs mt-0.5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      已完成 {completedCycles} 轮
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      className="font-serif-zh text-xl font-semibold tracking-wide"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {isRunning || phaseProgress > 0 ? currentPhase.label : '准备就绪'}
                    </div>
                    <div
                      className="font-mono-num text-2xl font-medium mt-1"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      {isRunning || phaseProgress > 0
                        ? `${remainingPhaseSec.toFixed(1)}s`
                        : `${currentPhase.durationSec}s`}
                    </div>
                    <div
                      className="text-[11px] mt-1 leading-tight"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {isRunning || phaseProgress > 0
                        ? currentPhase.sublabel
                        : '轻闭双眼 · 跟随光晕'}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Phase Sequence Stepper */}
            <div className="w-full max-w-md mt-6">
              <div className="flex items-center gap-2">
                {protocol.phases.map((p, idx) => {
                  const isCurrent = idx === phaseIndex && (isRunning || phaseProgress > 0);
                  const isPast = idx < phaseIndex && (isRunning || phaseProgress > 0);
                  const fillPct = isCurrent ? phaseProgress * 100 : isPast ? 100 : 0;

                  return (
                    <div key={p.id} className="flex-1">
                      <div className="flex items-center justify-between text-[11px] mb-1.5 px-0.5">
                        <span
                          className="font-medium truncate"
                          style={{
                            color: isCurrent
                              ? 'var(--accent-primary)'
                              : 'var(--text-muted)',
                          }}
                        >
                          {p.label}
                        </span>
                        <span
                          className="font-mono-num"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {p.durationSec}s
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-subtle)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${fillPct}%`,
                            backgroundColor: 'var(--accent-primary)',
                            opacity: isCurrent ? 1 : 0.45,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-7">
              <button
                type="button"
                onClick={handleToggleStart}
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
                    暂停引导
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    {isFinished ? '再来一轮' : phaseProgress > 0 ? '继续呼吸' : '开始呼吸引导'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetPractice}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-sm transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
                title="重置进度"
              >
                <RotateCcw className="w-4 h-4" />
                重置
              </button>

              <button
                type="button"
                onClick={() => setAudioEnabled((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-sm transition-colors cursor-pointer"
                style={{
                  backgroundColor: audioEnabled ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  color: audioEnabled ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
                title="切换呼吸提示音"
              >
                {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                {audioEnabled ? '声景提示开' : '静音模式'}
              </button>
            </div>
          </div>

          {/* Right: Protocol Wisdom, Target Cycles & Live Stats */}
          <div className="lg:col-span-5 space-y-5">
            <div
              className="rounded-2xl p-5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Wind className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                <span
                  className="text-xs font-medium tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {protocol.englishName}
                </span>
              </div>
              <h3
                className="font-serif-zh text-xl font-semibold mb-2"
                style={{ color: 'var(--text-primary)' }}
              >
                {protocol.name}
              </h3>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {protocol.scienceNote}
              </p>
            </div>

            {/* Target Cycles Selector */}
            <div>
              <div
                className="text-xs font-medium mb-2.5"
                style={{ color: 'var(--text-muted)' }}
              >
                设定练习轮次（单轮约 {cycleTotalSec} 秒）
              </div>
              <div className="grid grid-cols-4 gap-2">
                {TARGET_CYCLE_OPTIONS.map((opt) => {
                  const selected = targetCycles === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTargetCycles(opt.value)}
                      className="py-2 px-2 rounded-xl text-xs font-medium transition-all cursor-pointer"
                      style={{
                        backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        color: selected ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        border: selected
                          ? '1px solid var(--accent-primary)'
                          : '1px solid transparent',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  已完成轮次
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className="font-mono-num text-2xl font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {completedCycles}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {targetCycles > 0 ? `/ ${targetCycles} 轮` : '轮'}
                  </span>
                </div>
              </div>

              <div
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  本次观息时长
                </div>
                <div
                  className="font-mono-num text-2xl font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {formatClock(elapsedSec)}
                </div>
              </div>
            </div>

            {/* Mindful Tip */}
            <div
              className="rounded-2xl p-4 flex items-start gap-3"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Sparkles
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--accent-primary)' }}
              />
              <p
                className="text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                呼吸是唯一永远只发生在“此刻”的生理节律。你无法在过去吸气，也无法在未来呼气——每一次觉察气息进出，意识便自然回到当下。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
