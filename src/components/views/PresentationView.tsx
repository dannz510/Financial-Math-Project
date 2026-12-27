import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateFormula,
  formatShortVND,
  formatVND,
  generateComparisonSeries,
} from '../../engines/financialEngine.ts';
import { MathExpression } from '../MathExpression.tsx';
import { FinancialGrowth3D } from '../three/FinancialGrowth3D.tsx';

interface PresentationViewProps {
  onExit: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  fundIncome: number;
  fundExpense: number;
  fundBalance: number;
}

const SLIDE_TITLES = [
  'Mở đầu · FINMATH 12',
  'Bài 5 · Lãi kép vs Lãi đơn',
  'Mô hình 3D trực tiếp',
  'Bài 5 · Lạm phát & Lãi suất thực',
  'Bài 6 · Vay trả góp & Thẻ tín dụng',
  'Bài 7 · Sổ Quỹ Lớp 12A1',
  'Tổng kết & Thảo luận',
];

const PRESENTER_NOTES = [
  'Chào thầy cô và cả lớp. Hôm nay nhóm 03 lớp 12A1 mang đến FINMATH 12 — biến công thức khô khan thành mô hình trực quan sống động.',
  'Kéo thử thanh lãi suất từ 6% lên 12% để cả lớp thấy đường cong lãi kép tách hẳn khỏi đường thẳng lãi đơn từ năm thứ 7 trở đi!',
  'Xoay sa bàn 3D trực tiếp: cột xanh lime là lãi kép, đường tím là lãi đơn, còn đường cam là sức mua tiền mặt bị lạm phát bào mòn.',
  'Nhấn mạnh phương trình Fisher: nếu gửi 6% mà lạm phát 4%, lãi suất thực chỉ còn ~1,92%, không phải 2%.',
  'Nhắc lại cái bẫy thẻ tín dụng 25–35%/năm và cách ngân hàng tính khoản trả góp đều hàng tháng.',
  'Minh họa trực tiếp lỗi Excel A6 → F17 mà nhóm phát hiện trong file quỹ lớp 12A1 và cách tính tự động 100%.',
  'Cảm ơn thầy cô và các bạn! Mời mọi người tự trải nghiệm công cụ tính toán và đấu trường luyện tập ngay trên web.',
];

