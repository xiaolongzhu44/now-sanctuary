import React from 'react';
import {
  BookOpen,
  Compass,
  Feather,
  Flame,
  Home,
  Search,
  Sparkles,
  Wind,
} from 'lucide-react';
import type { NavTab, ThemeId } from '../../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onOpenSearch: () => void;
  onOpenRescue: () => void;
  rescueCount: number;
  todayFocusMinutes: number;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  sublabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: '今日道场', sublabel: 'Presence', icon: Home },
  { id: 'library', label: '典籍宝库', sublabel: 'Library', icon: BookOpen },
  { id: 'quotes', label: '启示语录', sublabel: 'Epiphanies', icon: Sparkles },
  { id: 'methods', label: '修行方法', sublabel: 'Practices', icon: Compass },
  { id: 'studio', label: '专注与呼吸', sublabel: 'Studio', icon: Wind },
  { id: 'journal', label: '觉察日记', sublabel: 'Journal', icon: Feather },
];

const THEMES: Array<{ id: ThemeId; label: string; dot: string; ring: string }> = [
  { id: 'washi', label: '宣纸', dot: '#F6F3EC', ring: '#3E6354' },
  { id: 'sumi', label: '松烟', dot: '#1A1E1C', ring: '#73A58E' },
  { id: 'mist', label: '水雾', dot: '#E2E9E6', ring: '#2F6668' },
];

const EnsoMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M29.8 11.2C27.2 8.1 23.2 6.5 18.8 7.1C11.9 8.0 6.8 14.1 7.2 21.1C7.6 28.1 13.7 33.4 20.8 32.9C27.2 32.5 32.2 27.6 32.8 21.4"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="20" cy="20" r="2.2" fill="var(--accent-secondary)" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onChangeTheme,
  onOpenSearch,
  onOpenRescue,
  rescueCount,
  todayFocusMinutes,
}) => {
  return (
    <>
      {/* Desktop Vertical Zen Navigation Rail */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 h-screen sticky top-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] select-none z-20"
        aria-label="主导航"
      >
        {/* Brand Sanctuary Mark */}
        <div className="px-6 pt-7 pb-5">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-3 text-left group w-full focus:outline-none"
          >
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-primary)] transition-transform duration-300 group-hover:scale-105">
              <EnsoMark className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-serif-zh text-xl font-semibold tracking-wider text-[var(--text-primary)]">
                  此刻
                </span>
                <span className="text-[11px] font-mono-num tracking-[0.22em] uppercase text-[var(--text-muted)]">
                  NOW
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] tracking-wide mt-0.5">
                当下意识与专注修行空间
              </p>
            </div>
          </button>
        </div>

        {/* Quick Search Trigger */}
        <div className="px-4 mb-4">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all duration-200 cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs">
              <Search className="w-3.5 h-3.5" />
              <span>检索典籍、语录、方法</span>
            </span>
            <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all duration-200 relative cursor-pointer ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/60 hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span className="text-sm tracking-wide flex-1">{item.label}</span>
                <span className="text-[10px] tracking-wider uppercase text-[var(--text-muted)] opacity-70">
                  {item.sublabel}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Sanctuary Actions */}
        <div className="p-4 space-y-3 border-t border-[var(--border-subtle)]">
          {/* Prominent Rescue Anchor Button */}
          <button
            type="button"
            onClick={onOpenRescue}
            className="w-full group relative overflow-hidden rounded-2xl px-4 py-3 text-left border border-[var(--accent-secondary)]/30 bg-[var(--accent-secondary)]/10 hover:bg-[var(--accent-secondary)]/16 transition-all duration-250 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-secondary)] opacity-40" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--accent-secondary)]" />
                </span>
                <span className="font-serif-zh text-sm font-medium text-[var(--text-primary)]">
                  神游急救 · 回到此刻
                </span>
              </div>
              <Flame className="w-4 h-4 text-[var(--accent-secondary)] transition-transform duration-300 group-hover:scale-110" />
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-1 pl-5">
              60秒呼吸、感官与放手归位
            </p>
          </button>

          {/* Theme Switcher Pills */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] text-[var(--text-muted)]">心境纸色</span>
              <span className="text-[10px] font-mono-num text-[var(--text-muted)]">
                今日专注 {todayFocusMinutes}m · 归位 {rescueCount}
              </span>
            </div>
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
              role="radiogroup"
              aria-label="选择主题"
            >
              {THEMES.map((t) => {
                const selected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangeTheme(t.id)}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs transition-all duration-200 cursor-pointer ${
                      selected
                        ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] font-medium shadow-xs border border-[var(--border-subtle)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border"
                      style={{ backgroundColor: t.dot, borderColor: t.ring }}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5"
        >
          <EnsoMark className="w-7 h-7 text-[var(--accent-primary)]" />
          <div className="text-left">
            <span className="font-serif-zh text-base font-semibold text-[var(--text-primary)]">
              此刻 · NOW
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-0.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                title={t.label}
                className={`px-2 py-1 rounded-md text-[11px] transition-colors ${
                  theme === t.id
                    ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] font-medium'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="全局检索"
            className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenRescue}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-secondary)]/15 border border-[var(--accent-secondary)]/35 text-[var(--text-primary)] text-xs font-medium"
          >
            <Flame className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
            <span>急救</span>
          </button>
        </div>
      </header>

      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-2 py-1.5 grid grid-cols-6 gap-1"
        aria-label="移动端主导航"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-medium'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] mt-0.5 truncate max-w-full">
                {item.label.slice(0, 2)}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
