import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  Feather,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import type { TimeAnchor } from '../../types';
import { audioEngine } from '../../utils/audioEngine';

interface RescueOverlayProps {
  open: boolean;
  onClose: () => void;
  onCompleteRescue: () => void;
  onQuickLogCheckIn: (payload: {
    timeAnchor: TimeAnchor;
    note: string;
    releasedThought?: string;
  }) => void;
}

type RescueMode = 'breath' | 'senses' | 'release';

const BREATH_PHASES: Array<{
  phase: 'inhale' | 'hold' | 'exhale';
  label: string;
  hint: string;
  seconds: number;
}> = [
  { phase: 'inhale', label: '轻柔吸气', hint: '用鼻缓缓吸气，感受胸腹舒展', seconds: 4 },
  { phase: 'hold', label: '澄明屏息', hint: '温柔停留，不紧绷，让思绪沉淀', seconds: 7 },
  { phase: 'exhale', label: '悠长呼气', hint: '轻轻吐尽所有紧绷与过去未来的牵挂', seconds: 8 },
];

const SENSORY_STEPS = [
  {
    count: 5,
    title: '眼前看到的 5 样细微之物',
    prompt: '不急于命名，只是安静看见光线、轮廓、桌面纹理或色彩层次。',
  },
  {
    count: 4,
    title: '身体触碰到的 4 种真实质感',
    prompt: '感受双脚踏在地面、背部倚靠椅背、衣物贴合肌肤或指尖的温度。',
  },
  {
    count: 3,
    title: '耳畔流动的 3 种环境声音',
    prompt: '远处的车声、风声、设备微鸣或自己的呼吸声——只聆听，不评判。',
  },
  {
    count: 2,
    title: '鼻息感知的 2 种气味或空气凉暖',
    prompt: '留意吸气时鼻腔清凉、呼气时微暖的细微差异。',
  },
  {
    count: 1,
    title: '此刻内在的 1 份真实安稳',
    prompt: '提醒自己：此时此刻，就在这个空间里，一切安全且完整。',
  },
];

const QUICK_THOUGHT_CHIPS = [
  '反复回想刚才做错或说错的话',
  '担心还没发生的未来结果',
  '焦虑待办太多不知从哪开始',
  '思绪不断跳转，无法专注眼前',
];

