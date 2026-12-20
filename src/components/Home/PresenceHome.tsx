import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Heart,
  History,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  SunMedium,
  Timer,
  Wind,
} from 'lucide-react';
import type {
  BookItem,
  MethodItem,
  NavTab,
  QuoteItem,
  TimeAnchor,
} from '../../types';
import type { StoreApi } from '../../hooks/useLocalStore';
import { audioEngine } from '../../utils/audioEngine';
import { BreathingAuraCanvas } from './BreathingAuraCanvas';

export interface PresenceHomeProps {
  store: StoreApi;
  books: BookItem[];
  quotes: QuoteItem[];
  methods: MethodItem[];
  onNavigate: (tab: NavTab) => void;
  onOpenRescue: () => void;
  onStartMethod: (method: MethodItem) => void;
}

const getLocalDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const hashDateString = (str: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
};

interface GreetingInfo {
  headline: string;
  reminder: string;
  periodTag: string;
}

const getTimeGreeting = (hour: number): GreetingInfo => {
  if (hour >= 5 && hour < 12) {
    return {
      periodTag: '晨间 · 清醒',
      headline: '晨光初照，归于此刻',
      reminder: '在思绪奔涌之前，先温和地听见今日的第一口呼吸。',
    };
  }
  if (hour >= 12 && hour < 18) {
    return {
      periodTag: '午后 · 澄明',
      headline: '午后澄明，安住当下',
      reminder: '万事纷繁，一次只全心做好眼前这一件事，便是极深的安定。',
    };
  }
  if (hour >= 18 && hour < 22) {
    return {
      periodTag: '暮色 · 缓行',
      headline: '暮色渐沉，放下思虑',
      reminder: '将今日未尽的余波轻放在门外，让身心缓缓沉入此刻的宁静。',
    };
  }
  return {
    periodTag: '静夜 · 观照',
    headline: '静夜安宁，观照呼吸',
    reminder: '无需在夜色里预演明天，此刻只需感受胸口温热的起伏。',
  };
};

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

const ANCHOR_CARDS: {
  anchor: TimeAnchor;
  title: string;
  subtitle: string;
  noteDefault: string;
  response: string;
  icon: typeof History;
}[] = [
  {
    anchor: 'past',
    title: '过去 · 执念反刍',
    subtitle: '停留在懊悔、遗憾或已发生的对话里',
    noteDefault: '首页即时觉察：注意到心神漂移到了过去。',
    response:
      '看见念头飘回了过去，这一瞬的「看见」本身就已经回到了当下。过去的影子无法触碰此刻的呼吸。',
    icon: History,
  },
  {
    anchor: 'present',
    title: '当下 · 清明安住',
    subtitle: '感官敞开，平稳地与此时此地同在',
    noteDefault: '首页即时觉察：此刻身心清明，安住当下。',
    response:
      '这份清明无需刻意抓紧，只需像听微风一样，轻柔地停留在眼前的每一次呼吸与动作中。',
    icon: SunMedium,
  },
  {
    anchor: 'future',
    title: '未来 · 忧虑推演',
    subtitle: '在尚未到来的结果里反复预设与紧绷',
    noteDefault: '首页即时觉察：注意到思绪正在担忧与推演未来。',
    response:
      '觉察到心神正在预演未来——你不必在今天背负明天的重量。先回到双脚稳稳触地的这一秒。',
    icon: Compass,
  },
];

const METHOD_CATEGORY_LABEL: Record<MethodItem['category'], string> = {
  breath: '呼吸锚定',
  somatic: '身体感官',
  cognitive: '认知松绑',
  flow: '心流协议',
};

