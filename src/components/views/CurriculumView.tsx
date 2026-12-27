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
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileDown,
  FileText,
  FlaskConical,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  calculateAnhHungScenario,
  calculateContinuousLimit,
  calculateFormula,
  formatShortVND,
  formatVND,
  generateLoanSchedule,
  solveCompoundTime,
  type FormulaCode,
} from '../../engines/financialEngine.ts';
import { InflationStoryAnimation } from '../InflationStoryAnimation.tsx';
import { MathExpression } from '../MathExpression.tsx';
import { LessonModels3D } from '../three/LessonModels3D.tsx';
import {
  COMMON_FORMULA_GLOSSARY,
  FormulaGlossaryPanel,
  FormulaSymbol,
} from '../FormulaGlossary.tsx';
import { exportFullStudyPdf } from '../../utils/exportStudyPdf.ts';

export type ChapterId = 'bai5' | 'bai6' | 'bai7';

interface CurriculumViewProps {
  initialChapter?: ChapterId;
  completedLessons: string[];
  onCompleteLesson: (slug: string) => void;
  onBackToRoadmap: () => void;
  onOpenSandbox: (mode: 'lab' | 'tools', toolCode?: FormulaCode) => void;
  onOpenFinance: () => void;
  isDark: boolean;
}

const CHAPTER_IMAGES: Record<ChapterId, string> = {
  bai5: '/src/assets/images/bai5_compound_inflation_1798382817411.jpg',
  bai6: '/src/assets/images/bai6_credit_loan_1798382817682.jpg',
  bai7: '/src/assets/images/bai7_budget_pv_1798382817355.jpg',
};

interface AccordionItem {
  id: string;
  title: string;
  body: string;
  bullets?: string[];
}

interface MiniQuizItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const CHAPTER_META: Record<
  ChapterId,
  {
    badge: string;
    slug: string;
    title: string;
    hook: string;
    steps: string[];
    accordions: AccordionItem[];
    quiz: MiniQuizItem[];
    mediaLinks: Array<{ label: string; url: string; note: string }>;
  }
