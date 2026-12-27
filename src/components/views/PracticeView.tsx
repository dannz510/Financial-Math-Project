import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  CALC_CHALLENGES,
  CASE_STUDIES,
  QUIZ_QUESTIONS,
} from '../../data/knowledgeCatalog.ts';

type PracticeTab = 'quiz' | 'calc' | 'case';

interface PracticeViewProps {
  xp: number;
  streakDays: number;
  onRecordAttempt: (attempt: {
    questionId: string;
    questionType: 'quiz' | 'calculation' | 'case-study';
    isCorrect: boolean;
    score: number;
    xpEarned: number;
  }) => void;
}

export function PracticeView({ xp, streakDays, onRecordAttempt }: PracticeViewProps) {
  const [tab, setTab] = useState<PracticeTab>('quiz');

  // Quiz step-by-step runner state
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [selectedOpts, setSelectedOpts] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState<Record<string, boolean>>({});

  // Calculation step-by-step runner state
  const [calcStarted, setCalcStarted] = useState(false);
  const [calcIdx, setCalcIdx] = useState(0);
  const [calcDone, setCalcDone] = useState(false);
  const [calcInputs, setCalcInputs] = useState<Record<string, string>>({});
  const [calcResults, setCalcResults] = useState<Record<string, { ok: boolean; msg: string }>>({});

  // Case study Rubric AI (gemini-decision-2) state
  const [activeCaseIdx, setActiveCaseIdx] = useState(0);
  const [caseAnswer, setCaseAnswer] = useState('');
  const [scoring, setScoring] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [rubricResult, setRubricResult] = useState<{
    scoreOutOf10: number;
    levelLabel: string;
    confidence: number;
    hasMathReasoningProb: number;
    hasRiskAwarenessProb: number;
    recommendationQuality: string;
    xpEarned: number;
  } | null>(null);

  const level = Math.floor(xp / 120) + 1;
  const activeCase = CASE_STUDIES[activeCaseIdx];

  const handleCheckQuiz = (qId: string, correctIdx: number, qXp: number) => {
    const picked = selectedOpts[qId];
    if (picked === undefined || quizChecked[qId]) return;
    const ok = picked === correctIdx;
    setQuizChecked((prev) => ({ ...prev, [qId]: true }));
    onRecordAttempt({
      questionId: qId,
      questionType: 'quiz',
      isCorrect: ok,
      score: ok ? 100 : 0,
      xpEarned: ok ? qXp : 5,
    });
  };

  const handleCheckCalc = (id: string, expected: number, tol: number, unit: string, cXp: number) => {
    const raw = (calcInputs[id] ?? '').replace(/[^\d.,-]/g, '').replace(',', '.');
    const num = Number(raw);
    if (!Number.isFinite(num) || raw === '') return;
    const ok = Math.abs(num - expected) <= tol;
    setCalcResults((prev) => ({
      ...prev,
      [id]: {
        ok,
        msg: ok
          ? `Chính xác! Đáp án chuẩn: ${expected.toLocaleString('vi-VN')} ${unit} (+${cXp} XP)`
          : `Chưa khớp (sai số cho phép ±${tol.toLocaleString('vi-VN')}). Đáp án chuẩn: ${expected.toLocaleString('vi-VN')} ${unit}`,
      },
    }));
    onRecordAttempt({
      questionId: id,
      questionType: 'calculation',
      isCorrect: ok,
      score: ok ? 100 : 20,
      xpEarned: ok ? cXp : 5,
    });
  };

  const handleScoreCaseStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (caseAnswer.trim().length < 10) {
      setScoreError('Vui lòng trình bày lập luận tối thiểu 10 ký tự.');
      return;
    }
    setScoring(true);
    setScoreError(null);
    setRubricResult(null);
    try {
      const res = await fetch('/api/ai/score-case-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: activeCase.scenario,
          rubricGuide: activeCase.rubricGuide,
          studentAnswer: caseAnswer.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể chấm điểm.');
      setRubricResult(data);
      onRecordAttempt({
        questionId: activeCase.id,
        questionType: 'case-study',
        isCorrect: data.scoreOutOf10 >= 6.5,
        score: data.scoreOutOf10 * 10,
        xpEarned: data.xpEarned,
      });
    } catch (err) {
      setScoreError(err instanceof Error ? err.message : 'Lỗi chấm điểm tự động.');
    } finally {
      setScoring(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="kicker">Đấu trường luyện tập</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium tracking-tight">
            Rèn kỹ năng và chấm điểm tự động
          </h1>
        </div>

        {/* Gamified XP & Streak strip */}
        <div data-tour="practice-xp" className="flex items-center gap-4 px-4 py-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[13px]">
          <div className="flex items-center gap-1.5 font-medium">
            <Award className="h-4 w-4 accent-text" />
            <span>Cấp {level} · {xp} XP</span>
          </div>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <div className="flex items-center gap-1.5 font-medium">
            <Flame className="h-4 w-4 accent-tertiary-text" />
            <span>{streakDays} ngày liên tiếp</span>
          </div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div data-tour="practice-tabs" className="flex flex-wrap gap-0.5 p-1 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] w-fit">
        {([
          { id: 'quiz', label: `Trắc nghiệm (${QUIZ_QUESTIONS.length})` },
          { id: 'calc', label: `Tính nhanh (${CALC_CHALLENGES.length})` },
          { id: 'case', label: 'Tình huống & Rubric' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 text-[12.5px] rounded-[7px] transition-all whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'segment-active' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Multiple Choice Quiz — Step-by-step runner */}
      {tab === 'quiz' && (() => {
        const total = QUIZ_QUESTIONS.length;
        const quizCorrectCount = QUIZ_QUESTIONS.filter(
          (q) => quizChecked[q.id] && selectedOpts[q.id] === q.correctIndex,
        ).length;
        const quizXpTotal = QUIZ_QUESTIONS.reduce((sum, q) => {
          if (!quizChecked[q.id]) return sum;
          return sum + (selectedOpts[q.id] === q.correctIndex ? q.xp : 5);
        }, 0);

        const resetQuiz = () => {
          setQuizStarted(true);
          setQuizIdx(0);
          setQuizDone(false);
          setSelectedOpts({});
          setQuizChecked({});
        };

        if (!quizStarted) {
          return (
            <div className="surface-card p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
              <div className="mx-auto w-14 h-14 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
                <Award className="h-7 w-7 accent-text" />
              </div>
              <div className="space-y-1.5">
                <div className="kicker">Trắc nghiệm nhanh · Từng câu một</div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium">
                  Sẵn sàng thử sức {total} câu trắc nghiệm?
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Hệ thống hiển thị lần lượt từng câu, giải thích ngay khi bạn trả lời và tổng kết điểm số + XP khi hoàn tất.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono text-[var(--text-muted)]">
                <span className="px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  {total} câu hỏi
                </span>
                <span className="px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  Chấm điểm thang 10
                </span>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setQuizStarted(true)}
                  className="accent-btn inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Bắt đầu luyện tập
                </button>
              </div>
            </div>
          );
        }

        if (quizDone) {
          const score10 = ((quizCorrectCount / Math.max(1, total)) * 10).toFixed(1).replace('.', ',');
          return (
            <div className="surface-card p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
                <Trophy className="h-8 w-8 text-emerald-500" />
              </div>
              <div className="space-y-1">
                <div className="kicker">Hoàn thành bài trắc nghiệm</div>
                <h2 className="font-editorial text-3xl font-semibold">
                  Tổng điểm: <span className="accent-text">{score10} / 10</span>
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Bạn trả lời đúng <strong>{quizCorrectCount}/{total}</strong> câu hỏi.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto text-xs font-mono">
                <div className="surface-elevated p-3">
                  <div className="text-[var(--text-muted)]">Số câu đúng</div>
                  <div className="mt-1 text-lg font-bold text-emerald-500">{quizCorrectCount}/{total}</div>
                </div>
                <div className="surface-elevated p-3">
                  <div className="text-[var(--text-muted)]">XP nhận được</div>
                  <div className="mt-1 text-lg font-bold accent-text">+{quizXpTotal} XP</div>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={resetQuiz}
                  className="accent-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Làm lại từ đầu
                </button>
                <button
                  type="button"
                  onClick={() => setTab('calc')}
                  className="btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                >
                  Chuyển sang Tính nhanh
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        }

        const q = QUIZ_QUESTIONS[quizIdx];
        const picked = selectedOpts[q.id];
        const checked = quizChecked[q.id];
        const ok = checked && picked === q.correctIndex;
        const pct = Math.round(((quizIdx + (checked ? 1 : 0)) / total) * 100);

        return (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
                <span>Câu {quizIdx + 1} / {total} · {q.chapter}</span>
                <span className="accent-text font-semibold">Đúng: {quizCorrectCount} · +{q.xp} XP</span>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden bg-[var(--border-subtle)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: 'var(--accent-primary)' }}
                />
              </div>
            </div>

            <div className="surface-card p-5 sm:p-6 space-y-4">
              <h3 className="text-base sm:text-lg font-bold leading-snug">{q.prompt}</h3>
              <div className="space-y-2.5">
                {q.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isRightOpt = optIdx === q.correctIndex;
                  let cls = 'border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]';
                  if (checked) {
                    if (isRightOpt) cls = 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500 font-medium';
                    else if (isPicked) cls = 'border-red-500/60 bg-red-500/10 text-red-400';
                  } else if (isPicked) {
                    cls = 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] font-semibold';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={checked}
                      onClick={() => setSelectedOpts((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`w-full text-left px-4 py-3 text-xs sm:text-sm rounded-xl border transition-colors cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {!checked ? (
                <button
                  type="button"
                  disabled={picked === undefined}
                  onClick={() => handleCheckQuiz(q.id, q.correctIndex, q.xp)}
                  className="accent-btn px-5 py-2.5 text-xs sm:text-sm cursor-pointer disabled:opacity-40"
                >
                  Kiểm tra đáp án
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="surface-elevated p-3.5 text-xs sm:text-[13px] space-y-1">
                    <div className={`font-bold flex items-center gap-1.5 ${ok ? 'text-emerald-500' : 'text-red-400'}`}>
                      {ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {ok ? `Chính xác! +${q.xp} XP` : 'Chưa chính xác (+5 XP cố gắng)'}
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">{q.explanation}</p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (quizIdx + 1 < total) setQuizIdx((i) => i + 1);
                        else setQuizDone(true);
                      }}
                      className="accent-btn inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                    >
                      {quizIdx + 1 < total ? 'Câu tiếp theo' : 'Xem tổng kết điểm'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Calculation Challenges — Step-by-step runner */}
      {tab === 'calc' && (() => {
        const total = CALC_CHALLENGES.length;
        const calcCorrectCount = CALC_CHALLENGES.filter((c) => calcResults[c.id]?.ok).length;
        const calcXpTotal = CALC_CHALLENGES.reduce((sum, c) => {
          const r = calcResults[c.id];
          if (!r) return sum;
          return sum + (r.ok ? c.xp : 5);
        }, 0);

        const resetCalc = () => {
          setCalcStarted(true);
          setCalcIdx(0);
          setCalcDone(false);
          setCalcInputs({});
          setCalcResults({});
        };

        if (!calcStarted) {
          return (
            <div className="surface-card p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
              <div className="mx-auto w-14 h-14 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
                <Sparkles className="h-7 w-7 accent-text" />
              </div>
              <div className="space-y-1.5">
                <div className="kicker">Thực hành bấm máy tính · Từng bài một</div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium">
                  Thử thách {total} bài toán tài chính thực tế
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Gồm các bài lãi kép, vay trả góp ô tô 500tr, chiết khấu PV và đề Sở GD&amp;ĐT Nghệ An (Anh Hùng).
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setCalcStarted(true)}
                  className="accent-btn inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Bắt đầu tính nhanh
                </button>
              </div>
            </div>
          );
        }

        if (calcDone) {
          const score10 = ((calcCorrectCount / Math.max(1, total)) * 10).toFixed(1).replace('.', ',');
          return (
            <div className="surface-card p-6 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
              <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
                <Trophy className="h-8 w-8 text-emerald-500" />
              </div>
              <div className="space-y-1">
                <div className="kicker">Hoàn thành phần tính nhanh</div>
                <h2 className="font-editorial text-3xl font-semibold">
                  Tổng điểm: <span className="accent-text">{score10} / 10</span>
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Bạn giải đúng <strong>{calcCorrectCount}/{total}</strong> bài toán tài chính.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto text-xs font-mono">
                <div className="surface-elevated p-3">
                  <div className="text-[var(--text-muted)]">Số bài đúng</div>
                  <div className="mt-1 text-lg font-bold text-emerald-500">{calcCorrectCount}/{total}</div>
                </div>
                <div className="surface-elevated p-3">
                  <div className="text-[var(--text-muted)]">XP nhận được</div>
                  <div className="mt-1 text-lg font-bold accent-text">+{calcXpTotal} XP</div>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={resetCalc}
                  className="accent-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Làm lại
                </button>
                <button
                  type="button"
                  onClick={() => setTab('case')}
                  className="btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                >
                  Sang Tình huống &amp; Rubric
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        }

        const c = CALC_CHALLENGES[calcIdx];
        const res = calcResults[c.id];
        const pct = Math.round(((calcIdx + (res ? 1 : 0)) / total) * 100);

        return (
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
                <span>Bài toán {calcIdx + 1} / {total} · {c.chapter}</span>
                <span className="accent-text font-semibold">Đúng: {calcCorrectCount} · +{c.xp} XP</span>
              </div>
              <div className="h-2 w-full rounded-full overflow-hidden bg-[var(--border-subtle)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: 'var(--accent-primary)' }}
                />
              </div>
            </div>

            <div className="surface-card p-6 space-y-4">
              <p className="text-base sm:text-lg font-semibold leading-relaxed">{c.prompt}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  disabled={Boolean(res)}
                  value={calcInputs[c.id] ?? ''}
                  onChange={(e) => setCalcInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                  placeholder={`Nhập kết quả (${c.unit})...`}
                  className="flex-1 min-w-0 h-11 px-3.5 font-mono text-sm rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
                />
                {!res && (
                  <button
                    type="button"
                    onClick={() => handleCheckCalc(c.id, c.expectedValue, c.tolerance, c.unit, c.xp)}
                    className="accent-btn px-5 h-11 text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Chấm điểm
                  </button>
                )}
              </div>
              <div className="text-xs text-[var(--text-muted)] font-mono break-words leading-relaxed">
                Gợi ý công thức: {c.formulaHint}
              </div>
              {res && (
                <div className="space-y-3">
                  <div
                    className={`rounded-[8px] px-4 py-3 text-xs sm:text-[13px] font-medium border whitespace-normal leading-relaxed ${
                      res.ok
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                        : 'border-orange-500/40 bg-orange-500/10 text-orange-500'
                    }`}
                  >
                    {res.msg}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (calcIdx + 1 < total) setCalcIdx((i) => i + 1);
                        else setCalcDone(true);
                      }}
                      className="accent-btn inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm cursor-pointer"
                    >
                      {calcIdx + 1 < total ? 'Bài tiếp theo' : 'Xem tổng kết điểm'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Case Study Rubric Evaluation via gemini-decision-2 */}
      {tab === 'case' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-3">
            {CASE_STUDIES.map((cs, idx) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => {
                  setActiveCaseIdx(idx);
                  setRubricResult(null);
                  setScoreError(null);
                }}
                className={`w-full text-left surface-card p-5 transition-colors cursor-pointer ${
                  idx === activeCaseIdx ? 'border-[var(--accent-primary)]' : ''
                }`}
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Tình huống {idx + 1} · +{cs.xp} XP
                </div>
                <div className="mt-1 font-bold text-sm">{cs.title}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 surface-card p-6 space-y-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Đề bài tình huống
              </div>
              <h2 className="mt-1 text-xl font-bold">{activeCase.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeCase.scenario}
              </p>
            </div>

            <div className="surface-elevated p-3.5 text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Tiêu chí chấm điểm:</strong>{' '}
              {activeCase.rubricGuide}
            </div>

            <form onSubmit={handleScoreCaseStudy} className="space-y-3">
              <textarea
                rows={5}
                value={caseAnswer}
                onChange={(e) => setCaseAnswer(e.target.value)}
                placeholder="Trình bày phân tích, tính toán và quyết định tài chính của bạn..."
                className="w-full p-3.5 text-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={scoring}
                  className="accent-btn inline-flex items-center gap-2 px-5 py-2.5 text-xs cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {scoring ? 'Đang chấm rubric...' : 'Chấm điểm bằng AI Rubric'}
                </button>
              </div>
            </form>

            {scoreError && (
              <div className="rounded-xl px-4 py-3 text-xs border border-red-500/30 bg-red-500/10 text-red-400">
                {scoreError}
              </div>
            )}

            {rubricResult && (
              <div className="surface-elevated p-5 space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Điểm Rubric (Decisions API)
                    </div>
                    <div className="font-display-num text-4xl font-bold tabular-nums accent-text">
                      {rubricResult.scoreOutOf10} / 10
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="font-semibold text-emerald-500">+{rubricResult.xpEarned} XP nhận được</div>
                    <div className="text-[var(--text-muted)]">
                      Độ tự tin: {Math.round(rubricResult.confidence * 100)}%
                    </div>
                  </div>
                </div>
                <p className="text-sm font-medium">{rubricResult.levelLabel}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div className="surface-card p-3">
                    <div className="text-[var(--text-muted)]">Lập luận toán học</div>
                    <div className="mt-1 font-mono font-bold tabular-nums">
                      {Math.round(rubricResult.hasMathReasoningProb * 100)}%
                    </div>
                  </div>
                  <div className="surface-card p-3">
                    <div className="text-[var(--text-muted)]">Nhận diện rủi ro</div>
                    <div className="mt-1 font-mono font-bold tabular-nums">
                      {Math.round(rubricResult.hasRiskAwarenessProb * 100)}%
                    </div>
                  </div>
                  <div className="surface-card p-3">
                    <div className="text-[var(--text-muted)]">Độ khả thi giải pháp</div>
                    <div className="mt-1 font-semibold">
                      {rubricResult.recommendationQuality === 'rat_hop_ly'
                        ? 'Rất hợp lý'
                        : rubricResult.recommendationQuality === 'can_bo_sung'
                          ? 'Cần bổ sung'
                          : 'Cần điều chỉnh'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
