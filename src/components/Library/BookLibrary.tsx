import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  Feather,
  Plus,
  Quote,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { BookItem, ReadingStatus } from '../../types';
import type { StoreApi } from '../../hooks/useLocalStore';
import { audioEngine } from '../../utils/audioEngine';
import { BookDetailModal } from './BookDetailModal';

export interface BookLibraryProps {
  store: StoreApi;
  books: BookItem[];
}

type CategoryFilter = 'all' | BookItem['category'];
type StatusFilter = 'all' | ReadingStatus;

const CATEGORY_TABS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: '全部典籍' },
  { value: 'mindfulness', label: '正念觉察' },
  { value: 'flow', label: '心流专注' },
  { value: 'philosophy', label: '西方哲学' },
  { value: 'neuroscience', label: '脑与神经科学' },
  { value: 'eastern', label: '东方智慧' },
];

const CATEGORY_LABEL_MAP: Record<BookItem['category'], string> = {
  mindfulness: '正念觉察',
  flow: '心流专注',
  philosophy: '西方哲学',
  neuroscience: '脑与神经科学',
  eastern: '东方智慧',
};

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: 'unread', label: '未读' },
  { value: 'reading', label: '精读中' },
  { value: 'internalized', label: '已内化' },
];

const STATUS_META: Record<
  ReadingStatus,
  { label: string; dotColor: string; pillClass: string }
> = {
  unread: {
    label: '未读',
    dotColor: 'var(--text-muted)',
    pillClass: 'bg-[var(--bg-subtle)] text-[var(--text-muted)]',
  },
  reading: {
    label: '精读中',
    dotColor: 'var(--accent-secondary)',
    pillClass: 'bg-[var(--accent-secondary)]/12 text-[var(--accent-secondary)]',
  },
  internalized: {
    label: '已内化',
    dotColor: 'var(--accent-primary)',
    pillClass: 'bg-[var(--accent-soft)] text-[var(--accent-primary)]',
  },
};

const WABI_ACCENTS = [
  { name: '松烟绿', hex: '#3E6354' },
  { name: '赤陶赭', hex: '#B86E43' },
  { name: '黛青雾', hex: '#2F6668' },
  { name: '枯枝棕', hex: '#7A624B' },
  { name: '暮山紫', hex: '#6B5A7A' },
  { name: '靛蓝墨', hex: '#3D536B' },
];

