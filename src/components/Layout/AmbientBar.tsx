import React, { useEffect, useState } from 'react';
import {
  Bell,
  CloudRain,
  Disc3,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { audioEngine, type AmbientTrack } from '../../utils/audioEngine';

interface AmbientBarProps {
  mindfulnessBellMinutes: number;
  onSetMindfulnessBellMinutes: (minutes: number) => void;
  onOpenRescue: () => void;
}

const TRACK_CONFIG: Array<{
  id: AmbientTrack;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'rain', label: '檐下细雨', desc: '柔和粉噪雨幕', icon: CloudRain },
  { id: 'wind', label: '松间清风', desc: '山林低频微风', icon: Wind },
  { id: 'brown', label: '深沉褐噪', desc: '屏障杂音干扰', icon: Waves },
  { id: 'drone', label: '禅意低频', desc: '432Hz 泛音共振', icon: Radio },
  { id: 'woodfish', label: '静心木鱼', desc: '恒定节拍归神', icon: Disc3 },
];

const BELL_OPTIONS = [
  { minutes: 0, label: '关闭' },
  { minutes: 10, label: '10分' },
  { minutes: 15, label: '15分' },
  { minutes: 30, label: '30分' },
  { minutes: 60, label: '60分' },
];

const BELL_PROMPTS = [
  '钟声响起。停下手中动作，轻柔吸气，感受此刻双脚踏地与肩颈放松。',
  '此刻你在过去、未来，还是就在眼前这一口呼吸里？微笑着回到现在。',
  '听见这一声余韵，让所有思虑像云朵般飘过，只需安住在此刻。',
];

export const AmbientBar: React.FC<AmbientBarProps> = ({
  mindfulnessBellMinutes,
  onSetMindfulnessBellMinutes,
  onOpenRescue,
}) => {
  const [open, setOpen] = useState(false);
  const [volumes, setVolumes] = useState<Record<AmbientTrack, number>>(() =>
    audioEngine.getAmbientVolumes()
  );
  const [bellToast, setBellToast] = useState<string | null>(null);

  const isPlaying = Object.values(volumes).some((v) => v > 0.001);

  const triggerBellNotice = () => {
    audioEngine.playSingingBowl('soft');
    const prompt = BELL_PROMPTS[Math.floor(Math.random() * BELL_PROMPTS.length)];
    setBellToast(prompt);
  };

  useEffect(() => {
    if (mindfulnessBellMinutes <= 0) return;
    const ms = mindfulnessBellMinutes * 60 * 1000;
    const timer = window.setInterval(() => {
      triggerBellNotice();
    }, ms);
    return () => window.clearInterval(timer);
  }, [mindfulnessBellMinutes]);

  useEffect(() => {
    if (!bellToast) return;
    const timeout = window.setTimeout(() => setBellToast(null), 10000);
    return () => window.clearTimeout(timeout);
  }, [bellToast]);

  const handleVolumeChange = (track: AmbientTrack, value: number) => {
    audioEngine.setAmbientVolume(track, value);
    setVolumes(audioEngine.getAmbientVolumes());
  };

  const handleStopAll = () => {
    audioEngine.stopAllAmbient();
    setVolumes(audioEngine.getAmbientVolumes());
  };

  return (
    <>
      {/* Gentle Floating Mindfulness Bell Toast */}
      {bellToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,520px)] rounded-2xl zen-elevated px-5 py-4 animate-zen-fade-up"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif-zh text-sm font-medium text-[var(--text-primary)]">
                  当下觉察钟 · 归于此刻
                </span>
                <button
                  type="button"
                  onClick={() => setBellToast(null)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
                  aria-label="关闭提醒"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] mt-1">
                {bellToast}
              </p>
              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setBellToast(null);
                    onOpenRescue();
                  }}
                  className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  做 1 分钟呼吸归位 →
                </button>
                <button
                  type="button"
                  onClick={() => setBellToast(null)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
                >
                  我已回到当下
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Docked Floating Ambient Soundscape & Mindfulness Bell Console */}
      <div className="fixed bottom-16 lg:bottom-5 right-4 lg:right-6 z-40 flex flex-col items-end gap-2.5">
        {open && (
          <div className="w-[min(92vw,340px)] rounded-2xl zen-elevated p-4 space-y-4 animate-zen-fade-up">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3 className="font-serif-zh text-sm font-semibold text-[var(--text-primary)]">
                  声景混音与觉察钟
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  纯 Web Audio 实时合成 · 无需外部音频
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {isPlaying && (
                  <button
                    type="button"
                    onClick={handleStopAll}
                    className="px-2.5 py-1 rounded-lg text-[11px] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    全部静音
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="收起声景面板"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 5 Ambient Track Sliders */}
            <div className="space-y-3">
              {TRACK_CONFIG.map((track) => {
                const Icon = track.icon;
                const val = volumes[track.id];
                const active = val > 0.001;
                return (
                  <div key={track.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => handleVolumeChange(track.id, active ? 0 : 0.45)}
                        className="flex items-center gap-2 text-left cursor-pointer"
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                          }`}
                        />
                        <span
                          className={
                            active
                              ? 'text-[var(--text-primary)] font-medium'
                              : 'text-[var(--text-secondary)]'
                          }
                        >
                          {track.label}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">{track.desc}</span>
                      </button>
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)] w-8 text-right">
                        {Math.round(val * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={val}
                      aria-label={`${track.label}音量`}
                      onChange={(e) => handleVolumeChange(track.id, parseFloat(e.target.value))}
                      className="zen-slider w-full"
                    />
                  </div>
                );
              })}
            </div>

            {/* Singing Bowl Strike Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => audioEngine.playSingingBowl('full')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:opacity-90 text-xs font-medium transition-opacity cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>敲击西藏颂钵</span>
              </button>
              <button
                type="button"
                onClick={() => audioEngine.playGentleChime()}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>轻敲禅意清铃</span>
              </button>
            </div>

            {/* Mindfulness Bell Interval */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    当下觉察钟
                  </span>
                </div>
                <button
                  type="button"
                  onClick={triggerBellNotice}
                  className="text-[11px] text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  试听提醒
                </button>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                定时以柔和颂钵与浮窗轻唤你从思绪中回神。
              </p>
              <div className="grid grid-cols-5 gap-1">
                {BELL_OPTIONS.map((opt) => {
                  const selected = mindfulnessBellMinutes === opt.minutes;
                  return (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => onSetMindfulnessBellMinutes(opt.minutes)}
                      className={`py-1.5 rounded-lg text-[11px] font-mono-num transition-all cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-primary)] text-white font-medium'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Compact Floating Trigger Bar */}
        <div className="flex items-center gap-1.5 rounded-full zen-elevated p-1.5 pl-3.5">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 text-xs text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            aria-expanded={open}
            aria-label="打开白噪音与当下觉察钟"
          >
            {isPlaying ? (
              <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[var(--text-muted)]" />
            )}
            <span className="font-medium">
              {isPlaying ? '白噪音运行中' : '声景 · 觉察钟'}
            </span>
            {mindfulnessBellMinutes > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono-num bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                每{mindfulnessBellMinutes}m
              </span>
            )}
          </button>

          <span className="h-4 w-px bg-[var(--border-subtle)] mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => audioEngine.playSingingBowl('soft')}
            title="敲击一声颂钵归心"
            aria-label="敲击一声颂钵归心"
            className="w-7 h-7 rounded-full flex items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-primary)] hover:scale-105 transition-transform cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </>
  );
};
