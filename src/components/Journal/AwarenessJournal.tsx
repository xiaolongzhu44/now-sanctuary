import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Feather,
  BarChart3,
  Trash2,
  Sparkles,
  CheckCircle2,
  Clock,
  Compass,
  Wind,
} from 'lucide-react';
import type { JournalEntry, MentalTrigger, TimeAnchor } from '../../types';
import type { StoreApi } from '../../hooks/useLocalStore';
import { audioEngine } from '../../utils/audioEngine';
import { PresenceAnalytics } from './PresenceAnalytics';

interface AwarenessJournalProps {
  store: StoreApi;
}

type JournalSubTab = 'checkin' | 'release' | 'analytics';

const TIME_ANCHOR_META: Record<
  TimeAnchor,
  { label: string; shortLabel: string; desc: string; color: string; softBg: string }
> = {
  past: {
    label: '回望过去',
    shortLabel: '过去',
    desc: '懊悔、反刍或留恋已逝之事',
    color: '#6C8096',
    softBg: 'rgba(108, 128, 150, 0.14)',
  },
  present: {
    label: '安住当下',
    shortLabel: '当下',
    desc: '清醒觉知呼吸、感官与眼前之事',
    color: 'var(--accent-primary)',
    softBg: 'var(--accent-soft)',
  },
  future: {
    label: '投向未来',
    shortLabel: '未来',
    desc: '担忧、预演或追逐尚未发生之事',
    color: 'var(--accent-secondary)',
    softBg: 'rgba(184, 110, 67, 0.14)',
  },
};

const TRIGGER_LABELS: Record<MentalTrigger, string> = {
  past_regret: '过去懊悔',
  future_anxiety: '未来焦虑',
  mind_wandering: '思绪神游',
  overwhelm: '信息过载',
  seeking_flow: '渴望心流',
  somatic_disconnect: '身心疏离',
  acceptance: '臣服接纳',
};

const RELEASE_EXAMPLES = [
  '一直担心下个月的汇报做不够完美…',
  '反复回想昨天说错的那句话…',
  '总觉得还有好多事没做完，停不下来…',
];

