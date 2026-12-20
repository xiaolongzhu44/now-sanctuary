import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Heart,
  Copy,
  Check,
  Image as ImageIcon,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  LayoutGrid,
  Layers,
  Sparkles,
  ArrowRight,
  Eye,
  EyeOff,
  X,
  BookOpen,
  Compass,
} from 'lucide-react';
import type { MentalTrigger, QuoteItem } from '../../types';
import type { StoreApi } from '../../hooks/useLocalStore';
import { audioEngine } from '../../utils/audioEngine';
import { QuotePosterModal } from './QuotePosterModal';

interface QuotesHallProps {
  store: StoreApi;
  quotes: QuoteItem[];
  onStartMethodByTrigger?: (trigger: MentalTrigger) => void;
}

type ViewMode = 'grid' | 'deck';
type QuoteCategoryFilter = 'all' | 'favorites' | QuoteItem['category'];

const MENTAL_TRIGGERS: {
  id: MentalTrigger;
  label: string;
  prescription: string;
}[] = [
  {
    id: 'past_regret',
    label: '懊悔/反刍过去',
    prescription: '记忆只是此刻脑海里的回声。你无法在过去里改写任何一秒，只能在当下松开紧握的手。',
  },
  {
    id: 'future_anxiety',
    label: '担忧/焦虑未来',
    prescription: '焦虑是把未发生的想象当成了正在发生的危机。回到眼前这一次呼吸，此刻的你其实是安全的。',
  },
  {
    id: 'mind_wandering',
    label: '思绪飘散/神游',
    prescription: '觉察到自己走神的那一瞬间，你其实已经回来了。无需责备，温和地把注意力牵回当下。',
  },
  {
    id: 'overwhelm',
    label: '信息过载/心烦意乱',
    prescription: '大脑一次只能承载一件事。先关闭多余的频道，让感官替超负荷的思绪降噪。',
  },
  {
    id: 'seeking_flow',
    label: '准备进入深度专注',
    prescription: '收束边界，只面向眼前这一件微小的事。当行动与觉知合二为一，心流便会自然涌现。',
  },
  {
    id: 'somatic_disconnect',
    label: '脱离身体/紧绷疲惫',
    prescription: '松开微蹙的眉心与耸起的双肩，感受脚底与地面的接触——身体永远比头脑更早住在当下。',
  },
  {
    id: 'acceptance',
    label: '抗拒现实/难以放下',
    prescription: '痛苦往往来自“现状”与“头脑执念”的摩擦。允许此刻如其所是，真正的改变才由此开始。',
  },
];

const CATEGORY_TABS: { id: QuoteCategoryFilter; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'release_past', label: '放下过去' },
  { id: 'dissolve_future', label: '消解未来' },
  { id: 'stop_wandering', label: '止息神游' },
  { id: 'deep_flow', label: '深度心流' },
  { id: 'sensory_anchor', label: '感官锚定' },
  { id: 'witness', label: '观察者意识' },
  { id: 'acceptance', label: '接纳臣服' },
  { id: 'favorites', label: '我的收藏' },
];

const CATEGORY_LABELS: Record<QuoteItem['category'], string> = {
  release_past: '放下过去',
  dissolve_future: '消解未来',
  stop_wandering: '止息神游',
  deep_flow: '深度心流',
  sensory_anchor: '感官锚定',
  witness: '观察者意识',
  acceptance: '接纳臣服',
};

