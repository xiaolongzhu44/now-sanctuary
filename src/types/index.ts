export type ThemeId = 'washi' | 'sumi' | 'mist';
export type NavTab = 'home' | 'library' | 'quotes' | 'methods' | 'studio' | 'journal';
export type TimeAnchor = 'past' | 'present' | 'future';
export type MentalTrigger =
  | 'past_regret'
  | 'future_anxiety'
  | 'mind_wandering'
  | 'overwhelm'
  | 'seeking_flow'
  | 'somatic_disconnect'
  | 'acceptance';

export interface BookChapter {
  title: string;
  insight: string;
  keyTakeaway: string;
}

export interface BookItem {
  id: string;
  title: string;
  originalTitle?: string;
  author: string;
  eraOrYear: string;
  category: 'mindfulness' | 'flow' | 'philosophy' | 'neuroscience' | 'eastern';
  coverAccent: string;
  tagline: string;
  coreThesis: string;
  timeIllusionAnalysis: string;
  chapters: BookChapter[];
  quotes: string[];
  dailyPractices: string[];
  difficulty: '入门' | '进阶' | '深修';
  tags: string[];
  isCustom?: boolean;
}

export interface QuoteItem {
  id: string;
  text: string;
  originalText?: string;
  author: string;
  source: string;
  category:
    | 'release_past'
    | 'dissolve_future'
    | 'stop_wandering'
    | 'deep_flow'
    | 'sensory_anchor'
    | 'witness'
    | 'acceptance';
  commentary: string;
  reflectionPrompt: string;
  triggers: MentalTrigger[];
  tags: string[];
  isCustom?: boolean;
}

export interface MethodStep {
  title: string;
  instruction: string;
  durationSeconds: number;
}

export interface MethodItem {
  id: string;
  name: string;
  subtitle: string;
  category: 'breath' | 'somatic' | 'cognitive' | 'flow';
  durationMinutes: number;
  difficulty: '即时可用' | '日常修行' | '深度训练';
  rationale: string;
  steps: MethodStep[];
  pitfalls: string[];
  bestFor: MentalTrigger[];
  tags: string[];
}

export interface FocusSession {
  id: string;
  startedAt: string;
  durationMinutes: number;
  intention: string;
  mode: 'countdown' | 'stopwatch';
  wanderingCatches: { past: number; future: number; distraction: number };
  postPresenceRating: number;
}

export interface JournalEntry {
  id: string;
  createdAt: string;
  timeAnchor: TimeAnchor;
  presenceScore: number;
  trigger?: MentalTrigger;
  note: string;
  reframe?: string;
  releasedThought?: string;
}

export type ReadingStatus = 'unread' | 'reading' | 'internalized';

export interface AppState {
  theme: ThemeId;
  favoriteQuoteIds: string[];
  customQuotes: QuoteItem[];
  customBooks: BookItem[];
  bookStatuses: Record<string, ReadingStatus>;
  bookNotes: Record<string, string>;
  favoriteMethodIds: string[];
  completedMethodCounts: Record<string, number>;
  focusSessions: FocusSession[];
  journalEntries: JournalEntry[];
  rescueCount: number;
  mindfulnessBellMinutes: number;
}
