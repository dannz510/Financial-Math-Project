import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, ChevronDown, History, Sparkles } from 'lucide-react';
import {
  FORMULA_CATALOG,
  TEXTBOOK_PRESETS,
  calculateContinuousLimit,
  calculateFormula,
  formatShortVND,
  formatVND,
  getDefaultInputs,
  solveCompoundTime,
  type FormulaCode,
} from '../../engines/financialEngine.ts';
import { MathExpression } from '../MathExpression.tsx';

export interface HistoryItem {
  id: number | string;
  formulaCode: string;
  title: string;
  resultSummary: string;
  createdAt?: string;
}

interface ToolkitViewProps {
  initialTool?: FormulaCode;
  history: HistoryItem[];
  onSaveHistory: (item: {
    formulaCode: string;
    title: string;
    inputsJson: string;
    resultSummary: string;
  }) => void;
  isDark: boolean;
}

export function ToolkitView({
  initialTool = 'FIN-03',
  history,
  onSaveHistory,
  isDark,
}: ToolkitViewProps) {
  const [selectedCode, setSelectedCode] = useState<FormulaCode>(initialTool);
  const [inputsByTool, setInputsByTool] = useState<Record<string, Record<string, number>>>(() => ({
    [initialTool]: getDefaultInputs(initialTool),
  }));

  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advPrincipal, setAdvPrincipal] = useState(100_000_000);
  const [advTarget, setAdvTarget] = useState(200_000_000);
  const [advRate, setAdvRate] = useState(8);
  const [advYears, setAdvYears] = useState(10);

  const limitRes = useMemo(
    () => calculateContinuousLimit(advPrincipal, advRate, advYears),
    [advPrincipal, advRate, advYears],
  );
  const invTimeRes = useMemo(
    () => solveCompoundTime(advPrincipal, advTarget, advRate, 12),
    [advPrincipal, advTarget, advRate],
  );

  const meta = useMemo(
    () => FORMULA_CATALOG.find((f) => f.code === selectedCode) ?? FORMULA_CATALOG[2],
    [selectedCode],
  );

  const currentInputs = inputsByTool[selectedCode] ?? getDefaultInputs(selectedCode);
  const result = useMemo(
    () => calculateFormula(selectedCode, currentInputs),
    [selectedCode, currentInputs],
  );

  const updateField = (key: string, val: number) => {
    setInputsByTool((prev) => ({
      ...prev,
      [selectedCode]: {
        ...(prev[selectedCode] ?? getDefaultInputs(selectedCode)),
        [key]: val,
      },
    }));
  };

  const handleSelectTool = (code: FormulaCode) => {
    setSelectedCode(code);
    setAiText(null);
    setAiError(null);
    setActivePresetNote(null);
    if (!inputsByTool[code]) {
      setInputsByTool((prev) => ({ ...prev, [code]: getDefaultInputs(code) }));
    }
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = TEXTBOOK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedCode(preset.formulaCode);
    setInputsByTool((prev) => ({ ...prev, [preset.formulaCode]: { ...preset.inputs } }));
    setActivePresetNote(preset.note);
    setAiText(null);
    setAiError(null);
  };

  const handleExplainAI = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: meta.title,
          formulaLatex: result.latexSubstituted,
          resultSummary: `${result.primaryLabel}: ${result.primaryFormatted} (${result.subtitle})`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể lấy lời giải thích.');
      setAiText(data.explanation);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setAiLoading(false);
    }
  };

  const axisColor = isDark ? '#7C879E' : '#6C768C';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(16,19,31,0.08)';
  const isPercentChart = selectedCode === 'FIN-06';

  return (
    <div className="space-y-6 pb-12">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <div className="kicker">Bộ công cụ tính toán</div>
        <h1 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium tracking-tight">
          9 máy tính tài chính chuẩn xác
        </h1>
      </div>

      {/* One-Click Textbook Presets Bar */}
      <div className="surface-card p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--text-primary)]">Nạp nhanh đề mẫu SGK & Chuyên đề</span>
          <span className="text-[var(--text-muted)]">Bấm 1 chạm để kiểm chứng số liệu thực tế</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TEXTBOOK_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleLoadPreset(p.id)}
              className="btn-secondary px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
            >
              {p.label}
            </button>
          ))}
        </div>
        {activePresetNote && (
          <p className="text-xs text-[var(--text-secondary)] pt-1 border-t border-[var(--border-subtle)]">
            {activePresetNote}
          </p>
        )}
      </div>

      {/* Tool Selector Strip */}
      <div className="flex flex-wrap gap-1.5">
        {FORMULA_CATALOG.map((tool) => {
          const active = tool.code === selectedCode;
          return (
            <button
              key={tool.code}
              type="button"
              onClick={() => handleSelectTool(tool.code)}
              className={`px-3 py-1.5 text-[12.5px] rounded-[8px] border transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'nav-item-active border-[var(--border-highlight)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium'
              }`}
            >
              <span className="font-mono text-[11px] opacity-65 mr-1.5">{tool.code}</span>
              {tool.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Calculator Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Controls */}
        <section className="lg:col-span-4 surface-card p-6 space-y-5">
          <div>
            <div className="text-xs text-[var(--text-muted)]">
              {meta.code} · {meta.lessonGroup}
            </div>
            <h2 className="mt-1 font-editorial text-xl font-medium">{meta.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{meta.summary}</p>
          </div>

          <div className="space-y-4">
            {meta.fields.map((field) => {
              const val = currentInputs[field.key] ?? field.defaultValue;
              return (
                <div key={field.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label htmlFor={`field-${field.key}`} className="font-medium text-[var(--text-primary)]">
                      {field.label}
                    </label>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {field.isPercent ? `= ${(val / 100).toFixed(4)}` : field.unit}
                    </span>
                  </div>
                  <input
                    id={`field-${field.key}`}
                    type="number"
                    min={field.min}
                    max={field.max * 5}
                    step={field.step}
                    value={val}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      if (Number.isFinite(next)) updateField(field.key, next);
                    }}
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)] transition-colors"
                  />
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={Math.min(field.max, Math.max(field.min, val))}
                    onChange={(e) => updateField(field.key, Number(e.target.value))}
                    className="fin-slider w-full"
                  />
                  <p className="text-[11px] text-[var(--text-muted)]">{field.description}</p>
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() =>
                onSaveHistory({
                  formulaCode: meta.code,
                  title: meta.shortTitle,
                  inputsJson: JSON.stringify(currentInputs),
                  resultSummary: `${result.primaryFormatted} · ${result.subtitle}`,
                })
              }
              className="accent-btn w-full py-2.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookmarkPlus className="h-4 w-4" />
              Lưu vào lịch sử tính toán
            </button>
            <button
              type="button"
              onClick={handleExplainAI}
              disabled={aiLoading}
              className="w-full py-2.5 text-xs font-semibold rounded-xl border border-[var(--border-highlight)] hover:bg-[var(--bg-elevated)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 accent-text" />
              {aiLoading ? 'Đang phân tích...' : 'Giải thích sâu bằng AI'}
            </button>
          </div>
        </section>

        {/* 3-Layer Output Panel + Chart */}
        <section className="lg:col-span-8 space-y-5">
          {/* Layer 1: Primary Result */}
          <div className="surface-card p-6 lg:p-7">
            <div className="text-xs text-[var(--text-muted)]">
              {result.primaryLabel}
            </div>
            <div className="mt-1 font-display-num text-3xl sm:text-5xl font-medium accent-text whitespace-nowrap overflow-x-auto">
              {result.primaryFormatted}
            </div>
            <div className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)]">
              {result.subtitle}
            </div>

            <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-4 gap-4">
              {result.breakdown.map((b) => (
                <div key={b.label} className="min-w-0">
                  <div className="text-xs text-[var(--text-muted)]">{b.label}</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums whitespace-nowrap">{b.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Layer 2: Formula & Substituted Step (non-clipped horizontal scroll) */}
          <div className="surface-card p-6 grid grid-cols-1 xl:grid-cols-2 gap-6 xl:divide-x divide-[var(--border-subtle)]">
            <div className="overflow-x-auto pb-1 min-w-0">
              <div className="text-xs font-medium text-[var(--text-muted)] mb-2">
                Công thức tổng quát
              </div>
              <MathExpression latex={result.latexGeneral} display />
            </div>
            <div className="xl:pl-6 overflow-x-auto pb-1 min-w-0">
              <div className="text-xs font-medium text-[var(--text-muted)] mb-2">
                Thay số trực tiếp
              </div>
              <MathExpression latex={result.latexSubstituted} display className="text-sm" />
            </div>
            <div className="xl:col-span-2 pt-3 border-t border-[var(--border-subtle)] text-[11.5px] text-[var(--text-muted)]">
              Lưu ý làm tròn: Tính toán lõi bằng Decimal.js (độ chính xác cao), chỉ làm tròn kết quả cuối đến đồng VND gần nhất hoặc 2 chữ số thập phân với tỷ lệ phần trăm. Kéo ngang khung công thức trên màn hình nhỏ để xem trọn vế phải.
            </div>
          </div>

          {/* Layer 3: Plain-Vietnamese Interpretation + Chart */}
          <div className="surface-card p-6 space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-bold">Diễn giải thực tế</h3>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                {result.interpretation.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="accent-text font-bold">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[var(--text-muted)] pt-1">
                Giả định mô hình: {result.assumptions}
              </p>
            </div>

            {aiError && (
              <div className="rounded-xl px-4 py-3 text-xs border border-red-500/30 bg-red-500/10 text-red-400">
                {aiError}
              </div>
            )}

            {aiText && (
              <div className="surface-elevated p-4 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider accent-text font-semibold">
                  Giải thích bổ sung từ giảng viên AI
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line">{aiText}</p>
              </div>
            )}

            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={result.chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="toolLime" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isDark ? '#C6F36B' : '#65A30D'} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={isDark ? '#C6F36B' : '#65A30D'} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={60} />
                  <Tooltip
                    formatter={(val) =>
                      isPercentChart ? formatVND(Number(val ?? 0)) : formatVND(Number(val ?? 0))
                    }
                    contentStyle={{
                      backgroundColor: isDark ? '#171C2A' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(16,19,31,0.12)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="primary"
                    name={result.chartSeriesLabels.primary}
                    stroke={isDark ? '#C6F36B' : '#65A30D'}
                    strokeWidth={2.5}
                    fill="url(#toolLime)"
                  />
                  {result.chartSeriesLabels.secondary && (
                    <Area
                      type="monotone"
                      dataKey="secondary"
                      name={result.chartSeriesLabels.secondary}
                      stroke={isDark ? '#A78BFA' : '#7C3AED'}
                      strokeWidth={2}
                      fill="transparent"
                    />
                  )}
                  {result.chartSeriesLabels.tertiary && (
                    <Area
                      type="monotone"
                      dataKey="tertiary"
                      name={result.chartSeriesLabels.tertiary}
                      stroke={isDark ? '#FF8B6A' : '#EA580C'}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="transparent"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* Collapsible Advanced Math Panel: Continuous Limit (e) & Inverse Time (t) */}
      <section className="surface-card overflow-hidden">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--bg-elevated)]/40 transition-colors"
        >
          <div>
            <div className="text-sm font-bold">Bài toán nâng cao: Giới hạn liên tục (e) & Tìm thời gian (t)</div>
            <div className="text-xs text-[var(--text-muted)]">
              So sánh ghép lãi n = 1…365 → ∞ và giải phương trình mũ bằng logarit tự nhiên ln.
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
              advancedOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {advancedOpen && (
          <div className="px-6 pb-6 pt-4 border-t border-[var(--border-subtle)] space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">Vốn ban đầu P (₫)</span>
                <input type="number" step={10_000_000} value={advPrincipal} onChange={(e) => setAdvPrincipal(Math.max(1_000_000, Number(e.target.value)))} className="w-full h-9 px-3 rounded-[8px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">Mục tiêu A (₫)</span>
                <input type="number" step={10_000_000} value={advTarget} onChange={(e) => setAdvTarget(Math.max(1_000_000, Number(e.target.value)))} className="w-full h-9 px-3 rounded-[8px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">Lãi suất r (%/năm)</span>
                <input type="number" step={0.5} value={advRate} onChange={(e) => setAdvRate(Math.max(0.5, Number(e.target.value)))} className="w-full h-9 px-3 rounded-[8px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">Số năm t (bảng e)</span>
                <input type="number" step={1} value={advYears} onChange={(e) => setAdvYears(Math.max(1, Number(e.target.value)))} className="w-full h-9 px-3 rounded-[8px] font-mono border border-[var(--border-subtle)] bg-[var(--bg-elevated)]" />
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 surface-elevated p-4 space-y-2.5">
                <div className="text-xs font-mono uppercase text-[var(--text-muted)]">Giải tìm thời gian (t)</div>
                <div className="overflow-x-auto">
                  <MathExpression latex="t = \\frac{\\ln(A/P)}{n\\ln(1 + r/n)}" display={false} />
                </div>
                {invTimeRes.valid ? (
                  <>
                    <div className="font-display-num text-3xl font-medium accent-text whitespace-nowrap">
                      {invTimeRes.years.toFixed(2).replace('.', ',')} năm
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Tương đương khoảng <strong>{invTimeRes.months} tháng</strong> (ghép lãi hàng tháng).
                    </div>
                    {invTimeRes.rule72ApproxYears !== null && (
                      <div className="text-xs text-[var(--text-muted)]">
                        Đối chiếu quy tắc 72: ≈ {invTimeRes.rule72ApproxYears.toFixed(2).replace('.', ',')} năm.
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-amber-500">Vui lòng nhập mục tiêu A lớn hơn vốn gốc P.</p>
                )}
              </div>

              <div className="lg:col-span-7 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-mono uppercase text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Tần suất n</th>
                      <th className="py-2 px-3 text-right">APY / EAR</th>
                      <th className="py-2 pl-3 text-right">Giá trị sau {advYears} năm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {limitRes.rows.map((r) => (
                      <tr key={r.label} className={`border-b border-[var(--border-subtle)]/50 ${r.n === null ? 'bg-[var(--accent-soft)]/40 font-semibold' : ''}`}>
                        <td className="py-2 pr-3 whitespace-nowrap">{r.label}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">{r.apyPct.toFixed(3).replace('.', ',')}%</td>
                        <td className="py-2 pl-3 text-right font-mono tabular-nums whitespace-nowrap accent-text">{formatVND(r.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Saved Calculation History */}
      {history.length > 0 && (
        <section className="surface-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <History className="h-4 w-4 accent-secondary-text" />
            Lịch sử tính toán gần đây ({history.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="surface-elevated p-3.5 text-xs">
                <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                  <span>{item.formulaCode}</span>
                  <span>{item.title}</span>
                </div>
                <div className="mt-1 font-semibold tabular-nums">{item.resultSummary}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