export const BookLibrary: React.FC<BookLibraryProps> = ({ store, books }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Form state for adding a custom book
  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [eraOrYear, setEraOrYear] = useState('当代');
  const [category, setCategory] = useState<BookItem['category']>('mindfulness');
  const [difficulty, setDifficulty] = useState<BookItem['difficulty']>('入门');
  const [coverAccent, setCoverAccent] = useState<string>(WABI_ACCENTS[0].hex);
  const [tagline, setTagline] = useState('');
  const [coreThesis, setCoreThesis] = useState('');
  const [timeIllusionAnalysis, setTimeIllusionAnalysis] = useState('');
  const [quotesText, setQuotesText] = useState('');
  const [practicesText, setPracticesText] = useState('');
  const [tagsText, setTagsText] = useState('');

  // Merge built-in & custom books without duplicates
  const allBooks = useMemo(() => {
    const seen = new Set<string>();
    const merged: BookItem[] = [];
    for (const b of [...store.state.customBooks, ...books]) {
      if (!seen.has(b.id)) {
        seen.add(b.id);
        merged.push(b);
      }
    }
    return merged;
  }, [books, store.state.customBooks]);

  const getStatus = (bookId: string): ReadingStatus =>
    store.state.bookStatuses[bookId] ?? 'unread';

  const stats = useMemo(() => {
    let reading = 0;
    let internalized = 0;
    for (const b of allBooks) {
      const st = store.state.bookStatuses[b.id] ?? 'unread';
      if (st === 'reading') reading += 1;
      if (st === 'internalized') internalized += 1;
    }
    return { total: allBooks.length, reading, internalized };
  }, [allBooks, store.state.bookStatuses]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: allBooks.length,
      mindfulness: 0,
      flow: 0,
      philosophy: 0,
      neuroscience: 0,
      eastern: 0,
    };
    for (const b of allBooks) {
      counts[b.category] += 1;
    }
    return counts;
  }, [allBooks]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBooks.filter((book) => {
      if (categoryFilter !== 'all' && book.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'all' && getStatus(book.id) !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        book.title,
        book.originalTitle ?? '',
        book.author,
        book.tagline,
        book.coreThesis,
        ...book.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allBooks, categoryFilter, statusFilter, searchQuery, store.state.bookStatuses]);

  const selectedBook = useMemo(
    () => allBooks.find((b) => b.id === selectedBookId) ?? null,
    [allBooks, selectedBookId]
  );

  const resetForm = () => {
    setTitle('');
    setOriginalTitle('');
    setAuthor('');
    setEraOrYear('当代');
    setCategory('mindfulness');
    setDifficulty('入门');
    setCoverAccent(WABI_ACCENTS[0].hex);
    setTagline('');
    setCoreThesis('');
    setTimeIllusionAnalysis('');
    setQuotesText('');
    setPracticesText('');
    setTagsText('');
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    if (!cleanTitle || !cleanAuthor) return;

    const parsedQuotes = quotesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const parsedPractices = practicesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const parsedTags = tagsText
      .split(/[,，、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const newBookPayload: Omit<BookItem, 'id' | 'isCustom'> = {
      title: cleanTitle,
      originalTitle: originalTitle.trim() || undefined,
      author: cleanAuthor,
      eraOrYear: eraOrYear.trim() || '当代',
      category,
      coverAccent,
      tagline: tagline.trim() || '在静默翻阅间，照见此刻本心。',
      coreThesis:
        coreThesis.trim() || '将书中的洞见化为呼吸间的觉察，不执过去，不忧未来。',
      timeIllusionAnalysis:
        timeIllusionAnalysis.trim() ||
        '当觉察从叙事性的思虑退回直接体验，过去与未来的心理时间自然消融。',
      chapters: [
        {
          title: '个人精读笔记起点',
          insight:
            coreThesis.trim() ||
            '这本书由你亲手收录。可在下方批注区不断沉淀你的章节摘记与当下体悟。',
          keyTakeaway: tagline.trim() || '知行合一，重在当下践行。',
        },
      ],
      quotes: parsedQuotes.length > 0 ? parsedQuotes : ['此刻之外，别无生命。'],
      dailyPractices:
        parsedPractices.length > 0
          ? parsedPractices
          : ['每日精读一页，合上书后静坐三息体会其中的静默。'],
      difficulty,
      tags: parsedTags.length > 0 ? parsedTags : ['个人藏书', '当下觉察'],
    };

    store.addCustomBook(newBookPayload);
    audioEngine.playGentleChime();
    resetForm();
    setShowAddForm(false);
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 || categoryFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7 animate-zen-fade-up">
      {/* Editorial Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[var(--border-subtle)]">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[var(--accent-primary)] font-medium">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Wisdom Library · 典籍宝库</span>
          </div>
          <h1 className="font-serif-zh text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
            以经典为灯，照亮此刻的清明
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            收录东西方关于当下觉察、心流专注与心智自由的传世之作。每卷皆附心理时间拆解、核心章旨与日常落地清单。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              已内化{' '}
              <strong className="font-mono-num text-[var(--text-primary)]">
                {stats.internalized}
              </strong>
            </span>
            <span className="opacity-30">|</span>
            <span>
              精读中{' '}
              <strong className="font-mono-num text-[var(--text-primary)]">
                {stats.reading}
              </strong>
            </span>
            <span className="opacity-30">|</span>
            <span>
              共{' '}
              <strong className="font-mono-num text-[var(--text-primary)]">
                {stats.total}
              </strong>{' '}
              卷
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-[var(--accent-primary)] text-white hover:opacity-90 transition-all shadow-[var(--shadow-soft)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>收录我的书籍</span>
          </button>
        </div>
      </header>

      {/* Search & Filter Controls */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row gap-3.5 items-stretch lg:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="检索书名、作者、关键词或心智主题…"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="清除搜索"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Reading Status Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] self-start lg:self-auto overflow-x-auto max-w-full">
            {STATUS_FILTERS.map((sf) => {
              const active = statusFilter === sf.value;
              return (
                <button
                  key={sf.value}
                  type="button"
                  onClick={() => setStatusFilter(sf.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/60'
                  }`}
                >
                  {sf.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setCategoryFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-[13px] font-medium whitespace-nowrap border transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] shadow-[var(--shadow-soft)]'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-full ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {categoryCounts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bookshelf Grid */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/60 py-16 px-6 text-center space-y-3">
          <BookMarked className="w-8 h-8 text-[var(--text-muted)] mx-auto opacity-70" />
          <p className="font-serif-zh text-base text-[var(--text-primary)]">
            未找到符合当前筛选条件的典籍
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            可以调整关键词或状态筛选，或点击右上角收录你自己的私藏好书。
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              重置全部筛选
            </button>
          )}
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBooks.map((book) => {
            const status = getStatus(book.id);
            const statusInfo = STATUS_META[status];
            const hasNote = Boolean(store.state.bookNotes[book.id]?.trim());

            return (
              <article
                key={book.id}
                onClick={() => setSelectedBookId(book.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedBookId(book.id);
                  }
                }}
                className="group zen-surface rounded-2xl overflow-hidden flex flex-col cursor-pointer hover:-translate-y-0.5 hover:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
              >
                {/* Bespoke Minimalist Book-Cover Visual */}
                <div
                  className="relative px-5 pt-5 pb-4 border-b border-[var(--border-subtle)] overflow-hidden"
                  style={{
                    background: `linear-gradient(145deg, ${book.coverAccent}16 0%, var(--bg-surface-elevated) 62%, ${book.coverAccent}0c 100%)`,
                  }}
                >
                  {/* Tactile vertical book spine accent */}
                  <div
                    className="absolute inset-y-0 left-0 w-1.5 transition-all group-hover:w-2"
                    style={{ backgroundColor: book.coverAccent }}
                  />
                  <div className="absolute inset-y-0 left-2.5 w-px bg-[var(--border-subtle)] opacity-70" />

                  <div className="pl-2.5 space-y-3">
                    {/* Top micro badges */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="text-[11px] font-medium px-2 py-0.5 rounded-full truncate"
                          style={{
                            backgroundColor: `${book.coverAccent}1a`,
                            color: book.coverAccent,
                          }}
                        >
                          {CATEGORY_LABEL_MAP[book.category]}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-subtle)]/90 text-[var(--text-secondary)] shrink-0">
                          {book.difficulty}
                        </span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${statusInfo.pillClass}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: statusInfo.dotColor }}
                        />
                        {statusInfo.label}
                      </span>
                    </div>

                    {/* Serif Book Title & Author */}
                    <div className="pt-1">
                      <h2 className="font-serif-zh text-lg sm:text-[19px] font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                        {book.title}
                      </h2>
                      {book.originalTitle && (
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)] italic truncate">
                          {book.originalTitle}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                        <span className="truncate">{book.author}</span>
                        <span className="opacity-35">·</span>
                        <span className="font-mono-num text-[var(--text-muted)] shrink-0">
                          {book.eraOrYear}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Editorial Card Body */}
                <div className="flex-1 p-5 flex flex-col justify-between gap-4 bg-[var(--bg-surface)]">
                  <p className="text-[13px] leading-[1.75] text-[var(--text-secondary)] line-clamp-2">
                    {book.tagline}
                  </p>

                  <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <div className="flex items-center gap-3 font-mono-num">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
                        {book.chapters.length} 讲精要
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Quote className="w-3 h-3 text-[var(--accent-secondary)]" />
                        {book.quotes.length} 句摘录
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {hasNote && (
                        <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                          <Feather className="w-3 h-3" />
                          批注
                        </span>
                      )}
                      <span className="text-[var(--text-secondary)] group-hover:text-[var(--accent-primary)] transition-colors font-sans-zh">
                        展卷 →
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Book Detail Editorial Modal */}
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          status={getStatus(selectedBook.id)}
          note={store.state.bookNotes[selectedBook.id] ?? ''}
          onStatusChange={(nextStatus) =>
            store.setBookStatus(selectedBook.id, nextStatus)
          }
          onNoteChange={(nextNote) => store.setBookNote(selectedBook.id, nextNote)}
          onClose={() => setSelectedBookId(null)}
        />
      )}

      {/* Add Custom Book Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-book-modal-title"
        >
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => setShowAddForm(false)}
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl overflow-hidden bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-elevated)] animate-zen-fade-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
              <div>
                <h2
                  id="add-book-modal-title"
                  className="font-serif-zh text-lg font-semibold text-[var(--text-primary)]"
                >
                  收录我的典籍
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  将对你极具启发的好书纳入个人当下书架，永久保存于本地
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="关闭收录窗口"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateBook}
              className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    书名 <span className="text-[var(--accent-secondary)]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="例如：内心的宁静"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    作者 <span className="text-[var(--accent-secondary)]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="例如：一行禅师"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    原书名（选填）
                  </span>
                  <input
                    type="text"
                    value={originalTitle}
                    onChange={(e) => setOriginalTitle(e.target.value)}
                    placeholder="Peace Is Every Step"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    分类
                  </span>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as BookItem['category'])
                    }
                    className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="mindfulness">正念觉察</option>
                    <option value="flow">心流专注</option>
                    <option value="philosophy">西方哲学</option>
                    <option value="neuroscience">脑与神经科学</option>
                    <option value="eastern">东方智慧</option>
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    阅读深度
                  </span>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as BookItem['difficulty'])
                    }
                    className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                  >
                    <option value="入门">入门</option>
                    <option value="进阶">进阶</option>
                    <option value="深修">深修</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    年代 / 出版年份
                  </span>
                  <input
                    type="text"
                    value={eraOrYear}
                    onChange={(e) => setEraOrYear(e.target.value)}
                    placeholder="例如：1991 或 先秦"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </label>

                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)] block">
                    书脊色标
                  </span>
                  <div className="flex items-center gap-2.5 pt-1">
                    {WABI_ACCENTS.map((swatch) => {
                      const selected = coverAccent === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.name}
                          onClick={() => setCoverAccent(swatch.hex)}
                          className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                            selected
                              ? 'scale-110 ring-2 ring-offset-2 ring-offset-[var(--bg-surface)] ring-[var(--text-primary)]'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  一句话题记
                </span>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="用一句话概括这本书带给你的核心触动"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  核心思想
                </span>
                <textarea
                  rows={2}
                  value={coreThesis}
                  onChange={(e) => setCoreThesis(e.target.value)}
                  placeholder="概括全书最核心的观点或心智框架…"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none resize-y"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  如何帮助回到当下（选填）
                </span>
                <textarea
                  rows={2}
                  value={timeIllusionAnalysis}
                  onChange={(e) => setTimeIllusionAnalysis(e.target.value)}
                  placeholder="这本书如何帮助你放下过去反刍或未来焦虑？"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none resize-y"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    摘录原句（每行一句）
                  </span>
                  <textarea
                    rows={3}
                    value={quotesText}
                    onChange={(e) => setQuotesText(e.target.value)}
                    placeholder="每行输入一句书中的金句…"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none resize-y"
                  />
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    日常实践清单（每行一条）
                  </span>
                  <textarea
                    rows={3}
                    value={practicesText}
                    onChange={(e) => setPracticesText(e.target.value)}
                    placeholder="每行输入一条准备践行的微习惯…"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none resize-y"
                  />
                </label>
              </div>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  标签（用逗号或空格分隔）
                </span>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="例如：呼吸 正念 专注"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </label>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-[var(--accent-primary)] text-white hover:opacity-90 transition-opacity cursor-pointer"
                >
                  收录至书架
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
