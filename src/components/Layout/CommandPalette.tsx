import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Palette,
  Search,
  Sparkles,
  Wind,
  X,
} from 'lucide-react';
import type { BookItem, MethodItem, NavTab, QuoteItem, ThemeId } from '../../types';
import { audioEngine } from '../../utils/audioEngine';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  books: BookItem[];
  quotes: QuoteItem[];
  methods: MethodItem[];
  onNavigate: (tab: NavTab) => void;
  onOpenRescue: () => void;
  onStartMethod: (method: MethodItem) => void;
  onChangeTheme: (theme: ThemeId) => void;
}

interface PaletteResult {
  id: string;
  group: 'action' | 'book' | 'method' | 'quote';
  title: string;
  subtitle: string;
  badge: string;
  onSelect: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  books,
  quotes,
  methods,
  onNavigate,
  onOpenRescue,
  onStartMethod,
  onChangeTheme,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<PaletteResult[]>(() => {
    const q = query.trim().toLowerCase();

    const quickActions: PaletteResult[] = [
      {
        id: 'act_rescue',
        group: 'action',
        title: '启动神游急救 · 60秒回到此刻',
        subtitle: '4-7-8 呼吸归位 / 5-4-3-2-1 感官锚定 / 念头放手',
        badge: '急救',
        onSelect: () => {
          onClose();
          onOpenRescue();
        },
      },
      {
        id: 'act_studio',
        group: 'action',
        title: '进入专注与呼吸道场',
        subtitle: '开启单任务心流计时与神游捕捉器',
        badge: '道场',
        onSelect: () => {
          onClose();
          onNavigate('studio');
        },
      },
      {
        id: 'act_bowl',
        group: 'action',
        title: '敲击一声西藏颂钵归心',
        subtitle: '即刻以温和泛音唤回当下觉知',
        badge: '声景',
        onSelect: () => {
          audioEngine.playSingingBowl('full');
          onClose();
        },
      },
      {
        id: 'act_theme_washi',
        group: 'action',
        title: '切换心境主题：宣纸晨光 (Washi)',
        subtitle: '温润宣纸米白与苔玉绿',
        badge: '主题',
        onSelect: () => {
          onChangeTheme('washi');
          onClose();
        },
      },
      {
        id: 'act_theme_sumi',
        group: 'action',
        title: '切换心境主题：静夜松烟 (Sumi)',
        subtitle: '深沉墨炭与静谧松烟绿',
        badge: '主题',
        onSelect: () => {
          onChangeTheme('sumi');
          onClose();
        },
      },
      {
        id: 'act_theme_mist',
        group: 'action',
        title: '切换心境主题：枯山水雾 (Mist)',
        subtitle: '清雅远山雾青与青瓷灰',
        badge: '主题',
        onSelect: () => {
          onChangeTheme('mist');
          onClose();
        },
      },
    ];

    if (!q) {
      const featuredMethods: PaletteResult[] = methods.slice(0, 3).map((m) => ({
        id: `m_${m.id}`,
        group: 'method',
        title: m.name,
        subtitle: m.subtitle,
        badge: `${m.durationMinutes}分钟`,
        onSelect: () => {
          onClose();
          onStartMethod(m);
        },
      }));
      const featuredBooks: PaletteResult[] = books.slice(0, 3).map((b) => ({
        id: `b_${b.id}`,
        group: 'book',
        title: b.title,
        subtitle: `${b.author} · ${b.tagline}`,
        badge: '典籍',
        onSelect: () => {
          onClose();
          onNavigate('library');
        },
      }));
      return [...quickActions.slice(0, 3), ...featuredMethods, ...featuredBooks];
    }

    const matchedActions = quickActions.filter(
      (a) => a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
    );

    const matchedBooks: PaletteResult[] = books
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          (b.originalTitle && b.originalTitle.toLowerCase().includes(q)) ||
          b.tagline.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6)
      .map((b) => ({
        id: `b_${b.id}`,
        group: 'book',
        title: b.title,
        subtitle: `${b.author} · ${b.tagline}`,
        badge: '典籍',
        onSelect: () => {
          onClose();
          onNavigate('library');
        },
      }));

    const matchedMethods: PaletteResult[] = methods
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.subtitle.toLowerCase().includes(q) ||
          m.rationale.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6)
      .map((m) => ({
        id: `m_${m.id}`,
        group: 'method',
        title: m.name,
        subtitle: m.subtitle,
        badge: `${m.durationMinutes}分钟`,
        onSelect: () => {
          onClose();
          onStartMethod(m);
        },
      }));

    const matchedQuotes: PaletteResult[] = quotes
      .filter(
        (item) =>
          item.text.toLowerCase().includes(q) ||
          item.author.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q) ||
          (item.originalText && item.originalText.toLowerCase().includes(q)) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 6)
      .map((item) => ({
        id: `q_${item.id}`,
        group: 'quote',
        title: item.text.length > 44 ? `${item.text.slice(0, 44)}…` : item.text,
        subtitle: `${item.author} · ${item.source}`,
        badge: '语录',
        onSelect: () => {
          onClose();
          onNavigate('quotes');
        },
      }));

    return [...matchedActions, ...matchedMethods, ...matchedBooks, ...matchedQuotes];
  }, [query, books, methods, quotes, onClose, onOpenRescue, onNavigate, onStartMethod, onChangeTheme]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        results[selectedIndex].onSelect();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, results, selectedIndex, onClose]);

  if (!open) return null;

  const renderIcon = (group: PaletteResult['group'], id: string) => {
    if (id === 'act_rescue') return <Flame className="w-4 h-4 text-[var(--accent-secondary)]" />;
    if (id === 'act_studio') return <Wind className="w-4 h-4 text-[var(--accent-primary)]" />;
    if (id.startsWith('act_theme')) return <Palette className="w-4 h-4 text-[var(--accent-primary)]" />;
    if (group === 'book') return <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />;
    if (group === 'method') return <Compass className="w-4 h-4 text-[var(--accent-secondary)]" />;
    return <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="全局快速检索"
    >
      <div
        className="w-full max-w-2xl rounded-2xl zen-elevated overflow-hidden animate-zen-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索典籍、启示语录、呼吸或心流方法，或输入“松烟”“急救”..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              清空
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索面板"
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Result List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-serif-zh text-sm text-[var(--text-secondary)]">
                未找到与“{query}”相关的典籍、语录或方法
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                试试搜索“当下”“心流”“呼吸”“托利”“庄子”或“焦虑”
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.onSelect}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'hover:bg-[var(--bg-subtle)]/60 text-[var(--text-primary)]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    {renderIcon(item.group, item.id)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0">
                    {item.badge}
                  </span>
                  {active && <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ 移动</span>
            <span>Enter 确认</span>
            <span>Esc 关闭</span>
          </div>
          <span className="font-mono-num">
            {books.length} 典籍 · {quotes.length} 语录 · {methods.length} 方法
          </span>
        </div>
      </div>
    </div>
  );
};
