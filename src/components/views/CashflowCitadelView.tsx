import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CashflowCitadelScene } from '../three/CashflowCitadelScene.tsx';
import {
  STATION_INFO,
  buildCitadelChallenges,
  type ChallengeStationKey,
  type CitadelStationKey,
} from '../../game/citadelChallenges.ts';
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

export function CashflowCitadelView({
  xp,
  isDark,
  onRecordAttempt,
  onNotify,
}: CashflowCitadelViewProps) {
  const [activeStation, setActiveStation] = useState<CitadelStationKey>('overview');
  const [energy, setEnergy] = useState(100);
  const [completed, setCompleted] = useState<ChallengeStationKey[]>([]);
  const [panelOpen, setPanelOpen] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const challenges = useMemo(() => buildCitadelChallenges(), []);
  const info = STATION_INFO[activeStation];
  const isChallengeStation =
    activeStation === 'bank' || activeStation === 'inflation' || activeStation === 'dock';
  const activeChallenge = isChallengeStation ? challenges[activeStation] : null;
  const stationSolved = isChallengeStation && completed.includes(activeStation);
  const allSolved = completed.length === 3;

  const handleSelectStation = (station: CitadelStationKey) => {
    setActiveStation(station);
    setAnswerInput('');
    setFeedback(null);
    setShowHint(false);
    setPanelOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChallenge || stationSolved) return;
    const cleaned = answerInput.replace(/[^\d.,-]/g, '').replace(',', '.');
    const num = Number(cleaned);
    if (!Number.isFinite(num) || cleaned === '') {
      setFeedback({ ok: false, msg: 'Vui lòng nhập một con số hợp lệ để kiểm tra.' });
      return;
    }

    const ok = Math.abs(num - activeChallenge.expectedValue) <= activeChallenge.tolerance;
    if (ok) {
      setCompleted((prev) => Array.from(new Set([...prev, activeChallenge.station])));
      setEnergy((en) => Math.min(150, en + activeChallenge.energyGain));
      setFeedback({
        ok: true,
        msg: `Chính xác! Mở khóa trạm (+${activeChallenge.xpReward} XP, +${activeChallenge.energyGain} năng lượng).`,
      });
      onRecordAttempt({
        questionId: activeChallenge.id,
        questionType: 'calculation',
        isCorrect: true,
        score: 100,
        xpEarned: activeChallenge.xpReward,
      });
      onNotify(`Vượt trạm ${activeChallenge.title}! +${activeChallenge.xpReward} XP`);
    } else {
      setEnergy((en) => Math.max(10, en - activeChallenge.energyPenalty));
      setFeedback({
        ok: false,
        msg: `Chưa khớp (sai số ±${activeChallenge.tolerance.toLocaleString('vi-VN')} ${activeChallenge.unit}). Đã trừ ${activeChallenge.energyPenalty} năng lượng — bấm Xem gợi ý nhé!`,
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
    setCompleted([]);
    setEnergy(100);
    setActiveStation('overview');
    setAnswerInput('');
    setFeedback(null);
    setShowHint(false);
    onNotify('Đã đặt lại lượt chơi Cashflow Citadel!');
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header & Real XP HUD Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="kicker">Game 3D · Three.js Architectural Diorama</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium tracking-tight">
            Cashflow Citadel — Thành Phố Dòng Tiền
          </h1>
        </div>

        <div
          data-tour="citadel-hud-strip"
          className="flex flex-wrap items-center gap-3 px-4 py-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs sm:text-[13px]"
        >
          <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <Zap className="h-4 w-4 accent-tertiary-text" />
            Năng lượng: <strong className="font-mono">{energy}</strong>
          </span>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            Trạm vượt: <strong className="font-mono">{completed.length}/3</strong>
          </span>
          <span className="h-4 w-px bg-[var(--border-strong)]" />
          <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
            <Award className="h-4 w-4 accent-text" />
            <strong className="font-mono">{xp} XP</strong>
          </span>
        </div>
      </div>

      {/* Victory Banner */}
      {allSolved && (
        <div className="surface-card p-5 border-2 flex flex-wrap items-center justify-between gap-4" style={{ borderColor: 'var(--accent-primary)' }}>
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 accent-text shrink-0 mt-0.5" />
            <div>
              <h2 className="font-editorial text-lg font-semibold">
                Chúc mừng! Bạn đã chinh phục toàn bộ Thành Phố Dòng Tiền
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Cả 3 trạm Toán Tài Chính 12 (Lãi suất, Trả góp, Giá trị hiện tại) đều sáng đèn xanh. Năng lượng còn lại: {energy}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetGame}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Chơi lại lượt mới
          </button>
        </div>
      )}

      {/* Main 3D Stage Container */}
      <div
        data-tour="citadel-canvas"
        className="relative w-full h-[460px] sm:h-[540px] lg:h-[600px] overflow-hidden rounded-[14px] border border-[var(--border-subtle)]"
        style={{ backgroundColor: isDark ? '#0E1113' : '#F4F3EF' }}
      >
        <CashflowCitadelScene
          activeStation={activeStation}
          completedStations={completed}
          isDark={isDark}
          onSelectStation={handleSelectStation}
        />

        {/* Compact Top-Left Badge */}
        <div
          className="pointer-events-none absolute top-3 left-3 rounded-[10px] px-3 py-1.5 border border-[var(--border-subtle)] text-[11px]"
          style={{ backgroundColor: isDark ? 'rgba(18,22,26,0.92)' : 'rgba(255,255,255,0.94)' }}
        >
          Kéo xoay góc nhìn · Chạm trực tiếp vào trạm để chạy Rover
        </div>

        {/* Collapsible Station / Challenge Card (top-right on desktop, stacked neatly below controls toggle on mobile) */}
        <div
          className="absolute top-12 sm:top-3 right-3 left-3 sm:left-auto sm:w-[320px] rounded-[12px] border border-[var(--border-subtle)] shadow-lg overflow-hidden"
          style={{
            backgroundColor: isDark ? 'rgba(20,24,28,0.95)' : 'rgba(255,255,255,0.96)',
            color: 'var(--text-primary)',
          }}
        >
          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer border-b border-[var(--border-subtle)]"
          >
            <div className="min-w-0">
              <div className="text-[10.5px] font-mono uppercase tracking-wider accent-text">
                {info.tag}
              </div>
              <div className="text-sm font-bold truncate">{info.title}</div>
            </div>
            {panelOpen ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
          </button>

          {panelOpen && (
            <div className="p-4 space-y-3 max-h-[300px] sm:max-h-[420px] overflow-y-auto text-xs">
              <p className="text-[var(--text-secondary)] leading-relaxed">{info.desc}</p>

              {activeChallenge && (
                <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {stationSolved ? 'Đã vượt thử thách ✓' : 'Thử thách mở khóa trạm'}
                    </span>
                    <span className="font-mono accent-text font-semibold">
                      +{activeChallenge.xpReward} XP
                    </span>
                  </div>

                  <p className="text-[12.5px] leading-relaxed">{activeChallenge.prompt}</p>

                  {!stationSolved && (
                    <form onSubmit={handleSubmit} className="space-y-2">
                      <input
                        type="text"
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                        placeholder={`Nhập đáp án (${activeChallenge.unit})...`}
                        className="w-full h-9 px-3 rounded-[8px] font-mono text-xs border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="submit"
                          className="accent-btn flex-1 py-2 text-xs cursor-pointer whitespace-nowrap"
                        >
                          Xác nhận
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowHint((v) => !v)}
                          className="btn-secondary px-2.5 py-2 text-[11.5px] cursor-pointer whitespace-nowrap"
                        >
                          Gợi ý
                        </button>
                        <button
                          type="button"
                          onClick={() => setAnswerInput(String(activeChallenge.expectedValue))}
                          className="btn-secondary px-2.5 py-2 text-[11.5px] cursor-pointer whitespace-nowrap"
                          title="Dùng khi thuyết trình nhanh trên lớp"
                        >
                          Điền mẫu
                        </button>
                      </div>
                    </form>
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

              {activeStation === 'origin' && (
                <button
                  type="button"
                  onClick={() => handleSelectStation('bank')}
                  className="accent-btn w-full py-2 text-xs cursor-pointer"
                >
                  Xuất phát tới Trạm 1: Ngân Hàng →
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom Station Navigation Bar */}
        <div
          data-tour="citadel-station-bar"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex items-center gap-1 p-1.5 rounded-[12px] border border-[var(--border-subtle)] shadow-lg overflow-x-auto"
          style={{ backgroundColor: isDark ? 'rgba(20,24,28,0.95)' : 'rgba(255,255,255,0.96)' }}
        >
          {STATION_ORDER.map((key) => {
            const active = activeStation === key;
            const solved =
              (key === 'bank' || key === 'inflation' || key === 'dock') &&
              completed.includes(key);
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
