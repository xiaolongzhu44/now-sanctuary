import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  Play,
  Clock,
  ChevronDown,
  ChevronUp,
  Wind,
  Sparkles,
  Brain,
  Flame,
  CheckCircle2,
  AlertCircle,
  ListChecks,
  X,
} from 'lucide-react';
import type { MethodItem, MentalTrigger } from '../../types';
import type { StoreApi } from '../../hooks/useLocalStore';
import { GuidedPracticeModal } from './GuidedPracticeModal';

interface MethodsLabProps {
  store: StoreApi;
  methods: MethodItem[];
  activeMethod: MethodItem | null;
  onSelectActiveMethod: (m: MethodItem | null) => void;
}

type MethodCategoryFilter = 'all' | MethodItem['category'];

const CATEGORY_TABS: {
  id: MethodCategoryFilter;
  label: string;
  description: string;
}[] = [
  { id: 'all', label: '全部方法', description: '全维度当下回归协议' },
  { id: 'breath', label: '呼吸锚定', description: '通过神经与节律即时降噪' },
  { id: 'somatic', label: '感官与身体', description: '离开头脑叙事，回到身体实感' },
  { id: 'cognitive', label: '认知与觉察', description: '辨识念头与心理时间幻觉' },
  { id: 'flow', label: '深度心流', description: '屏蔽干扰，进入高密度专注' },
];

const CATEGORY_META: Record<
  MethodItem['category'],
  { label: string; icon: React.FC<{ className?: string }> }
> = {
  breath: { label: '呼吸锚定', icon: Wind },
  somatic: { label: '感官与身体', icon: Sparkles },
  cognitive: { label: '认知与觉察', icon: Brain },
  flow: { label: '深度心流', icon: Flame },
};

const TRIGGER_LABELS: Record<MentalTrigger, string> = {
  past_regret: '懊悔反刍过去',
  future_anxiety: '担忧焦虑未来',
  mind_wandering: '思绪飘散神游',
  overwhelm: '信息过载心烦',
  seeking_flow: '进入深度专注',
  somatic_disconnect: '脱离身体紧绷',
  acceptance: '抗拒难以放下',
};