interface InkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  wobblePhase: number;
  wobbleSpeed: number;
  color: string;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}月${day}日 ${hh}:${mm}`;
  } catch {
    return iso;
  }
}

function getClarityLabel(score: number): string {
  if (score <= 3) return '思绪纷乱 · 轻柔看见';
  if (score <= 6) return '渐起觉察 · 逐步沉淀';
  if (score <= 8) return '清明安住 · 呼吸平稳';
  return '澄澈通透 · 临在饱满';
}

export const AwarenessJournal: React.FC<AwarenessJournalProps> = ({ store }) => {
  const [subTab, setSubTab] = useState<JournalSubTab>('checkin');

  // Check-in Composer state
  const [timeAnchor, setTimeAnchor] = useState<TimeAnchor>('present');
  const [presenceScore, setPresenceScore] = useState<number>(7);
  const [selectedTrigger, setSelectedTrigger] = useState<MentalTrigger | undefined>(undefined);
  const [note, setNote] = useState<string>('');
  const [reframe, setReframe] = useState<string>('');
  const [filterAnchor, setFilterAnchor] = useState<'all' | TimeAnchor>('all');
  const [checkinToast, setCheckinToast] = useState<string | null>(null);

  // Thought Release Pool state
  const [thoughtInput, setThoughtInput] = useState<string>('');
  const [thoughtOrigin, setThoughtOrigin] = useState<'past' | 'future'>('future');
  const [clockAction, setClockAction] = useState<string>('');
  const [isDissolving, setIsDissolving] = useState<boolean>(false);
  const [releaseStatusText, setReleaseStatusText] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<InkParticle[]>([]);
  const ripplesRef = useRef<RippleWave[]>([]);
  const ambientMotesRef = useRef<
    Array<{ x: number; y: number; vx: number; vy: number; r: number; a: number }>
  >([]);
  const rafRef = useRef<number | null>(null);

  // Read live CSS variable colors for Canvas rendering
  const getThemeColors = useCallback(() => {
    const style = getComputedStyle(document.documentElement);
    return {
      textPrimary: style.getPropertyValue('--text-primary').trim() || '#1E1D1A',
      accentPrimary: style.getPropertyValue('--accent-primary').trim() || '#3E6354',
      accentSecondary: style.getPropertyValue('--accent-secondary').trim() || '#B86E43',
      textMuted: style.getPropertyValue('--text-muted').trim() || '#8C867A',
    };
  }, []);

  // Initialize and animate Thought Release HTML5 Canvas whenever release tab is open
  useEffect(() => {
    if (subTab !== 'release') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const setupSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (ambientMotesRef.current.length === 0) {
        ambientMotesRef.current = Array.from({ length: 28 }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.12 - Math.random() * 0.2,
          r: 1.2 + Math.random() * 2.2,
          a: 0.1 + Math.random() * 0.2,
        }));
      }
    };

    setupSize();
    window.addEventListener('resize', setupSize);

    const renderFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, rect.width);
      const h = Math.max(240, rect.height);
      const colors = getThemeColors();

      ctx.clearRect(0, 0, w, h);

      // Gentle ambient zen mist motes
      ambientMotesRef.current.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -8) {
          m.y = h + 8;
          m.x = Math.random() * w;
        }
        if (m.x < -8) m.x = w + 8;
        if (m.x > w + 8) m.x = -8;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = colors.accentPrimary;
        ctx.globalAlpha = m.a;
        ctx.fill();
      });

      // Expanding Zen ripples
      ripplesRef.current = ripplesRef.current.filter((rip) => rip.alpha > 0.01);
      ripplesRef.current.forEach((rip) => {
        rip.radius += 1.6;
        rip.alpha *= 0.976;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = rip.color;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = rip.alpha;
        ctx.stroke();
      });

      // Thought dissolution particles
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0.015);
      particlesRef.current.forEach((p) => {
        p.wobblePhase += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobblePhase) * 0.55;
        p.y += p.vy;
        p.vy *= 0.996;
        p.radius *= 1.004;
        p.alpha -= p.decay;

        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.radius), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(renderFrame);
    };

    rafRef.current = requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener('resize', setupSize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [subTab, getThemeColors]);

  // Spawn text particles from the user's thought on an offscreen canvas
  const spawnThoughtParticles = useCallback(
    (text: string, origin: 'past' | 'future') => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      const colors = getThemeColors();

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return;

      const fontSize = Math.min(26, Math.max(18, Math.floor(w / 22)));
      octx.font = `600 ${fontSize}px "Noto Serif SC", "PingFang SC", serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#000000';

      // Wrap text cleanly into max 3 lines
      const maxLineW = w * 0.78;
      const lines: string[] = [];
      let currentLine = '';
      for (const ch of text.trim()) {
        const test = currentLine + ch;
        if (octx.measureText(test).width > maxLineW && currentLine.length > 0) {
          lines.push(currentLine);
          currentLine = ch;
          if (lines.length === 2) break;
        } else {
          currentLine = test;
        }
      }
      if (currentLine) lines.push(currentLine);

      const lineH = fontSize * 1.5;
      const startY = h * 0.56 - ((lines.length - 1) * lineH) / 2;
      lines.forEach((line, i) => {
        octx.fillText(line, w / 2, startY + i * lineH);
      });

      const imgData = octx.getImageData(0, 0, w, h).data;
      const step = 3;
      const sampled: InkParticle[] = [];
      const primaryColor = origin === 'future' ? colors.accentSecondary : colors.accentPrimary;

      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const alpha = imgData[(y * w + x) * 4 + 3];
          if (alpha > 110) {
            sampled.push({
              x,
              y,
              vx: (Math.random() - 0.5) * 0.85,
              vy: -0.55 - Math.random() * 1.45,
              radius: 1.3 + Math.random() * 1.8,
              alpha: 0.72 + Math.random() * 0.28,
              decay: 0.0045 + Math.random() * 0.004,
              wobblePhase: Math.random() * Math.PI * 2,
              wobbleSpeed: 0.03 + Math.random() * 0.04,
              color: Math.random() > 0.45 ? primaryColor : colors.textPrimary,
            });
          }
        }
      }

      // Cap total particles for silky 60fps across devices
      const maxParticles = 620;
      if (sampled.length > maxParticles) {
        const stride = sampled.length / maxParticles;
        const reduced: InkParticle[] = [];
        for (let i = 0; i < maxParticles; i++) {
          reduced.push(sampled[Math.floor(i * stride)]);
        }
        particlesRef.current.push(...reduced);
      } else {
        particlesRef.current.push(...sampled);
      }

      // Add 3 concentric zen ripples
      [0.35, 0.22, 0.14].forEach((a, idx) => {
        ripplesRef.current.push({
          x: w / 2,
          y: h * 0.56,
          radius: 14 + idx * 24,
          maxRadius: Math.max(w, h) * 0.6,
          alpha: a,
          color: primaryColor,
        });
      });
    },
    [getThemeColors]
  );

  // Submit Check-in Journal Entry
  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;

    store.addJournalEntry({
      timeAnchor,
      presenceScore,
      trigger: selectedTrigger,
      note: note.trim(),
      reframe: reframe.trim() || undefined,
    });

    audioEngine.playGentleChime();
    setNote('');
    setReframe('');
    setSelectedTrigger(undefined);
    setCheckinToast('觉察已记录 · 如实看见本身就是清明。');
    window.setTimeout(() => setCheckinToast(null), 3200);
  };

  // Trigger Thought Release Ritual
  const handleReleaseThought = () => {
    const trimmed = thoughtInput.trim();
    if (!trimmed || isDissolving) return;

    setIsDissolving(true);
    audioEngine.playSingingBowl('soft');
    spawnThoughtParticles(trimmed, thoughtOrigin);

    const actionText = clockAction.trim();
    store.addJournalEntry({
      timeAnchor: thoughtOrigin,
      presenceScore: 7,
      trigger: thoughtOrigin === 'past' ? 'past_regret' : 'future_anxiety',
      note: actionText
        ? `【时钟时间行动】${actionText}`
        : `观照并放下了这个来自${thoughtOrigin === 'past' ? '过去' : '未来'}的念头，回归当下呼吸。`,
      reframe: '你不是你的念头，你是看见念头升起又消散的那片澄明天空。',
      releasedThought: trimmed,
    });

    setReleaseStatusText('念头正在化作轻雾消散……深吸一口气，松开双肩。');
    setThoughtInput('');
    setClockAction('');

    window.setTimeout(() => {
      setIsDissolving(false);
      setReleaseStatusText('已观照并放下，记录已归档至觉察时间轴。');
      window.setTimeout(() => setReleaseStatusText(null), 3500);
    }, 2400);
  };

  const filteredEntries: JournalEntry[] =
    filterAnchor === 'all'
      ? store.state.journalEntries
      : store.state.journalEntries.filter((entry) => entry.timeAnchor === filterAnchor);

  const releasedEntries = store.state.journalEntries.filter((e) => Boolean(e.releasedThought));

  return (
    <div className="space-y-6 animate-zen-fade-up">
      {/* Header & 3 Sub-Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1
            className="font-serif-zh text-2xl sm:text-3xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            觉察日记与心理时间洞察
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            看见心念停驻的时间坐标，温柔放下执念，把生命力带回唯一真实存在的此刻。
          </p>
        </div>

        <div
          className="inline-flex flex-wrap p-1 rounded-2xl self-start md:self-auto gap-1"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {(
            [
              { id: 'checkin' as JournalSubTab, label: '觉察记录', icon: <BookOpen className="w-4 h-4" /> },
              { id: 'release' as JournalSubTab, label: '念头释放池', icon: <Feather className="w-4 h-4" /> },
              { id: 'analytics' as JournalSubTab, label: '心理时间洞察', icon: <BarChart3 className="w-4 h-4" /> },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-surface-elevated)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: active ? 'var(--shadow-soft)' : 'none',
                }}
              >
                <span style={{ color: active ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Check-in & Timeline */}
      {subTab === 'checkin' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Check-in Composer */}
          <form
            onSubmit={handleSaveCheckin}
            className="xl:col-span-5 rounded-3xl p-6 space-y-5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-soft)',
            }}
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              <h2
                className="font-serif-zh text-lg font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                此刻觉察签到
              </h2>
            </div>

            {/* Psychological Time Anchor Picker */}
            <div className="space-y-2">
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                此刻我的心念停留在哪个时间坐标？
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['past', 'present', 'future'] as TimeAnchor[]).map((anchor) => {
                  const meta = TIME_ANCHOR_META[anchor];
                  const active = timeAnchor === anchor;
                  return (
                    <button
                      key={anchor}
                      type="button"
                      onClick={() => setTimeAnchor(anchor)}
                      className="rounded-2xl p-3 text-left transition-all cursor-pointer"
                      style={{
                        backgroundColor: active ? meta.softBg : 'var(--bg-subtle)',
                        border: active
                          ? `1.5px solid ${meta.color}`
                          : '1px solid transparent',
                      }}
                    >
                      <div
                        className="text-sm font-semibold font-serif-zh"
                        style={{ color: active ? meta.color : 'var(--text-primary)' }}
                      >
                        {meta.label}
                      </div>
                      <div
                        className="text-[10px] mt-0.5 leading-snug"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {meta.shortLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Presence Clarity Slider (1-10) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="presence-clarity-slider"
                  className="text-xs font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  当下澄明度
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {getClarityLabel(presenceScore)}
                  </span>
                  <span
                    className="font-mono-num text-sm font-semibold px-2 py-0.5 rounded-lg"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {presenceScore} / 10
                  </span>
                </div>
              </div>
              <input
                id="presence-clarity-slider"
                type="range"
                min={1}
                max={10}
                value={presenceScore}
                onChange={(e) => setPresenceScore(Number(e.target.value))}
                className="w-full zen-slider"
              />
            </div>

            {/* Optional Mental Trigger Tag */}
            <div className="space-y-2">
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                心境标签（可选）
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(TRIGGER_LABELS) as MentalTrigger[]).map((trig) => {
                  const active = selectedTrigger === trig;
                  return (
                    <button
                      key={trig}
                      type="button"
                      onClick={() => setSelectedTrigger(active ? undefined : trig)}
                      className="text-xs px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        border: active
                          ? '1px solid var(--accent-primary)'
                          : '1px solid transparent',
                      }}
                    >
                      {TRIGGER_LABELS[trig]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Freeform Reflection */}
            <div className="space-y-1.5">
              <label
                htmlFor="journal-note-input"
                className="text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                如实觉察记录
              </label>
              <textarea
                id="journal-note-input"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="此刻内心正在升起什么念头或身体感受？只需温和地写下，不加评判…"
                className="w-full rounded-2xl p-3.5 text-sm leading-relaxed outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-strong)',
                }}
              />
            </div>

            {/* Optional Cognitive Reframe */}
            <div className="space-y-1.5">
              <label
                htmlFor="journal-reframe-input"
                className="text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                转念归位（可选）
              </label>
              <textarea
                id="journal-reframe-input"
                rows={2}
                value={reframe}
                onChange={(e) => setReframe(e.target.value)}
                placeholder="此刻的事实是什么？我该如何回归当下？"
                className="w-full rounded-2xl p-3.5 text-sm leading-relaxed outline-none resize-none"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={!note.trim()}
              className="w-full py-3 rounded-full text-sm font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--bg-surface-elevated)',
                boxShadow: 'var(--shadow-soft)',
              }}
            >
              记录此刻觉察
            </button>

            {checkinToast && (
              <div
                className="rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 animate-zen-fade-up"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{checkinToast}</span>
              </div>
            )}
          </form>

          {/* Right: Timeline */}
          <div className="xl:col-span-7 space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'all' as const, label: '全部记录' },
                    { id: 'present' as const, label: '安住当下' },
                    { id: 'past' as const, label: '回望过去' },
                    { id: 'future' as const, label: '投向未来' },
                  ] as const
                ).map((item) => {
                  const active = filterAnchor === item.id;
                  const count =
                    item.id === 'all'
                      ? store.state.journalEntries.length
                      : store.state.journalEntries.filter((e) => e.timeAnchor === item.id).length;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFilterAnchor(item.id)}
                      className="px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        border: active
                          ? '1px solid var(--accent-primary)'
                          : '1px solid var(--border-subtle)',
                      }}
                    >
                      {item.label}{' '}
                      <span className="font-mono-num opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <div
                className="rounded-3xl p-10 text-center space-y-2"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="font-serif-zh text-base font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  此刻时间轴尚无此分类记录
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  在左侧写下你此刻的感受与觉知，开启清明的自我对话。
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredEntries.map((entry) => {
                  const anchorMeta = TIME_ANCHOR_META[entry.timeAnchor];
                  return (
                    <article
                      key={entry.id}
                      className="rounded-3xl p-5 space-y-3 transition-all"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        boxShadow: 'var(--shadow-soft)',
                      }}
                    >
                      {/* Entry Top Row */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="text-xs font-medium px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: anchorMeta.softBg,
                              color: anchorMeta.color,
                            }}
                          >
                            {anchorMeta.label}
                          </span>
                          <span
                            className="font-mono-num text-xs px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            澄明度 {entry.presenceScore}/10
                          </span>
                          {entry.trigger && (
                            <span
                              className="text-[11px] px-2 py-0.5 rounded-full"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                color: 'var(--text-muted)',
                              }}
                            >
                              #{TRIGGER_LABELS[entry.trigger]}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className="text-xs font-mono-num inline-flex items-center gap-1"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            <Clock className="w-3 h-3" />
                            {formatDateTime(entry.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => store.deleteJournalEntry(entry.id)}
                            className="p-1.5 rounded-lg transition-colors cursor-pointer hover:opacity-80"
                            style={{ color: 'var(--text-muted)' }}
                            title="删除此条记录"
                            aria-label="删除此条记录"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Released Thought Banner */}
                      {entry.releasedThought && (
                        <div
                          className="rounded-2xl px-3.5 py-2.5 flex items-start gap-2 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderLeft: `3px solid ${anchorMeta.color}`,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Feather
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: anchorMeta.color }}
                          />
                          <div>
                            <span style={{ color: 'var(--text-muted)' }}>已观照放下：</span>
                            <span className="line-through opacity-80">
                              {entry.releasedThought}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Main Note */}
                      <p
                        className="text-sm leading-relaxed whitespace-pre-wrap"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {entry.note}
                      </p>

                      {/* Reframe Callout */}
                      {entry.reframe && (
                        <div
                          className="rounded-2xl p-3.5 text-xs leading-relaxed flex items-start gap-2"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Sparkles
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            style={{ color: 'var(--accent-primary)' }}
                          />
                          <div>
                            <span
                              className="font-medium mr-1"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              回归当下：
                            </span>
                            {entry.reframe}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Interactive Thought Release Pool */}
      {subTab === 'release' && (
        <div className="space-y-6">
          <div
            className="rounded-3xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-soft)',
            }}
          >
            {/* Interactive HTML5 Particle Dissolution Canvas */}
            <div
              className="relative w-full h-72 sm:h-80 overflow-hidden"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 85%, var(--accent-soft) 0%, var(--bg-surface) 75%)',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block"
                aria-label="念头释放粒子消散画布"
              />

              {/* Subtle Overlay Prompt */}
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center px-6 text-center">
                {isDissolving ? (
                  <p
                    className="font-serif-zh text-base sm:text-lg tracking-wide animate-zen-fade-up"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    你不是你的念头，你是看见念头的那片澄明天空
                  </p>
                ) : (
                  <div className="space-y-2 max-w-md">
                    <div
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full"
                      style={{
                        backgroundColor: 'var(--bg-surface-elevated)',
                        color: 'var(--text-muted)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Wind className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                      念头释放池 · 观照消散仪式
                    </div>
                    <p
                      className="font-serif-zh text-lg sm:text-xl font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {thoughtInput.trim()
                        ? `“${thoughtInput.trim()}”`
                        : '将盘旋心头的执念写于下方，观照它如轻雾般消散'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Release Form Controls */}
            <div className="p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-3">
                  <label
                    htmlFor="release-thought-input"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    此刻萦绕不去的侵入性念头或担忧
                  </label>
                  <input
                    id="release-thought-input"
                    type="text"
                    value={thoughtInput}
                    onChange={(e) => setThoughtInput(e.target.value)}
                    placeholder="例如：一直担心下个月的汇报做不够完美…"
                    className="w-full px-4 py-3.5 rounded-2xl text-base font-serif-zh outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface-elevated)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-strong)',
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    {RELEASE_EXAMPLES.map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => setThoughtInput(example)}
                        className="text-xs px-3 py-1 rounded-full cursor-pointer transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    这个念头属于哪一端心理时间？
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'past' as const, label: '来自过去', sub: '懊悔 / 无法重来' },
                        { id: 'future' as const, label: '来自未来', sub: '焦虑 / 尚未发生' },
                      ] as const
                    ).map((opt) => {
                      const active = thoughtOrigin === opt.id;
                      const meta = TIME_ANCHOR_META[opt.id];
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setThoughtOrigin(opt.id)}
                          className="rounded-2xl p-3 text-left transition-all cursor-pointer"
                          style={{
                            backgroundColor: active ? meta.softBg : 'var(--bg-subtle)',
                            border: active
                              ? `1.5px solid ${meta.color}`
                              : '1px solid transparent',
                          }}
                        >
                          <div
                            className="text-sm font-semibold font-serif-zh"
                            style={{ color: active ? meta.color : 'var(--text-primary)' }}
                          >
                            {opt.label}
                          </div>
                          <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            {opt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-4 pt-1">
                <div className="flex-1 space-y-1.5">
                  <label
                    htmlFor="clock-action-input"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    转化一个微小的「时钟时间行动」（可选，留空代表纯粹放下）
                  </label>
                  <input
                    id="clock-action-input"
                    type="text"
                    value={clockAction}
                    onChange={(e) => setClockAction(e.target.value)}
                    placeholder="例如：明天上午 10 点花 20 分钟列出汇报大纲，其余时间不再空想…"
                    className="w-full px-4 py-3 rounded-2xl text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface-elevated)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  />
                </div>

                <button
                  type="button"
                  disabled={!thoughtInput.trim() || isDissolving}
                  onClick={handleReleaseThought}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full text-sm font-medium transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--bg-surface-elevated)',
                    boxShadow: 'var(--shadow-soft)',
                  }}
                >
                  <Feather className="w-4 h-4" />
                  {isDissolving ? '正在消散…' : '观照并放下'}
                </button>
              </div>

              {releaseStatusText && (
                <div
                  className="rounded-2xl px-4 py-3 text-xs flex items-center gap-2 animate-zen-fade-up"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{releaseStatusText}</span>
                </div>
              )}
            </div>
          </div>

          {/* Recently Released Thoughts List */}
          {releasedEntries.length > 0 && (
            <div
              className="rounded-3xl p-6 space-y-3"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between">
                <h3
                  className="font-serif-zh text-base font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  近日已观照放下的念头
                </h3>
                <span className="text-xs font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  共 {releasedEntries.length} 念
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {releasedEntries.slice(0, 6).map((item) => {
                  const meta = TIME_ANCHOR_META[item.timeAnchor];
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl p-4 space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className="px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: meta.softBg, color: meta.color }}
                        >
                          {meta.label}
                        </span>
                        <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <div
                        className="text-sm font-serif-zh line-through opacity-75"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {item.releasedThought}
                      </div>
                      {item.note && (
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {item.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Psychological Time Analytics & Data Backup */}
      {subTab === 'analytics' && <PresenceAnalytics store={store} />}
    </div>
  );
};
