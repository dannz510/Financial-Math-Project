import { useState } from 'react';
import { Award, CheckCircle2, Flame, Sparkles, XCircle } from 'lucide-react';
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

  // Quiz state
  const [selectedOpts, setSelectedOpts] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState<Record<string, boolean>>({});

  // Calculation state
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

      {/* Multiple Choice Quiz */}
      {tab === 'quiz' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {QUIZ_QUESTIONS.map((q, idx) => {
            const picked = selectedOpts[q.id];
            const checked = quizChecked[q.id];
            const ok = checked && picked === q.correctIndex;
            return (
              <div key={q.id} className="surface-card p-5 space-y-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                  <span>Câu {idx + 1} · {q.chapter}</span>
                  <span className="accent-text font-semibold">+{q.xp} XP</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold leading-snug">{q.prompt}</h3>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isRightOpt = optIdx === q.correctIndex;
                    let cls = 'border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]';
                    if (checked) {
                      if (isRightOpt) cls = 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400';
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
                        className={`w-full text-left px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border transition-colors cursor-pointer ${cls}`}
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
                    className="accent-btn px-4 py-2 text-xs cursor-pointer disabled:opacity-40"
                  >
                    Kiểm tra đáp án
                  </button>
                ) : (
                  <div className="surface-elevated p-3 text-xs space-y-1">
                    <div className={`font-bold flex items-center gap-1.5 ${ok ? 'text-emerald-500' : 'text-red-400'}`}>
                      {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {ok ? `Chính xác! +${q.xp} XP` : 'Chưa chính xác (+5 XP cố gắng)'}
                    </div>
                    <p className="text-[var(--text-secondary)]">{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Calculation Challenges */}
      {tab === 'calc' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CALC_CHALLENGES.map((c, idx) => {
            const res = calcResults[c.id];
            return (
              <div key={c.id} className="surface-card p-6 space-y-4">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                  <span>Bài toán {idx + 1} · {c.chapter}</span>
                  <span className="accent-text font-semibold">+{c.xp} XP</span>
                </div>
                <p className="text-sm sm:text-base font-semibold leading-relaxed">{c.prompt}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={calcInputs[c.id] ?? ''}
                    onChange={(e) => setCalcInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    placeholder={`Nhập kết quả (${c.unit})...`}
                    className="flex-1 min-w-0 h-10 px-3 font-mono text-sm rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleCheckCalc(c.id, c.expectedValue, c.tolerance, c.unit, c.xp)}
                    className="accent-btn px-4 h-10 text-xs cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Chấm điểm
                  </button>
                </div>
                <div className="text-[11px] text-[var(--text-muted)] font-mono break-words leading-relaxed">
                  Gợi ý công thức: {c.formulaHint}
                </div>
                {res && (
                  <div
                    className={`rounded-[8px] px-3.5 py-2.5 text-xs font-medium border whitespace-normal leading-relaxed ${
                      res.ok
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                        : 'border-orange-500/40 bg-orange-500/10 text-orange-500'
                    }`}
                  >
                    {res.msg}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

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