export const MethodsLab: React.FC<MethodsLabProps> = ({
  store,
  methods,
  activeMethod,
  onSelectActiveMethod,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MethodCategoryFilter>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const favoriteSet = useMemo(
    () => new Set(store.state.favoriteMethodIds),
    [store.state.favoriteMethodIds]
  );

  const totalCompletions = useMemo(
    () =>
      Object.values(store.state.completedMethodCounts).reduce(
        (sum, count) => sum + (count || 0),
        0
      ),
    [store.state.completedMethodCounts]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<MethodCategoryFilter, number> = {
      all: methods.length,
      breath: 0,
      somatic: 0,
      cognitive: 0,
      flow: 0,
    };
    for (const m of methods) {
      counts[m.category] = (counts[m.category] || 0) + 1;
    }
    return counts;
  }, [methods]);

  const filteredMethods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return methods.filter((m) => {
      if (selectedCategory !== 'all' && m.category !== selectedCategory) return false;
      if (onlyFavorites && !favoriteSet.has(m.id)) return false;
      if (q) {
        const haystack = [
          m.name,
          m.subtitle,
          m.rationale,
          m.difficulty,
          ...m.tags,
          ...m.bestFor.map((t) => TRIGGER_LABELS[t] ?? t),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [methods, selectedCategory, onlyFavorites, favoriteSet, searchQuery]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setOnlyFavorites(false);
    setSearchQuery('');
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      {/* Editorial Header */}
      <header
        className="rounded-3xl p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-soft)',
        }}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div
              className="mb-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>实证神经科学 × 东方止观修行</span>
            </div>
            <h1
              className="font-serif-zh text-2xl font-semibold tracking-wide sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              修行方法实验室
            </h1>
            <p
              className="mt-2 text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              回到当下不是靠意志力硬扛，而是通过可重复的呼吸、感官与认知协议，
              温和地把注意力从时间幻觉中接回此刻。选择任一方法，即可开启分步计时与颂钵引导。
            </p>
          </div>

          {/* Summary Stat Chips */}
          <div className="flex flex-wrap gap-3">
            <div
              className="rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                收录协议
              </div>
              <div
                className="font-mono-num mt-0.5 text-xl font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {methods.length}
                <span className="ml-1 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                  套
                </span>
              </div>
            </div>

            <div
              className="rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                累计修习
              </div>
              <div
                className="font-mono-num mt-0.5 text-xl font-semibold"
                style={{ color: 'var(--accent-primary)' }}
              >
                {totalCompletions}
                <span className="ml-1 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                  次
                </span>
              </div>
            </div>

            <div
              className="rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                常修收藏
              </div>
              <div
                className="font-mono-num mt-0.5 text-xl font-semibold"
                style={{ color: 'var(--accent-secondary)' }}
              >
                {store.state.favoriteMethodIds.length}
                <span className="ml-1 text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                  项
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Filter & Search Bar */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-surface)',
                  color: active ? 'var(--bg-surface-elevated)' : 'var(--text-secondary)',
                  border: active
                    ? '1px solid var(--accent-primary)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                <span>{tab.label}</span>
                <span
                  className="font-mono-num text-xs"
                  style={{ opacity: active ? 0.85 : 0.6 }}
                >
                  {categoryCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Favorites Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索方法、原理或场景..."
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

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm transition-all"
            style={{
              backgroundColor: onlyFavorites ? 'var(--accent-soft)' : 'var(--bg-surface)',
              border: onlyFavorites
                ? '1px solid var(--accent-secondary)'
                : '1px solid var(--border-subtle)',
              color: onlyFavorites ? 'var(--accent-secondary)' : 'var(--text-secondary)',
            }}
          >
            <Star
              className="h-4 w-4"
              fill={onlyFavorites ? 'currentColor' : 'none'}
            />
            <span>仅看收藏</span>
          </button>
        </div>
      </section>

      {/* Methods Grid */}
      {filteredMethods.length === 0 ? (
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
            未找到符合条件的修行方法
          </p>
          <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
            尝试放宽筛选条件，或查看全部方法库
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full px-5 py-2 text-sm font-medium"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--bg-surface-elevated)',
            }}
          >
            重置全部筛选
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredMethods.map((method) => {
            const catMeta = CATEGORY_META[method.category];
            const CatIcon = catMeta.icon;
            const isFav = favoriteSet.has(method.id);
            const completedCount = store.state.completedMethodCounts[method.id] ?? 0;
            const isExpanded = Boolean(expandedIds[method.id]);

            return (
              <article
                key={method.id}
                className="flex flex-col justify-between rounded-3xl p-6 transition-all"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-soft)',
                }}
              >
                <div>
                  {/* Top Badges & Favorite */}
                  <div className="mb-4 flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        <CatIcon className="h-3.5 w-3.5" />
                        <span>{catMeta.label}</span>
                      </span>

                      <span
                        className="font-mono-num inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <Clock className="h-3 w-3" />
                        <span>{method.durationMinutes} 分钟</span>
                      </span>

                      <span
                        className="rounded-full px-2.5 py-1 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {method.difficulty}
                      </span>

                      {completedCount > 0 && (
                        <span
                          className="font-mono-num inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-secondary)',
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>已修 {completedCount} 次</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => store.toggleFavoriteMethod(method.id)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors"
                      style={{
                        backgroundColor: isFav ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        color: isFav ? 'var(--accent-secondary)' : 'var(--text-muted)',
                      }}
                      title={isFav ? '取消收藏' : '加入常修收藏'}
                      aria-label={isFav ? '取消收藏' : '加入常修收藏'}
                    >
                      <Star className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {/* Title & Subtitle */}
                  <h2
                    className="font-serif-zh text-xl font-semibold tracking-wide"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {method.name}
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
                    {method.subtitle}
                  </p>

                  {/* Rationale Preview */}
                  <p
                    className="mt-3.5 text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {method.rationale}
                  </p>

                  {/* Meta Footer Line */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className="font-mono-num text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      共 {method.steps.length} 个引导步骤
                    </span>
                    {method.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md px-2 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {/* Expandable Steps & Pitfalls Detail Preview */}
                  {isExpanded && (
                    <div
                      className="mt-5 space-y-4 rounded-2xl p-4"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {/* Steps List */}
                      <div>
                        <h4
                          className="mb-2.5 text-xs font-medium tracking-wider uppercase"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          分步引导流程
                        </h4>
                        <ol className="space-y-2.5">
                          {method.steps.map((step, idx) => (
                            <li key={idx} className="flex gap-3 text-sm">
                              <span
                                className="font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium"
                                style={{
                                  backgroundColor: 'var(--accent-soft)',
                                  color: 'var(--accent-primary)',
                                }}
                              >
                                {idx + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="font-medium"
                                    style={{ color: 'var(--text-primary)' }}
                                  >
                                    {step.title}
                                  </span>
                                  <span
                                    className="font-mono-num shrink-0 text-xs"
                                    style={{ color: 'var(--text-muted)' }}
                                  >
                                    {step.durationSeconds}s
                                  </span>
                                </div>
                                <p
                                  className="mt-0.5 text-xs leading-relaxed"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {step.instruction}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>

                      {/* Common Pitfalls */}
                      {method.pitfalls.length > 0 && (
                        <div
                          className="pt-3"
                          style={{ borderTop: '1px solid var(--border-subtle)' }}
                        >
                          <h4
                            className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase"
                            style={{ color: 'var(--accent-secondary)' }}
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>常见误区与避坑</span>
                          </h4>
                          <ul
                            className="space-y-1.5 text-xs leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {method.pitfalls.map((p, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span
                                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: 'var(--accent-secondary)' }}
                                />
                                <span>{p}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Best For Triggers */}
                      {method.bestFor.length > 0 && (
                        <div
                          className="flex flex-wrap items-center gap-1.5 pt-3"
                          style={{ borderTop: '1px solid var(--border-subtle)' }}
                        >
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            最适用于：
                          </span>
                          {method.bestFor.map((trigger) => (
                            <span
                              key={trigger}
                              className="rounded-full px-2.5 py-0.5 text-[11px]"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {TRIGGER_LABELS[trigger] ?? trigger}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Action Bar */}
                <div
                  className="mt-5 flex items-center justify-between gap-3 pt-4"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(method.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4" />
                        <span>收起步骤与避坑</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4" />
                        <span>预览步骤与避坑</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectActiveMethod(method)}
                    className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all hover:opacity-95 active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--bg-surface-elevated)',
                      boxShadow: 'var(--shadow-soft)',
                    }}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>开始引导练习</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Guided Practice Modal */}
      {activeMethod && (
        <GuidedPracticeModal
          method={activeMethod}
          onClose={() => onSelectActiveMethod(null)}
          onComplete={(methodId) => store.recordMethodCompletion(methodId)}
        />
      )}
    </div>
  );
};