> = {
  bai5: {
    badge: 'Bài 5',
    slug: 'compound-interest',
    title: 'Tiền tệ, lãi suất và lạm phát',
    hook: '100 triệu hôm nay mua được một góc phố mơ ước… còn 20 năm nữa khéo chỉ đủ ăn vài trăm bát phở. Trước khi kịp khóc, hãy để hàm mũ và số e cứu bạn khỏi “thuế vô hình” mang tên lạm phát.',
    steps: [
      'Bối cảnh & Lý thuyết',
      'Kể chuyện & Mô phỏng',
      'Máy tính & Lời giải mẫu',
      'Mini-quiz & Tham khảo',
    ],
    accordions: [
      {
        id: 'currencies',
        title: '7 đơn vị tiền tệ quốc tế phổ biến & vai trò tiền tệ',
        body: 'Hiểu quy đổi và sức mạnh tương đối của các đồng tiền dự trữ lớn giúp bạn đọc đúng bối cảnh tài chính vĩ mô:',
        bullets: [
          'USD (Đô la Mỹ) — đồng tiền dự trữ và thanh toán thương mại toàn cầu.',
          'EUR (Euro) — đồng tiền chung của khu vực đồng Euro.',
          'GBP (Bảng Anh), JPY (Yên Nhật), CHF (Franc Thụy Sĩ).',
          'CNY (Nhân dân tệ) & SGD (Đô la Singapore) — đối tác lớn của Việt Nam.',
        ],
      },
      {
        id: 'money-roles',
        title: '3 chức năng cốt lõi của tiền tệ',
        body: 'Tiền không chỉ là tờ giấy in số; nó vận hành toàn bộ nền kinh tế qua ba cơ chế:',
        bullets: [
          'Phương tiện trao đổi: thay thế hàng đổi hàng cồng kềnh.',
          'Thước đo giá trị: quy mọi hàng hóa về cùng một đơn vị (VND).',
          'Phương tiện cất trữ: nhưng luôn bị lạm phát bào mòn nếu nằm im trong tủ.',
        ],
      },
      {
        id: 'apy-vs-real',
        title: 'Phân biệt nhanh: Lãi suất hiệu dụng (APY) vs Lãi suất thực',
        body: 'Đây là cặp khái niệm dễ nhầm nhất trong đề kiểm tra lớp 12:',
        bullets: [
          'APY / EAR phụ thuộc số lần ghép lãi n trong năm: APY = (1 + r/n)^n − 1.',
          'Lãi suất thực phụ thuộc lạm phát g theo Fisher: r_real = (r − g) / (1 + g).',
        ],
      },
    ],
    quiz: [
      {
        id: 'b5q1',
        prompt: 'Khi tăng tần suất ghép lãi n từ 12 (tháng) lên ∞ (liên tục), giá trị A = P(1 + r/n)^(nt) hội tụ về biểu thức nào?',
        options: ['A = P(1 + rt)', 'A = P · e^(rt)', 'A = P / (1 + g)^t', 'Tăng vô hạn tới +∞'],
        correctIndex: 1,
        explanation: 'Nhờ giới hạn nổi tiếng lim_{x→∞} (1 + 1/x)^x = e ≈ 2,71828, lãi kép liên tục có giới hạn hữu hạn P · e^(rt).',
      },
      {
        id: 'b5q2',
        prompt: 'Lãi suất tiền gửi danh nghĩa 6%/năm, lạm phát 4%/năm. Lãi suất thực chính xác theo phương trình Fisher là bao nhiêu?',
        options: ['2,00%/năm', '1,92%/năm', '2,08%/năm', '10,00%/năm'],
        correctIndex: 1,
        explanation: 'r_real = (0,06 − 0,04) / (1 + 0,04) = 0,02 / 1,04 ≈ 0,01923 = 1,92%/năm.',
      },
    ],
    mediaLinks: [
      {
        label: 'Chuyên đề Toán Tài Chính 12A1 — Nhóm 03',
        url: 'https://sites.google.com/view/chuyn-ton-ti-chnh-12a1-t-3/full-page-embed',
        note: 'Nguồn tài liệu gốc của lớp để đối chiếu đề bài và bảng số liệu.',
      },
      {
        label: 'Báo cáo chỉ số giá tiêu dùng (CPI) — Tổng cục Thống kê',
        url: 'https://www.gso.gov.vn/',
        note: 'Tra cứu tỷ lệ lạm phát thực tế tại Việt Nam qua các năm.',
      },
    ],
  },
  bai6: {
    badge: 'Bài 6',
    slug: 'installment-loan',
    title: 'Tín dụng, thẻ và khoản vay',
    hook: 'Quẹt thẻ nghe tiếng “tít” thì sướng thật, nhưng đến kỳ sao kê nếu chỉ trả mức tối thiểu 5%, tiền lãi 30%/năm sẽ “nhân bản” nhanh hơn cả bài tập về nhà cuối tuần. Cùng mổ xẻ cỗ máy trả góp!',
    steps: [
      'Bối cảnh & Lý thuyết',
      'Cơ cấu Gốc & Lãi',
      'Máy tính Vay ô tô 500tr',
      'Mini-quiz & Tham khảo',
    ],
    accordions: [
      {
        id: 'card-types',
        title: 'Phân loại & chức năng 3 loại thẻ ngân hàng',
        body: 'Không phải thẻ nhựa nào cũng giống nhau:',
        bullets: [
          'Thẻ ghi nợ (Debit): tiêu bao nhiêu trừ thẳng tiền có sẵn trong tài khoản.',
          'Thẻ tín dụng (Credit): ngân hàng ứng trước hạn mức, tiêu trước trả sau.',
          'Thẻ trả trước (Prepaid): nạp sẵn một khoản cố định, kiểm soát chi tiêu tốt.',
        ],
      },
      {
        id: 'grace-period',
        title: 'Cảnh báo bẫy 45–55 ngày miễn lãi & mức tối thiểu 5%',
        body: 'Chỉ cần quên thanh toán đủ 100% đúng ngày đến hạn (dù thiếu 10.000 ₫), nhiều ngân hàng sẽ tính lãi phạt 25%–35%/năm trên TOÀN BỘ dư nợ kể từ ngày giao dịch đầu tiên.',
        bullets: [
          'Mức tối thiểu 5% chỉ giúp tránh phí phạt trả chậm ngay lập tức, KHÔNG miễn lãi.',
          'Rút tiền mặt từ thẻ tín dụng bị tính phí ngay (~4%) và lãi suất tính từng ngày.',
        ],
      },
      {
        id: 'credit-fees',
        title: 'Các loại phí thường bị bỏ quên khi vay và dùng thẻ',
        body: 'Khi so sánh hai gói vay, đừng chỉ nhìn con số lãi suất quảng cáo:',
        bullets: [
          'Phí thường niên thẻ tín dụng (100.000 ₫ – vài triệu/năm).',
          'Phí chuyển đổi ngoại tệ (2% – 4%) khi mua hàng quốc tế.',
          'Phí tất toán trước hạn (1% – 3% dư nợ còn lại).',
        ],
      },
    ],
    quiz: [
      {
        id: 'b6q1',
        prompt: 'Trong khoản vay trả góp cố định M mỗi tháng theo dư nợ giảm dần, nhận xét nào ĐÚNG?',
        options: [
          'Phần tiền lãi tăng dần qua các tháng.',
          'Những tháng đầu phần lãi rất lớn, về sau phần trả gốc tăng dần.',
          'Tổng tiền trả mỗi tháng (M) giảm dần theo thời gian.',
          'Kỳ hạn vay càng dài thì tổng tiền lãi càng ít.',
        ],
        correctIndex: 1,
        explanation: 'Vì dư nợ gốc giảm dần sau mỗi tháng nên tiền lãi tháng sau = (dư nợ mới) × i nhỏ hơn tháng trước, còn phần trả gốc M − lãi tăng tương ứng.',
      },
      {
        id: 'b6q2',
        prompt: 'Nếu quên trả 10.000.000 ₫ dư nợ thẻ tín dụng (lãi 30%/năm) trong 30 ngày, tiền lãi gần đúng là bao nhiêu?',
        options: ['~246.575 ₫', '~25.000 ₫', '~300.000 ₫', '0 ₫ vì dưới 45 ngày'],
        correctIndex: 0,
        explanation: 'I = P × r × d / 365 = 10.000.000 × 0,30 × 30 / 365 ≈ 246.575 ₫ (chưa kể phí phạt trả chậm).',
      },
    ],
    mediaLinks: [
      {
        label: 'Chuyên đề Toán Tài Chính 12A1 — Nhóm 03',
        url: 'https://sites.google.com/view/chuyn-ton-ti-chnh-12a1-t-3/full-page-embed',
        note: 'Ví dụ vay trả góp và bài tập tình huống thẻ tín dụng của lớp.',
      },
    ],
  },
  bai7: {
    badge: 'Bài 7',
    slug: 'budgeting-and-class-fund',
    title: 'Đầu tư và kế hoạch tài chính',
    hook: 'Tháng nào cũng nhận tiền xong tự hỏi “tiền đi đâu hết rồi nhỉ?” — đó không phải phép thuật biến mất, đó là thiếu một kế hoạch dòng tiền rõ ràng. Cùng lật ngược bài toán từ mục tiêu tương lai về hôm nay!',
    steps: [
      'Bối cảnh & Lý thuyết',
      'PV & Bộ trộn 50/30/20',
      'Bài toán mục tiêu 100tr',
      'Mini-quiz & Tham khảo',
    ],
    accordions: [
      {
        id: 'five-channels',
        title: '5 kênh đầu tư phổ biến (so sánh lợi nhuận vs rủi ro)',
        body: 'Nguyên tắc vàng: lợi nhuận kỳ vọng cao hơn luôn đi kèm biến động và rủi ro lớn hơn.',
        bullets: [
          'Tiền gửi tiết kiệm ngân hàng: rủi ro rất thấp, thanh khoản cao.',
          'Trái phiếu chính phủ / doanh nghiệp uy tín: thu nhập ổn định hơn cổ phiếu.',
          'Quỹ mở / Chứng chỉ quỹ chỉ số (ETF): đa dạng hóa cho người mới bắt đầu.',
          'Cổ phiếu: tiềm năng tăng trưởng dài hạn cao nhưng biến động mạnh ngắn hạn.',
          'Vàng & Bất động sản: thường dùng để phòng thủ lạm phát và giữ giá trị dài hạn.',
        ],
      },
      {
        id: 'pv-meaning',
        title: 'Vì sao phải học bài toán ngược Giá trị hiện tại (PV)?',
        body: 'Thay vì hỏi “có tiền rồi sẽ được bao nhiêu”, lập kế hoạch tài chính bắt đầu bằng mục tiêu cụ thể:',
        bullets: [
          'Học phí đại học, laptop học tập hoặc quỹ dự phòng 3–6 tháng chi tiêu.',
          'Tần suất ghép lãi n càng dày thì PV cần chuẩn bị hôm nay càng nhỏ đi một chút.',
        ],
      },
    ],
    quiz: [
      {
        id: 'b7q1',
        prompt: 'Bạn Đạt có thu nhập 10.000.000 ₫/tháng và áp dụng quy tắc 50/30/20. Số tiền dành cho Tiết kiệm & Đầu tư (20%) mỗi tháng là:',
        options: ['5.000.000 ₫', '3.000.000 ₫', '2.000.000 ₫', '1.000.000 ₫'],
        correctIndex: 2,
        explanation: '50% Thiết yếu = 5tr; 30% Cá nhân = 3tr; 20% Tiết kiệm/Đầu tư = 2.000.000 ₫/tháng.',
      },
      {
        id: 'b7q2',
        prompt: 'Muốn có đúng 100.000.000 ₫ sau 2 năm với lãi suất 6%/năm, so sánh ghép lãi năm (n=1) và ghép lãi tháng (n=12):',
        options: [
          'Ghép tháng cần bỏ vốn ban đầu ít hơn một chút (~88,72tr so với ~89,00tr).',
          'Ghép năm cần bỏ vốn ban đầu ít hơn.',
          'Hai cách cho cùng một số tiền chính xác tới từng đồng.',
          'Không thể tính được nếu không biết lạm phát.',
        ],
        correctIndex: 0,
        explanation: 'Vì ghép hàng tháng có APY cao hơn ghép năm (6,17% > 6,00%) nên vốn gốc PV cần chuẩn bị ban đầu nhỏ hơn (~88,72tr vs ~89,00tr).',
      },
    ],
    mediaLinks: [
      {
        label: 'Chuyên đề Toán Tài Chính 12A1 — Nhóm 03',
        url: 'https://sites.google.com/view/chuyn-ton-ti-chnh-12a1-t-3/full-page-embed',
        note: 'Tài liệu gốc bài học đầu tư, 50/30/20 và sổ thu chi quỹ lớp 12A1.',
      },
    ],
  },
};

