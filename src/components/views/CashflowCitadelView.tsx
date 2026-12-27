import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  KeyRound,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CashflowCitadelScene,
  type CelebrationEvent,
} from '../three/CashflowCitadelScene.tsx';
import {
  NEXT_STATION_MAP,
  STATION_INFO,
  buildCitadelScenarios,
  type ChallengeStationKey,
  type CitadelStationKey,
  type ScenarioId,
} from '../../game/citadelChallenges.ts';
import { sfx } from '../../game/soundFX.ts';
import { MathExpression } from '../MathExpression.tsx';

interface CashflowCitadelViewProps {
  xp: number;
  isDark: boolean;
  onRecordAttempt: (attempt: {
    questionId: string;
    questionType: 'quiz' | 'calculation' | 'case-study';
    isCorrect: boolean;
    score: number;
    xpEarned: number;
  }) => void;
  onNotify: (msg: string) => void;
}

const STATION_ORDER: CitadelStationKey[] = ['overview', 'origin', 'bank', 'inflation', 'dock'];
const SCENARIO_ORDER: ScenarioId[] = ['gift', 'anhHung', 'fund12a1'];
const CHALLENGE_STATIONS: ChallengeStationKey[] = ['bank', 'inflation', 'dock'];

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function parseVndInput(raw: string): number {
  const cleaned = raw.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned) return NaN;
  // Handle Vietnamese thousands separators: "9.995.231", "112,715,978", "9.996.000"
  const dots = (cleaned.match(/\./g) || []).length;
  const commas = (cleaned.match(/,/g) || []).length;
  if (dots > 1 && commas === 0) return Number(cleaned.replace(/\./g, ''));
  if (commas > 1 && dots === 0) return Number(cleaned.replace(/,/g, ''));
  if (dots === 1 && commas === 0 && /\.\d{3}$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, ''));
  }
  if (commas === 1 && dots === 0 && /,\d{3}$/.test(cleaned)) {
    return Number(cleaned.replace(/,/g, ''));
  }
  if (dots > 0 && commas === 1) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  return Number(cleaned.replace(',', '.'));
}

