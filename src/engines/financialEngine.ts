import Decimal from 'decimal.js';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

export type FormulaCode =
  | 'FIN-01'
  | 'FIN-02'
  | 'FIN-03'
  | 'FIN-04'
  | 'FIN-05'
  | 'FIN-06'
  | 'FIN-07'
  | 'FIN-08'
  | 'FIN-09';

export interface FormulaFieldDef {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  description: string;
  isPercent?: boolean;
  isInteger?: boolean;
}

export interface ChartPoint {
  period: number;
  label: string;
  primary: number;
  secondary?: number;
  tertiary?: number;
  principal?: number;
  interest?: number;
}

export interface BreakdownItem {
  label: string;
  value: string;
  detail?: string;
}

export interface CalculationOutput {
  formulaCode: FormulaCode;
  title: string;
  primaryLabel: string;
  primaryValue: number;
  primaryFormatted: string;
  subtitle: string;
  latexGeneral: string;
  latexSubstituted: string;
  interpretation: string[];
  assumptions: string;
  breakdown: BreakdownItem[];
  chartData: ChartPoint[];
  chartSeriesLabels: {
    primary: string;
    secondary?: string;
    tertiary?: string;
  };
}

export interface FormulaMetadata {
  code: FormulaCode;
  shortTitle: string;
  title: string;
  lessonGroup: 'Bài 5' | 'Bài 6' | 'Bài 7';
  summary: string;
  latex: string;
  terms: Array<{ symbol: string; name: string; meaning: string }>;
  fields: FormulaFieldDef[];
}

export const formatVND = (value: number): string => {
  if (!Number.isFinite(value)) return '0 ₫';
  return `${Math.round(value).toLocaleString('vi-VN')} ₫`;
};