export function CurriculumView({
  initialChapter = 'bai5',
  completedLessons,
  onCompleteLesson,
  onBackToRoadmap,
  onOpenSandbox,
  onOpenFinance,
  isDark,
}: CurriculumViewProps) {
  const [chapter, setChapter] = useState<ChapterId>(initialChapter);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const [ngheAnTab, setNgheAnTab] = useState<'problem' | 'timeline' | 'solution'>('problem');

  // Bài 5 interactive states
  const [limitRate, setLimitRate] = useState(12);
  const [limitYears, setLimitYears] = useState(10);
  const [invTargetMult, setInvTargetMult] = useState(2);
  const [invRate, setInvRate] = useState(8);

  // Bài 6 interactive states (defaults to Vay ô tô 500tr SGK)
  const [loanV, setLoanV] = useState(500_000_000);
  const [loanR, setLoanR] = useState(7.4);
  const [loanN, setLoanN] = useState(60);

  // Bài 7 interactive states (defaults to Mục tiêu 100tr 2 năm 6% + bạn Đạt 10tr)
  const [pvGoal, setPvGoal] = useState(100_000_000);
  const [pvRate, setPvRate] = useState(6);
  const [pvYears, setPvYears] = useState(2);
  const [pvFreq, setPvFreq] = useState(12);
  const [datIncome, setDatIncome] = useState(10_000_000);
  const [pctNeeds, setPctNeeds] = useState(50);
  const [pctWants, setPctWants] = useState(30);

  // Mini-quiz state
  const [quizPicked, setQuizPicked] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState<Record<string, boolean>>({});

  const meta = CHAPTER_META[chapter];
  const isCompleted = completedLessons.includes(meta.slug);

  const handleSelectChapter = (next: ChapterId) => {
    setChapter(next);
    setActiveStep(0);
    setOpenAccordion(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Calculations
  const limitData = useMemo(
    () => calculateContinuousLimit(100_000_000, limitRate, limitYears),
    [limitRate, limitYears],
  );
  const inverseTime = useMemo(
    () => solveCompoundTime(100_000_000, 100_000_000 * invTargetMult, invRate, 12),
    [invTargetMult, invRate],
  );
  const anhHung = useMemo(() => calculateAnhHungScenario(), []);
  const loanSchedule = useMemo(
    () => generateLoanSchedule(loanV, loanR, loanN),
    [loanV, loanR, loanN],
  );
  const loanChartPoints = useMemo(() => {
    const step = Math.max(1, Math.floor(loanSchedule.rows.length / 18));
    return loanSchedule.rows.filter(
      (r, idx) => idx === 0 || (idx + 1) % step === 0 || idx === loanSchedule.rows.length - 1,
    );
  }, [loanSchedule]);

  const pvYearRes = useMemo(
    () => calculateFormula('FIN-08', { A: pvGoal, rPct: pvRate, n: 1, t: pvYears }),
    [pvGoal, pvRate, pvYears],
  );
  const pvFreqRes = useMemo(
    () => calculateFormula('FIN-08', { A: pvGoal, rPct: pvRate, n: pvFreq, t: pvYears }),
    [pvGoal, pvRate, pvFreq, pvYears],
  );

  const pctSavings = Math.max(0, 100 - pctNeeds - pctWants);
  const axisColor = isDark ? '#7C879E' : '#6C768C';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(16,19,31,0.08)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#171C2A' : '#FFFFFF',
    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(16,19,31,0.12)',
    borderRadius: 10,
    fontSize: 12,
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Chapter Switcher */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToRoadmap}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại tổng quan lộ trình
          </button>

          <div data-tour="curriculum-chapters" className="flex items-center gap-1 p-1 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
            {(['bai5', 'bai6', 'bai7'] as ChapterId[]).map((id) => {
              const active = chapter === id;
              const done = completedLessons.includes(CHAPTER_META[id].slug);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectChapter(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] rounded-[7px] transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'segment-active'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                  }`}
                >
                  {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                  {CHAPTER_META[id].badge}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="kicker">{meta.badge} · Luồng học 4 tầng</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[34px] font-medium tracking-tight leading-tight">
            {meta.title}
          </h1>
        </div>
      </div>

      {/* Linear 4-Step Vertical / Responsive Stepper Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside data-tour="curriculum-stepper" className="lg:col-span-3 surface-card p-3 sm:p-4 lg:sticky lg:top-20">
          <div className="text-[11px] font-medium text-[var(--text-muted)] px-2 mb-2.5">
            Các bước hoàn thành bài
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
            {meta.steps.map((label, idx) => {
              const active = activeStep === idx;
              const passed = activeStep > idx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`w-full text-left flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] text-[12.5px] sm:text-[13px] transition-colors cursor-pointer ${
                    active
                      ? 'nav-item-active'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span
                    className={`h-6 w-6 shrink-0 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center border ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] accent-text'
                        : passed
                          ? 'border-emerald-500/50 text-emerald-500'
                          : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] px-1 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onOpenSandbox('lab')}
              className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5 accent-text" />
              Mở mô phỏng 2D/3D
            </button>
            <button
              type="button"
              onClick={() => exportFullStudyPdf()}
              className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5 accent-text" />
              Xuất PDF chuyên đề
            </button>
            <a
              href="/templates/CHUYEN_DE_TO_3_12A1.docx"
              download="CHUYEN_DE_TO_3_12A1.docx"
              className="btn-secondary w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs"
            >
              <FileText className="h-3.5 w-3.5 text-cyan-400" />
              Tải bản Word gốc
            </a>
          </div>
        </aside>

        {/* Active Step Content */}
        <div data-tour="curriculum-content" className="lg:col-span-9 space-y-6 min-w-0">
          {/* ==================== STEP 1: BỐI CẢNH & LÝ THUYẾT ==================== */}
          {activeStep === 0 && (
            <section className="space-y-5">
              <div className="surface-card overflow-hidden">
                <div className="relative h-44 sm:h-52 w-full bg-[#14191B]">
                  <img
                    src={CHAPTER_IMAGES[chapter]}
                    alt={`Minh họa ${meta.badge}: ${meta.title}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E1113]/90 via-[#0E1113]/35 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-[#F2F1EC]">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#BFE87A]">
                      <Sparkles className="h-3 w-3" />
                      {meta.badge} · Tình huống mở bài
                    </div>
                    <div className="mt-1 font-editorial text-lg sm:text-xl font-medium">
                      {meta.title}
                    </div>
                  </div>
                </div>
                <div className="p-5 sm:p-6 space-y-3">
                  <p className="font-editorial text-base sm:text-[19px] leading-relaxed text-[var(--text-primary)]">
                    “{meta.hook}”
                  </p>
                  <div className="pt-2 border-t border-[var(--border-subtle)] text-xs sm:text-[13px] text-[var(--text-secondary)]">
                    Phần dưới đây tóm gọn lý thuyết nền tảng theo dạng thẻ gấp — kèm bảng giải thích ký hiệu công thức đóng/mở bên dưới.
                  </div>
                </div>
              </div>

              <FormulaGlossaryPanel
                title={`Chú thích ký hiệu công thức ${meta.badge}`}
                items={COMMON_FORMULA_GLOSSARY[chapter] ?? []}
              />

              <div className="space-y-2.5">
                {meta.accordions.map((item) => {
                  const expanded = openAccordion === item.id;
                  return (
                    <div key={item.id} className="surface-card overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenAccordion(expanded ? null : item.id)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--bg-elevated)]/40 transition-colors"
                      >
                        <span className="text-sm sm:text-[15px] font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                            expanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {expanded && (
                        <div className="px-5 pb-5 pt-1 text-sm text-[var(--text-secondary)] space-y-2.5 border-t border-[var(--border-subtle)]">
                          <p className="leading-relaxed">{item.body}</p>
                          {item.bullets && (
                            <ul className="space-y-1.5 pl-1">
                              {item.bullets.map((b) => (
                                <li key={b} className="flex items-start gap-2">
                                  <span className="accent-text font-bold">•</span>
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ==================== STEP 2: KỂ CHUYỆN & MÔ PHỎNG ==================== */}
          {activeStep === 1 && chapter === 'bai5' && (
            <section className="space-y-6">
              <LessonModels3D mode="bai5" isDark={isDark} compact inflationPct={4} ratePct={8} years={10} />
              <InflationStoryAnimation onJumpToLab={() => onOpenSandbox('lab')} />

              {/* Continuous Compounding Limit (n -> infinity => e) */}
              <div className="surface-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="kicker">Chiều sâu giải tích lớp 12</div>
                    <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium">
                      Giới hạn lãi kép liên tục: khi n → ∞ xuất hiện số e
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                      Vốn gốc 100.000.000 ₫. Kéo thanh trượt xem dù ngân hàng ghép lãi mỗi giây, số tiền vẫn hội tụ về trần Pe^(rt).
                    </p>
                  </div>
                  <div className="overflow-x-auto max-w-full">
                    <MathExpression latex={String.raw`\lim_{n\to\infty} P\left(1+\frac{r}{n}\right)^{nt} = P e^{rt}`} display={false} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <label className="block space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Lãi suất danh nghĩa (r)</span>
                      <span className="font-mono font-semibold tabular-nums">{limitRate}%/năm</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={20}
                      step={0.5}
                      value={limitRate}
                      onChange={(e) => setLimitRate(Number(e.target.value))}
                      className="fin-slider w-full"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-secondary)]">Thời gian gửi (t)</span>
                      <span className="font-mono font-semibold tabular-nums">{limitYears} năm</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={30}
                      step={1}
                      value={limitYears}
                      onChange={(e) => setLimitYears(Number(e.target.value))}
                      className="fin-slider w-full"
                    />
                  </label>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[11px] font-mono uppercase text-[var(--text-muted)]">
                        <th className="py-2.5 pr-3">Tần suất ghép lãi</th>
                        <th className="py-2.5 px-3 text-right">APY / EAR</th>
                        <th className="py-2.5 px-3 text-right">Số tiền nhận (A)</th>
                        <th className="py-2.5 pl-3 text-right">Kém giới hạn e</th>
                      </tr>
                    </thead>
                    <tbody>
                      {limitData.rows.map((row) => (
                        <tr
                          key={row.label}
                          className={`border-b border-[var(--border-subtle)]/60 ${
                            row.n === null ? 'bg-[var(--accent-soft)]/50 font-semibold' : ''
                          }`}
                        >
                          <td className="py-2.5 pr-3 whitespace-nowrap">{row.label}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            {row.apyPct.toFixed(3).replace('.', ',')}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap accent-text">
                            {formatVND(row.amount)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                            {row.n === null ? 'Giới hạn trên' : `−${formatVND(row.deltaFromContinuous)}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Inverse time solver using Logarithm */}
                <div className="surface-elevated p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold">
                      Bài toán ngược: Mất bao lâu để vốn nhân {invTargetMult} lần?
                    </div>
                    <MathExpression latex={String.raw`t = \frac{\ln(A/P)}{n\ln(1 + r/n)}`} display={false} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span>Mục tiêu gấp (A/P)</span>
                        <span className="font-mono font-semibold">×{invTargetMult} lần</span>
                      </div>
                      <input
                        type="range"
                        min={1.5}
                        max={5}
                        step={0.5}
                        value={invTargetMult}
                        onChange={(e) => setInvTargetMult(Number(e.target.value))}
                        className="fin-slider w-full"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span>Lãi suất ghép tháng (r)</span>
                        <span className="font-mono font-semibold">{invRate}%/năm</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={20}
                        step={0.5}
                        value={invRate}
                        onChange={(e) => setInvRate(Number(e.target.value))}
                        className="fin-slider w-full"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs sm:text-sm">
                    <span>
                      Đáp án logarit chính xác:{' '}
                      <strong className="font-mono accent-text whitespace-nowrap">
                        {inverseTime.years.toFixed(2).replace('.', ',')} năm ({inverseTime.months} tháng)
                      </strong>
                    </span>
                    {inverseTime.rule72ApproxYears !== null && (
                      <span className="text-[var(--text-muted)]">
                        Quy tắc 72 ước lượng: ≈ {inverseTime.rule72ApproxYears.toFixed(2).replace('.', ',')} năm
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeStep === 1 && chapter === 'bai6' && (
            <section className="space-y-6">
              <LessonModels3D mode="bai6" isDark={isDark} compact ratePct={loanR} />
              <div className="surface-card p-5 sm:p-6 space-y-5">
              <div>
                <div className="kicker">Trực quan hóa dư nợ giảm dần</div>
                <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium">
                  Vì sao cùng số tiền M mỗi tháng, ban đầu trả toàn lãi?
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                  Biểu đồ cột chồng minh họa rõ tỷ trọng <strong>Lãi trả</strong> (cam) co lại dần còn <strong>Gốc trả</strong> (xanh) phình ra theo từng tháng.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span>Khoản vay (V)</span>
                    <span className="font-mono font-semibold whitespace-nowrap">{formatShortVND(loanV)} ₫</span>
                  </div>
                  <input type="range" min={50_000_000} max={1_500_000_000} step={25_000_000} value={loanV} onChange={(e) => setLoanV(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span>Lãi suất (r)</span>
                    <span className="font-mono font-semibold">{loanR.toFixed(1)}%/năm</span>
                  </div>
                  <input type="range" min={3} max={20} step={0.2} value={loanR} onChange={(e) => setLoanR(Number(e.target.value))} className="fin-slider w-full" />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span>Thời hạn (n)</span>
                    <span className="font-mono font-semibold">{loanN} tháng</span>
                  </div>
                  <input type="range" min={12} max={120} step={6} value={loanN} onChange={(e) => setLoanN(Number(e.target.value))} className="fin-slider w-full" />
                </label>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={loanChartPoints} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                    <XAxis dataKey="month" tickFormatter={(m) => `T${m}`} tick={{ fontSize: 11, fill: axisColor }} />
                    <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={58} />
                    <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="principalPart" name="Gốc trả tháng này" stackId="s" fill={isDark ? '#BFE87A' : '#1B5E4A'} />
                    <Bar dataKey="interestPart" name="Lãi trả tháng này" stackId="s" fill={isDark ? '#FF8B6A' : '#C2410C'} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-4 text-xs sm:text-sm">
                <div>
                  <div className="text-[var(--text-muted)]">Trả đều mỗi tháng (M)</div>
                  <div className="font-mono font-bold text-base accent-text whitespace-nowrap">
                    {formatVND(loanSchedule.monthlyPayment)}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Tổng lãi phải trả</div>
                  <div className="font-mono font-bold text-base accent-tertiary-text whitespace-nowrap">
                    {formatVND(loanSchedule.totalInterest)}
                  </div>
                </div>
                <div>
                  <div className="text-[var(--text-muted)]">Tổng tiền thực chi</div>
                  <div className="font-mono font-bold text-base whitespace-nowrap">
                    {formatVND(loanSchedule.totalPaid)}
                  </div>
                </div>
              </div>
              </div>
            </section>
          )}

          {activeStep === 1 && chapter === 'bai7' && (
            <section className="space-y-6">
              <LessonModels3D mode="bai7" isDark={isDark} compact ratePct={pvRate} years={pvYears} />
              {/* Interactive PV Frequency slider */}
              <div className="surface-card p-5 sm:p-6 space-y-4">
                <div className="kicker">Chiết khấu ngược PV</div>
                <h2 className="font-editorial text-xl sm:text-2xl font-medium">
                  Thay đổi tần suất ghép lãi n khi lập mục tiêu
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Mục tiêu (A)</span>
                      <span className="font-mono font-semibold whitespace-nowrap">{formatShortVND(pvGoal)} ₫</span>
                    </div>
                    <input type="range" min={20_000_000} max={500_000_000} step={10_000_000} value={pvGoal} onChange={(e) => setPvGoal(Number(e.target.value))} className="fin-slider w-full" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Kỳ hạn (t)</span>
                      <span className="font-mono font-semibold">{pvYears} năm</span>
                    </div>
                    <input type="range" min={1} max={15} step={1} value={pvYears} onChange={(e) => setPvYears(Number(e.target.value))} className="fin-slider w-full" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Tần suất ghép (n)</span>
                      <span className="font-mono font-semibold">{pvFreq} lần/năm</span>
                    </div>
                    <input type="range" min={1} max={365} step={1} value={pvFreq} onChange={(e) => setPvFreq(Number(e.target.value))} className="fin-slider w-full" />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {[
                    { label: 'Năm (1)', val: 1 },
                    { label: 'Quý (4)', val: 4 },
                    { label: 'Tháng (12)', val: 12 },
                    { label: 'Ngày (365)', val: 365 },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setPvFreq(p.val)}
                      className={`px-3 py-1.5 rounded-[8px] border cursor-pointer ${
                        pvFreq === p.val ? 'nav-item-active border-[var(--border-highlight)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="surface-elevated p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <div className="text-[var(--text-muted)]">Nếu ghép năm (n = 1)</div>
                    <div className="mt-1 font-mono font-bold text-lg whitespace-nowrap">
                      {pvYearRes.primaryFormatted}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">Nếu ghép n = {pvFreq} lần/năm</div>
                    <div className="mt-1 font-mono font-bold text-lg accent-text whitespace-nowrap">
                      {pvFreqRes.primaryFormatted}
                    </div>
                  </div>
                </div>
              </div>

              {/* 50/30/20 Interactive Mixer (Bạn Đạt 10tr) */}
              <div className="surface-card p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="kicker">Thực hành quy tắc 50 / 30 / 20</div>
                    <h3 className="mt-1 font-editorial text-xl font-medium">
                      Bộ chia ngân sách của bạn Đạt
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenFinance}
                    className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                  >
                    <Wallet className="h-3.5 w-3.5 accent-text" />
                    Áp dụng sang Sổ quỹ 12A1
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Thu nhập / tháng</span>
                      <span className="font-mono font-semibold whitespace-nowrap">{formatVND(datIncome)}</span>
                    </div>
                    <input type="range" min={2_000_000} max={50_000_000} step={500_000} value={datIncome} onChange={(e) => setDatIncome(Number(e.target.value))} className="fin-slider w-full" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Thiết yếu</span>
                      <span className="font-mono font-semibold">{pctNeeds}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={80}
                      step={5}
                      value={pctNeeds}
                      onChange={(e) => {
                        const next = Number(e.target.value);
                        setPctNeeds(next);
                        if (next + pctWants > 100) setPctWants(Math.max(0, 100 - next));
                      }}
                      className="fin-slider w-full"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Cá nhân / mong muốn</span>
                      <span className="font-mono font-semibold">{pctWants}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, 100 - pctNeeds)}
                      step={5}
                      value={pctWants}
                      onChange={(e) => setPctWants(Number(e.target.value))}
                      className="fin-slider w-full"
                    />
                  </label>
                </div>

                {/* Proportional Visual Bar */}
                <div className="h-4 w-full rounded-full overflow-hidden flex bg-[var(--bg-elevated)]">
                  <div style={{ width: `${pctNeeds}%`, backgroundColor: isDark ? '#BFE87A' : '#1B5E4A' }} className="transition-all duration-200" />
                  <div style={{ width: `${pctWants}%`, backgroundColor: isDark ? '#A78BFA' : '#6D28D9' }} className="transition-all duration-200" />
                  <div style={{ width: `${pctSavings}%`, backgroundColor: isDark ? '#FF8B6A' : '#C2410C' }} className="transition-all duration-200" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                  <div className="surface-elevated p-3.5">
                    <div className="text-[var(--text-muted)]">Thiết yếu ({pctNeeds}%)</div>
                    <div className="mt-1 font-mono font-bold accent-text whitespace-nowrap">
                      {formatVND((datIncome * pctNeeds) / 100)}
                    </div>
                  </div>
                  <div className="surface-elevated p-3.5">
                    <div className="text-[var(--text-muted)]">Cá nhân ({pctWants}%)</div>
                    <div className="mt-1 font-mono font-bold accent-secondary-text whitespace-nowrap">
                      {formatVND((datIncome * pctWants) / 100)}
                    </div>
                  </div>
                  <div className="surface-elevated p-3.5">
                    <div className="text-[var(--text-muted)]">Tiết kiệm / Đầu tư ({pctSavings}%)</div>
                    <div className="mt-1 font-mono font-bold accent-tertiary-text whitespace-nowrap">
                      {formatVND((datIncome * pctSavings) / 100)}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ==================== STEP 3: MÁY TÍNH & LỜI GIẢI MẪU ==================== */}
          {activeStep === 2 && chapter === 'bai5' && (
            <section className="surface-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="kicker">Đề thi thử lần 2 — Sở GD&amp;ĐT Nghệ An · Câu 5</div>
                  <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium">
                    Đề bài Anh Hùng — Gửi đều 10 triệu/tháng trong 24 tháng
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
                    Gồm đầy đủ ảnh đề gốc, sơ đồ trục thời gian T1 → T25 và lời giải từng bước chính xác đến đồng.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSandbox('tools', 'FIN-04')}
                  className="btn-secondary px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                >
                  Mở máy tính FIN-04 đầy đủ
                </button>
              </div>

              {/* Interactive Hover Symbol Bar + Collapsible Glossary */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <span className="mr-1 font-medium text-[var(--text-muted)]">Di chuột xem ký hiệu:</span>
                <FormulaSymbol symbol="A" meaning="Số tiền gửi đều mỗi đầu tháng (10.000.000 ₫)." unit="₫/tháng" />
                <FormulaSymbol symbol="i₁" meaning="Lãi suất tháng Giai đoạn 1: 4%/12 = 1/300." unit="%/tháng" />
                <FormulaSymbol symbol="i₂" meaning="Lãi suất tháng Giai đoạn 2: 5%/12 = 1/240." unit="%/tháng" />
                <FormulaSymbol symbol="T₁₂" meaning="Tổng tích lũy ngay đầu tháng thứ 13." unit="₫" />
                <FormulaSymbol symbol="T₂₅" meaning="Tổng cả gốc và lãi rút ra đầu tháng thứ 25." unit="₫" />
              </div>
              <FormulaGlossaryPanel
                title="Bảng chú thích công thức Bài 5 (đóng/mở)"
                items={COMMON_FORMULA_GLOSSARY.bai5}
              />

              {/* Tabbed Original Exam Scans & Timeline */}
              <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: 'problem', label: '1. Đề bài gốc Sở Nghệ An' },
                    { id: 'timeline', label: '2. Công thức & Trục T1 → T25' },
                    { id: 'solution', label: '3. Ảnh lời giải chi tiết' },
                  ] as const).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNgheAnTab(t.id)}
                      className={`px-3 py-1.5 text-xs rounded-[8px] border cursor-pointer transition-colors ${
                        ngheAnTab === t.id
                          ? 'segment-active border-[var(--border-highlight)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {ngheAnTab === 'problem' && (
                  <div className="space-y-3">
                    <img
                      src="/assets/aistudio/image_d6dd8fc2.png"
                      alt="Đề thi thử lần 2 Sở GD&ĐT Nghệ An Câu 5 - Anh Hùng"
                      className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-white"
                    />
                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                      <strong>Tóm tắt đề:</strong> Đều đặn ngày đầu mỗi tháng, anh Hùng gửi <strong>10 triệu đồng</strong> theo lãi kép kỳ hạn 1 tháng.
                      12 tháng đầu lãi suất <strong>4%/năm</strong> (<code className="font-mono">i₁ = 4%/12 = 1/300</code>). Từ tháng 13 đến hết tháng 24, ngân hàng nâng lãi suất lên <strong>5%/năm</strong> (<code className="font-mono">i₂ = 5%/12 = 1/240</code>) cho cả gốc cũ lẫn tiền gửi mới.
                      Hỏi đầu tháng 25 anh Hùng rút được bao nhiêu triệu đồng (làm tròn đến hàng đơn vị)?
                    </p>
                  </div>
                )}

                {ngheAnTab === 'timeline' && (
                  <div className="space-y-2.5">
                    <img
                      src="/assets/aistudio/image_2e0eb888.png"
                      alt="Bảng công thức lãi kép gửi định kỳ và sơ đồ trục thời gian T1 đến T25"
                      className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-white"
                    />
                    <div className="text-xs text-[var(--text-secondary)]">
                      Trục thời gian tách rõ 2 chặng: <strong className="text-amber-500">12 tháng đầu (4%/năm)</strong> dồn về mốc <code className="font-mono">T₁₂</code>, sau đó cả khối tiền cũ lẫn 12 khoản gửi mới cùng chạy theo <strong className="text-cyan-400">12 tháng sau (5%/năm)</strong> đến mốc <code className="font-mono">T₂₅</code>.
                    </div>
                  </div>
                )}

                {ngheAnTab === 'solution' && (
                  <div className="space-y-3">
                    <img
                      src="/assets/aistudio/image_77327234.png"
                      alt="Lời giải chi tiết phần a và thông số ban đầu"
                      className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-white"
                    />
                    <img
                      src="/assets/aistudio/image_6b4c3fa8.png"
                      alt="Lời giải chi tiết Giai đoạn 1 và Giai đoạn 2"
                      className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-white"
                    />
                    <p className="text-[11.5px] text-amber-500 dark:text-amber-400">
                      Lưu ý kiểm toán số học: ảnh gốc làm tròn trung gian <code className="font-mono">T₁₂ ≈ 122,6334</code>; khi bấm không làm tròn bằng engine máy tính chuẩn ra <code className="font-mono">T₁₂ = {formatVND(anhHung.stage1End)}</code> và tổng cuối <code className="font-mono">T₂₅ = {formatVND(anhHung.stage2End)}</code> (cùng làm tròn thành <strong>252 triệu đồng</strong>).
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-[var(--border-subtle)] py-4">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Hết Giai đoạn 1 (T₁₂)</div>
                  <div className="mt-1 font-mono font-bold text-lg whitespace-nowrap">
                    {formatVND(anhHung.stage1End)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Tổng gốc tự góp (24 tháng)</div>
                  <div className="mt-1 font-mono font-bold text-lg whitespace-nowrap">
                    {formatVND(anhHung.totalContributed)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Đầu tháng 25 (T₂₅)</div>
                  <div className="mt-1 font-mono font-bold text-lg accent-text whitespace-nowrap">
                    {formatVND(anhHung.stage2End)}
                  </div>
                  <div className="text-[11px] text-emerald-500 font-semibold mt-0.5">
                    Làm tròn hàng đơn vị: 252 triệu đồng
                  </div>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={anhHung.timeline} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                    <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={58} />
                    <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area type="monotone" dataKey="balance" name="Tổng tích lũy có lãi" stroke={isDark ? '#BFE87A' : '#1B5E4A'} strokeWidth={2.5} fill={isDark ? 'rgba(191,232,122,0.18)' : 'rgba(27,94,74,0.12)'} />
                    <Area type="monotone" dataKey="contributed" name="Tổng gốc tự góp" stroke={isDark ? '#A78BFA' : '#6D28D9'} strokeWidth={2} strokeDasharray="4 4" fill="transparent" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="surface-elevated p-4 text-xs sm:text-sm space-y-2 overflow-x-auto">
                <div className="font-semibold">Công thức từng giai đoạn (đầu kỳ):</div>
                <MathExpression latex={String.raw`S_{12} = 10\left[\frac{(1+i_1)^{12}-1}{i_1}\right](1+i_1),\quad S_{24} = S_{12}(1+i_2)^{12} + 10\left[\frac{(1+i_2)^{12}-1}{i_2}\right](1+i_2)`} display />
                <p className="text-xs text-[var(--text-muted)]">
                  Tổng tiền lãi sinh ra sau 2 năm: <strong className="font-mono whitespace-nowrap">{formatVND(anhHung.totalInterest)}</strong>.
                </p>
              </div>
            </section>
          )}

          {activeStep === 2 && chapter === 'bai6' && (
            <section className="surface-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="kicker">Đề mẫu SGK · Đã nạp sẵn</div>
                  <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium">
                    Vay ô tô 500 triệu trong 60 tháng (7,4%/năm)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoanV(500_000_000);
                    setLoanR(7.4);
                    setLoanN(60);
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                >
                  Đặt lại số đề mẫu SGK
                </button>
              </div>

              <div className="overflow-x-auto surface-elevated p-4 space-y-3">
                <MathExpression latex={String.raw`M = V\cdot\frac{i}{1-(1+i)^{-n}} \approx 9\,995\,231\;\text{₫/tháng}`} display />
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <span className="mr-1 text-[var(--text-muted)]">Ký hiệu:</span>
                  <FormulaSymbol symbol="M" meaning="Số tiền trả góp cố định mỗi tháng (gồm cả gốc lẫn lãi)." unit="₫/tháng" />
                  <FormulaSymbol symbol="V" meaning="Tổng dư nợ gốc ban đầu (500.000.000 ₫)." unit="₫" />
                  <FormulaSymbol symbol="i" meaning="Lãi suất tháng (i = 7,4%/12 ≈ 0,6167%/tháng)." unit="%/tháng" />
                  <FormulaSymbol symbol="n" meaning="Tổng số tháng trả góp (60 tháng = 5 năm)." unit="tháng" />
                </div>
              </div>
              <FormulaGlossaryPanel
                title="Bảng chú thích công thức vay trả góp (đóng/mở)"
                items={COMMON_FORMULA_GLOSSARY.bai6}
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-mono uppercase text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Tháng</th>
                      <th className="py-2 px-3 text-right">Trả đều (M)</th>
                      <th className="py-2 px-3 text-right">Trả gốc</th>
                      <th className="py-2 px-3 text-right">Trả lãi</th>
                      <th className="py-2 pl-3 text-right">Dư nợ còn lại</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...loanSchedule.rows.slice(0, 4), ...loanSchedule.rows.slice(-2)].map((r) => (
                      <tr key={r.month} className="border-b border-[var(--border-subtle)]/50">
                        <td className="py-2 pr-3 font-mono whitespace-nowrap">Tháng {r.month}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap">{formatVND(r.payment)}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap accent-text">{formatVND(r.principalPart)}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap accent-tertiary-text">{formatVND(r.interestPart)}</td>
                        <td className="py-2 pl-3 text-right font-mono tabular-nums whitespace-nowrap">{formatVND(r.remainingBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                Hiển thị 4 tháng đầu và 2 tháng cuối. Quy tắc làm tròn: đồng VND gần nhất.
              </p>
            </section>
          )}

          {activeStep === 2 && chapter === 'bai7' && (
            <section className="surface-card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="kicker">So sánh tần suất ghép lãi</div>
                  <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium">
                    Mục tiêu 100 triệu sau 2 năm (lãi suất 6%/năm)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSandbox('tools', 'FIN-08')}
                  className="btn-secondary px-3 py-1.5 text-xs cursor-pointer whitespace-nowrap"
                >
                  Mở máy tính FIN-08 đầy đủ
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="surface-elevated p-5 space-y-2">
                  <div className="text-xs font-mono text-[var(--text-muted)]">Ghép theo năm (n = 1)</div>
                  <div className="font-display-num text-3xl font-medium whitespace-nowrap">
                    {calculateFormula('FIN-08', { A: 100_000_000, rPct: 6, n: 1, t: 2 }).primaryFormatted}
                  </div>
                  <div className="overflow-x-auto pt-1">
                    <MathExpression latex={String.raw`P = 100\,(1+0{,}06)^{-2} \approx 89{,}00\;\text{triệu}`} display={false} />
                  </div>
                </div>
                <div className="surface-elevated p-5 space-y-2 border border-[var(--accent-primary)]/40">
                  <div className="text-xs font-mono accent-text">Ghép theo tháng (n = 12)</div>
                  <div className="font-display-num text-3xl font-medium accent-text whitespace-nowrap">
                    {calculateFormula('FIN-08', { A: 100_000_000, rPct: 6, n: 12, t: 2 }).primaryFormatted}
                  </div>
                  <div className="overflow-x-auto pt-1">
                    <MathExpression latex={String.raw`P = 100\,(1+0{,}06/12)^{-24} \approx 88{,}72\;\text{triệu}`} display={false} />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <span className="mr-1 text-[var(--text-muted)]">Ký hiệu:</span>
                <FormulaSymbol symbol="PV / P" meaning="Giá trị hiện tại cần bỏ vào ngay hôm nay." unit="₫" />
                <FormulaSymbol symbol="A" meaning="Số tiền mục tiêu tương lai (100.000.000 ₫)." unit="₫" />
                <FormulaSymbol symbol="r" meaning="Lãi suất năm dùng để chiết khấu (6%/năm)." unit="%/năm" />
                <FormulaSymbol symbol="n" meaning="Số kỳ ghép lãi mỗi năm (1 hoặc 12)." unit="kỳ/năm" />
                <FormulaSymbol symbol="t" meaning="Thời gian chờ đạt mục tiêu (2 năm)." unit="năm" />
              </div>
              <FormulaGlossaryPanel
                title="Bảng chú thích công thức chiết khấu PV (đóng/mở)"
                items={COMMON_FORMULA_GLOSSARY.bai7}
              />

              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Nhận xét: Cùng lãi suất niêm yết 6%/năm, ghép lãi theo tháng giúp bạn cần chuẩn bị ít vốn ban đầu hơn nhờ lãi được nhập gốc dày hơn (chênh lệch ~280.935 ₫ trên mỗi 100 triệu mục tiêu).
              </p>
            </section>
          )}

          {/* ==================== STEP 4: MINI-QUIZ & GÓC THAM KHẢO ==================== */}
          {activeStep === 3 && (
            <section className="space-y-6">
              <div className="space-y-4">
                <h2 className="font-editorial text-xl sm:text-2xl font-medium">
                  Mini-quiz chốt {meta.badge}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {meta.quiz.map((q, idx) => {
                    const picked = quizPicked[q.id];
                    const checked = quizChecked[q.id];
                    const ok = checked && picked === q.correctIndex;
                    return (
                      <div key={q.id} className="surface-card p-5 space-y-3.5">
                        <div className="text-xs font-mono text-[var(--text-muted)]">
                          Câu {idx + 1} / {meta.quiz.length}
                        </div>
                        <p className="text-sm font-semibold leading-relaxed">{q.prompt}</p>
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => {
                            const active = picked === optIdx;
                            let cls = 'border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]';
                            if (checked) {
                              if (optIdx === q.correctIndex) cls = 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500';
                              else if (active) cls = 'border-red-500/60 bg-red-500/10 text-red-400';
                            } else if (active) {
                              cls = 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-medium';
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={checked}
                                onClick={() => setQuizPicked((p) => ({ ...p, [q.id]: optIdx }))}
                                className={`w-full text-left px-3 py-2 text-xs sm:text-[13px] rounded-[8px] border transition-colors cursor-pointer ${cls}`}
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
                            onClick={() => setQuizChecked((p) => ({ ...p, [q.id]: true }))}
                            className="accent-btn px-4 py-1.5 text-xs cursor-pointer disabled:opacity-40"
                          >
                            Kiểm tra
                          </button>
                        ) : (
                          <div className="surface-elevated p-3 text-xs space-y-1">
                            <div className={`font-semibold flex items-center gap-1.5 ${ok ? 'text-emerald-500' : 'text-red-400'}`}>
                              {ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                              {ok ? 'Chính xác!' : 'Xem lại lời giải:'}
                            </div>
                            <p className="text-[var(--text-secondary)]">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold">
                      {isCompleted
                        ? `Đã hoàn thành ${meta.badge} ✓ (không thể hủy đánh dấu)`
                        : `Hoàn tất lộ trình ${meta.badge}`}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {isCompleted
                        ? 'Bạn đã nhận trọn +40 XP của bài này. Hãy chuyển sang phần tiếp theo.'
                        : 'Điểm +40 XP sẽ cộng cố định một lần khi bạn hoàn thành và tiếp tục lộ trình.'}
                    </div>
                  </div>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-[8px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 whitespace-nowrap">
                      <CheckCircle2 className="h-4 w-4" />
                      Đã hoàn thành (+40 XP)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteLesson(meta.slug);
                        if (chapter !== 'bai7') {
                          handleSelectChapter(chapter === 'bai5' ? 'bai6' : 'bai7');
                        }
                      }}
                      className="accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-[8px] cursor-pointer whitespace-nowrap"
                    >
                      {chapter !== 'bai7'
                        ? `Hoàn thành ${meta.badge} & sang ${chapter === 'bai5' ? 'Bài 6' : 'Bài 7'}`
                        : 'Hoàn thành Bài 7 (100% Chuyên đề)'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Quiet Reference & Media Corner */}
              <div className="surface-card p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Góc tham khảo & Media
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {meta.mediaLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="surface-elevated p-3.5 flex items-start justify-between gap-2 hover:border-[var(--border-highlight)] border border-transparent transition-colors"
                    >
                      <div>
                        <div className="text-xs sm:text-[13px] font-semibold text-[var(--text-primary)]">
                          {link.label}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
                          {link.note}
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] mt-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={activeStep === 0}
              onClick={() => {
                setActiveStep((s) => Math.max(0, s - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Bước trước
            </button>

            <span className="text-xs font-mono text-[var(--text-muted)]">
              {activeStep + 1} / {meta.steps.length}
            </span>

            {activeStep < meta.steps.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setActiveStep((s) => Math.min(meta.steps.length - 1, s + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
              >
                Tiếp tục
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : chapter !== 'bai7' ? (
              <button
                type="button"
                onClick={() => {
                  onCompleteLesson(meta.slug);
                  handleSelectChapter(chapter === 'bai5' ? 'bai6' : 'bai7');
                }}
                className="accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
              >
                {isCompleted ? `Sang ${chapter === 'bai5' ? 'Bài 6' : 'Bài 7'}` : `Hoàn thành & sang ${chapter === 'bai5' ? 'Bài 6' : 'Bài 7'}`}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onCompleteLesson(meta.slug);
                  if (isCompleted) onOpenFinance();
                }}
                className="accent-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
              >
                {isCompleted ? 'Mở Sổ quỹ 12A1' : 'Hoàn thành trọn bộ 3 bài'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