export const RescueOverlay: React.FC<RescueOverlayProps> = ({
  open,
  onClose,
  onCompleteRescue,
  onQuickLogCheckIn,
}) => {
  const [mode, setMode] = useState<RescueMode>('breath');
  const [completed, setCompleted] = useState(false);
  const [logged, setLogged] = useState(false);
  const completedCountedRef = useRef(false);

  // Breath 4-7-8 state
  const [breathRunning, setBreathRunning] = useState(false);
  const [cycle, setCycle] = useState(1);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseLeft, setPhaseLeft] = useState(BREATH_PHASES[0].seconds);

  // 5-4-3-2-1 sensory checklist state
  const [checkedSenses, setCheckedSenses] = useState<number[]>([]);

  // Thought label & release state
  const [thoughtAnchor, setThoughtAnchor] = useState<'past' | 'future'>('future');
  const [thoughtText, setThoughtText] = useState('');
  const [dissolving, setDissolving] = useState(false);
  const [releasedSummary, setReleasedSummary] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (open) {
      setMode('breath');
      setCompleted(false);
      setLogged(false);
      completedCountedRef.current = false;
      setBreathRunning(false);
      setCycle(1);
      setPhaseIdx(0);
      setPhaseLeft(BREATH_PHASES[0].seconds);
      setCheckedSenses([]);
      setThoughtText('');
      setDissolving(false);
      setReleasedSummary(undefined);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const finishRitual = (released?: string) => {
    setBreathRunning(false);
    setCompleted(true);
    if (released) setReleasedSummary(released);
    if (!completedCountedRef.current) {
      completedCountedRef.current = true;
      audioEngine.playSingingBowl('soft');
      onCompleteRescue();
    }
  };

  // Breath timer tick
  useEffect(() => {
    if (!open || !breathRunning || completed) return;
    const timer = window.setInterval(() => {
      setPhaseLeft((prev) => {
        if (prev > 1) return prev - 1;
        const nextPhaseIdx = phaseIdx + 1;
        if (nextPhaseIdx < BREATH_PHASES.length) {
          setPhaseIdx(nextPhaseIdx);
          audioEngine.playBreathCue(BREATH_PHASES[nextPhaseIdx].phase);
          return BREATH_PHASES[nextPhaseIdx].seconds;
        }
        // Completed 1 full cycle
        if (cycle >= 3) {
          finishRitual();
          return 0;
        }
        setCycle((c) => c + 1);
        setPhaseIdx(0);
        audioEngine.playBreathCue(BREATH_PHASES[0].phase);
        return BREATH_PHASES[0].seconds;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, breathRunning, completed, phaseIdx, cycle]);

  const startOrToggleBreath = () => {
    if (!breathRunning) {
      audioEngine.playBreathCue(BREATH_PHASES[phaseIdx].phase);
    }
    setBreathRunning((r) => !r);
  };

  const resetBreath = () => {
    setBreathRunning(false);
    setCycle(1);
    setPhaseIdx(0);
    setPhaseLeft(BREATH_PHASES[0].seconds);
  };

  const toggleSenseStep = (count: number) => {
    audioEngine.playGentleChime();
    setCheckedSenses((prev) => {
      const next = prev.includes(count) ? prev.filter((c) => c !== count) : [...prev, count];
      if (next.length === SENSORY_STEPS.length) {
        window.setTimeout(() => finishRitual(), 450);
      }
      return next;
    });
  };

  const handleDissolveThought = () => {
    if (dissolving) return;
    const trimmed = thoughtText.trim() || (thoughtAnchor === 'past' ? '关于过去的反刍念头' : '关于未来的忧虑推演');
    setDissolving(true);
    audioEngine.playSingingBowl('soft');
    window.setTimeout(() => {
      setDissolving(false);
      finishRitual(trimmed);
    }, 1050);
  };

  const handleSaveQuickLog = () => {
    const modeLabel =
      mode === 'breath'
        ? '通过 4-7-8 呼吸归位完成神游急救，重新回到此刻呼吸。'
        : mode === 'senses'
          ? '通过 5-4-3-2-1 感官锚定回到身体与当下环境。'
          : `觉察到自己正飘向${thoughtAnchor === 'past' ? '过去' : '未来'}，为念头贴上标签并轻柔放下。`;
    onQuickLogCheckIn({
      timeAnchor: 'present',
      note: modeLabel,
      releasedThought: releasedSummary,
    });
    setLogged(true);
  };

  if (!open) return null;

  const currentPhase = BREATH_PHASES[phaseIdx];
  const orbScale =
    !breathRunning
      ? 'scale-95'
      : currentPhase.phase === 'inhale'
        ? 'scale-115'
        : currentPhase.phase === 'hold'
          ? 'scale-115'
          : 'scale-85';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-canvas)]/92 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="神游急救 · 60秒回到当下"
    >
      <div className="w-full max-w-2xl rounded-3xl zen-elevated p-6 sm:p-8 relative my-auto animate-zen-fade-up">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[var(--accent-secondary)] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              60s Present Moment Rescue
            </span>
            <h2 className="font-serif-zh text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] mt-1">
              神游急救 · 回到此刻
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              不必责怪走神。觉察到自己离开当下的这一刻，归位已经开始。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭神游急救"
            className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        {!completed && (
          <div className="grid grid-cols-3 gap-2 mt-6 p-1.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
            {[
              { id: 'breath' as RescueMode, label: '4-7-8 呼吸归位', icon: Wind },
              { id: 'senses' as RescueMode, label: '5-4-3-2-1 感官锚定', icon: Eye },
              { id: 'release' as RescueMode, label: '念头标签放手', icon: Feather },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setBreathRunning(false);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs sm:text-sm transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)] font-medium shadow-xs border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="mt-6">
          {completed ? (
            <div className="py-8 text-center space-y-5 animate-zen-fade-up">
              <div className="w-16 h-16 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="font-serif-zh text-2xl font-semibold text-[var(--text-primary)]">
                  欢迎回到此刻
                </h3>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                  过去只是一段记忆的回响，未来只是想象的投影。此刻呼吸平稳、感官清晰，你重新拥有了当下的自由。
                </p>
                {releasedSummary && (
                  <p className="text-xs text-[var(--text-muted)] pt-1">
                    已轻柔放下：“{releasedSummary}”
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {!logged ? (
                  <button
                    type="button"
                    onClick={handleSaveQuickLog}
                    className="px-5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                  >
                    记录这次回归到觉察日记
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] text-sm font-medium">
                    <Check className="w-4 h-4" />
                    已记入觉察日记
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium hover:opacity-92 transition-opacity cursor-pointer"
                >
                  带着清明继续当下
                </button>
              </div>
            </div>
          ) : mode === 'breath' ? (
            <div className="flex flex-col items-center py-4 space-y-6">
              {/* Cycle progress pills */}
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((c) => (
                  <span
                    key={c}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      c < cycle
                        ? 'w-8 bg-[var(--accent-primary)]'
                        : c === cycle
                          ? 'w-10 bg-[var(--accent-secondary)]'
                          : 'w-6 bg-[var(--bg-subtle)]'
                    }`}
                  />
                ))}
                <span className="ml-2 font-mono-num text-xs text-[var(--text-muted)]">
                  第 {cycle} / 3 轮
                </span>
              </div>

              {/* Organic Breathing Circle */}
              <div className="relative w-52 h-52 flex items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full bg-[var(--accent-soft)] transition-transform duration-1000 ease-in-out ${orbScale}`}
                />
                <div
                  className={`absolute inset-5 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--bg-surface)] flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out ${orbScale}`}
                >
                  <span className="font-serif-zh text-xl font-semibold text-[var(--text-primary)]">
                    {currentPhase.label}
                  </span>
                  <span className="font-mono-num text-3xl font-medium text-[var(--accent-primary)] mt-1">
                    {phaseLeft}s
                  </span>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)] text-center max-w-sm">
                {currentPhase.hint}
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={startOrToggleBreath}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium hover:opacity-92 transition-opacity cursor-pointer"
                >
                  {breathRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{breathRunning ? '暂停节奏' : '开始 4-7-8 呼吸'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetBreath}
                  aria-label="重置呼吸"
                  className="p-2.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => finishRitual()}
                  className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  我已平复归位
                </button>
              </div>
            </div>
          ) : mode === 'senses' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-1">
                <span>逐项轻点完成感官锚定，将注意力从思绪拉回身体</span>
                <span className="font-mono-num">
                  {checkedSenses.length} / {SENSORY_STEPS.length}
                </span>
              </div>
              {SENSORY_STEPS.map((step) => {
                const done = checkedSenses.includes(step.count);
                return (
                  <button
                    key={step.count}
                    type="button"
                    onClick={() => toggleSenseStep(step.count)}
                    className={`w-full flex items-start gap-3.5 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      done
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/40'
                        : 'bg-[var(--bg-canvas)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full font-mono-num text-sm font-medium flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : step.count}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          done
                            ? 'text-[var(--accent-primary)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {step.prompt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-secondary)] block">
                  1. 这个念头刚刚把你拉向了哪里？
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setThoughtAnchor('past')}
                    className={`py-3 px-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      thoughtAnchor === 'past'
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="font-serif-zh text-sm font-medium">过去 · 懊悔反刍</div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      “我刚才本该……”
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setThoughtAnchor('future')}
                    className={`py-3 px-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      thoughtAnchor === 'future'
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="font-serif-zh text-sm font-medium">未来 · 忧虑推演</div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      “万一接下来……”
                    </div>
                  </button>
                </div>
              </div>

              <div className={`space-y-2.5 ${dissolving ? 'animate-zen-dissolve' : ''}`}>
                <label
                  htmlFor="rescue-thought-input"
                  className="text-xs font-medium text-[var(--text-secondary)] block"
                >
                  2. 如实写下它（像给漂过的云贴一张标签）
                </label>
                <textarea
                  id="rescue-thought-input"
                  rows={3}
                  value={thoughtText}
                  onChange={(e) => setThoughtText(e.target.value)}
                  placeholder="例如：我注意到头脑正在反复担忧明天的结果，这只是一个念头，而不是此刻的事实……"
                  className="w-full rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_THOUGHT_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setThoughtText(chip)}
                      className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-[var(--text-muted)]">
                  你不是你的念头，你是看见念头的晴空。
                </p>
                <button
                  type="button"
                  disabled={dissolving}
                  onClick={handleDissolveThought}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium hover:opacity-92 transition-opacity disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{dissolving ? '正在消散…' : '贴上标签，轻柔放下'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
