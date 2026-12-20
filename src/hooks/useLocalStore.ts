import { useCallback, useEffect, useState } from 'react';
import type {
  AppState,
  BookItem,
  FocusSession,
  JournalEntry,
  QuoteItem,
  ReadingStatus,
  ThemeId,
} from '../types';

const STORAGE_KEY = 'now_sanctuary_state_v1';

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createDaysAgoIso(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function buildInitialSeedState(): AppState {
  return {
    theme: 'washi',
    favoriteQuoteIds: [],
    customQuotes: [],
    customBooks: [],
    bookStatuses: {},
    bookNotes: {},
    favoriteMethodIds: [],
    completedMethodCounts: {},
    focusSessions: [
      {
        id: 'seed_focus_1',
        startedAt: createDaysAgoIso(1, 9, 30),
        durationMinutes: 50,
        intention: '深度阅读与核心思考（手机静音）',
        mode: 'countdown',
        wanderingCatches: { past: 1, future: 2, distraction: 1 },
        postPresenceRating: 4,
      },
      {
        id: 'seed_focus_2',
        startedAt: createDaysAgoIso(0, 8, 45),
        durationMinutes: 25,
        intention: '晨间静心写作，只做眼前这一件事',
        mode: 'countdown',
        wanderingCatches: { past: 0, future: 1, distraction: 0 },
        postPresenceRating: 5,
      },
    ],
    journalEntries: [
      {
        id: 'seed_journal_1',
        createdAt: createDaysAgoIso(2, 21, 15),
        timeAnchor: 'past',
        presenceScore: 5,
        trigger: 'past_regret',
        note: '晚间散步时又反复回想下午沟通中的一句话，觉得自己本可以表达得更从容。',
        reframe: '那只是心理时间在重放录像。此刻晚风拂面，脚下步履踏实，过去的事件已经完整结束。',
      },
      {
        id: 'seed_journal_2',
        createdAt: createDaysAgoIso(1, 14, 20),
        timeAnchor: 'future',
        presenceScore: 6,
        trigger: 'future_anxiety',
        note: '面对下周的复杂交付开始脑补各种最坏结果，肩膀不自觉耸起、呼吸变浅。',
        reframe: '区分时钟时间与心理时间：用 5 分钟写下今日最小可行步骤，把未来还给未来。',
        releasedThought: '担心下周节奏失控、无法做到完美',
      },
      {
        id: 'seed_journal_3',
        createdAt: createDaysAgoIso(0, 9, 20),
        timeAnchor: 'present',
        presenceScore: 8,
        trigger: 'seeking_flow',
        note: '泡茶时专注聆听水流声与杯壁温度，随后完成了 25 分钟无切屏专注，内心清朗安定。',
        reframe: '当感官完全打开，思虑自然退居背景，此刻本自具足。',
      },
    ],
    rescueCount: 1,
    mindfulnessBellMinutes: 0,
  };
}

function buildEmptyState(): AppState {
  return {
    theme: 'washi',
    favoriteQuoteIds: [],
    customQuotes: [],
    customBooks: [],
    bookStatuses: {},
    bookNotes: {},
    favoriteMethodIds: [],
    completedMethodCounts: {},
    focusSessions: [],
    journalEntries: [],
    rescueCount: 0,
    mindfulnessBellMinutes: 0,
  };
}

function sanitizeImportedState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AppState>;
  const validThemes: ThemeId[] = ['washi', 'sumi', 'mist'];
  const theme: ThemeId =
    obj.theme && validThemes.includes(obj.theme) ? obj.theme : 'washi';

  return {
    theme,
    favoriteQuoteIds: Array.isArray(obj.favoriteQuoteIds) ? obj.favoriteQuoteIds : [],
    customQuotes: Array.isArray(obj.customQuotes) ? obj.customQuotes : [],
    customBooks: Array.isArray(obj.customBooks) ? obj.customBooks : [],
    bookStatuses:
      obj.bookStatuses && typeof obj.bookStatuses === 'object' ? obj.bookStatuses : {},
    bookNotes: obj.bookNotes && typeof obj.bookNotes === 'object' ? obj.bookNotes : {},
    favoriteMethodIds: Array.isArray(obj.favoriteMethodIds) ? obj.favoriteMethodIds : [],
    completedMethodCounts:
      obj.completedMethodCounts && typeof obj.completedMethodCounts === 'object'
        ? obj.completedMethodCounts
        : {},
    focusSessions: Array.isArray(obj.focusSessions) ? obj.focusSessions : [],
    journalEntries: Array.isArray(obj.journalEntries) ? obj.journalEntries : [],
    rescueCount: typeof obj.rescueCount === 'number' && obj.rescueCount >= 0 ? obj.rescueCount : 0,
    mindfulnessBellMinutes:
      typeof obj.mindfulnessBellMinutes === 'number' && obj.mindfulnessBellMinutes >= 0
        ? obj.mindfulnessBellMinutes
        : 0,
  };
}

function loadInitialState(): AppState {
  if (typeof window === 'undefined') return buildInitialSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return buildInitialSeedState();
    }
    const parsed = JSON.parse(raw);
    return sanitizeImportedState(parsed) ?? buildInitialSeedState();
  } catch {
    return buildInitialSeedState();
  }
}

