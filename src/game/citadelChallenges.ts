import {
  calculateAnhHungScenario,
  calculateFormula,
  generateLoanSchedule,
} from '../engines/financialEngine.ts';

export type CitadelStationKey = 'overview' | 'origin' | 'bank' | 'inflation' | 'dock';
export type ChallengeStationKey = 'bank' | 'inflation' | 'dock';

export interface CitadelChallenge {
  id: string;
  station: ChallengeStationKey;
  badge: string;
  title: string;
  prompt: string;
  unit: string;
  expectedValue: number;
  tolerance: number;
  hint: string;
  formulaLatex: string;
  xpReward: number;
  energyGain: number;
  energyPenalty: number;
  quickFillLabel: string;
}

export function buildCitadelChallenges(): Record<ChallengeStationKey, CitadelChallenge> {
  const compound = calculateFormula('FIN-03', { P: 100_000_000, rPct: 6, n: 12, t: 2 });
  const anhHung = calculateAnhHungScenario();
  const carLoan = generateLoanSchedule(500_000_000, 7.4, 60);
  const pvMonth = calculateFormula('FIN-08', { A: 100_000_000, rPct: 6, n: 12, t: 2 });

  return {
    bank: {
      id: 'citadel-bank',
      station: 'bank',
      badge: 'Trạm 1 · Bài 5A & 5B',
      title: 'Ngân Hàng Lãi Suất',
      prompt:
        'Bạn nạp 100.000.000 ₫ vào Tháp Lãi Kép với lãi suất 6%/năm, ghép lãi hàng tháng (n = 12) trong 2 năm. Tổng giá trị A nhận được khi mở cổng là bao nhiêu (₫)?',
      unit: '₫',
      expectedValue: compound.primaryValue,
      tolerance: 100_000,
      hint: `Áp dụng A = P(1 + r/n)^(nt). (Mẹo đối chiếu: bài toán anh Hùng gửi 10tr/tháng 2 giai đoạn đạt ${anhHung.stage2End.toLocaleString('vi-VN')} ₫.)`,
      formulaLatex: 'A = 100\\,000\\,000\\left(1 + \\frac{0.06}{12}\\right)^{24}',
      xpReward: 50,
      energyGain: 25,
      energyPenalty: 10,
      quickFillLabel: `Điền mẫu (${compound.primaryValue.toLocaleString('vi-VN')})`,
    },
    inflation: {
      id: 'citadel-inflation',
      station: 'inflation',
      badge: 'Trạm 2 · Bài 5C & Bài 6',
      title: 'Phố Lạm Phát & Tháp Tín Dụng',
      prompt:
        'Trạm yêu cầu mua xe nâng cấp trả góp 500.000.000 ₫ trong 60 tháng, lãi suất 7,4%/năm theo dư nợ giảm dần. Khoản trả đều mỗi tháng M xấp xỉ bao nhiêu (₫)?',
      unit: '₫',
      expectedValue: carLoan.monthlyPayment,
      tolerance: 80_000,
      hint: 'Đổi lãi suất tháng i = 0,074 / 12 ≈ 0,006167 rồi thay vào công thức niên kim cố định.',
      formulaLatex: 'M = 500\\,000\\,000\\cdot\\frac{i}{1-(1+i)^{-60}}',
      xpReward: 60,
      energyGain: 30,
      energyPenalty: 12,
      quickFillLabel: `Điền mẫu (${carLoan.monthlyPayment.toLocaleString('vi-VN')})`,
    },
    dock: {
      id: 'citadel-dock',
      station: 'dock',
      badge: 'Trạm 3 · Bài 7 & Quỹ 12A1',
      title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
      prompt:
        'Cần tích lũy đúng 100.000.000 ₫ sau 2 năm tại bể mục tiêu PV (lãi suất 6%/năm, ghép lãi hàng tháng n = 12). Vốn gốc P cần chuẩn bị ngay hôm nay là bao nhiêu (₫)?',
      unit: '₫',
      expectedValue: pvMonth.primaryValue,
      tolerance: 100_000,
      hint: 'Chiết khấu ngược từ mục tiêu tương lai A = 100 triệu về hiện tại. Kết quả ghép tháng thấp hơn ghép năm (~89,00 triệu).',
      formulaLatex: 'P = 100\\,000\\,000\\left(1 + \\frac{0.06}{12}\\right)^{-24}',
      xpReward: 65,
      energyGain: 35,
      energyPenalty: 12,
      quickFillLabel: `Điền mẫu (${pvMonth.primaryValue.toLocaleString('vi-VN')})`,
    },
  };
}

export const STATION_INFO: Record<
  CitadelStationKey,
  {
    tag: string;
    title: string;
    desc: string;
    shortLabel: string;
  }
> = {
  overview: {
    tag: 'Toàn cảnh',
    title: 'Thành Phố Dòng Tiền',
    desc: 'Chọn một trạm trên bản đồ hoặc click trực tiếp vào mô hình 3D để điều khiển Rover di chuyển và giải thử thách cộng XP thật.',
    shortLabel: 'Toàn cảnh',
  },
  origin: {
    tag: 'Trạm 0 · Khởi hành',
    title: 'Cổng Khởi Hành (Ngân sách)',
    desc: 'Điểm xuất phát với nguồn vốn mẫu 100.000.000 ₫ và tham chiếu sổ quỹ lớp 12A1 (12,5tr thu · 3,55tr chi · dư 8,95tr).',
    shortLabel: '0. Khởi hành',
  },
  bank: {
    tag: 'Trạm 1 · Bài 5A & 5B',
    title: 'Ngân Hàng Lãi Suất',
    desc: 'Tháp bậc thang trái biểu diễn lãi đơn tuyến tính; tháp kính đồng phải biểu diễn lãi kép tăng trưởng hàm mũ.',
    shortLabel: '1. Lãi suất',
  },
  inflation: {
    tag: 'Trạm 2 · Bài 5C & Bài 6',
    title: 'Phố Lạm Phát & Tháp Tín Dụng',
    desc: 'Khối sức mua thu nhỏ dần do CPI đứng cạnh cụm trụ trả góp dư nợ giảm dần (gốc tăng, lãi giảm).',
    shortLabel: '2. Lạm phát & Vay',
  },
  dock: {
    tag: 'Trạm 3 · Bài 7 & Quỹ 12A1',
    title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
    desc: 'Phễu phân bổ 50/30/20 dẫn dòng tiền vào trụ mục tiêu Giá trị hiện tại (PV) bằng kính khói.',
    shortLabel: '3. Đầu tư & Quỹ',
  },
};