export const formatShortVND = (value: number): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2).replace('.', ',')} tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000).toLocaleString('vi-VN')}k`;
  return `${sign}${Math.round(abs).toLocaleString('vi-VN')}`;
};

export const formatPercent = (decimalOrPct: number, isAlreadyPercent = false): string => {
  const pct = isAlreadyPercent ? decimalOrPct : decimalOrPct * 100;
  return `${pct.toFixed(2).replace('.', ',')}%`;
};

const fmtLatexNum = (n: number, decimals = 0): string => {
  if (decimals === 0) return Math.round(n).toLocaleString('de-DE');
  return n.toFixed(decimals).replace('.', '{,}');
};

export const FORMULA_CATALOG: FormulaMetadata[] = [
  {
    code: 'FIN-01',
    shortTitle: 'Lãi đơn',
    title: 'Tính lãi đơn (Simple Interest)',
    lessonGroup: 'Bài 5',
    summary: 'Tiền lãi chỉ tính trên vốn gốc ban đầu, không nhập lãi vào vốn để tính tiếp.',
    latex: 'A = P(1 + rt)',
    terms: [
      { symbol: 'A', name: 'Tổng giá trị', meaning: 'Số tiền cả gốc lẫn lãi nhận được sau t năm.' },
      { symbol: 'P', name: 'Vốn gốc', meaning: 'Số tiền ban đầu gửi hoặc cho vay (VND).' },
      { symbol: 'r', name: 'Lãi suất năm', meaning: 'Nhập theo %, nội bộ engine quy đổi thành r/100.' },
      { symbol: 't', name: 'Thời gian', meaning: 'Tổng số năm tính lãi.' },
    ],
    fields: [
      { key: 'P', label: 'Vốn gốc ban đầu (P)', unit: '₫', min: 1_000_000, max: 1_000_000_000, step: 1_000_000, defaultValue: 100_000_000, description: 'Số tiền gửi ban đầu.' },
      { key: 'rPct', label: 'Lãi suất năm (r)', unit: '%/năm', min: 0, max: 25, step: 0.1, defaultValue: 6, description: 'Ví dụ nhập 6 tương ứng 0,06.', isPercent: true },
      { key: 't', label: 'Số năm (t)', unit: 'năm', min: 0, max: 30, step: 1, defaultValue: 10, description: 'Khoảng thời gian gửi.', isInteger: true },
    ],
  },
  {
    code: 'FIN-02',
    shortTitle: 'Lãi đơn theo ngày',
    title: 'Lãi đơn tính theo số ngày',
    lessonGroup: 'Bài 5',
    summary: 'Áp dụng cho kỳ gửi ngắn hạn, vay nóng hoặc tính phí quá hạn theo quy ước 365 ngày/năm.',
    latex: 'I = \\frac{P \\cdot r \\cdot d}{365}',
    terms: [
      { symbol: 'I', name: 'Tiền lãi', meaning: 'Số tiền lãi phát sinh trong d ngày.' },
      { symbol: 'P', name: 'Vốn gốc', meaning: 'Số tiền gửi hoặc dư nợ tính lãi.' },
      { symbol: 'r', name: 'Lãi suất năm', meaning: 'Dạng thập phân (ví dụ 6% = 0,06).' },
      { symbol: 'd', name: 'Số ngày', meaning: 'Số ngày thực tế giữ tiền.' },
    ],
    fields: [
      { key: 'P', label: 'Số tiền gốc (P)', unit: '₫', min: 1_000_000, max: 500_000_000, step: 1_000_000, defaultValue: 50_000_000, description: 'Khoản tiền gửi hoặc nợ.' },
      { key: 'rPct', label: 'Lãi suất năm (r)', unit: '%/năm', min: 0, max: 40, step: 0.1, defaultValue: 8, description: 'Quy ước 1 năm = 365 ngày.', isPercent: true },
      { key: 'd', label: 'Số ngày (d)', unit: 'ngày', min: 1, max: 365, step: 1, defaultValue: 90, description: 'Số ngày thực tế.', isInteger: true },
    ],
  },
  {
    code: 'FIN-03',
    shortTitle: 'Lãi kép',
    title: 'Lãi kép (Compound Interest)',
    lessonGroup: 'Bài 5',
    summary: 'Tiền lãi sau mỗi kỳ được cộng dồn vào vốn gốc để tiếp tục sinh lãi ở kỳ kế tiếp.',
    latex: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt}',
    terms: [
      { symbol: 'A', name: 'Giá trị tương lai', meaning: 'Tổng số tiền nhận được cuối kỳ.' },
      { symbol: 'P', name: 'Vốn gốc', meaning: 'Khoản tiền đầu tư ban đầu.' },
      { symbol: 'r', name: 'Lãi suất năm', meaning: 'Tỷ lệ sinh lời danh nghĩa hàng năm.' },
      { symbol: 'n', name: 'Số kỳ ghép/năm', meaning: '1 (năm), 2 (6 tháng), 4 (quý), 12 (tháng).' },
      { symbol: 't', name: 'Thời gian', meaning: 'Tổng số năm đầu tư.' },
    ],
    fields: [
      { key: 'P', label: 'Vốn ban đầu (P)', unit: '₫', min: 1_000_000, max: 1_000_000_000, step: 1_000_000, defaultValue: 100_000_000, description: 'Số vốn đầu tư một lần.' },
      { key: 'rPct', label: 'Lãi suất năm (r)', unit: '%/năm', min: 0, max: 25, step: 0.1, defaultValue: 6, description: 'Ví dụ 6%/năm = 0,06.', isPercent: true },
      { key: 'n', label: 'Số kỳ ghép lãi/năm (n)', unit: 'kỳ/năm', min: 1, max: 12, step: 1, defaultValue: 12, description: '12 = ghép hàng tháng.', isInteger: true },
      { key: 't', label: 'Số năm (t)', unit: 'năm', min: 0, max: 35, step: 1, defaultValue: 10, description: 'Thời gian tích lũy.', isInteger: true },
    ],
  },
  {
    code: 'FIN-04',
    shortTitle: 'Gửi định kỳ',
    title: 'Gửi tiền định kỳ đầu kỳ (Annuity Due)',
    lessonGroup: 'Bài 5',
    summary: 'Gửi đều đặn một khoản A vào đầu mỗi kỳ trong n kỳ với lãi suất mỗi kỳ i.',
    latex: 'T = \\frac{A}{i}\\left[(1+i)^n - 1\\right](1+i)',
    terms: [
      { symbol: 'T', name: 'Tổng tích lũy', meaning: 'Số tiền nhận được cuối kỳ thứ n.' },
      { symbol: 'A', name: 'Khoản gửi định kỳ', meaning: 'Số tiền nộp vào đầu mỗi tháng.' },
      { symbol: 'i', name: 'Lãi suất mỗi kỳ', meaning: 'Bằng r/12 nếu gửi hàng tháng.' },
      { symbol: 'n', name: 'Tổng số kỳ gửi', meaning: 'Tổng số tháng tích lũy.' },
    ],
    fields: [
      { key: 'A', label: 'Khoản gửi mỗi tháng (A)', unit: '₫', min: 200_000, max: 50_000_000, step: 200_000, defaultValue: 2_000_000, description: 'Gửi vào đầu mỗi tháng.' },
      { key: 'rPct', label: 'Lãi suất năm (r)', unit: '%/năm', min: 0, max: 20, step: 0.1, defaultValue: 7, description: 'Lãi suất kép theo tháng.', isPercent: true },
      { key: 'n', label: 'Số tháng gửi (n)', unit: 'tháng', min: 1, max: 360, step: 1, defaultValue: 120, description: '120 tháng = 10 năm.', isInteger: true },
    ],
  },
  {
    code: 'FIN-05',
    shortTitle: 'Lạm phát & sức mua',
    title: 'Sức mua thực tế sau lạm phát',
    lessonGroup: 'Bài 5',
    summary: 'Đo lường giá trị thực sự của một khoản tiền mặt khi mặt bằng giá tăng g% mỗi năm.',
    latex: 'A = P(1 - g)^n',
    terms: [
      { symbol: 'A', name: 'Sức mua còn lại', meaning: 'Giá trị quy đổi về mặt bằng giá hiện tại.' },
      { symbol: 'P', name: 'Số tiền danh nghĩa', meaning: 'Số tiền giữ nguyên không sinh lời.' },
      { symbol: 'g', name: 'Tỷ lệ lạm phát/năm', meaning: 'Mức tăng giá hàng hóa bình quân năm.' },
      { symbol: 'n', name: 'Số năm', meaning: 'Khoảng thời gian chịu lạm phát.' },
    ],
    fields: [
      { key: 'P', label: 'Số tiền hiện tại (P)', unit: '₫', min: 1_000_000, max: 2_000_000_000, step: 1_000_000, defaultValue: 100_000_000, description: 'Số tiền giữ bằng tiền mặt.' },
      { key: 'gPct', label: 'Lạm phát trung bình (g)', unit: '%/năm', min: 0, max: 20, step: 0.1, defaultValue: 4, description: 'Tỷ lệ trượt giá hàng năm.', isPercent: true },
      { key: 'n', label: 'Số năm (n)', unit: 'năm', min: 1, max: 35, step: 1, defaultValue: 10, description: 'Khoảng thời gian khảo sát.', isInteger: true },
    ],
  },
  {
    code: 'FIN-06',
    shortTitle: 'Lãi suất thực',
    title: 'Lãi suất thực (Phương trình Fisher)',
    lessonGroup: 'Bài 5',
    summary: 'Cho biết tài sản thực sự tăng thêm bao nhiêu % sức mua sau khi trừ đi lạm phát.',
    latex: 'r_{\\text{real}} = \\frac{r - g}{1 + g}',
    terms: [
      { symbol: 'r_{\\text{real}}', name: 'Lãi suất thực', meaning: 'Tốc độ tăng sức mua thực tế.' },
      { symbol: 'r', name: 'Lãi suất danh nghĩa', meaning: 'Con số ngân hàng công bố trên hợp đồng.' },
      { symbol: 'g', name: 'Tỷ lệ lạm phát', meaning: 'Chỉ số tăng giá tiêu dùng CPI.' },
    ],
    fields: [
      { key: 'rPct', label: 'Lãi suất danh nghĩa (r)', unit: '%/năm', min: 0, max: 30, step: 0.1, defaultValue: 7.2, description: 'Lãi suất tiết kiệm hoặc đầu tư.', isPercent: true },
      { key: 'gPct', label: 'Tỷ lệ lạm phát (g)', unit: '%/năm', min: 0, max: 25, step: 0.1, defaultValue: 4.0, description: 'Tỷ lệ lạm phát năm.', isPercent: true },
    ],
  },
  {
    code: 'FIN-07',
    shortTitle: 'Trả góp khoản vay',
    title: 'Tính khoản trả góp đều hàng tháng',
    lessonGroup: 'Bài 6',
    summary: 'Áp dụng cho vay mua xe, mua nhà hoặc mua trả góp lãi suất cố định, trả cuối kỳ.',
    latex: 'M = V \\cdot \\frac{i}{1 - (1+i)^{-n}}',
    terms: [
      { symbol: 'M', name: 'Tiền trả mỗi tháng', meaning: 'Gồm cả phần trả gốc và lãi hàng tháng.' },
      { symbol: 'V', name: 'Số tiền vay', meaning: 'Khoản nợ gốc ban đầu.' },
      { symbol: 'i', name: 'Lãi suất tháng', meaning: 'Bằng r/12 (lãi suất năm chia 12).' },
      { symbol: 'n', name: 'Số tháng vay', meaning: 'Tổng số kỳ thanh toán.' },
    ],
    fields: [
      { key: 'V', label: 'Số tiền vay (V)', unit: '₫', min: 5_000_000, max: 5_000_000_000, step: 5_000_000, defaultValue: 200_000_000, description: 'Khoản vay gốc ban đầu.' },
      { key: 'rPct', label: 'Lãi suất năm (r)', unit: '%/năm', min: 0, max: 36, step: 0.1, defaultValue: 10.5, description: 'Lãi suất cố định theo dư nợ giảm dần.', isPercent: true },
      { key: 'n', label: 'Thời hạn vay (n)', unit: 'tháng', min: 3, max: 300, step: 1, defaultValue: 36, description: 'Số tháng thanh toán.', isInteger: true },
    ],
  },
  {
    code: 'FIN-08',
    shortTitle: 'Giá trị hiện tại',
    title: 'Giá trị hiện tại (Present Value)',
    lessonGroup: 'Bài 7',
    summary: 'Tính số tiền cần có ngay hôm nay để đạt được một mục tiêu A trong tương lai.',
    latex: 'P = A\\left(1 + \\frac{r}{n}\\right)^{-nt}',
    terms: [
      { symbol: 'P', name: 'Giá trị hiện tại', meaning: 'Số tiền cần chiết khấu/đầu tư hôm nay.' },
      { symbol: 'A', name: 'Mục tiêu tương lai', meaning: 'Số tiền mong muốn sau t năm.' },
      { symbol: 'r', name: 'Tỷ suất sinh lời/năm', meaning: 'Lãi suất kỳ vọng hoặc chiết khấu.' },
      { symbol: 'n', name: 'Số kỳ ghép/năm', meaning: 'Thường chọn 12 (hàng tháng) hoặc 1.' },
      { symbol: 't', name: 'Số năm', meaning: 'Thời gian chờ đến khi nhận tiền.' },
    ],
    fields: [
      { key: 'A', label: 'Mục tiêu tương lai (A)', unit: '₫', min: 5_000_000, max: 5_000_000_000, step: 5_000_000, defaultValue: 500_000_000, description: 'Khoản tiền cần đạt.' },
      { key: 'rPct', label: 'Lãi suất chiết khấu (r)', unit: '%/năm', min: 0, max: 25, step: 0.1, defaultValue: 7, description: 'Lãi suất kỳ vọng hàng năm.', isPercent: true },
      { key: 'n', label: 'Số kỳ ghép/năm (n)', unit: 'kỳ/năm', min: 1, max: 12, step: 1, defaultValue: 12, description: 'Số lần ghép lãi mỗi năm.', isInteger: true },
      { key: 't', label: 'Số năm (t)', unit: 'năm', min: 1, max: 35, step: 1, defaultValue: 8, description: 'Thời gian mục tiêu.', isInteger: true },
    ],
  },
  {
    code: 'FIN-09',
    shortTitle: 'Mục tiêu tiết kiệm',
    title: 'Tính khoản gửi mỗi tháng để đạt mục tiêu',
    lessonGroup: 'Bài 7',
    summary: 'Xác định số tiền cần trích lập đều đặn đầu mỗi tháng để đạt số vốn mong muốn.',
    latex: 'A = \\frac{T \\cdot i}{\\left[(1+i)^n - 1\\right](1+i)}',
    terms: [
      { symbol: 'A', name: 'Khoản gửi hàng tháng', meaning: 'Mức tiết kiệm kỷ luật mỗi đầu tháng.' },
      { symbol: 'T', name: 'Mục tiêu tài chính', meaning: 'Tổng số tiền muốn tích lũy.' },
      { symbol: 'i', name: 'Lãi suất tháng', meaning: 'Bằng r/12.' },
      { symbol: 'n', name: 'Số tháng tích lũy', meaning: 'Tổng số tháng thực hiện kế hoạch.' },
    ],
    fields: [
      { key: 'T', label: 'Số tiền mục tiêu (T)', unit: '₫', min: 5_000_000, max: 5_000_000_000, step: 5_000_000, defaultValue: 150_000_000, description: 'Ví dụ: mua laptop, học phí đại học.' },
      { key: 'rPct', label: 'Lãi suất năm (r)', unit: '%/năm', min: 0, max: 20, step: 0.1, defaultValue: 6.5, description: 'Lãi suất tiết kiệm dự kiến.', isPercent: true },
      { key: 'n', label: 'Thời hạn mục tiêu (n)', unit: 'tháng', min: 1, max: 240, step: 1, defaultValue: 48, description: '48 tháng = 4 năm đại học.', isInteger: true },
    ],
  },
];

export function getDefaultInputs(code: FormulaCode): Record<string, number> {
  const meta = FORMULA_CATALOG.find((f) => f.code === code)!;
  const out: Record<string, number> = {};
  for (const field of meta.fields) {
    out[field.key] = field.defaultValue;
  }
  return out;
}

/**
 * Single source of truth for ALL calculators, charts, 2D/3D simulations, and Presentation Mode.
 * Uses Decimal.js internally to eliminate binary floating-point rounding drift.
 */
export function calculateFormula(
  code: FormulaCode,
  rawInputs: Record<string, number>,
): CalculationOutput {
  const safeNum = (k: string, fallback = 0) => {
    const val = Number(rawInputs[k]);
    return Number.isFinite(val) ? val : fallback;
  };

  if (code === 'FIN-01') {
    const P = new Decimal(Math.max(0, safeNum('P', 100_000_000)));
    const rPct = new Decimal(Math.max(0, safeNum('rPct', 6)));
    const r = rPct.div(100);
    const t = new Decimal(Math.max(0, safeNum('t', 10)));

    const interest = P.mul(r).mul(t);
    const A = P.plus(interest);
    const years = Math.max(1, Math.round(t.toNumber()));
    const chartData: ChartPoint[] = [];
    for (let y = 0; y <= years; y++) {
      const yInt = P.mul(r).mul(y);
      chartData.push({
        period: y,
        label: `Năm ${y}`,
        primary: Math.round(P.plus(yInt).toNumber()),
        secondary: Math.round(P.toNumber()),
        interest: Math.round(yInt.toNumber()),
        principal: Math.round(P.toNumber()),
      });
    }
    return {
      formulaCode: code,
      title: 'Tổng giá trị nhận được (Lãi đơn)',
      primaryLabel: 'Giá trị cuối kỳ (A)',
      primaryValue: Math.round(A.toNumber()),
      primaryFormatted: formatVND(A.toNumber()),
      subtitle: `Vốn ${formatShortVND(P.toNumber())} · ${formatPercent(rPct.toNumber(), true)}/năm · ${t.toNumber()} năm`,
      latexGeneral: 'A = P(1 + rt)',
      latexSubstituted: `A = ${fmtLatexNum(P.toNumber())}\\left(1 + ${fmtLatexNum(r.toNumber(), 4)} \\times ${t.toNumber()}\\right) = ${fmtLatexNum(A.toNumber())}`,
      interpretation: [
        `Tiền lãi sinh ra đều đặn ${formatVND(P.mul(r).toNumber())} mỗi năm vì lãi không được cộng dồn vào gốc.`,
        `Sau ${t.toNumber()} năm, tổng tiền lãi đạt ${formatVND(interest.toNumber())}.`,
        `So với lãi kép cùng lãi suất, đường tăng trưởng của lãi đơn là đường thẳng tuyến tính.`,
      ],
      assumptions: 'Giả định lãi suất cố định, tiền lãi được rút ra hoặc không tái đầu tư qua các kỳ.',
      breakdown: [
        { label: 'Vốn gốc ban đầu', value: formatVND(P.toNumber()) },
        { label: 'Tiền lãi mỗi năm', value: formatVND(P.mul(r).toNumber()) },
        { label: 'Tổng tiền lãi', value: formatVND(interest.toNumber()) },
        { label: 'Tổng cuối kỳ', value: formatVND(A.toNumber()) },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Tổng tài sản (Lãi đơn)', secondary: 'Vốn gốc ban đầu' },
    };
  }

  if (code === 'FIN-02') {
    const P = new Decimal(Math.max(0, safeNum('P', 50_000_000)));
    const rPct = new Decimal(Math.max(0, safeNum('rPct', 8)));
    const r = rPct.div(100);
    const d = new Decimal(Math.max(1, safeNum('d', 90)));

    const I = P.mul(r).mul(d).div(365);
    const total = P.plus(I);
    const steps = 10;
    const chartData: ChartPoint[] = [];
    for (let s = 0; s <= steps; s++) {
      const day = Math.round((d.toNumber() / steps) * s);
      const dayInt = P.mul(r).mul(day).div(365);
      chartData.push({
        period: day,
        label: `Ngày ${day}`,
        primary: Math.round(P.plus(dayInt).toNumber()),
        secondary: Math.round(dayInt.toNumber()),
      });
    }
    return {
      formulaCode: code,
      title: 'Tiền lãi phát sinh theo số ngày',
      primaryLabel: 'Tiền lãi (I)',
      primaryValue: Math.round(I.toNumber()),
      primaryFormatted: formatVND(I.toNumber()),
      subtitle: `Gốc ${formatShortVND(P.toNumber())} · ${formatPercent(rPct.toNumber(), true)}/năm · ${d.toNumber()} ngày`,
      latexGeneral: 'I = \\frac{P \\cdot r \\cdot d}{365}',
      latexSubstituted: `I = \\frac{${fmtLatexNum(P.toNumber())} \\times ${fmtLatexNum(r.toNumber(), 4)} \\times ${d.toNumber()}}{365} = ${fmtLatexNum(I.toNumber())}`,
      interpretation: [
        `Mỗi ngày giữ tiền phát sinh khoảng ${formatVND(P.mul(r).div(365).toNumber())} tiền lãi.`,
        `Tổng số tiền cả gốc lẫn lãi sau ${d.toNumber()} ngày là ${formatVND(total.toNumber())}.`,
      ],
      assumptions: 'Áp dụng quy ước chuẩn 365 ngày một năm của hệ thống ngân hàng.',
      breakdown: [
        { label: 'Tiền lãi 1 ngày', value: formatVND(P.mul(r).div(365).toNumber()) },
        { label: 'Tổng lãi phát sinh', value: formatVND(I.toNumber()) },
        { label: 'Tổng cả gốc lẫn lãi', value: formatVND(total.toNumber()) },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Tổng cả gốc lẫn lãi', secondary: 'Lãi tích lũy' },
    };
  }

  if (code === 'FIN-03') {
    const P = new Decimal(Math.max(0, safeNum('P', 100_000_000)));
    const rPct = new Decimal(Math.max(0, safeNum('rPct', 6)));
    const r = rPct.div(100);
    const n = new Decimal(Math.max(1, Math.round(safeNum('n', 12))));
    const t = new Decimal(Math.max(0, safeNum('t', 10)));

    const ratePerPeriod = r.div(n);
    const totalPeriods = n.mul(t);
    const A = P.mul(ratePerPeriod.plus(1).pow(totalPeriods.toNumber()));
    const interest = A.minus(P);
    const simpleA = P.mul(r.mul(t).plus(1));
    const bonusFromCompounding = A.minus(simpleA);

    const years = Math.max(1, Math.round(t.toNumber()));
    const chartData: ChartPoint[] = [];
    for (let y = 0; y <= years; y++) {
      const compVal = P.mul(ratePerPeriod.plus(1).pow(n.mul(y).toNumber()));
      const simpVal = P.mul(r.mul(y).plus(1));
      chartData.push({
        period: y,
        label: `Năm ${y}`,
        primary: Math.round(compVal.toNumber()),
        secondary: Math.round(simpVal.toNumber()),
        principal: Math.round(P.toNumber()),
        interest: Math.round(compVal.minus(P).toNumber()),
      });
    }

    const effRate = ratePerPeriod.plus(1).pow(n.toNumber()).minus(1).mul(100);

    return {
      formulaCode: code,
      title: 'Giá trị tương lai (Lãi kép)',
      primaryLabel: 'Giá trị tương lai (A)',
      primaryValue: Math.round(A.toNumber()),
      primaryFormatted: formatVND(A.toNumber()),
      subtitle: `Vốn ${formatShortVND(P.toNumber())} · ${formatPercent(rPct.toNumber(), true)}/năm · Ghép ${n.toNumber()} kỳ/năm · ${t.toNumber()} năm`,
      latexGeneral: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt}',
      latexSubstituted: `A = ${fmtLatexNum(P.toNumber())}\\left(1 + \\frac{${fmtLatexNum(r.toNumber(), 4)}}{${n.toNumber()}}\\right)^{${n.toNumber()} \\times ${t.toNumber()}} = ${fmtLatexNum(A.toNumber())}`,
      interpretation: [
        `Tiền lãi đạt ${formatVND(interest.toNumber())}, gấp ${P.gt(0) ? A.div(P).toFixed(2).replace('.', ',') : '0'} lần vốn gốc ban đầu.`,
        `So với lãi đơn, lãi kép tạo thêm ${formatVND(bonusFromCompounding.toNumber())} nhờ cơ chế “lãi nhập gốc” qua từng kỳ.`,
        `Lãi suất hiệu dụng hàng năm (APY/EAR) là ${formatPercent(effRate.toNumber(), true)}/năm — chỉ phản ánh tần suất ghép lãi (n = ${n.toNumber()}), chưa trừ lạm phát.`,
      ],
      assumptions: 'Toàn bộ tiền lãi mỗi kỳ được giữ lại để tiếp tục sinh lãi ở các kỳ sau. Không nhầm lẫn APY (theo n) với lãi suất thực (trừ lạm phát g ở FIN-06).',
      breakdown: [
        { label: 'Vốn gốc ban đầu', value: formatVND(P.toNumber()) },
        { label: 'Tổng tiền lãi kép', value: formatVND(interest.toNumber()) },
        { label: 'Vượt trội so với lãi đơn', value: formatVND(bonusFromCompounding.toNumber()) },
        { label: 'Lãi suất hiệu dụng (APY)', value: `${effRate.toFixed(2).replace('.', ',')}%/năm` },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Lãi kép', secondary: 'Lãi đơn (so sánh)' },
    };
  }

  if (code === 'FIN-04') {
    const A = new Decimal(Math.max(0, safeNum('A', 2_000_000)));
    const rPct = new Decimal(Math.max(0, safeNum('rPct', 7)));
    const i = rPct.div(100).div(12);
    const n = Math.max(1, Math.round(safeNum('n', 120)));

    const total = i.eq(0)
      ? A.mul(n)
      : A.div(i).mul(i.plus(1).pow(n).minus(1)).mul(i.plus(1));
    const contributed = A.mul(n);
    const interest = total.minus(contributed);

    const stepMonths = Math.max(1, Math.floor(n / 12));
    const chartData: ChartPoint[] = [];
    for (let m = 0; m <= n; m += stepMonths) {
      const bal = i.eq(0)
        ? A.mul(m)
        : m === 0
          ? new Decimal(0)
          : A.div(i).mul(i.plus(1).pow(m).minus(1)).mul(i.plus(1));
      chartData.push({
        period: m,
        label: m % 12 === 0 ? `Năm ${m / 12}` : `Tháng ${m}`,
        primary: Math.round(bal.toNumber()),
        secondary: Math.round(A.mul(m).toNumber()),
      });
    }
    if (chartData[chartData.length - 1]?.period !== n) {
      chartData.push({
        period: n,
        label: `Tháng ${n}`,
        primary: Math.round(total.toNumber()),
        secondary: Math.round(contributed.toNumber()),
      });
    }

    return {
      formulaCode: code,
      title: 'Tổng tích lũy gửi định kỳ đầu tháng',
      primaryLabel: 'Tổng tài sản cuối kỳ (T)',
      primaryValue: Math.round(total.toNumber()),
      primaryFormatted: formatVND(total.toNumber()),
      subtitle: `Gửi ${formatShortVND(A.toNumber())}/tháng · ${formatPercent(rPct.toNumber(), true)}/năm · ${n} tháng`,
      latexGeneral: 'T = \\frac{A}{i}\\left[(1+i)^n - 1\\right](1+i)',
      latexSubstituted: i.eq(0)
        ? `T = ${fmtLatexNum(A.toNumber())} \\times ${n} = ${fmtLatexNum(total.toNumber())}`
        : `T = \\frac{${fmtLatexNum(A.toNumber())}}{${fmtLatexNum(i.toNumber(), 5)}}\\left[(1+${fmtLatexNum(i.toNumber(), 5)})^{${n}} - 1\\right](1+${fmtLatexNum(i.toNumber(), 5)}) = ${fmtLatexNum(total.toNumber())}`,
      interpretation: [
        `Tổng số tiền bạn tự bỏ vào sau ${n} tháng là ${formatVND(contributed.toNumber())}.`,
        `Tiền lãi kép sinh thêm là ${formatVND(interest.toNumber())}, chiếm ${total.gt(0) ? interest.div(total).mul(100).toFixed(1).replace('.', ',') : '0'}% tổng giá trị.`,
      ],
      assumptions: 'Khoản tiền được nộp đều đặn vào đầu mỗi tháng với lãi suất ghép theo tháng.',
      breakdown: [
        { label: 'Tổng vốn đã nộp', value: formatVND(contributed.toNumber()) },
        { label: 'Tổng tiền lãi tích lũy', value: formatVND(interest.toNumber()) },
        { label: 'Lãi suất mỗi tháng (i)', value: `${i.mul(100).toFixed(3).replace('.', ',')}%` },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Tổng tích lũy có lãi', secondary: 'Tổng vốn tự góp' },
    };
  }

  if (code === 'FIN-05') {
    const P = new Decimal(Math.max(0, safeNum('P', 100_000_000)));
    const gPct = new Decimal(Math.max(0, Math.min(99, safeNum('gPct', 4))));
    const g = gPct.div(100);
    const n = Math.max(1, Math.round(safeNum('n', 10)));

    const purchasingPower = P.mul(new Decimal(1).minus(g).pow(n));
    const exactDiscountedPV = P.div(g.plus(1).pow(n));
    const eroded = P.minus(exactDiscountedPV);
    const equivalentCostToday = P.mul(g.plus(1).pow(n));

    const chartData: ChartPoint[] = [];
    for (let y = 0; y <= n; y++) {
      const ppExact = P.div(g.plus(1).pow(y));
      const ppApprox = P.mul(new Decimal(1).minus(g).pow(y));
      chartData.push({
        period: y,
        label: `Năm ${y}`,
        primary: Math.round(ppExact.toNumber()),
        secondary: Math.round(ppApprox.toNumber()),
        tertiary: Math.round(P.toNumber()),
      });
    }

    return {
      formulaCode: code,
      title: 'Sức mua thực tế dưới tác động lạm phát',
      primaryLabel: 'Sức mua chính xác PV = P/(1+g)^n',
      primaryValue: Math.round(exactDiscountedPV.toNumber()),
      primaryFormatted: formatVND(exactDiscountedPV.toNumber()),
      subtitle: `Tiền mặt ${formatShortVND(P.toNumber())} · Lạm phát ${formatPercent(gPct.toNumber(), true)}/năm · ${n} năm`,
      latexGeneral: 'PV = \\frac{P}{(1+g)^n} \\;\\;\\text{vs. xấp xỉ SGK:}\\; P(1-g)^n',
      latexSubstituted: `PV = \\frac{${fmtLatexNum(P.toNumber())}}{(1 + ${fmtLatexNum(g.toNumber(), 4)})^{${n}}} = ${fmtLatexNum(exactDiscountedPV.toNumber())}\\;\\;\\text{₫}`,
      interpretation: [
        `Theo chiết khấu chuẩn xác PV = P/(1+g)^n, sức mua còn lại là ${formatVND(exactDiscountedPV.toNumber())} (mất ${formatVND(eroded.toNumber())}).`,
        `Công thức xấp xỉ P(1−g)^n cho ${formatVND(purchasingPower.toNumber())} — chỉ gần đúng khi g nhỏ, lệch ${formatVND(exactDiscountedPV.minus(purchasingPower).abs().toNumber())} sau ${n} năm.`,
        `Để giữ nguyên mức sống như hôm nay, sau ${n} năm bạn cần khoảng ${formatVND(equivalentCostToday.toNumber())}.`,
      ],
      assumptions: 'Giả định tỷ lệ lạm phát hàng năm ổn định và tiền được giữ nguyên không sinh lời. Làm tròn đến đồng VND gần nhất.',
      breakdown: [
        { label: 'Tiền danh nghĩa', value: formatVND(P.toNumber()) },
        { label: 'Chiết khấu chuẩn 1/(1+g)^n', value: formatVND(exactDiscountedPV.toNumber()) },
        { label: 'Xấp xỉ SGK (1−g)^n', value: formatVND(purchasingPower.toNumber()) },
        { label: 'Sức mua bị bào mòn', value: formatVND(eroded.toNumber()) },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Chuẩn xác P/(1+g)^n', secondary: 'Xấp xỉ P(1−g)^n', tertiary: 'Danh nghĩa' },
    };
  }

  if (code === 'FIN-06') {
    const rPct = new Decimal(safeNum('rPct', 7.2));
    const gPct = new Decimal(safeNum('gPct', 4.0));
    const r = rPct.div(100);
    const g = gPct.div(100);
    const rReal = r.minus(g).div(g.plus(1));
    const rRealPct = rReal.mul(100);
    const approx = rPct.minus(gPct);

    const chartData: ChartPoint[] = [];
    for (let y = 0; y <= 10; y++) {
      chartData.push({
        period: y,
        label: `Năm ${y}`,
        primary: Math.round(100_000_000 * rReal.plus(1).pow(y).toNumber()),
        secondary: Math.round(100_000_000 * r.plus(1).pow(y).toNumber()),
        tertiary: Math.round(100_000_000 * g.plus(1).pow(y).toNumber()),
      });
    }

    return {
      formulaCode: code,
      title: 'Lãi suất thực (Phương trình Fisher)',
      primaryLabel: 'Lãi suất thực (r_real)',
      primaryValue: Number(rRealPct.toFixed(2)),
      primaryFormatted: `${rRealPct.toFixed(2).replace('.', ',')}% / năm`,
      subtitle: `Danh nghĩa ${formatPercent(rPct.toNumber(), true)} · Lạm phát ${formatPercent(gPct.toNumber(), true)}`,
      latexGeneral: 'r_{\\text{real}} = \\frac{r - g}{1 + g}',
      latexSubstituted: `r_{\\text{real}} = \\frac{${fmtLatexNum(r.toNumber(), 4)} - ${fmtLatexNum(g.toNumber(), 4)}}{1 + ${fmtLatexNum(g.toNumber(), 4)}} = ${fmtLatexNum(rRealPct.toNumber(), 2)}\\%`,
      interpretation: [
        rRealPct.gte(0)
          ? `Sức mua của bạn thực sự tăng ${rRealPct.toFixed(2).replace('.', ',')}% mỗi năm sau khi bù trừ lạm phát.`
          : `Cảnh báo: lãi suất thực âm (${rRealPct.toFixed(2).replace('.', ',')}%). Dù tài khoản tăng số, bạn vẫn đang nghèo đi về sức mua.`,
        `Phép xấp xỉ nhanh (r − g) cho ${approx.toFixed(2).replace('.', ',')}%, chênh lệch ${(approx.minus(rRealPct)).abs().toFixed(2).replace('.', ',')}% so với công thức Fisher chính xác.`,
      ],
      assumptions: 'So sánh trên cùng một kỳ hạn năm.',
      breakdown: [
        { label: 'Lãi suất danh nghĩa (r)', value: `${rPct.toFixed(2).replace('.', ',')}%` },
        { label: 'Tỷ lệ lạm phát (g)', value: `${gPct.toFixed(2).replace('.', ',')}%` },
        { label: 'Lãi suất thực chính xác', value: `${rRealPct.toFixed(2).replace('.', ',')}%` },
        { label: 'Ước lượng gần đúng (r − g)', value: `${approx.toFixed(2).replace('.', ',')}%` },
      ],
      chartData,
      chartSeriesLabels: {
        primary: 'Tài sản thực (100tr)',
        secondary: 'Tài sản danh nghĩa',
        tertiary: 'Chi phí sinh hoạt',
      },
    };
  }

  if (code === 'FIN-07') {
    const V = new Decimal(Math.max(0, safeNum('V', 200_000_000)));
    const rPct = new Decimal(Math.max(0, safeNum('rPct', 10.5)));
    const i = rPct.div(100).div(12);
    const n = Math.max(1, Math.round(safeNum('n', 36)));

    const M = i.eq(0)
      ? V.div(n)
      : V.mul(i).div(new Decimal(1).minus(i.plus(1).pow(-n)));
    const totalPaid = M.mul(n);
    const totalInterest = totalPaid.minus(V);

    const chartData: ChartPoint[] = [];
    let balance = V;
    const step = Math.max(1, Math.floor(n / 18));
    for (let m = 1; m <= n; m++) {
      const interestPortion = balance.mul(i);
      const principalPortion = M.minus(interestPortion);
      balance = Decimal.max(0, balance.minus(principalPortion));
      if (m === 1 || m % step === 0 || m === n) {
        chartData.push({
          period: m,
          label: `T${m}`,
          primary: Math.round(balance.toNumber()),
          secondary: Math.round(principalPortion.toNumber()),
          tertiary: Math.round(interestPortion.toNumber()),
        });
      }
    }

    return {
      formulaCode: code,
      title: 'Khoản thanh toán trả góp hàng tháng',
      primaryLabel: 'Tiền trả mỗi tháng (M)',
      primaryValue: Math.round(M.toNumber()),
      primaryFormatted: formatVND(M.toNumber()),
      subtitle: `Vay ${formatShortVND(V.toNumber())} · ${formatPercent(rPct.toNumber(), true)}/năm · ${n} tháng`,
      latexGeneral: 'M = V \\cdot \\frac{i}{1 - (1+i)^{-n}}',
      latexSubstituted: i.eq(0)
        ? `M = \\frac{${fmtLatexNum(V.toNumber())}}{${n}} = ${fmtLatexNum(M.toNumber())}`
        : `M = ${fmtLatexNum(V.toNumber())} \\cdot \\frac{${fmtLatexNum(i.toNumber(), 5)}}{1 - (1+${fmtLatexNum(i.toNumber(), 5)})^{-${n}}} = ${fmtLatexNum(M.toNumber())}`,
      interpretation: [
        `Mỗi tháng bạn cần trả đều ${formatVND(M.toNumber())}. Trong đó, tháng đầu tiên tiền lãi là ${formatVND(V.mul(i).toNumber())}.`,
        `Tổng số tiền phải trả sau ${n} tháng là ${formatVND(totalPaid.toNumber())}, tức tiền lãi chiếm ${V.gt(0) ? totalInterest.div(V).mul(100).toFixed(1).replace('.', ',') : '0'}% khoản vay gốc.`,
      ],
      assumptions: 'Giả định lãi suất cố định suốt kỳ vay, thanh toán đều vào cuối mỗi tháng theo dư nợ giảm dần.',
      breakdown: [
        { label: 'Trả đều mỗi tháng', value: formatVND(M.toNumber()) },
        { label: 'Số tiền vay gốc', value: formatVND(V.toNumber()) },
        { label: 'Tổng lãi phải trả', value: formatVND(totalInterest.toNumber()) },
        { label: 'Tổng chi phí khoản vay', value: formatVND(totalPaid.toNumber()) },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Dư nợ còn lại', secondary: 'Gốc trả tháng này', tertiary: 'Lãi trả tháng này' },
    };
  }

  if (code === 'FIN-08') {
    const A = new Decimal(Math.max(0, safeNum('A', 500_000_000)));
    const rPct = new Decimal(Math.max(0, safeNum('rPct', 7)));
    const r = rPct.div(100);
    const n = Math.max(1, Math.round(safeNum('n', 12)));
    const t = Math.max(1, Math.round(safeNum('t', 8)));

    const i = r.div(n);
    const P = A.mul(i.plus(1).pow(-n * t));
    const growth = A.minus(P);

    const chartData: ChartPoint[] = [];
    for (let y = 0; y <= t; y++) {
      const val = P.mul(i.plus(1).pow(n * y));
      chartData.push({
        period: y,
        label: `Năm ${y}`,
        primary: Math.round(val.toNumber()),
        secondary: Math.round(A.toNumber()),
      });
    }

    return {
      formulaCode: code,
      title: 'Giá trị hiện tại cần chuẩn bị (PV)',
      primaryLabel: 'Giá trị hiện tại (P)',
      primaryValue: Math.round(P.toNumber()),
      primaryFormatted: formatVND(P.toNumber()),
      subtitle: `Mục tiêu ${formatShortVND(A.toNumber())} · ${formatPercent(rPct.toNumber(), true)}/năm · ${t} năm`,
      latexGeneral: 'P = A\\left(1 + \\frac{r}{n}\\right)^{-nt}',
      latexSubstituted: `P = ${fmtLatexNum(A.toNumber())}\\left(1 + \\frac{${fmtLatexNum(r.toNumber(), 4)}}{${n}}\\right)^{-${n * t}} = ${fmtLatexNum(P.toNumber())}`,
      interpretation: [
        `Chỉ cần đầu tư ${formatVND(P.toNumber())} ngay hôm nay, sau ${t} năm số tiền sẽ tự tăng lên đúng ${formatVND(A.toNumber())}.`,
        `Phần chênh lệch ${formatVND(growth.toNumber())} được tạo ra hoàn toàn bởi thời gian và lãi kép.`,
      ],
      assumptions: 'Lãi suất chiết khấu ổn định và tái đầu tư toàn bộ lãi trong suốt kỳ hạn.',
      breakdown: [
        { label: 'Cần có ngay hôm nay (PV)', value: formatVND(P.toNumber()) },
        { label: 'Mục tiêu tương lai (FV)', value: formatVND(A.toNumber()) },
        { label: 'Phần lãi sinh ra', value: formatVND(growth.toNumber()) },
      ],
      chartData,
      chartSeriesLabels: { primary: 'Tăng trưởng vốn', secondary: 'Mục tiêu cần đạt' },
    };
  }

  // FIN-09
  const T = new Decimal(Math.max(0, safeNum('T', 150_000_000)));
  const rPct = new Decimal(Math.max(0, safeNum('rPct', 6.5)));
  const i = rPct.div(100).div(12);
  const n = Math.max(1, Math.round(safeNum('n', 48)));

  const A = i.eq(0)
    ? T.div(n)
    : T.mul(i).div(i.plus(1).pow(n).minus(1).mul(i.plus(1)));
  const contributed = A.mul(n);
  const interest = T.minus(contributed);

  const step = Math.max(1, Math.floor(n / 12));
  const chartData: ChartPoint[] = [];
  for (let m = 0; m <= n; m += step) {
    const bal =
      m === 0
        ? new Decimal(0)
        : i.eq(0)
          ? A.mul(m)
          : A.div(i).mul(i.plus(1).pow(m).minus(1)).mul(i.plus(1));
    chartData.push({
      period: m,
      label: `T${m}`,
      primary: Math.round(bal.toNumber()),
      secondary: Math.round(A.mul(m).toNumber()),
      tertiary: Math.round(T.toNumber()),
    });
  }
  if (chartData[chartData.length - 1]?.period !== n) {
    chartData.push({
      period: n,
      label: `T${n}`,
      primary: Math.round(T.toNumber()),
      secondary: Math.round(contributed.toNumber()),
      tertiary: Math.round(T.toNumber()),
    });
  }

  return {
    formulaCode: 'FIN-09',
    title: 'Khoản gửi đều hàng tháng để đạt mục tiêu',
    primaryLabel: 'Cần tiết kiệm mỗi tháng (A)',
    primaryValue: Math.round(A.toNumber()),
    primaryFormatted: formatVND(A.toNumber()),
    subtitle: `Mục tiêu ${formatShortVND(T.toNumber())} · ${formatPercent(rPct.toNumber(), true)}/năm · ${n} tháng`,
    latexGeneral: 'A = \\frac{T \\cdot i}{\\left[(1+i)^n - 1\\right](1+i)}',
    latexSubstituted: i.eq(0)
      ? `A = \\frac{${fmtLatexNum(T.toNumber())}}{${n}} = ${fmtLatexNum(A.toNumber())}`
      : `A = \\frac{${fmtLatexNum(T.toNumber())} \\times ${fmtLatexNum(i.toNumber(), 5)}}{\\left[(1+${fmtLatexNum(i.toNumber(), 5)})^{${n}} - 1\\right](1+${fmtLatexNum(i.toNumber(), 5)})} = ${fmtLatexNum(A.toNumber())}`,
    interpretation: [
      `Bạn cần trích ${formatVND(A.toNumber())} vào đầu mỗi tháng trong ${n} tháng liên tiếp.`,
      `Bạn chỉ cần tự góp ${formatVND(contributed.toNumber())}, phần còn lại ${formatVND(interest.toNumber())} đến từ tiền lãi.`,
    ],
    assumptions: 'Khoản tiền gửi đầu mỗi tháng, lãi suất ổn định ghép hàng tháng.',
    breakdown: [
      { label: 'Mức góp mỗi tháng', value: formatVND(A.toNumber()) },
      { label: 'Tổng vốn tự góp', value: formatVND(contributed.toNumber()) },
      { label: 'Tiền lãi hỗ trợ', value: formatVND(interest.toNumber()) },
    ],
    chartData,
    chartSeriesLabels: { primary: 'Tích lũy thực tế', secondary: 'Vốn tự góp', tertiary: 'Mục tiêu' },
  };
}

export interface ComparisonRow {
  year: number;
  label: string;
  simple: number;
  compound: number;
  realCompound: number;
  cashAfterInflation: number;
  principal: number;
}

export function generateComparisonSeries(
  principal: number,
  ratePct: number,
  inflationPct: number,
  years: number,
  compoundingPerYear = 12,
): ComparisonRow[] {
  const P = new Decimal(Math.max(0, principal));
  const r = new Decimal(Math.max(0, ratePct)).div(100);
  const g = new Decimal(Math.max(0, Math.min(95, inflationPct))).div(100);
  const n = Math.max(1, Math.round(compoundingPerYear));
  const rows: ComparisonRow[] = [];

  for (let y = 0; y <= years; y++) {
    const simple = P.mul(r.mul(y).plus(1));
    const compound = P.mul(r.div(n).plus(1).pow(n * y));
    const realFactor = new Decimal(1).div(g.plus(1).pow(y));
    const cashAfterInflation = P.mul(realFactor);
    const realCompound = compound.div(g.plus(1).pow(y));

    rows.push({
      year: y,
      label: `Năm ${y}`,
      simple: Math.round(simple.toNumber()),
      compound: Math.round(compound.toNumber()),
      realCompound: Math.round(realCompound.toNumber()),
      cashAfterInflation: Math.round(cashAfterInflation.toNumber()),
      principal: Math.round(P.toNumber()),
    });
  }
  return rows;
}

/* =========================================================
   Advanced Financial Mathematics Extensions (v2)
   - Continuous compounding limit (n -> infinity => e)
   - Inverse problem solver (find time t via logarithm)
   - Textbook Presets & Anh Hung 2-stage timeline
   - Class Fund 12A1 Quantitative Simulation
   ========================================================= */

export interface ContinuousLimitRow {
  label: string;
  n: number | null; // null represents infinity
  amount: number;
  apyPct: number;
  deltaFromContinuous: number;
}

export function calculateContinuousLimit(
  principal: number,
  ratePct: number,
  years: number,
): { rows: ContinuousLimitRow[]; continuousAmount: number; continuousApyPct: number } {
  const P = new Decimal(Math.max(0, principal));
  const r = new Decimal(Math.max(0, ratePct)).div(100);
  const t = new Decimal(Math.max(0, years));

  const continuousAmount = P.mul(Decimal.exp(r.mul(t)));
  const continuousApyPct = Decimal.exp(r).minus(1).mul(100);

  const freqs: Array<{ label: string; n: number }> = [
    { label: 'Mỗi năm (n = 1)', n: 1 },
    { label: 'Nửa năm (n = 2)', n: 2 },
    { label: 'Mỗi quý (n = 4)', n: 4 },
    { label: 'Mỗi tháng (n = 12)', n: 12 },
    { label: 'Mỗi ngày (n = 365)', n: 365 },
  ];

  const rows: ContinuousLimitRow[] = freqs.map((f) => {
    const per = r.div(f.n).plus(1);
    const amt = P.mul(per.pow(f.n * t.toNumber()));
    const apy = per.pow(f.n).minus(1).mul(100);
    return {
      label: f.label,
      n: f.n,
      amount: Math.round(amt.toNumber()),
      apyPct: Number(apy.toFixed(3)),
      deltaFromContinuous: Math.round(continuousAmount.minus(amt).toNumber()),
    };
  });

  rows.push({
    label: 'Liên tục (n → ∞, e^rt)',
    n: null,
    amount: Math.round(continuousAmount.toNumber()),
    apyPct: Number(continuousApyPct.toFixed(3)),
    deltaFromContinuous: 0,
  });

  return {
    rows,
    continuousAmount: Math.round(continuousAmount.toNumber()),
    continuousApyPct: Number(continuousApyPct.toFixed(3)),
  };
}

export function solveCompoundTime(
  principal: number,
  targetAmount: number,
  ratePct: number,
  compoundingPerYear = 12,
): { years: number; months: number; rule72ApproxYears: number | null; valid: boolean } {
  if (principal <= 0 || targetAmount <= principal || ratePct <= 0 || compoundingPerYear <= 0) {
    return { years: 0, months: 0, rule72ApproxYears: null, valid: false };
  }
  const r = ratePct / 100;
  const years = Math.log(targetAmount / principal) / (compoundingPerYear * Math.log(1 + r / compoundingPerYear));
  const isDoubling = Math.abs(targetAmount / principal - 2) < 0.05;
  return {
    years,
    months: Math.ceil(years * 12),
    rule72ApproxYears: isDoubling ? 72 / ratePct : null,
    valid: Number.isFinite(years),
  };
}

export interface AnhHungPoint {
  month: number;
  label: string;
  stage: string;
  balance: number;
  contributed: number;
}

export function calculateAnhHungScenario(): {
  timeline: AnhHungPoint[];
  stage1End: number;
  stage2End: number;
  totalContributed: number;
  totalInterest: number;
} {
  const deposit = new Decimal(10_000_000);
  const r1 = new Decimal(0.04).div(12);
  const r2 = new Decimal(0.05).div(12);
  let bal = new Decimal(0);
  let contributed = new Decimal(0);
  const timeline: AnhHungPoint[] = [];

  for (let m = 1; m <= 12; m++) {
    bal = bal.plus(deposit).mul(r1.plus(1));
    contributed = contributed.plus(deposit);
    timeline.push({
      month: m,
      label: `T${m}`,
      stage: 'Giai đoạn 1 (4%/năm)',
      balance: Math.round(bal.toNumber()),
      contributed: Math.round(contributed.toNumber()),
    });
  }
  const stage1End = Math.round(bal.toNumber());

  for (let m = 13; m <= 24; m++) {
    bal = bal.plus(deposit).mul(r2.plus(1));
    contributed = contributed.plus(deposit);
    timeline.push({
      month: m,
      label: `T${m}`,
      stage: 'Giai đoạn 2 (5%/năm)',
      balance: Math.round(bal.toNumber()),
      contributed: Math.round(contributed.toNumber()),
    });
  }
  const stage2End = Math.round(bal.toNumber());
  const totalContributed = Math.round(contributed.toNumber());

  return {
    timeline,
    stage1End,
    stage2End,
    totalContributed,
    totalInterest: stage2End - totalContributed,
  };
}

export interface LoanScheduleRow {
  month: number;
  payment: number;
  principalPart: number;
  interestPart: number;
  remainingBalance: number;
}

export function generateLoanSchedule(
  principal: number,
  annualRatePct: number,
  months: number,
): {
  monthlyPayment: number;
  totalPaid: number;
  totalInterest: number;
  rows: LoanScheduleRow[];
} {
  const V = new Decimal(Math.max(0, principal));
  const i = new Decimal(Math.max(0, annualRatePct)).div(100).div(12);
  const n = Math.max(1, Math.round(months));
  const M = i.eq(0)
    ? V.div(n)
    : V.mul(i).div(new Decimal(1).minus(i.plus(1).pow(-n)));

  let bal = V;
  const rows: LoanScheduleRow[] = [];
  for (let m = 1; m <= n; m++) {
    const interestPart = bal.mul(i);
    const principalPart = M.minus(interestPart);
    bal = Decimal.max(0, bal.minus(principalPart));
    rows.push({
      month: m,
      payment: Math.round(M.toNumber()),
      principalPart: Math.round(principalPart.toNumber()),
      interestPart: Math.round(interestPart.toNumber()),
      remainingBalance: Math.round(bal.toNumber()),
    });
  }
  const totalPaid = M.mul(n);
  return {
    monthlyPayment: Math.round(M.toNumber()),
    totalPaid: Math.round(totalPaid.toNumber()),
    totalInterest: Math.round(totalPaid.minus(V).toNumber()),
    rows,
  };
}

export interface TextbookPreset {
  id: string;
  label: string;
  formulaCode: FormulaCode;
  inputs: Record<string, number>;
  note: string;
}

export const TEXTBOOK_PRESETS: TextbookPreset[] = [
  {
    id: 'car-500tr',
    label: 'Vay ô tô 500tr (SGK)',
    formulaCode: 'FIN-07',
    inputs: { V: 500_000_000, rPct: 7.4, n: 60 },
    note: 'Vay 500 triệu trong 60 tháng lãi suất 7,4%/năm theo dư nợ giảm dần ≈ 9,996 triệu/tháng, tổng lãi ≈ 99,76 triệu.',
  },
  {
    id: 'goal-100tr-year',
    label: 'Mục tiêu 100tr · Ghép năm',
    formulaCode: 'FIN-08',
    inputs: { A: 100_000_000, rPct: 6, n: 1, t: 2 },
    note: 'Ghép lãi theo năm (n = 1): cần chuẩn bị ngay ~89,00 triệu ₫.',
  },
  {
    id: 'goal-100tr-month',
    label: 'Mục tiêu 100tr · Ghép tháng',
    formulaCode: 'FIN-08',
    inputs: { A: 100_000_000, rPct: 6, n: 12, t: 2 },
    note: 'Ghép lãi hàng tháng (n = 12): chỉ cần ~88,72 triệu ₫ (thấp hơn vì lãi sinh lãi dày hơn).',
  },
  {
    id: 'anh-hung-12m',
    label: 'Anh Hùng (12 tháng đầu)',
    formulaCode: 'FIN-04',
    inputs: { A: 10_000_000, rPct: 4, n: 12 },
    note: 'Giai đoạn 1 bài toán anh Hùng (Nghệ An): gửi 10tr/tháng, lãi 4%/năm trong 12 tháng đầu.',
  },
];

export interface FundForecastPoint {
  monthLabel: string;
  projectedBalance: number;
  withDepositBalance: number;
  safeThreshold: number;
}

export function calculateFundForecast(params: {
  currentBalance: number;
  classSize: number;
  monthlyIncomePerStudent: number;
  monthlyExpenseEstimate: number;
  shortTermDepositRatePct: number;
  months?: number;
}): {
  monthlyNet: number;
  totalPerStudentNeeded: number;
  interestEarned: number;
  deficitMonth: string | null;
  forecast: FundForecastPoint[];
} {
  const months = params.months ?? 6;
  const monthlyIncome = params.classSize * params.monthlyIncomePerStudent;
  const monthlyNet = monthlyIncome - params.monthlyExpenseEstimate;
  const monthlyRate = params.shortTermDepositRatePct / 100 / 12;

  let bal = params.currentBalance;
  let balDep = params.currentBalance;
  let totalInterest = 0;
  let deficitMonth: string | null = null;
  const safeThreshold = 2_000_000;
  const forecast: FundForecastPoint[] = [
    {
      monthLabel: 'Hiện tại',
      projectedBalance: Math.round(bal),
      withDepositBalance: Math.round(balDep),
      safeThreshold,
    },
  ];

  for (let m = 1; m <= months; m++) {
    bal += monthlyNet;
    const interest = Math.max(0, balDep) * monthlyRate;
    totalInterest += interest;
    balDep += monthlyNet + interest;
    const label = `Tháng +${m}`;
    if (!deficitMonth && bal < 0) deficitMonth = label;
    forecast.push({
      monthLabel: label,
      projectedBalance: Math.round(bal),
      withDepositBalance: Math.round(balDep),
      safeThreshold,
    });
  }

  const totalPerStudentNeeded = params.classSize > 0
    ? Math.max(0, Math.round(params.monthlyExpenseEstimate / params.classSize))
    : 0;

  return {
    monthlyNet: Math.round(monthlyNet),
    totalPerStudentNeeded,
    interestEarned: Math.round(totalInterest),
    deficitMonth,
    forecast,
  };
}