export const PresenceHome: React.FC<PresenceHomeProps> = ({
  store,
  books,
  quotes,
  methods,
  onNavigate,
  onOpenRescue,
  onStartMethod,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [lastAnchor, setLastAnchor] = useState<TimeAnchor | null>(null);
  const [quoteOffset, setQuoteOffset] = useState<number>(0);
  const [quoteExpanded, setQuoteExpanded] = useState<boolean>(false);

  // Live clock tick (1s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayKey = getLocalDateKey(now);
  const greeting = getTimeGreeting(now.getHours());

  const formattedTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const formattedSeconds = String(now.getSeconds()).padStart(2, '0');
  const formattedDate = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · ${
    WEEKDAYS_ZH[now.getDay()]
  }`;

  // Merge quotes & books safely without duplicates
  const allQuotes = useMemo(() => {
    const seen = new Set<string>();
    const list: QuoteItem[] = [];
    for (const q of [...quotes, ...store.state.customQuotes]) {
      if (!seen.has(q.id)) {
        seen.add(q.id);
        list.push(q);
      }
    }
    return list;
  }, [quotes, store.state.customQuotes]);

  const allBooks = useMemo(() => {
    const seen = new Set<string>();
    const list: BookItem[] = [];
    for (const b of [...books, ...store.state.customBooks]) {
      if (!seen.has(b.id)) {
        seen.add(b.id);
        list.push(b);
      }
    }
    return list;
  }, [books, store.state.customBooks]);

  // Daily deterministic quote + manual shuffle offset
  const baseQuoteIndex = useMemo(() => {
    if (allQuotes.length === 0) return 0;
    return hashDateString(`quote-${todayKey}`) % allQuotes.length;
  }, [allQuotes.length, todayKey]);

  const activeQuote = useMemo(() => {
    if (allQuotes.length === 0) return null;
    return allQuotes[(baseQuoteIndex + quoteOffset) % allQuotes.length];
  }, [allQuotes, baseQuoteIndex, quoteOffset]);

  const isQuoteFavorited = activeQuote
    ? store.state.favoriteQuoteIds.includes(activeQuote.id)
    : false;

  // Metrics calculations
  const metrics = useMemo(() => {
    const todayEntries = store.state.journalEntries.filter((entry) => {
      const d = new Date(entry.createdAt);
      return !Number.isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
    });

    const sourceEntries =
      todayEntries.length > 0 ? todayEntries : store.state.journalEntries;
    const presentCount = sourceEntries.filter((e) => e.timeAnchor === 'present').length;
    const presenceRatio =
      sourceEntries.length > 0
        ? Math.round((presentCount / sourceEntries.length) * 100)
        : 100;

    const todayFocusMinutes = store.state.focusSessions.reduce((acc, session) => {
      const d = new Date(session.startedAt);
      if (!Number.isNaN(d.getTime()) && getLocalDateKey(d) === todayKey) {
        return acc + session.durationMinutes;
      }
      return acc;
    }, 0);

    const totalFocusMinutes = store.state.focusSessions.reduce(
      (acc, s) => acc + s.durationMinutes,
      0
    );

    const totalCatches = store.state.focusSessions.reduce(
      (acc, s) =>
        acc +
        (s.wanderingCatches.past || 0) +
        (s.wanderingCatches.future || 0) +
        (s.wanderingCatches.distraction || 0),
      0
    );
    const totalReturns = totalCatches + store.state.rescueCount;

    const internalizedBooks = allBooks.filter(
      (b) => store.state.bookStatuses[b.id] === 'internalized'
    ).length;

    return {
      presenceRatio,
      todayCheckInCount: todayEntries.length,
      totalCheckInCount: store.state.journalEntries.length,
      todayFocusMinutes,
      totalFocusMinutes,
      totalReturns,
      internalizedBooks,
      totalBooks: allBooks.length,
    };
  }, [
    store.state.journalEntries,
    store.state.focusSessions,
    store.state.rescueCount,
    store.state.bookStatuses,
    allBooks,
    todayKey,
  ]);

  // Curated 3 bite-sized methods: 1 breath, 1 somatic, 1 cognitive
  const curatedMethods = useMemo(() => {
    const desiredCategories: MethodItem['category'][] = [
      'breath',
      'somatic',
      'cognitive',
    ];
    const picked: MethodItem[] = [];
    const pickedIds = new Set<string>();

    for (const cat of desiredCategories) {
      const candidates = methods
        .filter((m) => m.category === cat && !pickedIds.has(m.id))
        .sort((a, b) => a.durationMinutes - b.durationMinutes);
      if (candidates[0]) {
        picked.push(candidates[0]);
        pickedIds.add(candidates[0].id);
      }
    }

    for (const m of methods) {
      if (picked.length >= 3) break;
      if (!pickedIds.has(m.id)) {
        picked.push(m);
        pickedIds.add(m.id);
      }
    }

    return picked;
  }, [methods]);

  // Matching method for past / future check-in invitation
  const recommendedAnchorMethod = useMemo(() => {
    if (!lastAnchor || lastAnchor === 'present' || methods.length === 0) return null;
    const targetTrigger =
      lastAnchor === 'past' ? 'past_regret' : 'future_anxiety';
    return (
      methods.find((m) => m.bestFor.includes(targetTrigger)) ??
      curatedMethods[0] ??
      methods[0]
    );
  }, [lastAnchor, methods, curatedMethods]);

  // Featured Book Spotlight (prefers currently reading book, else daily deterministic)
  const spotlightBook = useMemo(() => {
    if (allBooks.length === 0) return null;
    const currentlyReading = allBooks.find(
      (b) => store.state.bookStatuses[b.id] === 'reading'
    );
    if (currentlyReading) return currentlyReading;
    return allBooks[hashDateString(`book-${todayKey}`) % allBooks.length];
  }, [allBooks, store.state.bookStatuses, todayKey]);

  const handleAnchorSelect = (anchor: TimeAnchor) => {
    const meta = ANCHOR_CARDS.find((c) => c.anchor === anchor);
    if (!meta) return;

    store.addJournalEntry({
      timeAnchor: anchor,
      presenceScore: anchor === 'present' ? 8 : 4,
      trigger:
        anchor === 'past'
          ? 'past_regret'
          : anchor === 'future'
          ? 'future_anxiety'
          : undefined,
      note: meta.noteDefault,
    });

    setLastAnchor(anchor);
    audioEngine.playGentleChime();
  };

  const handleShuffleQuote = () => {
    if (allQuotes.length <= 1) return;
    setQuoteExpanded(false);
    setQuoteOffset((prev) => {
      const step = 1 + Math.floor(Math.random() * Math.max(1, allQuotes.length - 1));
      return (prev + step) % allQuotes.length;
    });
    audioEngine.playGentleChime();
  };

  const handleToggleFavorite = () => {
    if (!activeQuote) return;
    store.toggleFavoriteQuote(activeQuote.id);
    audioEngine.playGentleChime();
  };

  const activeAnchorMeta = lastAnchor
    ? ANCHOR_CARDS.find((c) => c.anchor === lastAnchor) ?? null
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7 animate-zen-fade-up">
      {/* 1. Hero Sanctuary Card */}
      <section className="relative overflow-hidden rounded-3xl zen-surface border border-[var(--border-subtle)] min-h-[280px] sm:min-h-[310px] flex flex-col justify-between p-6 sm:p-9 lg:p-10">
        {/* Organic Zen Breathing Aura Canvas */}
        <div className="absolute inset-0 z-0">
          <BreathingAuraCanvas theme={store.state.theme} />
        </div>

        {/* Soft readability veil on left side */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(95deg, var(--bg-surface) 0%, transparent 72%)',
            opacity: 0.65,
          }}
        />

        {/* Top Bar: Time Period & Live Clock */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-surface-elevated)]/80 backdrop-blur-sm border border-[var(--border-subtle)] text-xs text-[var(--accent-primary)] font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] animate-zen-breathe" />
            <span>{greeting.periodTag}</span>
            <span className="opacity-35">·</span>
            <span className="text-[var(--text-muted)] font-normal">
              跟随光晕 · 4秒吸 / 4秒呼
            </span>
          </div>

          <div className="text-right">
            <div className="font-mono-num text-2xl sm:text-3xl font-medium tracking-tight text-[var(--text-primary)] leading-none">
              {formattedTime}
              <span className="text-sm text-[var(--text-muted)] ml-1">
                :{formattedSeconds}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{formattedDate}</p>
          </div>
        </div>

        {/* Center Editorial Headline & Actions */}
        <div className="relative z-10 mt-8 sm:mt-10 max-w-2xl space-y-5">
          <div className="space-y-2.5">
            <h1 className="font-serif-zh text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--text-primary)] leading-tight">
              {greeting.headline}
            </h1>
            <p className="font-serif-zh text-base sm:text-[17px] text-[var(--text-secondary)] leading-relaxed">
              {greeting.reminder}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--accent-primary)] text-white hover:opacity-90 transition-all shadow-[var(--shadow-soft)] cursor-pointer"
            >
              <Timer className="w-4 h-4" />
              <span>进入专注道场</span>
              <ArrowRight className="w-4 h-4 opacity-80" />
            </button>

            <button
              type="button"
              onClick={onOpenRescue}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--bg-surface-elevated)]/90 backdrop-blur-sm text-[var(--accent-secondary)] border border-[var(--accent-secondary)]/30 hover:border-[var(--accent-secondary)]/60 hover:bg-[var(--bg-surface-elevated)] transition-all cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>神游急救 · 60秒归位</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Instant Psychological Time Anchor Widget */}
      <section className="zen-surface rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-zh text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
              此刻，你的心理时间在哪里？
            </h2>
            <p className="text-xs sm:text-[13px] text-[var(--text-muted)] mt-0.5">
              轻点诚实标记这一秒的意识落点，觉察本身即是归位的开始
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] self-start sm:self-auto">
            <span>当下驻留率</span>
            <strong className="font-mono-num text-sm text-[var(--accent-primary)]">
              {metrics.presenceRatio}%
            </strong>
            <span className="text-[var(--text-muted)]">
              ({metrics.todayCheckInCount > 0 ? `今日 ${metrics.todayCheckInCount} 次` : '近期均值'})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {ANCHOR_CARDS.map((item) => {
            const Icon = item.icon;
            const isSelected = lastAnchor === item.anchor;
            const isPresent = item.anchor === 'present';

            return (
              <button
                key={item.anchor}
                type="button"
                onClick={() => handleAnchorSelect(item.anchor)}
                className={`group text-left p-4 sm:p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? isPresent
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)]/45 shadow-[var(--shadow-soft)]'
                      : 'bg-[var(--accent-secondary)]/10 border-[var(--accent-secondary)]/45 shadow-[var(--shadow-soft)]'
                    : 'bg-[var(--bg-surface-elevated)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      isPresent
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] group-hover:text-[var(--accent-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
                    {isSelected ? '已记录此刻' : '轻点标记'}
                  </span>
                </div>

                <div>
                  <p className="font-serif-zh text-[15px] font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Compassionate Tailored Response */}
        {activeAnchorMeta && (
          <div className="rounded-xl p-4 sm:p-5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-zen-fade-up">
            <div className="flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-1" />
              <p className="font-serif-zh text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)]">
                {activeAnchorMeta.response}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {lastAnchor === 'present' ? (
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-primary)] text-white hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span>顺势进入专注</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <>
                  {recommendedAnchorMethod && (
                    <button
                      type="button"
                      onClick={() => onStartMethod(recommendedAnchorMethod)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-primary)] text-white hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>练习「{recommendedAnchorMethod.name}」</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenRescue}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] text-[var(--accent-secondary)] border border-[var(--border-strong)] hover:border-[var(--accent-secondary)] transition-colors cursor-pointer"
                  >
                    <span>60秒归位</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. Today's Sanctuary Metrics Strip (4 calm editorial cards) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('journal')}
          className="text-left zen-surface rounded-2xl p-4 sm:p-5 hover:border-[var(--border-strong)] transition-all cursor-pointer"
        >
          <p className="text-xs text-[var(--text-muted)]">当下驻留率</p>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-medium text-[var(--accent-primary)]">
            {metrics.presenceRatio}
            <span className="text-base ml-0.5">%</span>
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
            {metrics.todayCheckInCount > 0
              ? `今日已觉察 ${metrics.todayCheckInCount} 次`
              : `累计 ${metrics.totalCheckInCount} 条觉察记录`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="text-left zen-surface rounded-2xl p-4 sm:p-5 hover:border-[var(--border-strong)] transition-all cursor-pointer"
        >
          <p className="text-xs text-[var(--text-muted)]">今日专注时长</p>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-medium text-[var(--text-primary)]">
            {metrics.todayFocusMinutes}
            <span className="text-xs font-sans-zh text-[var(--text-muted)] ml-1">
              分钟
            </span>
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
            累计深度专注 {metrics.totalFocusMinutes} 分钟
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('journal')}
          className="text-left zen-surface rounded-2xl p-4 sm:p-5 hover:border-[var(--border-strong)] transition-all cursor-pointer"
        >
          <p className="text-xs text-[var(--text-muted)]">觉察回神次数</p>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-medium text-[var(--accent-secondary)]">
            {metrics.totalReturns}
            <span className="text-xs font-sans-zh text-[var(--text-muted)] ml-1">
              次
            </span>
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
            每次发现走神，都是一次清醒
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('library')}
          className="text-left zen-surface rounded-2xl p-4 sm:p-5 hover:border-[var(--border-strong)] transition-all cursor-pointer"
        >
          <p className="text-xs text-[var(--text-muted)]">已内化典籍</p>
          <p className="mt-2 font-mono-num text-2xl sm:text-3xl font-medium text-[var(--text-primary)]">
            {metrics.internalizedBooks}
            <span className="text-sm text-[var(--text-muted)] ml-1">
              / {metrics.totalBooks}
            </span>
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
            精读经典，将智慧化入日常
          </p>
        </button>
      </section>

      {/* 4. Daily Epiphany Editorial Card */}
      {activeQuote && (
        <section className="zen-surface rounded-2xl p-6 sm:p-8 space-y-5 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-[var(--accent-primary)] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Daily Epiphany · 今日启示</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShuffleQuote}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>换一张启示</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-label={isQuoteFavorited ? '取消珍藏' : '珍藏此句'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-all cursor-pointer ${
                  isQuoteFavorited
                    ? 'bg-[var(--accent-secondary)]/12 text-[var(--accent-secondary)] border-[var(--accent-secondary)]/35'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isQuoteFavorited ? 'fill-current' : ''}`}
                />
                <span>{isQuoteFavorited ? '已珍藏' : '珍藏'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 py-1">
            <blockquote className="font-serif-zh text-xl sm:text-2xl leading-[1.7] text-[var(--text-primary)] pl-4 sm:pl-5 border-l-2 border-[var(--accent-primary)]/60">
              「{activeQuote.text}」
            </blockquote>

            {activeQuote.originalText && (
              <p className="pl-4 sm:pl-5 text-xs sm:text-sm italic text-[var(--text-muted)] leading-relaxed">
                {activeQuote.originalText}
              </p>
            )}

            <p className="pl-4 sm:pl-5 text-xs sm:text-sm text-[var(--text-secondary)] pt-1">
              —— {activeQuote.author}
              <span className="mx-2 opacity-40">·</span>
              <span>《{activeQuote.source.replace(/^《|》$/g, '')}》</span>
            </p>
          </div>

          {/* Expandable Commentary & Reflection Prompt */}
          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setQuoteExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {quoteExpanded ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  <span>收起深层义理与自省</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  <span>展开深层义理与自省提问</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('quotes')}
              className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <span>探索全部语录</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {quoteExpanded && (
            <div className="rounded-xl p-4 sm:p-5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-3 animate-zen-fade-up">
              <div>
                <p className="text-[11px] font-medium tracking-wide text-[var(--text-muted)] mb-1">
                  心智义理拆解
                </p>
                <p className="text-sm leading-[1.8] text-[var(--text-secondary)]">
                  {activeQuote.commentary}
                </p>
              </div>
              <div className="pt-2.5 border-t border-[var(--border-subtle)]">
                <p className="text-[11px] font-medium tracking-wide text-[var(--accent-primary)] mb-1">
                  此刻自省
                </p>
                <p className="font-serif-zh text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)]">
                  {activeQuote.reflectionPrompt}
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 5. Curated Quick-Practice Row + Book Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 3 Bite-Sized Practices */}
        <div className="lg:col-span-8 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-zh text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Wind className="w-4 h-4 text-[var(--accent-primary)]" />
                即刻微修行
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                呼吸、身体与认知各选一法，3 分钟内收摄心神
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('methods')}
              className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <span>全部方法</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {curatedMethods.map((method) => (
              <div
                key={method.id}
                className="zen-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] font-medium">
                      {METHOD_CATEGORY_LABEL[method.category]}
                    </span>
                    <span className="font-mono-num text-[var(--text-muted)] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {method.durationMinutes}m
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif-zh text-[15px] font-semibold text-[var(--text-primary)] leading-snug">
                      {method.name}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {method.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartMethod(method)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:bg-[var(--accent-primary)] hover:text-white hover:border-[var(--accent-primary)] transition-all cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>开始引导</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Book Spotlight Card ("推荐精读") */}
        {spotlightBook && (
          <div className="lg:col-span-4 flex flex-col space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif-zh text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--accent-secondary)]" />
                  推荐精读
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  今日案头一卷
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <span>典籍宝库</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              onClick={() => onNavigate('library')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate('library');
                }
              }}
              className="group flex-1 zen-surface rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer hover:border-[var(--border-strong)] hover:-translate-y-0.5"
            >
              <div
                className="relative px-5 pt-5 pb-4 border-b border-[var(--border-subtle)]"
                style={{
                  background: `linear-gradient(145deg, ${spotlightBook.coverAccent}18 0%, var(--bg-surface-elevated) 68%)`,
                }}
              >
                <div
                  className="absolute inset-y-0 left-0 w-1.5"
                  style={{ backgroundColor: spotlightBook.coverAccent }}
                />
                <div className="pl-2">
                  <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                    {spotlightBook.eraOrYear} · {spotlightBook.difficulty}
                  </span>
                  <h3 className="mt-1 font-serif-zh text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    《{spotlightBook.title}》
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {spotlightBook.author}
                  </p>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <p className="text-xs sm:text-[13px] leading-[1.75] text-[var(--text-secondary)] line-clamp-3">
                  {spotlightBook.timeIllusionAnalysis || spotlightBook.tagline}
                </p>

                <div className="flex items-center justify-between text-xs font-medium text-[var(--accent-primary)]">
                  <span>前往书架展卷阅读</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