export function useLocalStore() {
  const [state, setState] = useState<AppState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / private browsing errors gracefully
    }
  }, [state]);

  const setTheme = useCallback((theme: ThemeId) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const toggleFavoriteQuote = useCallback((quoteId: string) => {
    setState((prev) => {
      const exists = prev.favoriteQuoteIds.includes(quoteId);
      return {
        ...prev,
        favoriteQuoteIds: exists
          ? prev.favoriteQuoteIds.filter((id) => id !== quoteId)
          : [quoteId, ...prev.favoriteQuoteIds],
      };
    });
  }, []);

  const addCustomQuote = useCallback(
    (quote: Omit<QuoteItem, 'id' | 'isCustom'> & { id?: string }): QuoteItem => {
      const created: QuoteItem = {
        ...quote,
        id: quote.id || createId('custom_quote'),
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customQuotes: [created, ...prev.customQuotes],
      }));
      return created;
    },
    []
  );

  const deleteCustomQuote = useCallback((quoteId: string) => {
    setState((prev) => ({
      ...prev,
      customQuotes: prev.customQuotes.filter((q) => q.id !== quoteId),
      favoriteQuoteIds: prev.favoriteQuoteIds.filter((id) => id !== quoteId),
    }));
  }, []);

  const addCustomBook = useCallback(
    (book: Omit<BookItem, 'id' | 'isCustom'> & { id?: string }): BookItem => {
      const created: BookItem = {
        ...book,
        id: book.id || createId('custom_book'),
        isCustom: true,
      };
      setState((prev) => ({
        ...prev,
        customBooks: [created, ...prev.customBooks],
      }));
      return created;
    },
    []
  );

  const setBookStatus = useCallback((bookId: string, status: ReadingStatus) => {
    setState((prev) => ({
      ...prev,
      bookStatuses: {
        ...prev.bookStatuses,
        [bookId]: status,
      },
    }));
  }, []);

  const setBookNote = useCallback((bookId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      bookNotes: {
        ...prev.bookNotes,
        [bookId]: note,
      },
    }));
  }, []);

  const toggleFavoriteMethod = useCallback((methodId: string) => {
    setState((prev) => {
      const exists = prev.favoriteMethodIds.includes(methodId);
      return {
        ...prev,
        favoriteMethodIds: exists
          ? prev.favoriteMethodIds.filter((id) => id !== methodId)
          : [methodId, ...prev.favoriteMethodIds],
      };
    });
  }, []);

  const recordMethodCompletion = useCallback((methodId: string) => {
    setState((prev) => ({
      ...prev,
      completedMethodCounts: {
        ...prev.completedMethodCounts,
        [methodId]: (prev.completedMethodCounts[methodId] || 0) + 1,
      },
    }));
  }, []);

  const addFocusSession = useCallback(
    (session: Omit<FocusSession, 'id'> & { id?: string }): FocusSession => {
      const created: FocusSession = {
        ...session,
        id: session.id || createId('focus'),
      };
      setState((prev) => ({
        ...prev,
        focusSessions: [created, ...prev.focusSessions],
      }));
      return created;
    },
    []
  );

  const addJournalEntry = useCallback(
    (
      entry: Omit<JournalEntry, 'id' | 'createdAt'> & { id?: string; createdAt?: string }
    ): JournalEntry => {
      const created: JournalEntry = {
        ...entry,
        id: entry.id || createId('journal'),
        createdAt: entry.createdAt || new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        journalEntries: [created, ...prev.journalEntries],
      }));
      return created;
    },
    []
  );

  const deleteJournalEntry = useCallback((entryId: string) => {
    setState((prev) => ({
      ...prev,
      journalEntries: prev.journalEntries.filter((e) => e.id !== entryId),
    }));
  }, []);

  const incrementRescueCount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      rescueCount: prev.rescueCount + 1,
    }));
  }, []);

  const setMindfulnessBellMinutes = useCallback((minutes: number) => {
    setState((prev) => ({
      ...prev,
      mindfulnessBellMinutes: Math.max(0, minutes),
    }));
  }, []);

  const exportDataJson = useCallback((): string => {
    return JSON.stringify(
      {
        app: 'now-sanctuary',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  }, [state]);

  const importDataJson = useCallback((jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      const payload = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
      const sanitized = sanitizeImportedState(payload);
      if (!sanitized) return false;
      setState(sanitized);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAllData = useCallback(() => {
    const empty = buildEmptyState();
    setState(empty);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    } catch {
      // ignore
    }
  }, []);

  return {
    state,
    setTheme,
    toggleFavoriteQuote,
    addCustomQuote,
    deleteCustomQuote,
    addCustomBook,
    setBookStatus,
    setBookNote,
    toggleFavoriteMethod,
    recordMethodCompletion,
    addFocusSession,
    addJournalEntry,
    deleteJournalEntry,
    incrementRescueCount,
    setMindfulnessBellMinutes,
    exportDataJson,
    importDataJson,
    resetAllData,
  };
}

export type StoreApi = ReturnType<typeof useLocalStore>;