export function PresentationView({
  onExit,
  isDark,
  onToggleTheme,
  fundIncome,
  fundExpense,
  fundBalance,
}: PresentationViewProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Live interactive presentation state backed by the single Calculation Engine
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(15);
  const [inflation, setInflation] = useState(4);

  const series = useMemo(
    () => generateComparisonSeries(100_000_000, rate, inflation, years, 12),
    [rate, inflation, years],
  );
  const fisher = useMemo(
    () => calculateFormula('FIN-06', { rPct: rate, gPct: inflation }),
    [rate, inflation],
  );
  const loanSample = useMemo(
    () => calculateFormula('FIN-07', { V: 200_000_000, rPct: 10.5, n: 36 }),
    [],
  );

  useEffect(() => {
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setSlideIdx((i) => Math.min(SLIDE_TITLES.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col"
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      {/* Clean Presenter Top Bar */}
      <header className="h-14 px-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-editorial text-lg font-semibold tracking-tight whitespace-nowrap">
            FinMath <span className="italic accent-text">12</span>
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
            {SLIDE_TITLES[slideIdx]}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] mr-2 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            {mm}:{ss}
          </div>
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            title="Ẩn/hiện ghi chú thuyết trình"
          >
            {showNotes ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            title="Chuyển Sáng / Tối"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:inline-flex p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            title="Toàn màn hình"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
          >
            <X className="h-4 w-4" />
            Thoát
          </button>
        </div>
      </header>

      {/* Main Slide Canvas */}
      <main className="flex-1 overflow-y-auto flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-5xl">
          {slideIdx === 0 && (
            <div className="text-center space-y-6">
              <div className="kicker">
                Lớp 12A1 · Nhóm 03 · Chuyên đề Toán học
              </div>
              <h1 className="font-editorial text-5xl sm:text-7xl font-medium tracking-[-0.03em] leading-[1.04]">
                FinMath <span className="italic accent-text">12</span>
              </h1>
              <p className="max-w-2xl mx-auto text-lg sm:text-xl text-[var(--text-secondary)] leading-relaxed">
                Biến những công thức tài chính khô khan thành trải nghiệm mô phỏng trực quan 2D, 3D và thực hành sổ quỹ thật.
              </p>
              <div className="pt-4 inline-flex flex-wrap justify-center gap-4 text-sm text-[var(--text-muted)]">
                <span>Khám phá</span>
                <span aria-hidden="true">→</span>
                <span>Mô phỏng</span>
                <span aria-hidden="true">→</span>
                <span>Tính toán</span>
                <span aria-hidden="true">→</span>
                <span>Quản lý quỹ</span>
              </div>
            </div>
          )}

          {slideIdx === 1 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                    Mô hình trực tiếp · 100 triệu đồng
                  </div>
                  <h2 className="mt-1 text-3xl sm:text-4xl font-bold">
                    Lãi kép: <span className="accent-text">{formatShortVND(series[series.length - 1]?.compound ?? 0)} ₫</span>
                  </h2>
                </div>
                <MathExpression latex="A = P\left(1+\frac{r}{n}\right)^{nt}" className="text-xl" />
              </div>

              <div className="surface-card p-6 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series}>
                    <CartesianGrid stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(16,19,31,0.08)'} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: isDark ? '#A9B2C5' : '#475066' }} />
                    <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 12, fill: isDark ? '#A9B2C5' : '#475066' }} width={64} />
                    <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} />
                    <Area type="monotone" dataKey="compound" name="Lãi kép" stroke="#C6F36B" strokeWidth={3} fill="#C6F36B" fillOpacity={0.18} />
                    <Area type="monotone" dataKey="simple" name="Lãi đơn" stroke="#A78BFA" strokeWidth={2.5} fill="transparent" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <label className="surface-card p-4 text-sm block">
                  <div className="flex justify-between mb-2">
                    <span>Lãi suất năm</span>
                    <strong className="font-mono accent-text">{rate}%</strong>
                  </div>
                  <input type="range" min={1} max={18} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <label className="surface-card p-4 text-sm block">
                  <div className="flex justify-between mb-2">
                    <span>Số năm tích lũy</span>
                    <strong className="font-mono accent-text">{years} năm</strong>
                  </div>
                  <input type="range" min={3} max={25} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="fin-slider w-full" />
                </label>
              </div>
            </div>
          )}

          {slideIdx === 2 && (
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold">
                Sa bàn tăng trưởng 3D — kéo chuột để xoay trước lớp
              </h2>
              <FinancialGrowth3D
                principal={100_000_000}
                ratePct={rate}
                inflationPct={inflation}
                years={years}
                isDark={isDark}
                compact
                onChangeParams={(p) => {
                  if (p.ratePct !== undefined) setRate(p.ratePct);
                  if (p.inflationPct !== undefined) setInflation(p.inflationPct);
                  if (p.years !== undefined) setYears(p.years);
                }}
              />
            </div>
          )}

          {slideIdx === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-5">
                <div className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                  Phương trình Fisher
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                  Đừng để con số danh nghĩa đánh lừa bạn.
                </h2>
                <div className="surface-card p-5">
                  <MathExpression latex="r_{\text{real}} = \frac{r - g}{1 + g}" display className="text-2xl" />
                </div>
                <label className="block text-sm">
                  <div className="flex justify-between mb-1">
                    <span>Tỷ lệ lạm phát (g)</span>
                    <strong className="font-mono accent-tertiary-text">{inflation}%/năm</strong>
                  </div>
                  <input type="range" min={0} max={15} step={0.2} value={inflation} onChange={(e) => setInflation(Number(e.target.value))} className="fin-slider w-full" />
                </label>
              </div>
              <div className="surface-card p-8 text-center space-y-3">
                <div className="text-sm text-[var(--text-muted)]">
                  Lãi suất danh nghĩa {rate}% · Lạm phát {inflation}%
                </div>
                <div className="font-display-num text-6xl font-bold tabular-nums accent-text">
                  {fisher.primaryFormatted}
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  {fisher.interpretation[0]}
                </p>
              </div>
            </div>
          )}

          {slideIdx === 4 && (
            <div className="space-y-6">
              <h2 className="text-3xl sm:text-4xl font-bold">Vay trả góp & Thẻ tín dụng</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="surface-card p-7 space-y-4">
                  <div className="font-mono text-xs uppercase tracking-wider accent-text">
                    Vay mua xe 200tr · 10,5%/năm · 36 tháng
                  </div>
                  <MathExpression latex="M = V\frac{i}{1-(1+i)^{-n}}" display className="text-xl" />
                  <div className="font-display-num text-4xl font-bold tabular-nums">
                    {loanSample.primaryFormatted} / tháng
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {loanSample.interpretation[1]}
                  </p>
                </div>
                <div className="surface-card p-7 space-y-4">
                  <div className="font-mono text-xs uppercase tracking-wider accent-tertiary-text">
                    Cảnh báo thẻ tín dụng
                  </div>
                  <div className="font-display-num text-4xl font-bold tabular-nums accent-tertiary-text">
                    25% – 35% / năm
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Miễn lãi tối đa 45 ngày khi trả đủ 100%. Nếu chỉ trả mức tối thiểu hoặc quá hạn, lãi suất kép tính theo từng ngày sẽ nhanh chóng đẩy dư nợ vượt tầm kiểm soát.
                  </p>
                </div>
              </div>
            </div>
          )}

          {slideIdx === 5 && (
            <div className="space-y-6">
              <div className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                Ứng dụng thực tế · Học kỳ I 2026–2027
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold">Quỹ Lớp 12A1 — Minh bạch từng đồng</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="surface-card p-7">
                  <div className="text-xs text-[var(--text-muted)]">Tổng thu (5 khoản)</div>
                  <div className="mt-2 font-display-num text-3xl font-bold tabular-nums text-emerald-500">
                    {formatVND(fundIncome)}
                  </div>
                </div>
                <div className="surface-card p-7">
                  <div className="text-xs text-[var(--text-muted)]">Tổng chi (8 khoản)</div>
                  <div className="mt-2 font-display-num text-3xl font-bold tabular-nums accent-tertiary-text">
                    {formatVND(fundExpense)}
                  </div>
                </div>
                <div className="surface-card p-7">
                  <div className="text-xs text-[var(--text-muted)]">Số dư thực tế</div>
                  <div className="mt-2 font-display-num text-3xl font-bold tabular-nums accent-text">
                    {formatVND(fundBalance)}
                  </div>
                </div>
              </div>
              <div className="surface-elevated p-5 text-sm text-[var(--text-secondary)]">
                Phát hiện & sửa lỗi công thức bảng tính gốc: ô Tổng thu (A6) trỏ nhầm <code className="font-mono">F18</code> → đã chuẩn hóa thành tính trực tiếp từ toàn bộ dòng giao dịch gốc (<code className="font-mono">=F17</code>).
              </div>
            </div>
          )}

          {slideIdx === 6 && (
            <div className="text-center space-y-6">
              <h2 className="text-4xl sm:text-6xl font-bold">Cảm ơn thầy cô & cả lớp!</h2>
              <p className="max-w-xl mx-auto text-lg text-[var(--text-secondary)]">
                Toán học không chỉ nằm trên trang giấy — nó giúp chúng ta đưa ra những quyết định tài chính tỉnh táo mỗi ngày.
              </p>
              <button
                type="button"
                onClick={onExit}
                className="accent-btn px-7 py-3.5 text-sm cursor-pointer"
              >
                Quay về nền tảng FINMATH 12
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Presenter Notes + Slide Controls */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-5 py-3 shrink-0 space-y-2">
        {showNotes && (
          <div className="max-w-5xl mx-auto text-xs text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Ghi chú người thuyết trình:</strong>{' '}
            {PRESENTER_NOTES[slideIdx]}
          </div>
        )}
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Slide trước
          </button>

          <div className="flex items-center gap-1.5">
            {SLIDE_TITLES.map((t, i) => (
              <button
                key={t}
                type="button"
                onClick={() => setSlideIdx(i)}
                aria-label={t}
                className="h-2 rounded-full transition-all cursor-pointer"
                style={{
                  width: i === slideIdx ? 28 : 8,
                  backgroundColor: i === slideIdx ? 'var(--accent-primary)' : 'var(--border-subtle)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={slideIdx === SLIDE_TITLES.length - 1}
            onClick={() => setSlideIdx((i) => Math.min(SLIDE_TITLES.length - 1, i + 1))}
            className="accent-btn inline-flex items-center gap-1 px-4 py-2 text-xs disabled:opacity-40 cursor-pointer"
          >
            Slide tiếp
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