export const QuotesHall: React.FC<QuotesHallProps> = ({
  store,
  quotes,
  onStartMethodByTrigger,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [activeTrigger, setActiveTrigger] = useState<MentalTrigger | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<QuoteCategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Zen Card Deck state
  const [deckIndex, setDeckIndex] = useState(0);
  const [deckRevealed, setDeckRevealed] = useState(false);

  // Modals
  const [posterQuote, setPosterQuote] = useState<QuoteItem | null>(null);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);

  // Custom Quote Form State
  const [formText, setFormText] = useState('');
  const [formOriginalText, setFormOriginalText] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formCategory, setFormCategory] = useState<QuoteItem['category']>('witness');
  const [formCommentary, setFormCommentary] = useState('');
  const [formReflection, setFormReflection] = useState('');
  const [formTriggers, setFormTriggers] = useState<MentalTrigger[]>(['mind_wandering']);
  const [formError, setFormError] = useState('');

  // Merge custom quotes + builtin quotes cleanly without duplication
  const allQuotes = useMemo(() => {
    const map = new Map<string, QuoteItem>();
    for (const q of store.state.customQuotes) {
      map.set(q.id, { ...q, isCustom: true });
    }
    for (const q of quotes) {
      if (!map.has(q.id)) {
        map.set(q.id, q);
      }
    }
    return Array.from(map.values());
  }, [quotes, store.state.customQuotes]);

  const favoriteSet = useMemo(
    () => new Set(store.state.favoriteQuoteIds),
    [store.state.favoriteQuoteIds]
  );

  const filteredQuotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allQuotes.filter((item) => {
      if (activeTrigger && !item.triggers.includes(activeTrigger)) {
        return false;
      }
      if (selectedCategory === 'favorites') {
        if (!favoriteSet.has(item.id)) return false;
      } else if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const haystack = [
          item.text,
          item.originalText ?? '',
          item.author,
          item.source,
          item.commentary,
          item.reflectionPrompt,
          ...item.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allQuotes, activeTrigger, selectedCategory, favoriteSet, searchQuery]);

  // Keep deck index in bounds when filters change
  useEffect(() => {
    if (filteredQuotes.length === 0) {
      setDeckIndex(0);
    } else if (deckIndex >= filteredQuotes.length) {
      setDeckIndex(0);
    }
    setDeckRevealed(false);
  }, [filteredQuotes.length, activeTrigger, selectedCategory, searchQuery]);

  const currentDeckQuote = filteredQuotes[deckIndex] ?? null;

  const handleDeckPrev = useCallback(() => {
    if (filteredQuotes.length <= 1) return;
    setDeckIndex((prev) => (prev - 1 + filteredQuotes.length) % filteredQuotes.length);
    setDeckRevealed(false);
  }, [filteredQuotes.length]);

  const handleDeckNext = useCallback(() => {
    if (filteredQuotes.length <= 1) return;
    setDeckIndex((prev) => (prev + 1) % filteredQuotes.length);
    setDeckRevealed(false);
  }, [filteredQuotes.length]);

  const handleDeckRandom = useCallback(() => {
    if (filteredQuotes.length <= 1) return;
    let next = Math.floor(Math.random() * filteredQuotes.length);
    if (next === deckIndex) {
      next = (deckIndex + 1) % filteredQuotes.length;
    }
    setDeckIndex(next);
    setDeckRevealed(false);
    audioEngine.playGentleChime();
  }, [filteredQuotes.length, deckIndex]);

  // Keyboard navigation in Zen Card Deck mode
  useEffect(() => {
    if (viewMode !== 'deck' || posterQuote || isCreatorOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleDeckPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleDeckNext();
      } else if (e.key === ' ') {
        e.preventDefault();
        setDeckRevealed((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, posterQuote, isCreatorOpen, handleDeckPrev, handleDeckNext]);

  // Escape closes creator modal
  useEffect(() => {
    if (!isCreatorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCreatorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCreatorOpen]);

  const handleCopy = async (item: QuoteItem) => {
    const lines = [
      `「${item.text}」`,
      item.originalText ? item.originalText : '',
      `—— ${item.author}${item.source ? ` · ${item.source}` : ''}`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const toggleExpandCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleFormTrigger = (trigger: MentalTrigger) => {
    setFormTriggers((prev) =>
      prev.includes(trigger)
        ? prev.length > 1
          ? prev.filter((t) => t !== trigger)
          : prev
        : [...prev, trigger]
    );
  };

  const handleCreateCustomQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedText = formText.trim();
    if (!cleanedText) {
      setFormError('请写下这句带给你启示的话语');
      return;
    }

    store.addCustomQuote({
      text: cleanedText,
      originalText: formOriginalText.trim() || undefined,
      author: formAuthor.trim() || '我的觉察',
      source: formSource.trim() || '日常随记',
      category: formCategory,
      commentary:
        formCommentary.trim() || '这是你在某个清醒瞬间留存下的心灯，提醒自己回到此刻。',
      reflectionPrompt:
        formReflection.trim() || '此刻读到这句话，我的身体与心境发生了什么细微变化？',
      triggers: formTriggers.length > 0 ? formTriggers : ['mind_wandering'],
      tags: ['个人启示', CATEGORY_LABELS[formCategory]],
    });

    // Reset form & close
    setFormText('');
    setFormOriginalText('');
    setFormAuthor('');
    setFormSource('');
    setFormCategory('witness');
    setFormCommentary('');
    setFormReflection('');
    setFormTriggers(['mind_wandering']);
    setFormError('');
    setIsCreatorOpen(false);
    audioEngine.playGentleChime();
  };

  const resetAllFilters = () => {
    setActiveTrigger(null);
    setSelectedCategory('all');
    setSearchQuery('');
  };

  const activeTriggerMeta = activeTrigger
    ? MENTAL_TRIGGERS.find((t) => t.id === activeTrigger) ?? null
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      {/* Editorial Top Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase"
            style={{ color: 'var(--accent-primary)' }}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>启示语录馆 · QUOTES HALL</span>
          </div>
          <h1
            className="font-serif-zh text-2xl font-semibold tracking-wide sm:text-3xl"
            style={{ color: 'var(--text-primary)' }}
          >
            在千年的清醒词句中，照见此刻
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            共收录{' '}
            <span className="font-mono-num font-medium" style={{ color: 'var(--text-primary)' }}>
              {allQuotes.length}
            </span>{' '}
            则当下启示 · 已收藏{' '}
            <span
              className="font-mono-num font-medium"
              style={{ color: 'var(--accent-primary)' }}
            >
              {store.state.favoriteQuoteIds.length}
            </span>{' '}
            则
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Switcher */}
          <div
            className="inline-flex rounded-full p-1"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all"
              style={{
                backgroundColor:
                  viewMode === 'grid' ? 'var(--accent-primary)' : 'transparent',
                color: viewMode === 'grid' ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)',
              }}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>典藏网格</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('deck')}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all"
              style={{
                backgroundColor:
                  viewMode === 'deck' ? 'var(--accent-primary)' : 'transparent',
                color: viewMode === 'deck' ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)',
              }}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>禅卡静观</span>
            </button>
          </div>

          {/* Add Custom Quote Button */}
          <button
            type="button"
            onClick={() => setIsCreatorOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all hover:opacity-95 active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent-secondary)',
              color: 'var(--bg-surface-elevated)',
              boxShadow: 'var(--shadow-soft)',
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>录入我的启示</span>
          </button>
        </div>
      </header>

      {/* Interactive Mental-State Antidote Bar ("我此刻正处于...") */}
      <section
        className="rounded-3xl p-5 sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
            <span
              className="font-serif-zh text-sm font-semibold sm:text-base"
              style={{ color: 'var(--text-primary)' }}
            >
              我此刻正处于...
            </span>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              点选心境，即时开具对症启示处方
            </span>
          </div>
          {activeTrigger && (
            <button
              type="button"
              onClick={() => setActiveTrigger(null)}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <X className="h-3 w-3" />
              <span>取消心境筛选</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {MENTAL_TRIGGERS.map((trigger) => {
            const active = activeTrigger === trigger.id;
            return (
              <button
                key={trigger.id}
                type="button"
                onClick={() =>
                  setActiveTrigger((prev) => (prev === trigger.id ? null : trigger.id))
                }
                className="rounded-full px-3.5 py-2 text-xs font-medium transition-all sm:text-sm"
                style={{
                  backgroundColor: active
                    ? 'var(--accent-primary)'
                    : 'var(--bg-surface-elevated)',
                  color: active ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)',
                  border: active
                    ? '1px solid var(--accent-primary)'
                    : '1px solid var(--border-subtle)',
                  boxShadow: active ? 'var(--shadow-soft)' : 'none',
                }}
              >
                {trigger.label}
              </button>
            );
          })}
        </div>

        {/* Calm Contextual Antidote Banner */}
        {activeTriggerMeta && (
          <div
            className="animate-zen-fade-up mt-4 flex flex-col gap-3.5 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            style={{
              backgroundColor: 'var(--accent-soft)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="max-w-2xl">
              <div
                className="mb-1 text-xs font-medium"
                style={{ color: 'var(--accent-primary)' }}
              >
                心境处方 · {activeTriggerMeta.label}（已为你匹配 {filteredQuotes.length} 则启示）
              </div>
              <p
                className="font-serif-zh text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--text-primary)' }}
              >
                {activeTriggerMeta.prescription}
              </p>
            </div>

            {onStartMethodByTrigger && (
              <button
                type="button"
                onClick={() => onStartMethodByTrigger(activeTriggerMeta.id)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all hover:opacity-95"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--bg-surface-elevated)',
                  boxShadow: 'var(--shadow-soft)',
                }}
              >
                <span>针对此状态开始一段引导修行</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Search & Category Filter Bar */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_TABS.map((tab) => {
              const active = selectedCategory === tab.id;
              const isFavTab = tab.id === 'favorites';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all sm:text-sm"
                  style={{
                    backgroundColor: active
                      ? isFavTab
                        ? 'var(--accent-secondary)'
                        : 'var(--accent-primary)'
                      : 'var(--bg-surface)',
                    color: active ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)',
                    border: active
                      ? '1px solid transparent'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  {isFavTab && (
                    <Heart
                      className="h-3.5 w-3.5"
                      fill={active ? 'currentColor' : 'none'}
                    />
                  )}
                  <span>{tab.label}</span>
                  {isFavTab && (
                    <span className="font-mono-num text-[11px] opacity-80">
                      {store.state.favoriteQuoteIds.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索金句、作者或出处..."
              className="w-full rounded-full py-2 pr-8 pl-10 text-sm outline-none transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5"
                style={{ color: 'var(--text-muted)' }}
                aria-label="清空搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Empty State */}
      {filteredQuotes.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-strong)',
          }}
        >
          <p
            className="font-serif-zh text-lg font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            {selectedCategory === 'favorites'
              ? '还没有收藏符合此条件的启示'
              : '未找到匹配的启示语录'}
          </p>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
            试试切换分类、清除心境筛选，或亲自录入一句触动你的话
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetAllFilters}
              className="rounded-full px-5 py-2 text-sm font-medium"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--bg-surface-elevated)',
              }}
            >
              显示全部语录
            </button>
            <button
              type="button"
              onClick={() => setIsCreatorOpen(true)}
              className="rounded-full px-5 py-2 text-sm font-medium"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              + 录入我的启示
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* ==================== GALLERY GRID MODE ==================== */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredQuotes.map((quote) => {
            const isFav = favoriteSet.has(quote.id);
            const isExpanded = Boolean(expandedCards[quote.id]);
            const isCopied = copiedId === quote.id;

            return (
              <article
                key={quote.id}
                className="flex flex-col justify-between rounded-3xl p-6 transition-all"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-soft)',
                }}
              >
                <div>
                  {/* Card Top Meta */}
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        {CATEGORY_LABELS[quote.category]}
                      </span>
                      {quote.isCustom && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--accent-secondary)',
                          }}
                        >
                          我的启示
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {quote.isCustom && (
                        <button
                          type="button"
                          onClick={() => store.deleteCustomQuote(quote.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
                          style={{ color: 'var(--text-muted)' }}
                          title="删除这条个人启示"
                          aria-label="删除这条个人启示"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => store.toggleFavoriteQuote(quote.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full transition-colors"
                        style={{
                          backgroundColor: isFav ? 'var(--accent-soft)' : 'transparent',
                          color: isFav ? 'var(--accent-secondary)' : 'var(--text-muted)',
                        }}
                        title={isFav ? '取消收藏' : '收藏此句'}
                        aria-label={isFav ? '取消收藏' : '收藏此句'}
                      >
                        <Heart
                          className="h-4 w-4"
                          fill={isFav ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Quote Text */}
                  <blockquote
                    className="font-serif-zh text-lg leading-[1.85] font-medium sm:text-xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    “{quote.text}”
                  </blockquote>

                  {/* Original Text */}
                  {quote.originalText && (
                    <p
                      className="mt-3 font-serif text-xs leading-relaxed italic sm:text-sm"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {quote.originalText}
                    </p>
                  )}

                  {/* Author & Source */}
                  <div
                    className="mt-4 flex items-center gap-2 text-xs sm:text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span
                      className="inline-block h-px w-5"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    />
                    <span className="font-serif-zh font-medium">{quote.author}</span>
                    {quote.source && (
                      <>
                        <span style={{ color: 'var(--text-muted)' }}>·</span>
                        <span style={{ color: 'var(--text-muted)' }}>{quote.source}</span>
                      </>
                    )}
                  </div>

                  {/* Expandable Commentary & Reflection Prompt */}
                  {isExpanded && (
                    <div
                      className="animate-zen-fade-up mt-4 space-y-3 rounded-2xl p-4"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div
                          className="mb-1 text-[11px] font-medium tracking-wider uppercase"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          觉察笺注
                        </div>
                        <p
                          className="text-xs leading-relaxed sm:text-sm"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {quote.commentary}
                        </p>
                      </div>

                      <div
                        className="pt-2.5"
                        style={{ borderTop: '1px solid var(--border-subtle)' }}
                      >
                        <div
                          className="mb-1 text-[11px] font-medium tracking-wider uppercase"
                          style={{ color: 'var(--accent-secondary)' }}
                        >
                          此刻自问
                        </div>
                        <p
                          className="font-serif-zh text-xs leading-relaxed sm:text-sm"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {quote.reflectionPrompt}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Bottom Actions */}
                <div
                  className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-4"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpandCard(quote.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{isExpanded ? '收起笺注与自问' : '展开笺注与自问'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(quote)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent-primary)' }} />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>复制</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPosterQuote(quote)}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>生成金句海报</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* ==================== ZEN CARD DECK MODE ==================== */
        currentDeckQuote && (
          <section className="mx-auto max-w-3xl py-2">
            <div
              className="relative overflow-hidden rounded-[2rem] p-8 sm:p-12"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-elevated)',
              }}
            >
              {/* Top Zen Deck Metadata */}
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {CATEGORY_LABELS[currentDeckQuote.category]}
                  </span>
                  <span
                    className="font-mono-num text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {String(deckIndex + 1).padStart(2, '0')} /{' '}
                    {String(filteredQuotes.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => store.toggleFavoriteQuote(currentDeckQuote.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                    style={{
                      backgroundColor: favoriteSet.has(currentDeckQuote.id)
                        ? 'var(--accent-soft)'
                        : 'var(--bg-subtle)',
                      color: favoriteSet.has(currentDeckQuote.id)
                        ? 'var(--accent-secondary)'
                        : 'var(--text-muted)',
                    }}
                    title="收藏禅卡"
                    aria-label="收藏禅卡"
                  >
                    <Heart
                      className="h-4 w-4"
                      fill={favoriteSet.has(currentDeckQuote.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosterQuote(currentDeckQuote)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>生成金句海报</span>
                  </button>
                </div>
              </div>

              {/* Contemplative Quote Centerpiece */}
              <div className="my-4 min-h-[190px] flex flex-col justify-center text-center">
                <blockquote
                  className="font-serif-zh text-2xl leading-[1.85] font-semibold tracking-wide sm:text-3xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  “{currentDeckQuote.text}”
                </blockquote>

                {currentDeckQuote.originalText && (
                  <p
                    className="mx-auto mt-5 max-w-xl font-serif text-sm leading-relaxed italic sm:text-base"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {currentDeckQuote.originalText}
                  </p>
                )}

                <div
                  className="mt-7 flex items-center justify-center gap-2.5 text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <span
                    className="inline-block h-px w-6"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                  <span className="font-serif-zh font-medium">
                    {currentDeckQuote.author}
                  </span>
                  {currentDeckQuote.source && (
                    <>
                      <span style={{ color: 'var(--text-muted)' }}>·</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        {currentDeckQuote.source}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Flip / Reveal Commentary & Reflection */}
              <div className="mt-8 flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setDeckRevealed((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-medium transition-all"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {deckRevealed ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>收起笺注，静观原句</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>翻转静观 · 展开觉察笺注与此刻自问</span>
                    </>
                  )}
                </button>

                {deckRevealed && (
                  <div
                    className="animate-zen-fade-up mt-6 w-full space-y-4 rounded-2xl p-6 text-left"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div
                        className="mb-1.5 text-xs font-medium tracking-wider uppercase"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        觉察笺注
                      </div>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {currentDeckQuote.commentary}
                      </p>
                    </div>
                    <div
                      className="pt-4"
                      style={{ borderTop: '1px solid var(--border-subtle)' }}
                    >
                      <div
                        className="mb-1.5 text-xs font-medium tracking-wider uppercase"
                        style={{ color: 'var(--accent-secondary)' }}
                      >
                        此刻自问
                      </div>
                      <p
                        className="font-serif-zh text-base leading-relaxed"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {currentDeckQuote.reflectionPrompt}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Deck Navigation Controls */}
              <div
                className="mt-9 flex flex-wrap items-center justify-between gap-3 pt-6"
                style={{ borderTop: '1px solid var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={handleDeckPrev}
                  disabled={filteredQuotes.length <= 1}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm transition-colors disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>上一张</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDeckRandom}
                    disabled={filteredQuotes.length <= 1}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium transition-all hover:opacity-95 disabled:opacity-40"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--bg-surface-elevated)',
                    }}
                  >
                    <Shuffle className="h-4 w-4" />
                    <span>随缘抽一张</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(currentDeckQuote)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {copiedId === currentDeckQuote.id ? (
                      <>
                        <Check className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                        <span>已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>复制</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleDeckNext}
                  disabled={filteredQuotes.length <= 1}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm transition-colors disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>下一张</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="mt-3 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              键盘提示：使用 ← / → 切换禅卡，空格键展开或收起觉察笺注
            </p>
          </section>
        )
      )}

      {/* Quote Poster Canvas Modal */}
      {posterQuote && (
        <QuotePosterModal quote={posterQuote} onClose={() => setPosterQuote(null)} />
      )}

      {/* Custom Quote Creator Modal ("+ 录入我的启示") */}
      {isCreatorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          style={{
            backgroundColor: 'rgba(15, 18, 16, 0.62)',
            backdropFilter: 'blur(8px)',
          }}
          onClick={() => setIsCreatorOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="录入我的启示"
        >
          <div
            className="flex w-full max-w-xl flex-col overflow-hidden rounded-3xl"
            style={{
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-elevated)',
              maxHeight: '90vh',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between px-6 py-4"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <div>
                <h2
                  className="font-serif-zh text-lg font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  录入我的启示
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  珍藏书摘、刹那顿悟或专属于你的当下箴言
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatorOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-muted)',
                }}
                aria-label="关闭弹窗"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateCustomQuote}
              className="space-y-4 overflow-y-auto p-6"
            >
              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  启示金句 *
                </label>
                <textarea
                  rows={3}
                  value={formText}
                  onChange={(e) => {
                    setFormText(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="写下让你瞬间清醒、安静或归位的一句话..."
                  className="font-serif-zh w-full rounded-xl p-3 text-sm leading-relaxed outline-none"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                {formError && (
                  <p className="mt-1 text-xs" style={{ color: 'var(--accent-secondary)' }}>
                    {formError}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  原文 / 外文摘录（选填）
                </label>
                <input
                  type="text"
                  value={formOriginalText}
                  onChange={(e) => setFormOriginalText(e.target.value)}
                  placeholder="如英文原句或古文原文"
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    作者
                  </label>
                  <input
                    type="text"
                    value={formAuthor}
                    onChange={(e) => setFormAuthor(e.target.value)}
                    placeholder="默认为「我的觉察」"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    出处 / 书名
                  </label>
                  <input
                    type="text"
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    placeholder="默认为「日常随记」"
                    className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  语录分类
                </label>
                <select
                  value={formCategory}
                  onChange={(e) =>
                    setFormCategory(e.target.value as QuoteItem['category'])
                  }
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {(Object.keys(CATEGORY_LABELS) as QuoteItem['category'][]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  适用的心境处方（可多选）
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MENTAL_TRIGGERS.map((t) => {
                    const selected = formTriggers.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleFormTrigger(t.id)}
                        className="rounded-full px-3 py-1 text-xs transition-colors"
                        style={{
                          backgroundColor: selected
                            ? 'var(--accent-primary)'
                            : 'var(--bg-surface)',
                          color: selected ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)',
                          border: selected
                            ? '1px solid var(--accent-primary)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  觉察笺注（选填）
                </label>
                <textarea
                  rows={2}
                  value={formCommentary}
                  onChange={(e) => setFormCommentary(e.target.value)}
                  placeholder="记录这句话为什么打动你，或它点破了怎样的思维惯性"
                  className="w-full rounded-xl p-3 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  此刻自问（选填）
                </label>
                <input
                  type="text"
                  value={formReflection}
                  onChange={(e) => setFormReflection(e.target.value)}
                  placeholder="留一个日后重读时可以向自己发问的问题"
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div
                className="flex items-center justify-end gap-2.5 pt-3"
                style={{ borderTop: '1px solid var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setIsCreatorOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-sm font-medium transition-opacity hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--bg-surface-elevated)',
                  }}
                >
                  保存至我的启示馆
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
