import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Feather,
  Quote,
  Sparkles,
  X,
} from 'lucide-react';
import type { BookItem, ReadingStatus } from '../../types';
import { audioEngine } from '../../utils/audioEngine';

export interface BookDetailModalProps {
  book: BookItem;
  status: ReadingStatus;
  note: string;
  onStatusChange: (status: ReadingStatus) => void;
  onNoteChange: (note: string) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<BookItem['category'], string> = {
  mindfulness: '正念觉察',
  flow: '心流专注',
  philosophy: '西方哲学',
  neuroscience: '脑与神经科学',
  eastern: '东方智慧',
};

const STATUS_OPTIONS: { value: ReadingStatus; label: string; desc: string }[] = [
  { value: 'unread', label: '未读', desc: '待启卷' },
  { value: 'reading', label: '精读中', desc: '浸润中' },
  { value: 'internalized', label: '已内化', desc: '入于日常' },
];

const getPracticeStorageKey = (bookId: string) =>
  `now_sanctuary_book_practices_v1_${bookId}`;

export const BookDetailModal: React.FC<BookDetailModalProps> = ({
  book,
  status,
  note,
  onStatusChange,
  onNoteChange,
  onClose,
}) => {
  const [expandedChapters, setExpandedChapters] = useState<number[]>(() =>
    book.chapters.length > 0 ? [0] : []
  );
  const [copiedQuoteIdx, setCopiedQuoteIdx] = useState<number | null>(null);
  const [checkedPractices, setCheckedPractices] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem(getPracticeStorageKey(book.id));
      return raw ? (JSON.parse(raw) as Record<number, boolean>) : {};
    } catch {
      return {};
    }
  });

  const [draftNote, setDraftNote] = useState<string>(note);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);
  const latestNoteRef = useRef<string>(note);
  const onNoteChangeRef = useRef(onNoteChange);

  useEffect(() => {
    onNoteChangeRef.current = onNoteChange;
  }, [onNoteChange]);

  useEffect(() => {
    setDraftNote(note);
    latestNoteRef.current = note;
  }, [book.id, note]);

  useEffect(() => {
    setExpandedChapters(book.chapters.length > 0 ? [0] : []);
    try {
      const raw = localStorage.getItem(getPracticeStorageKey(book.id));
      setCheckedPractices(raw ? (JSON.parse(raw) as Record<number, boolean>) : {});
    } catch {
      setCheckedPractices({});
    }
  }, [book.id, book.chapters.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        onNoteChangeRef.current(latestNoteRef.current);
      }
    };
  }, [onClose]);

  const handleNoteInput = (value: string) => {
    setDraftNote(value);
    latestNoteRef.current = value;
    setSaveState('saving');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      onNoteChangeRef.current(value);
      saveTimerRef.current = null;
      setSaveState('saved');
    }, 420);
  };

  const toggleChapter = (index: number) => {
    setExpandedChapters((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const allChaptersExpanded =
    book.chapters.length > 0 && expandedChapters.length === book.chapters.length;

  const toggleAllChapters = () => {
    if (allChaptersExpanded) {
      setExpandedChapters([]);
    } else {
      setExpandedChapters(book.chapters.map((_, i) => i));
    }
  };

  const handleCopyQuote = async (text: string, idx: number) => {
    const formatted = `「${text}」—— ${book.author}《${book.title}》`;
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Fallback copy for restricted contexts
      const textarea = document.createElement('textarea');
      textarea.value = formatted;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedQuoteIdx(idx);
    audioEngine.playGentleChime();
    window.setTimeout(() => {
      setCopiedQuoteIdx((curr) => (curr === idx ? null : curr));
    }, 2000);
  };

  const togglePractice = (idx: number) => {
    setCheckedPractices((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      try {
        localStorage.setItem(getPracticeStorageKey(book.id), JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      if (next[idx]) {
        audioEngine.playGentleChime();
      }
      return next;
    });
  };

  const handleStatusSelect = (nextStatus: ReadingStatus) => {
    if (nextStatus === status) return;
    onStatusChange(nextStatus);
    if (nextStatus === 'internalized') {
      audioEngine.playSingingBowl('soft');
    } else {
      audioEngine.playGentleChime();
    }
  };

  const completedPracticeCount = book.dailyPractices.reduce(
    (sum, _, idx) => sum + (checkedPractices[idx] ? 1 : 0),
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
    >
      {/* Serene dimmed backdrop */}
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Editorial Reading Sheet */}
      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-[var(--shadow-elevated)] animate-zen-fade-up">
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/80 backdrop-blur-md">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
            <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>典籍精读</span>
            <span className="opacity-40">/</span>
            <span className="text-[var(--text-secondary)]">
              {CATEGORY_LABELS[book.category]}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭典籍详情"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Editorial Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 md:px-10 py-6 sm:py-8 space-y-8">
          {/* Header Hero: Cover + Title + Status */}
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            {/* Tactile Minimalist Book Cover */}
            <div
              className="relative shrink-0 w-36 sm:w-40 aspect-[3/4] rounded-xl overflow-hidden border border-[var(--border-subtle)] shadow-[var(--shadow-soft)] flex flex-col justify-between p-4 select-none"
              style={{
                background: `linear-gradient(155deg, ${book.coverAccent}1f 0%, var(--bg-surface-elevated) 68%, ${book.coverAccent}12 100%)`,
              }}
            >
              {/* Left Book Spine Accent */}
              <div
                className="absolute inset-y-0 left-0 w-2"
                style={{ backgroundColor: book.coverAccent }}
              />
              <div className="absolute inset-y-0 left-2.5 w-px bg-[var(--border-subtle)]" />

              <div className="pl-2 flex items-center justify-between">
                <span className="text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)] font-mono-num">
                  {book.eraOrYear}
                </span>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: book.coverAccent }}
                />
              </div>

              <div className="pl-2 my-auto py-2">
                <p className="font-serif-zh text-base sm:text-lg font-semibold leading-snug text-[var(--text-primary)] line-clamp-3">
                  {book.title}
                </p>
                {book.originalTitle && (
                  <p className="mt-1.5 text-[10px] leading-tight text-[var(--text-muted)] line-clamp-2 italic">
                    {book.originalTitle}
                  </p>
                )}
              </div>

              <div className="pl-2 pt-2 border-t border-[var(--border-subtle)]">
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {book.author}
                </p>
              </div>
            </div>

            {/* Metadata & Status Controls */}
            <div className="flex-1 min-w-0 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: `${book.coverAccent}1c`,
                      color: book.coverAccent,
                    }}
                  >
                    {CATEGORY_LABELS[book.category]}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                    {book.difficulty}
                  </span>
                  {book.isCustom && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border border-[var(--border-strong)] text-[var(--text-secondary)]">
                      个人收录
                    </span>
                  )}
                </div>

                <h2
                  id="book-detail-title"
                  className="font-serif-zh text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]"
                >
                  {book.title}
                </h2>
                {book.originalTitle && (
                  <p className="mt-1 text-sm text-[var(--text-muted)] italic">
                    {book.originalTitle}
                  </p>
                )}
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  {book.author}
                  <span className="mx-2 opacity-40">·</span>
                  <span className="font-mono-num">{book.eraOrYear}</span>
                </p>
              </div>

              <p className="font-serif-zh text-base text-[var(--text-secondary)] leading-relaxed border-l-2 pl-3.5 border-[var(--border-strong)]">
                {book.tagline}
              </p>

              {/* Reading Status Selector */}
              <div className="pt-1">
                <p className="text-xs text-[var(--text-muted)] mb-2">阅读内化状态</p>
                <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]/80 border border-[var(--border-subtle)]">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleStatusSelect(opt.value)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                          active
                            ? 'bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)] shadow-sm border border-[var(--border-subtle)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                        }`}
                      >
                        {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>{opt.label}</span>
                        <span className="hidden sm:inline text-[11px] opacity-65">
                          · {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {book.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {book.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--bg-canvas)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 1: Core Thesis */}
          <section className="space-y-2.5">
            <h3 className="font-serif-zh text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
              核心思想 · Core Thesis
            </h3>
            <p className="text-[15px] leading-[1.85] text-[var(--text-secondary)] bg-[var(--bg-canvas)]/70 rounded-xl p-4 sm:p-5 border border-[var(--border-subtle)]">
              {book.coreThesis}
            </p>
          </section>

          {/* Section 2: Time Illusion Analysis Callout */}
          <section
            className="rounded-xl p-5 sm:p-6 border border-[var(--border-subtle)] relative overflow-hidden"
            style={{ backgroundColor: 'var(--accent-soft)' }}
          >
            <div
              className="absolute inset-y-0 left-0 w-1"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            />
            <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-[var(--accent-primary)] mb-2">
              <Clock className="w-4 h-4" />
              <span>如何化解过去 / 未来心理时间</span>
            </div>
            <p className="font-serif-zh text-[15px] leading-[1.85] text-[var(--text-primary)]">
              {book.timeIllusionAnalysis}
            </p>
          </section>

          {/* Section 3: Core Chapters */}
          {book.chapters.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-zh text-base font-semibold text-[var(--text-primary)]">
                  核心章节精要
                  <span className="ml-2 text-xs font-normal font-mono-num text-[var(--text-muted)]">
                    {book.chapters.length} 讲
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={toggleAllChapters}
                  className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  {allChaptersExpanded ? '收起全部' : '展开全部'}
                </button>
              </div>

              <div className="space-y-2.5">
                {book.chapters.map((chapter, idx) => {
                  const isOpen = expandedChapters.includes(idx);
                  return (
                    <div
                      key={`${book.id}-ch-${idx}`}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/75 overflow-hidden transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => toggleChapter(idx)}
                        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[var(--bg-subtle)]/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-baseline gap-3 min-w-0">
                          <span className="font-mono-num text-xs text-[var(--accent-primary)] shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-serif-zh text-[15px] font-medium text-[var(--text-primary)] truncate">
                            {chapter.title}
                          </span>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-[var(--border-subtle)]/60 space-y-3 animate-zen-fade-up">
                          <p className="text-sm leading-[1.85] text-[var(--text-secondary)] pt-2">
                            {chapter.insight}
                          </p>
                          <div className="flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                            <span className="shrink-0 mt-0.5 text-[11px] font-medium px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                              核心启示
                            </span>
                            <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)] font-medium">
                              {chapter.keyTakeaway}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 4: Classic Quotes */}
          {book.quotes.length > 0 && (
            <section className="space-y-3.5">
              <h3 className="font-serif-zh text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Quote className="w-4 h-4 text-[var(--accent-secondary)]" />
                经典原句摘录
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {book.quotes.map((q, idx) => {
                  const isCopied = copiedQuoteIdx === idx;
                  return (
                    <div
                      key={`${book.id}-q-${idx}`}
                      className="group relative rounded-xl p-4 sm:p-5 bg-[var(--bg-canvas)]/75 border border-[var(--border-subtle)] flex items-start justify-between gap-4"
                    >
                      <blockquote className="font-serif-zh text-[15px] leading-[1.85] text-[var(--text-primary)] pl-3.5 border-l-2 border-[var(--accent-secondary)]/55">
                        {q}
                      </blockquote>
                      <button
                        type="button"
                        onClick={() => handleCopyQuote(q, idx)}
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                        }`}
                        title="复制原句"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>复制</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 5: Daily Practices Checklist */}
          {book.dailyPractices.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-zh text-base font-semibold text-[var(--text-primary)]">
                  日常落地实践清单
                </h3>
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  已践行 {completedPracticeCount} / {book.dailyPractices.length}
                </span>
              </div>

              <div className="space-y-2">
                {book.dailyPractices.map((practice, idx) => {
                  const checked = Boolean(checkedPractices[idx]);
                  return (
                    <button
                      key={`${book.id}-p-${idx}`}
                      type="button"
                      onClick={() => togglePractice(idx)}
                      className={`w-full text-left flex items-start gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer ${
                        checked
                          ? 'bg-[var(--accent-soft)]/70 border-[var(--accent-primary)]/25'
                          : 'bg-[var(--bg-surface-elevated)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          checked
                            ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm leading-relaxed transition-colors ${
                          checked
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {practice}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 6: Personal Notes & Reflections */}
          <section className="space-y-3 pb-2">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-zh text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Feather className="w-4 h-4 text-[var(--accent-primary)]" />
                我的读书感悟与批注
              </h3>
              <span className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                {saveState === 'saving' && '正在保存...'}
                {saveState === 'saved' && (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span className="text-[var(--accent-primary)]">已自动保存</span>
                  </>
                )}
                {saveState === 'idle' && (draftNote ? '已本地保存' : '自动保存至本地')}
              </span>
            </div>

            <textarea
              value={draftNote}
              onChange={(e) => handleNoteInput(e.target.value)}
              placeholder="写下这本书触动你的句子、它在你生活中的回响，或今天准备践行的一件小事……"
              rows={5}
              className="w-full rounded-xl p-4 text-sm leading-[1.85] bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)] transition-all resize-y"
            />
          </section>
        </div>
      </div>
    </div>
  );
};
