import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BUILTIN_BOOKS } from './data/books';
import { BUILTIN_METHODS } from './data/methods';
import { BUILTIN_QUOTES } from './data/quotes';
import { useLocalStore } from './hooks/useLocalStore';
import type { MentalTrigger, MethodItem, NavTab, TimeAnchor } from './types';
import { AmbientBar } from './components/Layout/AmbientBar';
import { CommandPalette } from './components/Layout/CommandPalette';
import { RescueOverlay } from './components/Layout/RescueOverlay';
import { Sidebar } from './components/Layout/Sidebar';
import { PresenceHome } from './components/Home/PresenceHome';
import { BookLibrary } from './components/Library/BookLibrary';
import { QuotesHall } from './components/Quotes/QuotesHall';
import { MethodsLab } from './components/Methods/MethodsLab';
import { FocusStudio } from './components/Studio/FocusStudio';
import { AwarenessJournal } from './components/Journal/AwarenessJournal';

function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export const App: React.FC = () => {
  const store = useLocalStore();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeMethod, setActiveMethod] = useState<MethodItem | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [rescueOpen, setRescueOpen] = useState(false);

  // Sync theme attribute on root html element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', store.state.theme);
  }, [store.state.theme]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Merge built-in content with user-created entries (deduplicated by id)
  const allBooks = useMemo(() => {
    const map = new Map(BUILTIN_BOOKS.map((b) => [b.id, b]));
    store.state.customBooks.forEach((b) => map.set(b.id, b));
    return [...store.state.customBooks, ...BUILTIN_BOOKS.filter((b) => !store.state.customBooks.some((c) => c.id === b.id))];
  }, [store.state.customBooks]);

  const allQuotes = useMemo(() => {
    return [...store.state.customQuotes, ...BUILTIN_QUOTES.filter((q) => !store.state.customQuotes.some((c) => c.id === q.id))];
  }, [store.state.customQuotes]);

  const todayFocusMinutes = useMemo(() => {
    return store.state.focusSessions
      .filter((s) => isToday(s.startedAt))
      .reduce((sum, s) => sum + s.durationMinutes, 0);
  }, [store.state.focusSessions]);

  const handleNavigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartMethod = useCallback((method: MethodItem) => {
    setActiveTab('methods');
    setActiveMethod(method);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartMethodByTrigger = useCallback((trigger: MentalTrigger) => {
    const match =
      BUILTIN_METHODS.find((m) => m.bestFor.includes(trigger)) ?? BUILTIN_METHODS[0] ?? null;
    setActiveTab('methods');
    setActiveMethod(match);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRescueQuickLog = useCallback(
    (payload: { timeAnchor: TimeAnchor; note: string; releasedThought?: string }) => {
      store.addJournalEntry({
        timeAnchor: payload.timeAnchor,
        presenceScore: 8,
        note: payload.note,
        releasedThought: payload.releasedThought,
        reframe: '通过神游急救重新安住在此刻呼吸与感官之中。',
      });
    },
    [store]
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        theme={store.state.theme}
        onChangeTheme={store.setTheme}
        onOpenSearch={() => setPaletteOpen(true)}
        onOpenRescue={() => setRescueOpen(true)}
        rescueCount={store.state.rescueCount}
        todayFocusMinutes={todayFocusMinutes}
      />

      <main className="flex-1 min-w-0 pb-28 lg:pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9">
          {activeTab === 'home' && (
            <PresenceHome
              store={store}
              books={allBooks}
              quotes={allQuotes}
              methods={BUILTIN_METHODS}
              onNavigate={handleNavigate}
              onOpenRescue={() => setRescueOpen(true)}
              onStartMethod={handleStartMethod}
            />
          )}

          {activeTab === 'library' && <BookLibrary store={store} books={BUILTIN_BOOKS} />}

          {activeTab === 'quotes' && (
            <QuotesHall
              store={store}
              quotes={BUILTIN_QUOTES}
              onStartMethodByTrigger={handleStartMethodByTrigger}
            />
          )}

          {activeTab === 'methods' && (
            <MethodsLab
              store={store}
              methods={BUILTIN_METHODS}
              activeMethod={activeMethod}
              onSelectActiveMethod={setActiveMethod}
            />
          )}

          {activeTab === 'studio' && <FocusStudio store={store} />}

          {activeTab === 'journal' && <AwarenessJournal store={store} />}
        </div>
      </main>

      <AmbientBar
        mindfulnessBellMinutes={store.state.mindfulnessBellMinutes}
        onSetMindfulnessBellMinutes={store.setMindfulnessBellMinutes}
        onOpenRescue={() => setRescueOpen(true)}
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        books={allBooks}
        quotes={allQuotes}
        methods={BUILTIN_METHODS}
        onNavigate={handleNavigate}
        onOpenRescue={() => setRescueOpen(true)}
        onStartMethod={handleStartMethod}
        onChangeTheme={store.setTheme}
      />

      <RescueOverlay
        open={rescueOpen}
        onClose={() => setRescueOpen(false)}
        onCompleteRescue={store.incrementRescueCount}
        onQuickLogCheckIn={handleRescueQuickLog}
      />
    </div>
  );
};

export default App;