export function CashflowCitadelView({
  xp,
  isDark,
  onRecordAttempt,
  onNotify,
}: CashflowCitadelViewProps) {
  const scenarios = useMemo(() => buildCitadelScenarios(), []);

  const [scenarioId, setScenarioId] = useState<ScenarioId>('gift');
  const [activeStation, setActiveStation] = useState<CitadelStationKey>('origin');
  const [questionIdxByStation, setQuestionIdxByStation] = useState<Record<ChallengeStationKey, number>>({
    bank: 0,
    inflation: 0,
    dock: 0,
  });
  const [solvedQuestionIds, setSolvedQuestionIds] = useState<string[]>([]);
  const [wrongAttemptsByQ, setWrongAttemptsByQ] = useState<Record<string, number>>({});
  const [energy, setEnergy] = useState(100);
  const [runXp, setRunXp] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [panelOpen, setPanelOpen] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [muted, setMuted] = useState(() => sfx.isMuted());
  const [celebrationEvent, setCelebrationEvent] = useState<CelebrationEvent | null>(null);

  const scenario = scenarios[scenarioId];

  const completedStations = useMemo<ChallengeStationKey[]>(() => {
    return CHALLENGE_STATIONS.filter((st) =>
      scenario.challenges[st].every((q) => solvedQuestionIds.includes(q.id)),
    );
  }, [scenario, solvedQuestionIds]);

  const allSolved = completedStations.length === 3;
  const info = STATION_INFO[activeStation];
  const isChallengeStation =
    activeStation === 'bank' || activeStation === 'inflation' || activeStation === 'dock';
  const stationQuestions = isChallengeStation ? scenario.challenges[activeStation] : [];
  const activeQIdx = isChallengeStation ? Math.min(questionIdxByStation[activeStation], stationQuestions.length - 1) : 0;
  const activeChallenge = isChallengeStation ? stationQuestions[activeQIdx] : null;
  const currentQSolved = activeChallenge ? solvedQuestionIds.includes(activeChallenge.id) : false;
  const currentStationSolved = isChallengeStation && completedStations.includes(activeStation);
  const nextStation = NEXT_STATION_MAP[activeStation];

  // Elapsed timer stops automatically upon completing all 3 keys
  useEffect(() => {
    if (allSolved) return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [allSolved]);

  const handleToggleMute = () => {
    const next = sfx.toggleMute();
    setMuted(next);
    onNotify(next ? 'Đã tắt âm thanh hiệu ứng' : 'Đã bật âm thanh hiệu ứng');
  };

  const resetProgress = (nextScenario: ScenarioId, targetStation: CitadelStationKey = 'origin') => {
    setScenarioId(nextScenario);
    setActiveStation(targetStation);
    setQuestionIdxByStation({ bank: 0, inflation: 0, dock: 0 });
    setSolvedQuestionIds([]);
    setWrongAttemptsByQ({});
    setEnergy(100);
    setRunXp(0);
    setElapsedSec(0);
    setAnswerInput('');
    setFeedback(null);
    setShowHint(false);
    setPanelOpen(true);
  };

  const handleSwitchScenario = (nextId: ScenarioId) => {
    if (nextId === scenarioId) return;
    sfx.click();
    resetProgress(nextId, 'origin');
    onNotify(`Đã chọn kịch bản: ${scenarios[nextId].title}`);
  };

  const handleSelectStation = (station: CitadelStationKey) => {
    if (station !== activeStation) {
      if (station === 'overview') sfx.click();
      else sfx.move();
    } else {
      sfx.click();
    }
    setActiveStation(station);
    setAnswerInput('');
    setFeedback(null);
    setShowHint(false);
    setPanelOpen(true);
  };

  const handleSelectSubQuestion = (station: ChallengeStationKey, idx: number) => {
    sfx.click();
    setQuestionIdxByStation((prev) => ({ ...prev, [station]: idx }));
    setAnswerInput('');
    setFeedback(null);
    setShowHint(false);
  };

  const handleAdvanceFlow = () => {
    if (!isChallengeStation) {
      if (nextStation) handleSelectStation(nextStation);
      return;
    }

    // If current station still has an unsolved question, jump right to it!
    const nextUnsolvedIdx = stationQuestions.findIndex((q) => !solvedQuestionIds.includes(q.id));
    if (nextUnsolvedIdx !== -1 && nextUnsolvedIdx !== activeQIdx) {
      handleSelectSubQuestion(activeStation, nextUnsolvedIdx);
      return;
    }

    if (nextStation) {
      handleSelectStation(nextStation);
    } else if (allSolved) {
      sfx.click();
      setActiveStation('overview');
      setPanelOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChallenge || currentQSolved) return;

    const num = parseVndInput(answerInput);
    if (!Number.isFinite(num)) {
      sfx.wrong();
      setFeedback({ ok: false, msg: 'Vui lòng nhập một con số hợp lệ để kiểm tra nhé!' });
      return;
    }

    const ok = Math.abs(num - activeChallenge.expectedValue) <= activeChallenge.tolerance;
    if (ok) {
      const nextSolvedIds = Array.from(new Set([...solvedQuestionIds, activeChallenge.id]));
      const stationNowDone = stationQuestions.every((q) => nextSolvedIds.includes(q.id));
      const allNowDone = CHALLENGE_STATIONS.every((st) =>
        scenario.challenges[st].every((q) => nextSolvedIds.includes(q.id)),
      );

      setSolvedQuestionIds(nextSolvedIds);
      setEnergy((en) => Math.min(180, en + activeChallenge.energyGain));
      setRunXp((prev) => prev + activeChallenge.xpReward);

      if (allNowDone) {
        sfx.victory();
        setCelebrationEvent((prev) => ({ station: 'victory', seq: (prev?.seq ?? 0) + 1 }));
        onNotify(`Chúc mừng! Hoàn thành ${scenario.title} (+${activeChallenge.xpReward} XP)!`);
      } else {
        sfx.correct();
        setCelebrationEvent((prev) => ({
          station: activeChallenge.station,
          seq: (prev?.seq ?? 0) + 1,
        }));
        onNotify(
          stationNowDone
            ? `Mở khóa chìa khóa ${STATION_INFO[activeChallenge.station].shortLabel}! +${activeChallenge.xpReward} XP`
            : `Chính xác Câu ${activeQIdx + 1}/${stationQuestions.length}! +${activeChallenge.xpReward} XP`,
        );
      }

      setFeedback({
        ok: true,
        msg: `${activeChallenge.successNote} (+${activeChallenge.xpReward} XP, +${activeChallenge.energyGain} năng lượng)`,
      });

      onRecordAttempt({
        questionId: activeChallenge.id,
        questionType: 'calculation',
        isCorrect: true,
        score: 100,
        xpEarned: activeChallenge.xpReward,
      });
    } else {
      const tries = (wrongAttemptsByQ[activeChallenge.id] ?? 0);
      const quip = activeChallenge.wrongQuips[tries % activeChallenge.wrongQuips.length];
      setWrongAttemptsByQ((prev) => ({ ...prev, [activeChallenge.id]: tries + 1 }));
      setEnergy((en) => Math.max(10, en - activeChallenge.energyPenalty));
      sfx.wrong();
      setFeedback({
        ok: false,
        msg: `${quip} (Dung sai ±${activeChallenge.tolerance.toLocaleString('vi-VN')} ${activeChallenge.unit})`,
      });

      onRecordAttempt({
        questionId: activeChallenge.id,
        questionType: 'calculation',
        isCorrect: false,
        score: 20,
        xpEarned: 0,
      });
    }
  };

  const handleResetGame = () => {
    sfx.click();
    resetProgress(scenarioId, 'origin');
    onNotify('Đã đặt lại lượt chơi Cashflow Citadel!');
  };

  const hasMoreInStation =
    isChallengeStation &&
    stationQuestions.some((q, idx) => idx !== activeQIdx && !solvedQuestionIds.includes(q.id));

  const nextActionLabel = hasMoreInStation
    ? `Câu tiếp theo (${activeQIdx + 2 > stationQuestions.length ? 1 : activeQIdx + 2}/${stationQuestions.length}) →`
    : nextStation
      ? `Chạy sang ${STATION_INFO[nextStation].shortLabel} →`
      : 'Xem toàn cảnh chiến thắng';

  return (
    <div className="space-y-4 pb-12">
      {/* Header & Mission Progress HUD Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="kicker">Game 3D · {scenario.title}</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[30px] font-medium tracking-tight">
            Cashflow Citadel — Thành Phố Dòng Tiền
          </h1>
          <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)]">
            Mục tiêu: Thu thập đủ <strong>3 Chìa khóa Dòng tiền</strong> ({completedStations.length}/3) · Kịch bản: <strong>{scenario.shortLabel}</strong>
          </p>
        </div>

        <div
          data-tour="citadel-hud-strip"
          className="flex flex-wrap items-center gap-2.5 sm:gap-3 px-3.5 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs sm:text-[13px]"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
            <KeyRound className="h-3.5 w-3.5 text-amber-500" />
            <span className="font-mono">{completedStations.length}/3</span>
          </span>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="font-mono">{formatElapsed(elapsedSec)}</span>
          </span>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <Zap className="h-3.5 w-3.5 accent-tertiary-text" />
            <strong className="font-mono">{energy}</strong>
          </span>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <Award className="h-3.5 w-3.5 accent-text" />
            <strong className="font-mono">{xp} XP</strong>
          </span>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <button
            type="button"
            onClick={handleToggleMute}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] hover:bg-[var(--bg-elevated)] cursor-pointer transition-colors"
            title={muted ? 'Bật âm thanh hiệu ứng' : 'Tắt âm thanh hiệu ứng'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-[var(--text-muted)]" />
            ) : (
              <Volume2 className="h-4 w-4 accent-text" />
            )}
          </button>
        </div>
      </div>

      {/* Victory Summary Banner */}
      {allSolved && (
        <div
          className="surface-card p-5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ borderColor: 'var(--accent-primary)' }}
        >
          <div className="flex items-start gap-3">
            <Sparkles className="h-6 w-6 accent-text shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider accent-text">
                Danh hiệu mở khóa · 3/3 Chìa khóa
              </div>
              <h2 className="font-editorial text-xl font-semibold">
                {scenario.victoryBadge}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {scenario.victorySummary}
              </p>
              <div className="pt-1 flex flex-wrap gap-3 text-xs font-mono">
                <span className="accent-text font-semibold">+{runXp} XP lượt này</span>
                <span>Thời gian: {formatElapsed(elapsedSec)}</span>
                <span>Năng lượng còn: {energy}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetGame}
              className="accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Chơi lại / Đổi kịch bản
            </button>
          </div>
        </div>
      )}

      {/* Main 3D Stage Container */}
      <div
        data-tour="citadel-canvas"
        className="relative w-full h-[500px] sm:h-[560px] lg:h-[620px] overflow-hidden rounded-[14px] border border-[var(--border-subtle)]"
        style={{ backgroundColor: isDark ? '#0F1418' : '#F4F3EF' }}
      >
        <CashflowCitadelScene
          activeStation={activeStation}
          completedStations={completedStations}
          isDark={isDark}
          celebrationEvent={celebrationEvent}
          onSelectStation={handleSelectStation}
        />

        {/* Top-Left Hint Badge (hidden on small screens when card is open to avoid overlap!) */}
        <div
          className={`pointer-events-none absolute top-3 left-3 max-w-[260px] md:max-w-[calc(100%-370px)] rounded-[10px] px-3 py-1.5 border border-[var(--border-subtle)] text-[11px] leading-snug ${
            panelOpen ? 'hidden md:block' : 'block'
          }`}
          style={{ backgroundColor: isDark ? 'rgba(20,27,32,0.92)' : 'rgba(255,255,255,0.94)' }}
        >
          Kéo xoay góc nhìn · Chạm trực tiếp vào trạm để chạy Rover theo cầu nối
        </div>

        {/* Collapsible Station / Challenge Card */}
        <div
          className="absolute top-3 right-3 left-3 md:left-auto md:w-[336px] rounded-[12px] border border-[var(--border-subtle)] shadow-xl overflow-hidden"
          style={{
            backgroundColor: isDark ? 'rgba(20,26,31,0.96)' : 'rgba(255,255,255,0.97)',
            color: 'var(--text-primary)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setPanelOpen((v) => !v);
            }}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer border-b border-[var(--border-subtle)]"
          >
            <div className="min-w-0">
              <div className="text-[10.5px] font-mono uppercase tracking-wider accent-text flex items-center gap-1.5">
                <span>{activeChallenge ? activeChallenge.badge : info.tag}</span>
                {currentStationSolved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              </div>
              <div className="text-sm font-bold truncate">{info.title}</div>
            </div>
            {panelOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
          </button>

          {panelOpen && (
            <div className="p-4 space-y-3 max-h-[340px] sm:max-h-[440px] overflow-y-auto text-xs">
              <p className="text-[var(--text-secondary)] leading-relaxed">
                {scenario.stationDescs[activeStation]}
              </p>

              {/* Origin Station: 3 Scenario Picker + Start Button */}
              {activeStation === 'origin' && (
                <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                  <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                    Chọn kịch bản nhập vai:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SCENARIO_ORDER.map((id) => {
                      const active = id === scenarioId;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSwitchScenario(id)}
                          className={`px-2 py-2 rounded-[8px] text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'accent-btn border-transparent'
                              : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                          }`}
                        >
                          {scenarios[id].shortLabel}
                        </button>
                      );
                    })}
                  </div>
                  <div className="rounded-[9px] p-2.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1">
                    <div className="text-[11px] font-semibold">{scenario.tagline}</div>
                    <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                      {scenario.originBrief}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectStation('bank')}
                    className="accent-btn w-full py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Xuất phát tới Trạm 1: Ngân Hàng
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Overview Quick Launch */}
              {activeStation === 'overview' && (
                <button
                  type="button"
                  onClick={() => handleSelectStation(completedStations.length === 0 ? 'origin' : 'bank')}
                  className="accent-btn w-full py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {allSolved ? 'Chơi lại từ Trạm 0' : 'Bắt đầu hành trình'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Challenge Station (1 or 2 sub-questions) */}
              {activeChallenge && (
                <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5">
                  {stationQuestions.length > 1 && (
                    <div className="flex gap-1.5">
                      {stationQuestions.map((q, idx) => {
                        const qDone = solvedQuestionIds.includes(q.id);
                        const active = idx === activeQIdx;
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => handleSelectSubQuestion(activeChallenge.station, idx)}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-[7px] text-[11px] font-semibold border cursor-pointer transition-colors ${
                              active
                                ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {qDone && <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />}
                            <span className="truncate">Câu {idx + 1}: {q.subLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {currentQSolved ? 'Đã hoàn thành câu này ✓' : 'Thử thách mở khóa trạm'}
                    </span>
                    <span className="font-mono accent-text font-semibold whitespace-nowrap">
                      +{activeChallenge.xpReward} XP
                    </span>
                  </div>

                  <p className="text-[12.5px] leading-relaxed">{activeChallenge.prompt}</p>

                  {!currentQSolved ? (
                    <form onSubmit={handleSubmit} className="space-y-2">
                      <input
                        type="text"
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                        placeholder={`Nhập đáp án (${activeChallenge.unit}) · sai số ±10.000`}
                        className="w-full h-9 px-3 rounded-[8px] font-mono text-xs border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="submit"
                          className="accent-btn flex-1 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Xác nhận
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            setShowHint((v) => !v);
                          }}
                          className="btn-secondary px-2.5 py-2 text-[11.5px] cursor-pointer whitespace-nowrap"
                        >
                          Gợi ý
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            setAnswerInput(String(Math.round(activeChallenge.expectedValue)));
                          }}
                          className="btn-secondary px-2.5 py-2 text-[11.5px] cursor-pointer whitespace-nowrap"
                          title="Dùng khi thuyết trình nhanh trên lớp"
                        >
                          Điền mẫu
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAdvanceFlow}
                      className="accent-btn w-full py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {nextActionLabel}
                    </button>
                  )}

                  {showHint && (
                    <div className="surface-elevated p-2.5 space-y-1.5 overflow-x-auto">
                      <MathExpression latex={activeChallenge.formulaLatex} display={false} />
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {activeChallenge.hint}
                      </p>
                    </div>
                  )}

                  {feedback && (
                    <div
                      className={`rounded-[8px] p-2.5 text-[11.5px] font-medium border leading-relaxed ${
                        feedback.ok
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                          : 'border-orange-500/40 bg-orange-500/10 text-orange-500'
                      }`}
                    >
                      {feedback.msg}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Station Navigation Bar */}
        <div
          data-tour="citadel-station-bar"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex items-center gap-1 p-1.5 rounded-[12px] border border-[var(--border-subtle)] shadow-lg overflow-x-auto"
          style={{ backgroundColor: isDark ? 'rgba(20,26,31,0.96)' : 'rgba(255,255,255,0.97)' }}
        >
          {STATION_ORDER.map((key) => {
            const active = activeStation === key;
            const solved =
              (key === 'bank' || key === 'inflation' || key === 'dock') &&
              completedStations.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectStation(key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'accent-btn'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {solved && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                {STATION_INFO[key].shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
