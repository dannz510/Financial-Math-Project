import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Search,
  Sparkles,
} from 'lucide-react';
import { LESSONS, type LessonItem } from '../../data/knowledgeCatalog.ts';
import {
  FORMULA_CATALOG,
  calculateFormula,
  getDefaultInputs,
  type FormulaCode,
} from '../../engines/financialEngine.ts';
import { MathExpression } from '../MathExpression.tsx';

interface SearchResult {
  id: string;
  type: 'lesson' | 'formula' | 'quiz';
  title: string;
  subtitle: string;
  snippet: string;
  targetView: 'learn' | 'tools' | 'practice';
  targetId: string;
  similarity: number;
}

interface LearnViewProps {
  initialLessonSlug?: string;
  completedLessons: string[];
  onToggleComplete: (slug: string, completed: boolean) => void;
  onOpenTool: (code: FormulaCode) => void;
  onOpenPractice: () => void;
}

export function LearnView({
  initialLessonSlug,
  completedLessons,
  onToggleComplete,
  onOpenTool,
  onOpenPractice,
}: LearnViewProps) {
  const [selectedSlug, setSelectedSlug] = useState(
    initialLessonSlug && LESSONS.some((l) => l.slug === initialLessonSlug)
      ? initialLessonSlug
      : LESSONS[1].slug,
  );
  const [selectedTermIdx, setSelectedTermIdx] = useState<number>(0);

  // Semantic search via gemini-embedding-2
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(null);

  const lesson: LessonItem = useMemo(
    () => LESSONS.find((l) => l.slug === selectedSlug) ?? LESSONS[0],
    [selectedSlug],
  );

  // Live right-rail mini calculator bound to lesson's formula
  const formulaMeta = useMemo(
    () => FORMULA_CATALOG.find((f) => f.code === lesson.relatedFormula)!,
    [lesson.relatedFormula],
  );

  const [miniInputs, setMiniInputs] = useState<Record<string, number>>(() =>
    getDefaultInputs(lesson.relatedFormula),
  );

  const handleSelectLesson = (slug: string) => {
    setSelectedSlug(slug);
    setSelectedTermIdx(0);
    const next = LESSONS.find((l) => l.slug === slug);
    if (next) setMiniInputs(getDefaultInputs(next.relatedFormula));
  };

  const miniResult = useMemo(
    () => calculateFormula(lesson.relatedFormula, miniInputs),
    [lesson.relatedFormula, miniInputs],
  );

  const isCompleted = completedLessons.includes(lesson.slug);

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch('/api/ai/semantic-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, topK: 5 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể tìm kiếm.');
      setSearchResults(data.results ?? []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Lỗi kết nối tìm kiếm.');
    } finally {
      setSearching(false);
    }
  };

  const chapters = ['Bài 5', 'Bài 6', 'Bài 7'] as const;

  return (
    <div className="space-y-6 pb-12">
      {/* Header + Semantic Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="kicker">Trung tâm kiến thức</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium tracking-tight">
            Kho bài học Toán Tài Chính 12
          </h1>
        </div>

        <form onSubmit={handleSemanticSearch} className="w-full lg:w-[440px] flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo ý nghĩa (vd: sợ tiền mất giá khi giữ tiền mặt)..."
              className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-card)] outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="accent-btn h-10 px-4 text-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {searching ? 'Đang tìm...' : 'Tìm kiếm'}
          </button>
        </form>
      </div>

      {searchError && (
        <div className="rounded-xl px-4 py-2.5 text-xs border border-red-500/30 bg-red-500/10 text-red-400">
          {searchError}
        </div>
      )}

      {searchResults && (
        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 accent-text" />
              Kết quả tìm kiếm ngữ nghĩa cho “{searchQuery}”
            </div>
            <button
              type="button"
              onClick={() => setSearchResults(null)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {searchResults.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  if (r.targetView === 'learn') handleSelectLesson(r.targetId);
                  else if (r.targetView === 'tools') onOpenTool(r.targetId as FormulaCode);
                  else onOpenPractice();
                  setSearchResults(null);
                }}
                className="surface-elevated p-3.5 text-left hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                  <span>{r.subtitle}</span>
                  <span className="accent-text font-semibold tabular-nums">
                    {Math.round(r.similarity * 100)}%
                  </span>
                </div>
                <div className="mt-1 text-sm font-semibold line-clamp-1">{r.title}</div>
                <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">{r.snippet}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3-Column Knowledge Hub Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Table of Contents */}
        <aside className="lg:col-span-3 surface-card p-4 space-y-5">
          {chapters.map((chapter) => {
            const items = LESSONS.filter((l) => l.chapter === chapter);
            return (
              <div key={chapter}>
                <div className="text-[11.5px] font-medium text-[var(--text-muted)] px-2.5 mb-2">
                  {chapter} · {items[0]?.chapterTitle}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const active = item.slug === lesson.slug;
                    const done = completedLessons.includes(item.slug);
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => handleSelectLesson(item.slug)}
                        className={`w-full text-left px-2.5 py-2 rounded-[8px] text-[13px] transition-colors flex items-start gap-2 cursor-pointer ${
                          active
                            ? 'nav-item-active'
                            : 'hover:bg-[var(--bg-elevated)]/70 text-[var(--text-secondary)]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--text-muted)]" />
                        )}
                        <span className="leading-snug">{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </aside>

        {/* Center: Lesson Content + Interactive Formula Explorer */}
        <article className="lg:col-span-6 surface-card p-6 lg:p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <span>{lesson.chapter}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.duration}</span>
              </div>
              <h2 className="mt-1.5 font-editorial text-2xl font-medium tracking-tight">{lesson.title}</h2>
            </div>

            <button
              type="button"
              onClick={() => onToggleComplete(lesson.slug, !isCompleted)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors whitespace-nowrap ${
                isCompleted
                  ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                  : 'accent-btn'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompleted ? 'Đã hoàn thành (+40 XP)' : 'Đánh dấu hoàn thành'}
            </button>
          </div>

          <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
            {lesson.concept}
          </p>

          {/* Learning Objectives */}
          <div className="surface-elevated p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              Mục tiêu cần nắm
            </div>
            <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
              {lesson.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <span className="accent-text font-bold">•</span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Formula Explorer */}
          <div className="surface-elevated p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Formula Explorer · Nhấn vào đại lượng để xem ý nghĩa
              </span>
              <span className="font-mono text-xs accent-text">{lesson.relatedFormula}</span>
            </div>

            <div className="py-3 text-center overflow-x-auto rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              <MathExpression latex={lesson.formulaLatex} display className="text-lg sm:text-xl" />
            </div>

            <div className="flex flex-wrap gap-2">
              {lesson.terms.map((t, idx) => (
                <button
                  key={t.symbol}
                  type="button"
                  onClick={() => setSelectedTermIdx(idx)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    selectedTermIdx === idx
                      ? 'accent-btn border-transparent'
                      : 'border-[var(--border-subtle)] hover:bg-[var(--bg-card)]'
                  }`}
                >
                  <MathExpression latex={t.symbol} /> · {t.title}
                </button>
              ))}
            </div>

            {lesson.terms[selectedTermIdx] && (
              <div className="text-sm text-[var(--text-secondary)] pt-1">
                <strong className="text-[var(--text-primary)]">
                  {lesson.terms[selectedTermIdx].title}:
                </strong>{' '}
                {lesson.terms[selectedTermIdx].detail}
              </div>
            )}
          </div>

          {/* Worked Example */}
          <div className="space-y-3">
            <h3 className="text-base font-bold">Ví dụ minh họa từng bước</h3>
            <p className="text-sm font-medium">{lesson.workedExample.problem}</p>
            <ol className="space-y-2 text-sm text-[var(--text-secondary)] list-decimal list-inside">
              {lesson.workedExample.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <div className="pt-2 text-sm font-semibold accent-text">
              Kết quả: {lesson.workedExample.answer}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] flex flex-wrap items-center justify-between gap-3">
            <span>Ghi nhớ nhanh: {lesson.keyTakeaway}</span>
            <button
              type="button"
              onClick={onOpenPractice}
              className="inline-flex items-center gap-1 font-semibold accent-secondary-text hover:underline cursor-pointer whitespace-nowrap"
            >
              Luyện bài tập ngay <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>

        {/* Right: Synchronized Mini Calculator (One Source of Truth!) */}
        <aside className="lg:col-span-3 surface-card p-5 space-y-4">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              Thử nghiệm trực tiếp · {formulaMeta.code}
            </div>
            <h3 className="mt-1 text-base font-bold">{formulaMeta.shortTitle}</h3>
          </div>

          <div className="surface-elevated p-4 text-center">
            <div className="text-[11px] text-[var(--text-muted)]">{miniResult.primaryLabel}</div>
            <div className="mt-1 font-display-num text-2xl font-bold tabular-nums accent-text">
              {miniResult.primaryFormatted}
            </div>
          </div>

          <div className="space-y-3.5">
            {formulaMeta.fields.map((field) => {
              const val = miniInputs[field.key] ?? field.defaultValue;
              return (
                <label key={field.key} className="block text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--text-secondary)]">{field.label}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {field.unit === '₫'
                        ? `${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 1)} tr`
                        : `${val} ${field.unit}`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={val}
                    onChange={(e) =>
                      setMiniInputs((prev) => ({
                        ...prev,
                        [field.key]: Number(e.target.value),
                      }))
                    }
                    className="fin-slider w-full"
                  />
                </label>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenTool(formulaMeta.code)}
            className="w-full py-2.5 text-xs font-semibold rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            Mở máy tính đầy đủ & biểu đồ
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </aside>
      </div>
    </div>
  );
}
