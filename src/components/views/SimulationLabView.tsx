import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Box, Clock, LineChart as LineChartIcon, SlidersHorizontal } from 'lucide-react';
import {
  calculateFormula,
  formatShortVND,
  formatVND,
  generateComparisonSeries,
} from '../../engines/financialEngine.ts';
import { FinancialGrowth3D } from '../three/FinancialGrowth3D.tsx';
import { LessonModels3D } from '../three/LessonModels3D.tsx';

type LabTab = '3d' | 'bai5' | 'bai6' | 'bai7' | 'compare' | 'whatif' | 'loan';

export function SimulationLabView({ isDark }: { isDark: boolean }) {
  const [tab, setTab] = useState<LabTab>('3d');

  // Shared parameters synced across 3D scene, Time Machine & 2D charts
  const [principal, setPrincipal] = useState(100_000_000);
  const [ratePct, setRatePct] = useState(8);
  const [inflationPct, setInflationPct] = useState(4);
  const [years, setYears] = useState(15);
  const [compounding, setCompounding] = useState(12);
  const [scrubYear, setScrubYear] = useState(15);

  // What-if scenario B & C
  const [scenarioBRate, setScenarioBRate] = useState(11);
  const [scenarioCRate, setScenarioCRate] = useState(14);

  // Loan amortization parameters
  const [loanAmount, setLoanAmount] = useState(250_000_000);
  const [loanRate, setLoanRate] = useState(10.5);
  const [loanMonths, setLoanMonths] = useState(48);

  const series = useMemo(
    () => generateComparisonSeries(principal, ratePct, inflationPct, years, compounding),
    [principal, ratePct, inflationPct, years, compounding],
  );

  const clampedScrub = Math.min(scrubYear, years);
  const snap = series[clampedScrub] ?? series[series.length - 1];

  const whatIfData = useMemo(() => {
    const a = generateComparisonSeries(principal, ratePct, inflationPct, years, compounding);
    const b = generateComparisonSeries(principal, scenarioBRate, inflationPct, years, compounding);
    const c = generateComparisonSeries(principal, scenarioCRate, inflationPct, years, compounding);
    return a.map((row, idx) => ({
      label: row.label,
      base: row.compound,
      b: b[idx]?.compound ?? 0,
      c: c[idx]?.compound ?? 0,
    }));
  }, [principal, ratePct, scenarioBRate, scenarioCRate, inflationPct, years, compounding]);

  const loanResult = useMemo(
    () => calculateFormula('FIN-07', { V: loanAmount, rPct: loanRate, n: loanMonths }),
    [loanAmount, loanRate, loanMonths],
  );

  const axisColor = isDark ? '#7C879E' : '#6C768C';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(16,19,31,0.08)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#171C2A' : '#FFFFFF',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(16,19,31,0.12)',
    borderRadius: 12,
    fontSize: 12,
  };

  const tabs: Array<{ id: LabTab; label: string; icon: typeof Box }> = [
    { id: '3d', label: 'Mặt cong 3D', icon: Box },
    { id: 'bai5', label: '3D Bài 5 · CPI', icon: Box },
    { id: 'bai6', label: '3D Bài 6 · Trả góp', icon: Box },
    { id: 'bai7', label: '3D Bài 7 · PV', icon: Box },
    { id: 'compare', label: 'Time Machine', icon: Clock },
    { id: 'whatif', label: 'What-If', icon: SlidersHorizontal },
    { id: 'loan', label: 'Biểu đồ vay', icon: LineChartIcon },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="kicker">Phòng mô phỏng</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium tracking-tight">
            Mô phỏng tương tác 2D và 3D
          </h1>
        </div>

        <div data-tour="sandbox-mode-tabs" className="flex flex-wrap items-center gap-0.5 p-1 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] rounded-[7px] transition-all whitespace-nowrap cursor-pointer ${
                  active ? 'segment-active' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Per-Lesson 3D Scenes (Bài 5, 6, 7) */}
      {(tab === 'bai5' || tab === 'bai6' || tab === 'bai7') && (
        <div data-tour="sandbox-stage">
          <LessonModels3D
            mode={tab}
            isDark={isDark}
            principal={principal}
            ratePct={ratePct}
            inflationPct={inflationPct}
            years={years}
          />
        </div>
      )}

      {/* 3D Interactive Three.js Stage */}
      {tab === '3d' && (
        <div data-tour="sandbox-stage" className="space-y-5">
          <FinancialGrowth3D
            principal={principal}
            ratePct={ratePct}
            inflationPct={inflationPct}
            years={years}
            compoundingPerYear={compounding}
            isDark={isDark}
            onChangeParams={(patch) => {
              if (patch.principal !== undefined) setPrincipal(patch.principal);
              if (patch.ratePct !== undefined) setRatePct(patch.ratePct);
              if (patch.inflationPct !== undefined) setInflationPct(patch.inflationPct);
              if (patch.years !== undefined) {
                setYears(patch.years);
                setScrubYear(patch.years);
              }
            }}
          />

          <div className="border-y border-[var(--border-subtle)] py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-[var(--border-subtle)]">
            <div className="lg:pr-6">
              <div className="text-xs text-[var(--text-muted)]">Vốn ban đầu (P)</div>
              <div className="mt-1.5 font-display-num text-2xl font-medium">
                {formatShortVND(principal)} ₫
              </div>
              <input
                type="range"
                min={10_000_000}
                max={1_000_000_000}
                step={10_000_000}
                value={principal}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                className="fin-slider w-full mt-3"
              />
            </div>

            <div className="lg:px-6">
              <div className="text-xs text-[var(--text-muted)]">Lãi kép sau {years} năm</div>
              <div className="mt-1.5 font-display-num text-2xl font-medium accent-text">
                {formatShortVND(series[series.length - 1]?.compound ?? 0)} ₫
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Ghép lãi {compounding} lần/năm
              </div>
            </div>

            <div className="lg:px-6">
              <div className="text-xs text-[var(--text-muted)]">Lãi đơn (đường tím)</div>
              <div className="mt-1.5 font-display-num text-2xl font-medium accent-secondary-text">
                {formatShortVND(series[series.length - 1]?.simple ?? 0)} ₫
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Chênh lệch: +{formatShortVND((series[series.length - 1]?.compound ?? 0) - (series[series.length - 1]?.simple ?? 0))}
              </div>
            </div>

            <div className="lg:pl-6">
              <div className="text-xs text-[var(--text-muted)]">Sức mua tiền mặt (đường cam)</div>
              <div className="mt-1.5 font-display-num text-2xl font-medium accent-tertiary-text">
                {formatShortVND(series[series.length - 1]?.cashAfterInflation ?? 0)} ₫
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Lạm phát {inflationPct.toFixed(1)}%/năm
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Time Machine & Compound vs Simple vs Inflation */}
      {tab === 'compare' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 surface-card p-6 space-y-5">
            <h2 className="text-lg font-bold">Thông số mô phỏng</h2>
            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Vốn ban đầu (P)</span>
                <span className="font-mono font-semibold tabular-nums">{formatShortVND(principal)} ₫</span>
              </div>
              <input
                type="range"
                min={10_000_000}
                max={1_000_000_000}
                step={10_000_000}
                value={principal}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                className="fin-slider w-full"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Lãi suất danh nghĩa (r)</span>
                <span className="font-mono font-semibold tabular-nums">{ratePct.toFixed(1)}%/năm</span>
              </div>
              <input
                type="range"
                min={0}
                max={22}
                step={0.5}
                value={ratePct}
                onChange={(e) => setRatePct(Number(e.target.value))}
                className="fin-slider w-full"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Lạm phát trung bình (g)</span>
                <span className="font-mono font-semibold tabular-nums">{inflationPct.toFixed(1)}%/năm</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.2}
                value={inflationPct}
                onChange={(e) => setInflationPct(Number(e.target.value))}
                className="fin-slider w-full"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Kỳ hạn (t)</span>
                <span className="font-mono font-semibold tabular-nums">{years} năm</span>
              </div>
              <input
                type="range"
                min={3}
                max={30}
                step={1}
                value={years}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  setYears(y);
                  setScrubYear(Math.min(scrubYear, y));
                }}
                className="fin-slider w-full"
              />
            </label>

            <div className="space-y-2 text-xs">
              <div className="text-[var(--text-secondary)]">Tần suất ghép lãi (n)</div>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 4, 12].map((nVal) => (
                  <button
                    key={nVal}
                    type="button"
                    onClick={() => setCompounding(nVal)}
                    className={`py-1.5 rounded-lg font-mono font-semibold cursor-pointer ${
                      compounding === nVal
                        ? 'accent-btn'
                        : 'border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {nVal === 1 ? 'Năm' : nVal === 2 ? '6T' : nVal === 4 ? 'Quý' : 'Tháng'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 surface-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Cỗ máy thời gian — Năm {clampedScrub}</h2>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Kéo thanh trượt bên dưới để tua thời gian
              </span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series.slice(0, clampedScrub + 1)} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="labLime" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C6F36B" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#C6F36B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={62} />
                  <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="compound" name="Lãi kép" stroke={isDark ? '#C6F36B' : '#65A30D'} strokeWidth={2.5} fill="url(#labLime)" />
                  <Area type="monotone" dataKey="simple" name="Lãi đơn" stroke={isDark ? '#A78BFA' : '#7C3AED'} strokeWidth={2} fill="transparent" />
                  <Area type="monotone" dataKey="cashAfterInflation" name="Tiền mặt sau lạm phát" stroke={isDark ? '#FF8B6A' : '#EA580C'} strokeWidth={2} strokeDasharray="5 4" fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Time Machine Scrubber */}
            <div className="surface-elevated p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span>Năm 0</span>
                <span className="accent-text font-bold">Đang xem: Năm {clampedScrub}</span>
                <span>Năm {years}</span>
              </div>
              <input
                type="range"
                min={0}
                max={years}
                step={1}
                value={clampedScrub}
                onChange={(e) => setScrubYear(Number(e.target.value))}
                className="fin-slider w-full"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                <div>
                  <div className="text-[var(--text-muted)]">Lãi kép</div>
                  <div className="font-mono font-bold tabular-nums accent-text">{formatShortVND(snap?.compound ?? 0)} ₫</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Lãi đơn</div>
                  <div className="font-mono font-bold tabular-nums accent-secondary-text">{formatShortVND(snap?.simple ?? 0)} ₫</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Thực (đã trừ lạm phát)</div>
                  <div className="font-mono font-bold tabular-nums">{formatShortVND(snap?.realCompound ?? 0)} ₫</div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Giữ tiền mặt</div>
                  <div className="font-mono font-bold tabular-nums accent-tertiary-text">{formatShortVND(snap?.cashAfterInflation ?? 0)} ₫</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* What-If Studio */}
      {tab === 'whatif' && (
        <div className="surface-card p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="surface-elevated p-4 text-xs block">
              <div className="flex justify-between mb-1.5">
                <span className="font-semibold">Kịch bản A (Thận trọng)</span>
                <span className="font-mono accent-text font-bold">{ratePct.toFixed(1)}%</span>
              </div>
              <input type="range" min={1} max={20} step={0.5} value={ratePct} onChange={(e) => setRatePct(Number(e.target.value))} className="fin-slider w-full" />
              <div className="mt-2 font-mono text-sm font-bold tabular-nums">
                {formatShortVND(whatIfData[whatIfData.length - 1]?.base ?? 0)} ₫
              </div>
            </label>
            <label className="surface-elevated p-4 text-xs block">
              <div className="flex justify-between mb-1.5">
                <span className="font-semibold">Kịch bản B (Cân bằng)</span>
                <span className="font-mono accent-secondary-text font-bold">{scenarioBRate.toFixed(1)}%</span>
              </div>
              <input type="range" min={1} max={20} step={0.5} value={scenarioBRate} onChange={(e) => setScenarioBRate(Number(e.target.value))} className="fin-slider w-full" />
              <div className="mt-2 font-mono text-sm font-bold tabular-nums">
                {formatShortVND(whatIfData[whatIfData.length - 1]?.b ?? 0)} ₫
              </div>
            </label>
            <label className="surface-elevated p-4 text-xs block">
              <div className="flex justify-between mb-1.5">
                <span className="font-semibold">Kịch bản C (Tăng trưởng)</span>
                <span className="font-mono accent-tertiary-text font-bold">{scenarioCRate.toFixed(1)}%</span>
              </div>
              <input type="range" min={1} max={25} step={0.5} value={scenarioCRate} onChange={(e) => setScenarioCRate(Number(e.target.value))} className="fin-slider w-full" />
              <div className="mt-2 font-mono text-sm font-bold tabular-nums">
                {formatShortVND(whatIfData[whatIfData.length - 1]?.c ?? 0)} ₫
              </div>
            </label>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={whatIfData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={64} />
                <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="base" name={`Kịch bản A (${ratePct}%)`} stroke={isDark ? '#C6F36B' : '#65A30D'} strokeWidth={2.5} fill="transparent" />
                <Area type="monotone" dataKey="b" name={`Kịch bản B (${scenarioBRate}%)`} stroke={isDark ? '#A78BFA' : '#7C3AED'} strokeWidth={2.5} fill="transparent" />
                <Area type="monotone" dataKey="c" name={`Kịch bản C (${scenarioCRate}%)`} stroke={isDark ? '#FF8B6A' : '#EA580C'} strokeWidth={2.5} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Loan Amortization Visualizer */}
      {tab === 'loan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 surface-card p-6 space-y-5">
            <h2 className="text-lg font-bold">Thiết lập khoản vay</h2>
            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Số tiền vay (V)</span>
                <span className="font-mono font-semibold tabular-nums">{formatShortVND(loanAmount)} ₫</span>
              </div>
              <input type="range" min={20_000_000} max={2_000_000_000} step={10_000_000} value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="fin-slider w-full" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Lãi suất năm (r)</span>
                <span className="font-mono font-semibold tabular-nums">{loanRate.toFixed(1)}%/năm</span>
              </div>
              <input type="range" min={0} max={24} step={0.5} value={loanRate} onChange={(e) => setLoanRate(Number(e.target.value))} className="fin-slider w-full" />
            </label>
            <label className="block text-xs">
              <div className="flex justify-between mb-1.5">
                <span className="text-[var(--text-secondary)]">Kỳ hạn vay (n)</span>
                <span className="font-mono font-semibold tabular-nums">{loanMonths} tháng</span>
              </div>
              <input type="range" min={6} max={180} step={6} value={loanMonths} onChange={(e) => setLoanMonths(Number(e.target.value))} className="fin-slider w-full" />
            </label>

            <div className="surface-elevated p-4 space-y-2">
              {loanResult.breakdown.map((b) => (
                <div key={b.label} className="flex justify-between text-xs gap-2">
                  <span className="text-[var(--text-secondary)]">{b.label}</span>
                  <span className="font-mono font-semibold tabular-nums">{b.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 surface-card p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold">Cơ cấu gốc & lãi qua từng kỳ thanh toán</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Nhận xét: Những kỳ đầu tiền lãi (cam) chiếm tỷ trọng lớn, càng về sau tiền gốc (xanh lime) tăng dần.
              </p>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={loanResult.chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={60} />
                  <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="secondary" name="Gốc trả tháng này" stackId="a" fill={isDark ? '#C6F36B' : '#65A30D'} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="tertiary" name="Lãi trả tháng này" stackId="a" fill={isDark ? '#FF8B6A' : '#EA580C'} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
