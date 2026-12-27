import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Play,
  Presentation,
  Search,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateFormula,
  formatShortVND,
  formatVND,
} from '../../engines/financialEngine.ts';
import { LESSONS } from '../../data/knowledgeCatalog.ts';

export type AppView = 'home' | 'learn' | 'lab' | 'tools' | 'game' | 'finance' | 'practice' | 'present';

interface HomeViewProps {
  onNavigate: (view: AppView, payload?: string) => void;
  completedLessons: string[];
  xp: number;
  fundBalance: number;
  fundIncome: number;
  fundExpense: number;
  isDark: boolean;
}

const QUICK_SEARCH_TOPICS = [
  'Lãi suất gửi tiết kiệm ngân hàng hiện nay',
  'Tỷ lệ lạm phát CPI Việt Nam 2026',
  'Quy tắc 50/30/20 trong tài chính cá nhân',
];

export function HomeView({
  onNavigate,
  completedLessons,
  xp,
  fundBalance,
  fundIncome,
  fundExpense,
  isDark,
}: HomeViewProps) {
  const [previewRate, setPreviewRate] = useState(6);
  const [previewYears, setPreviewYears] = useState(10);
  const [webQuery, setWebQuery] = useState('');
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webResult, setWebResult] = useState<{
    answer: string;
    sources: Array<{ url: string; title?: string }>;
  } | null>(null);

  const previewCalc = useMemo(
    () => calculateFormula('FIN-03', { P: 100_000_000, rPct: previewRate, n: 12, t: previewYears }),
    [previewRate, previewYears],
  );

  const gainPct = (((previewCalc.primaryValue - 100_000_000) / 100_000_000) * 100).toFixed(1);
  const level = Math.floor(xp / 120) + 1;
  const levelProgress = Math.min(100, Math.round(((xp % 120) / 120) * 100));

  const chartPrimaryColor = isDark ? '#BFE87A' : '#1B5E4A';
  const chartSecondaryColor = isDark ? '#B7A5F6' : '#6D5B97';
  const chartTickColor = isDark ? '#7C8783' : '#6C7670';

  const handleWebSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? webQuery).trim();
    if (!q) return;
    setWebQuery(q);
    setWebLoading(true);
    setWebError(null);
    try {
      const res = await fetch('/api/ai/search-web', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể tra cứu dữ liệu.');
      setWebResult({ answer: data.answer, sources: data.sources ?? [] });
    } catch (err) {
      setWebError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setWebLoading(false);
    }
  };

  const chapterCards = [
    {
      index: 'Bài 5 · Luồng 4 bước',
      title: 'Tiền tệ, lãi suất và lạm phát',
      desc: 'Hoạt ảnh Tờ 100k có giọng đọc tiếng Việt, giới hạn số e, bài toán ngược logarit và trọn bộ đề Anh Hùng (Nghệ An).',
      img: '/src/assets/images/bai5_compound_inflation_1798382817411.jpg',
      slug: 'bai5',
    },
    {
      index: 'Bài 6 · Luồng 4 bước',
      title: 'Tín dụng, thẻ và khoản vay',
      desc: 'Cảnh báo 45–55 ngày miễn lãi, biểu đồ gốc/lãi chồng theo tháng và đề mẫu vay ô tô 500tr.',
      img: '/src/assets/images/bai6_credit_loan_1798382817682.jpg',
      slug: 'bai6',
    },
    {
      index: 'Bài 7 · Luồng 4 bước',
      title: 'Đầu tư và ngân sách 12A1',
      desc: 'Chiết khấu mục tiêu 100tr (ghép năm vs tháng), bộ trộn 50/30/20 bạn Đạt và dự báo sổ quỹ.',
      img: '/src/assets/images/bai7_budget_pv_1798382817355.jpg',
      slug: 'bai7',
    },
  ];

  return (
    <div className="space-y-14 pb-16">
      {/* Open-Canvas Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div className="kicker">Chuyên đề Toán Tài Chính · Lớp 12A1, Nhóm 03</div>

          <h1
            className="mt-5 font-editorial font-medium leading-[1.06] tracking-[-0.03em]"
            style={{ fontSize: 'clamp(2.5rem, 4.4vw, 3.85rem)' }}
          >
            Hiểu đồng tiền.
            <br />
            <span className="italic accent-text">Làm chủ tương lai.</span>
          </h1>

          <p className="mt-6 max-w-[56ch] text-[15.5px] leading-[1.7] text-[var(--text-secondary)]">
            Khám phá sức mạnh của lãi kép, lạm phát, vay trả góp và cách quản trị quỹ lớp 12A1
            thông qua mô hình tương tác trực quan, sa bàn 3D và bộ công cụ tính toán chính xác.
          </p>

          <div data-tour="roadmap-hero-actions" className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="accent-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Mở mô phỏng 3D
            </button>
            <button
              type="button"
              onClick={() => onNavigate('present')}
              className="btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-sm cursor-pointer whitespace-nowrap"
            >
              <Presentation className="h-4 w-4 opacity-80" />
              Chế độ trình chiếu
            </button>
          </div>

          <div className="mt-10 pt-5 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-8 gap-y-2 text-[13px] text-[var(--text-muted)]">
            <span>
              <strong className="font-display-num text-[17px] font-semibold text-[var(--text-primary)] mr-1">
                9
              </strong>
              công cụ tính toán
            </span>
            <span>
              <strong className="font-display-num text-[17px] font-semibold text-[var(--text-primary)] mr-1">
                {completedLessons.length}/{LESSONS.length}
              </strong>
              bài hoàn thành
            </span>
            <span>
              <strong className="font-display-num text-[17px] font-semibold text-[var(--text-primary)] mr-1">
                Cấp {level}
              </strong>
              ({xp} XP)
            </span>
          </div>
        </div>

        {/* Right Side: Single Refined Interactive Preview Card */}
        <div className="lg:col-span-5 surface-card overflow-hidden flex flex-col">
          <div className="relative h-44 w-full shrink-0 bg-[#14191B]">
            <img
              src="/src/assets/images/hero_finmath_architecture_1798362883497.jpg"
              alt="Đường cong tăng trưởng tài chính trừu tượng"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1113]/92 via-[#0E1113]/45 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#F2F1EC]">
              <div>
                <div className="text-[11.5px] opacity-80">
                  Thử nhanh · Lãi kép từ 100 triệu
                </div>
                <div className="font-display-num text-3xl font-medium leading-tight mt-0.5 whitespace-nowrap">
                  {formatShortVND(previewCalc.primaryValue)} ₫
                </div>
              </div>
              <div className="font-mono text-xs font-medium text-[#BFE87A] tabular-nums">
                +{gainPct}%
              </div>
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-5">
            <div className="h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={previewCalc.chartData} margin={{ top: 4, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="heroGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartPrimaryColor} stopOpacity={isDark ? 0.28 : 0.2} />
                      <stop offset="95%" stopColor={chartPrimaryColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="period" tick={{ fontSize: 10, fill: chartTickColor }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `${Math.round(v / 1_000_000)}tr`} tick={{ fontSize: 10, fill: chartTickColor }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => formatVND(Number(val ?? 0))}
                    contentStyle={{
                      backgroundColor: isDark ? '#171C21' : '#FFFFFF',
                      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(21,25,23,0.12)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="primary"
                    name="Lãi kép"
                    stroke={chartPrimaryColor}
                    strokeWidth={2}
                    fill="url(#heroGrowthGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="secondary"
                    name="Lãi đơn"
                    stroke={chartSecondaryColor}
                    strokeWidth={1.5}
                    fill="transparent"
                    strokeDasharray="4 4"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 gap-5 text-xs pt-2 border-t border-[var(--border-subtle)]">
              <label className="block">
                <div className="flex justify-between mb-1.5">
                  <span className="text-[var(--text-secondary)]">Lãi suất</span>
                  <span className="font-mono font-medium tabular-nums">{previewRate}%/năm</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={18}
                  step={0.5}
                  value={previewRate}
                  onChange={(e) => setPreviewRate(Number(e.target.value))}
                  className="fin-slider w-full"
                />
              </label>
              <label className="block">
                <div className="flex justify-between mb-1.5">
                  <span className="text-[var(--text-secondary)]">Thời gian</span>
                  <span className="font-mono font-medium tabular-nums">{previewYears} năm</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={25}
                  step={1}
                  value={previewYears}
                  onChange={(e) => setPreviewYears(Number(e.target.value))}
                  className="fin-slider w-full"
                />
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Open Hairline-Divided Snapshot Ledger Strip (NO floating identical boxes) */}
      <section data-tour="roadmap-kpi-strip" className="border-y border-[var(--border-subtle)] py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => onNavigate('finance')}
          className="text-left lg:pr-7 group cursor-pointer"
        >
          <div className="text-[12.5px] text-[var(--text-muted)]">Số dư quỹ lớp 12A1</div>
          <div className="mt-1.5 font-display-num text-[28px] font-medium leading-none accent-text whitespace-nowrap">
            {formatShortVND(fundBalance)} ₫
          </div>
          <div className="mt-2 text-xs text-[var(--text-secondary)] inline-flex items-center gap-1 group-hover:text-[var(--text-primary)] transition-colors">
            Mở sổ thu chi <ArrowUpRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finance')}
          className="text-left lg:px-7 group cursor-pointer"
        >
          <div className="text-[12.5px] text-[var(--text-muted)]">Tổng thu và chi</div>
          <div className="mt-1.5 font-display-num text-[24px] sm:text-[26px] font-medium leading-none whitespace-nowrap">
            {formatShortVND(fundIncome)}{' '}
            <span className="text-[15px] sm:text-[16px] font-normal accent-tertiary-text">
              / −{formatShortVND(fundExpense)}
            </span>
          </div>
          <div className="mt-2 text-xs text-[var(--text-secondary)]">
            Tự động tổng hợp từ giao dịch gốc
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('practice')}
          className="text-left lg:px-7 group cursor-pointer"
        >
          <div className="text-[12.5px] text-[var(--text-muted)]">Tiến độ luyện tập</div>
          <div className="mt-1.5 font-display-num text-[28px] font-medium leading-none">
            {xp} XP
          </div>
          <div className="mt-2.5 flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <div className="h-1 flex-1 max-w-[110px] rounded-full overflow-hidden bg-[var(--border-subtle)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${levelProgress}%`, backgroundColor: 'var(--accent-primary)' }}
              />
            </div>
            <span>Cấp {level}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tools')}
          className="text-left lg:pl-7 group cursor-pointer"
        >
          <div className="text-[12.5px] text-[var(--text-muted)]">Bộ công cụ tính toán</div>
          <div className="mt-1.5 font-editorial text-[24px] font-medium leading-none">
            9 công thức chính
          </div>
          <div className="mt-2 text-xs text-[var(--text-secondary)] inline-flex items-center gap-1 group-hover:text-[var(--text-primary)] transition-colors">
            Lãi kép, lạm phát, trả góp <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>
      </section>

      {/* Unboxed Editorial 3-Pillar Grid */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="kicker">Chương trình trọng tâm</div>
            <h2 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium leading-tight">
              Ba trụ cột toán tài chính lớp 12
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('learn', 'bai5')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium accent-text underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
          >
            Bắt đầu từ Bài 5 <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div data-tour="roadmap-pillars" className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {chapterCards.map((c) => (
            <article
              key={c.slug}
              className="flex flex-col group cursor-pointer"
              onClick={() => onNavigate('learn', c.slug)}
            >
              <div className="relative aspect-[16/10] w-full rounded-[10px] overflow-hidden bg-[var(--bg-elevated)]">
                <img
                  src={c.img}
                  alt={c.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="pt-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">{c.index}</div>
                  <h3 className="mt-1.5 font-editorial text-[21px] font-medium leading-snug group-hover:text-[var(--accent-text)] transition-colors">
                    {c.title}
                  </h3>
                  <p className="mt-2 text-[14px] text-[var(--text-secondary)] leading-[1.65]">
                    {c.desc}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium accent-text">
                  Đọc bài học <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Clean Architectural Live Market Lookup */}
      <section className="surface-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="kicker">Dữ liệu thực tế từ web</div>
            <h2 className="mt-1 font-editorial text-2xl font-medium tracking-tight">
              Tra cứu lãi suất và kinh tế Việt Nam mới nhất
            </h2>
            <p className="mt-1.5 text-[14px] text-[var(--text-secondary)] leading-relaxed">
              Tìm số liệu cập nhật kèm nguồn trích dẫn để đưa trực tiếp vào mô phỏng hoặc bài thuyết trình.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] cursor-pointer whitespace-nowrap"
          >
            Mở sổ quỹ 12A1
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleWebSearch();
          }}
          className="mt-6 flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={webQuery}
              onChange={(e) => setWebQuery(e.target.value)}
              placeholder="Ví dụ: Lãi suất tiết kiệm 12 tháng Vietcombank hiện nay..."
              className="w-full h-10 pl-10 pr-4 text-sm rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={webLoading || !webQuery.trim()}
            className="accent-btn h-10 px-5 text-sm whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {webLoading ? 'Đang tra cứu...' : 'Tra cứu'}
          </button>
        </form>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]">
          <span>Gợi ý:</span>
          {QUICK_SEARCH_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => handleWebSearch(topic)}
              className="text-[var(--text-secondary)] hover:text-[var(--accent-text)] underline decoration-[var(--border-subtle)] underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors cursor-pointer text-left"
            >
              {topic}
            </button>
          ))}
        </div>

        {webError && (
          <div className="mt-4 rounded-[8px] px-4 py-2.5 text-xs border border-red-500/30 bg-red-500/10 text-red-500">
            {webError}
          </div>
        )}

        {webResult && (
          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] space-y-3">
            <div className="text-[14px] leading-[1.7] whitespace-pre-line text-[var(--text-primary)] max-w-[75ch]">
              {webResult.answer}
            </div>
            {webResult.sources.length > 0 && (
              <div className="pt-2">
                <div className="text-xs font-medium text-[var(--text-muted)] mb-2">
                  Nguồn trích dẫn
                </div>
                <div className="flex flex-wrap gap-2">
                  {webResult.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary inline-flex items-center gap-1.5 text-xs px-3 py-1.5"
                    >
                      <span className="max-w-[200px] truncate">{src.title || src.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
