import {
  calculateAnhHungScenario,
  calculateFormula,
  generateLoanSchedule,
} from '../engines/financialEngine.ts';
import { SEED_CLASS_FUND_TRANSACTIONS } from '../data/seedFund.ts';

export type CitadelStationKey = 'overview' | 'origin' | 'bank' | 'inflation' | 'dock';
export type ChallengeStationKey = 'bank' | 'inflation' | 'dock';
export type ScenarioId = 'gift' | 'anhHung' | 'fund12a1';

export interface CitadelChallenge {
  id: string;
  station: ChallengeStationKey;
  subLabel: string;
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
  wrongQuips: string[];
  successNote: string;
}

export interface CitadelScenario {
  id: ScenarioId;
  shortLabel: string;
  title: string;
  tagline: string;
  originBrief: string;
  victoryBadge: string;
  victorySummary: string;
  stationDescs: Record<CitadelStationKey, string>;
  challenges: Record<ChallengeStationKey, CitadelChallenge[]>;
}

const TOLERANCE_VND = 10_000;

function computeSeedFundTotals() {
  let income = 0;
  let expense = 0;
  for (const tx of SEED_CLASS_FUND_TRANSACTIONS) {
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;
  }
  return { income, expense, balance: income - expense };
}

export function buildCitadelScenarios(): Record<ScenarioId, CitadelScenario> {
  const compound = calculateFormula('FIN-03', { P: 100_000_000, rPct: 6, n: 12, t: 2 });
  const anhHung = calculateAnhHungScenario();
  const carLoan = generateLoanSchedule(500_000_000, 7.4, 60);
  const pvMonth = calculateFormula('FIN-08', { A: 100_000_000, rPct: 6, n: 12, t: 2 });

  const infGift = calculateFormula('FIN-05', { P: 100_000_000, gPct: 4, n: 3 });
  const infReserve = calculateFormula('FIN-05', { P: 50_000_000, gPct: 4, n: 5 });
  const infSupplies = calculateFormula('FIN-05', { P: 10_000_000, gPct: 4, n: 2 });

  const fund = computeSeedFundTotals();
  const needs50 = Math.round(fund.income * 0.5);
  const fundAfter1Year5Pct = calculateFormula('FIN-03', {
    P: fund.balance,
    rPct: 5,
    n: 1,
    t: 1,
  });

  const giftLoanChallenge: CitadelChallenge = {
    id: 'gift-inf-1',
    station: 'inflation',
    subLabel: 'Cám dỗ trả góp',
    badge: 'Trạm 2 · Câu 1/2 · Bài 6',
    title: 'Phố Lạm Phát & Tháp Tín Dụng',
    prompt:
      'Tháp Tín Dụng rủ rê: "Quẹt trả góp 500.000.000 ₫ trong 60 tháng, lãi suất 7,4%/năm cho sướng!" Khoản trả đều hàng tháng M thực sự phải gồng là bao nhiêu (₫)?',
    unit: '₫',
    expectedValue: carLoan.monthlyPayment,
    tolerance: TOLERANCE_VND,
    hint: 'Đổi lãi suất tháng i = 0,074 / 12 ≈ 0,006167 rồi áp dụng công thức niên kim trả góp (chấp nhận cả 9.995.231 lẫn 9.996.000 ₫).',
    formulaLatex: 'M = 500\\,000\\,000\\cdot\\frac{i}{1-(1+i)^{-60}}',
    xpReward: 40,
    energyGain: 15,
    energyPenalty: 10,
    quickFillLabel: `Điền mẫu (${Math.round(carLoan.monthlyPayment).toLocaleString('vi-VN')})`,
    wrongQuips: [
      'Suýt trúng! Nhớ chia 7,4% cho 12 tháng trước khi lũy thừa nhé, đừng để ngân hàng cười thầm!',
      'Khoan vội bấm trả góp — kiểm tra lại dấu trừ ở mẫu số 1 − (1+i)⁻⁶⁰ nào!',
      'Vẫn lệch chút đỉnh so với hóa đơn thật. Bấm Gợi ý để soi công thức chuẩn nhé!',
    ],
    successNote: `Tỉnh táo trước cám dỗ! Tổng tiền lãi suốt 60 tháng lên tới ~${Math.round(carLoan.totalInterest / 1_000_000)} triệu ₫.`,
  };

  const giftInflationChallenge: CitadelChallenge = {
    id: 'gift-inf-2',
    station: 'inflation',
    subLabel: 'Sương mù CPI',
    badge: 'Trạm 2 · Câu 2/2 · Bài 5C',
    title: 'Phố Lạm Phát & Tháp Tín Dụng',
    prompt:
      'Cổng Lạm Phát thả sương mù CPI: giữ nguyên 100.000.000 ₫ tiền mặt dưới gối qua 3 năm trượt giá 4%/năm. Theo công thức SGK P(1 − g)ⁿ, sức mua còn lại bao nhiêu (₫)?',
    unit: '₫',
    expectedValue: infGift.primaryValue,
    tolerance: TOLERANCE_VND,
    hint: 'Nhân 100.000.000 với (1 − 0,04)³ = 0,96³.',
    formulaLatex: 'A = 100\\,000\\,000\\,(1 - 0{,}04)^3',
    xpReward: 35,
    energyGain: 15,
    energyPenalty: 8,
    quickFillLabel: `Điền mẫu (${Math.round(infGift.primaryValue).toLocaleString('vi-VN')})`,
    wrongQuips: [
      'Tiền không tự bốc hơi nhưng gói bánh cứ bé lại — nhớ lấy (1 − 0,04) lũy thừa 3 nhé!',
      'Ôi chà, bạn nhân nhầm (1 + g) thay vì (1 − g) rồi phải không?',
    ],
    successNote: `Chính xác! Lạm phát âm thầm bào mòn mất ~${Math.round((100_000_000 - infGift.primaryValue) / 1_000_000)} triệu sức mua sau 3 năm.`,
  };

  const pvBaseChallenge = (id: string, badge: string, xpReward: number, promptText: string): CitadelChallenge => ({
    id,
    station: 'dock',
    subLabel: 'Mục tiêu PV',
    badge,
    title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
    prompt: promptText,
    unit: '₫',
    expectedValue: pvMonth.primaryValue,
    tolerance: TOLERANCE_VND,
    hint: 'Chiết khấu ngược từ mục tiêu tương lai A = 100 triệu về hiện tại với n = 12, t = 2 (mũ −24).',
    formulaLatex: 'P = 100\\,000\\,000\\left(1 + \\frac{0{,}06}{12}\\right)^{-24}',
    xpReward,
    energyGain: 20,
    energyPenalty: 10,
    quickFillLabel: `Điền mẫu (${Math.round(pvMonth.primaryValue).toLocaleString('vi-VN')})`,
    wrongQuips: [
      'Gần chuẩn rồi! Để ý số mũ phải là âm (−24) vì mình đang quy đổi ngược về hôm nay.',
      'Đừng quên ghép lãi tháng (n = 12): kết quả nhỏ hơn ghép năm (~89 triệu) một chút nhé!',
    ],
    successNote: 'Bể PV đã đầy ánh ngọc! Gửi sớm giúp bạn tiết kiệm hơn 11,2 triệu vốn gốc.',
  });

  const compoundBankChallenge = (id: string, promptText: string): CitadelChallenge => ({
    id,
    station: 'bank',
    subLabel: 'Lãi kép cơ bản',
    badge: 'Trạm 1 · Bài 5A & 5B',
    title: 'Ngân Hàng Lãi Suất',
    prompt: promptText,
    unit: '₫',
    expectedValue: compound.primaryValue,
    tolerance: TOLERANCE_VND,
    hint: `Áp dụng A = P(1 + r/n)^(nt) với r/n = 0,06/12 = 0,005 và nt = 24 tháng.`,
    formulaLatex: 'A = 100\\,000\\,000\\left(1 + \\frac{0{,}06}{12}\\right)^{24}',
    xpReward: 50,
    energyGain: 25,
    energyPenalty: 10,
    quickFillLabel: `Điền mẫu (${Math.round(compound.primaryValue).toLocaleString('vi-VN')})`,
    wrongQuips: [
      'Suýt trúng! Nhớ chia lãi năm 6% cho 12 tháng rồi mới lũy thừa 24 nhé.',
      'Lãi kép khác lãi đơn ở chỗ lãi mẹ đẻ lãi con — kiểm tra lại (1 + 0,005)²⁴ nào!',
      'Chưa đúng rồi! Thử bấm Gợi ý xem công thức ngay bên dưới nhé.',
    ],
    successNote: 'Thẻ thông hành Trạm 1 đã mở! Tháp Lãi Kép sáng rực đón Rover.',
  });

  return {
    gift: {
      id: 'gift',
      shortLabel: 'Săn quà',
      title: 'Săn Quà Cuối Năm',
      tagline: 'Tông hài hước · Đời thường',
      originBrief:
        'Bạn cầm 100.000.000 ₫ quyết tâm săn combo quà cuối năm, nhưng cả thành phố đang rì rầm tin đồn lạm phát leo thang và hàng loạt quảng cáo trả góp cực ngọt.',
      victoryBadge: 'Bậc Thầy Săn Quà Tỉnh Táo',
      victorySummary:
        'Bạn đã vừa nhân tiền bằng lãi kép, vừa né cú lừa trả góp và lạm phát, lại tính chuẩn vốn gốc PV cùng quy tắc 50/30/20!',
      stationDescs: {
        overview:
          'Chọn kịch bản ở Trạm 0 rồi nhấn Xuất phát để đưa Rover chạy đúng dọc cầu nối, thu thập đủ 3 Chìa khóa Dòng tiền.',
        origin:
          'Vốn xuất phát 100.000.000 ₫. Cầm chắc ví trước khi sương mù lạm phát và quảng cáo trả góp xuất hiện nhé!',
        bank:
          'Tháp xám trái là lãi đơn đi bộ; tháp xanh đồng phải là lãi kép tăng tốc hàm mũ.',
        inflation:
          'Gồm 2 ải: bóc trần hóa đơn trả góp 500 triệu và đo sức mua tan chảy dưới sương mù CPI.',
        dock:
          'Gồm 2 ải: tính vốn gốc PV chạm đích 100 triệu và chia ngân sách theo phễu 50/30/20.',
      },
      challenges: {
        bank: [
          compoundBankChallenge(
            'gift-bank-1',
            'Bạn nạp 100.000.000 ₫ "quỹ săn quà" vào Tháp Lãi Kép với lãi suất 6%/năm, ghép lãi tháng (n = 12) trong 2 năm. Khi mở cổng nhận được bao nhiêu (₫)?',
          ),
        ],
        inflation: [giftLoanChallenge, giftInflationChallenge],
        dock: [
          pvBaseChallenge(
            'gift-dock-1',
            'Trạm 3 · Câu 1/2 · Bài 7',
            40,
            'Chốt mục tiêu săn combo 100.000.000 ₫ sau đúng 2 năm (lãi 6%/năm, ghép hàng tháng n = 12). Cần bỏ ra vốn gốc P ngay hôm nay là bao nhiêu (₫)?',
          ),
          {
            id: 'gift-dock-2',
            station: 'dock',
            subLabel: 'Phễu 50/30/20',
            badge: 'Trạm 3 · Câu 2/2 · Quy tắc 50/30/20',
            title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
            prompt:
              'Áp dụng quy tắc 50/30/20 lên tổng thu 12.500.000 ₫ (bằng đúng quy mô thu quỹ lớp 12A1). Phần 50% cho Nhu cầu thiết yếu là bao nhiêu (₫)?',
            unit: '₫',
            expectedValue: needs50,
            tolerance: TOLERANCE_VND,
            hint: 'Lấy 50% nhân trực tiếp với 12.500.000 ₫.',
            formulaLatex: 'N = 0{,}50 \\times 12\\,500\\,000',
            xpReward: 30,
            energyGain: 15,
            energyPenalty: 8,
            quickFillLabel: `Điền mẫu (${needs50.toLocaleString('vi-VN')})`,
            wrongQuips: [
              'Chia đôi chiếc bánh 12,5 triệu thôi mà — bình tĩnh nhân 0,5 nhé!',
              'Đừng để bẫy 30% hay 20% đánh lạc hướng, câu này hỏi phần 50% thiết yếu!',
            ],
            successNote: 'Hoàn hảo! 50% thiết yếu (6,25tr) · 30% linh hoạt (3,75tr) · 20% tích lũy (2,5tr).',
          },
        ],
      },
    },

    anhHung: {
      id: 'anhHung',
      shortLabel: 'Anh Hùng 24T',
      title: 'Nhiệm Vụ 24 Tháng Của Anh Hùng',
      tagline: 'Thử thách 2 giai đoạn · Sát đề thi',
      originBrief:
        'Lấy cảm hứng từ bài toán đề thi Nghệ An: anh Hùng gửi đều đầu mỗi tháng 10 triệu (12 tháng đầu lãi 4%/năm, 12 tháng sau đổi sang 5%/năm). Hãy vượt đủ 3 trạm để mở khóa lõi năng lượng!',
      victoryBadge: 'Chiến Thần Lãi Kép 2 Giai Đoạn',
      victorySummary:
        'Bạn đã làm chủ trọn vẹn bài toán gửi định kỳ đổi lãi suất của anh Hùng, bóc tách lạm phát/trả góp và cân đối quỹ lớp!',
      stationDescs: {
        overview:
          'Chế độ thử thách nâng cao: tính chính xác dòng tiền 2 giai đoạn của anh Hùng, lạm phát dự phòng và bài toán ngược PV.',
        origin:
          'Nhắc lại đề bài: gửi đầu mỗi tháng 10.000.000 ₫; 12 tháng đầu r₁ = 4%/năm, 12 tháng sau r₂ = 5%/năm.',
        bank:
          'Giải bài toán 2 giai đoạn của anh Hùng để mở van năng lượng dẫn sang Phố Lạm Phát.',
        inflation:
          'Gồm 2 ải: dự phòng bị lạm phát bào mòn sau 5 năm và bài toán kiểm soát trả góp 500 triệu.',
        dock:
          'Gồm 2 ải: tính vốn gốc PV cho mục tiêu 100 triệu và mô phỏng gửi ngắn hạn số dư quỹ 12A1.',
      },
      challenges: {
        bank: [
          {
            id: 'ah-bank-1',
            station: 'bank',
            subLabel: '2 giai đoạn',
            badge: 'Trạm 1 · Bài toán Anh Hùng',
            title: 'Ngân Hàng Lãi Suất',
            prompt:
              'Anh Hùng gửi 10.000.000 ₫ vào đầu mỗi tháng: 12 tháng đầu lãi 4%/năm, 12 tháng sau đổi sang 5%/năm (ghép lãi tháng). Hết 24 tháng anh nhận tổng bao nhiêu (₫)?',
            unit: '₫',
            expectedValue: anhHung.stage2End,
            tolerance: TOLERANCE_VND,
            hint: `Cuối tháng 12 đạt ${anhHung.stage1End.toLocaleString('vi-VN')} ₫; tiếp tục cho khoản đó sinh lãi 5%/năm trong 12 tháng nữa cộng với chuỗi 12 khoản gửi mới.`,
            formulaLatex: 'T_{24} = T_{12}(1+r_2)^{12} + 10\\text{tr}\\cdot\\frac{(1+r_2)^{12}-1}{r_2}(1+r_2)',
            xpReward: 65,
            energyGain: 30,
            energyPenalty: 12,
            quickFillLabel: `Điền mẫu (${anhHung.stage2End.toLocaleString('vi-VN')})`,
            wrongQuips: [
              'Đừng quên chữ "ĐẦU mỗi tháng" nên phải nhân thêm (1 + r) ở cuối công thức chuỗi nhé!',
              'Kiểm tra xem bạn đã tách lãi 4%/12 cho 12 tháng đầu và 5%/12 cho 12 tháng sau chưa!',
              'Chưa khớp kết quả 252,2 triệu đâu — bấm Gợi ý xem mốc trung gian tháng 12 nhé!',
            ],
            successNote: `Chuẩn không cần chỉnh! Anh Hùng góp 240 triệu và thu thêm ${anhHung.totalInterest.toLocaleString('vi-VN')} ₫ tiền lãi.`,
          },
        ],
        inflation: [
          {
            id: 'ah-inf-1',
            station: 'inflation',
            subLabel: 'Dự phòng 5 năm',
            badge: 'Trạm 2 · Câu 1/2 · Bài 5C',
            title: 'Phố Lạm Phát & Tháp Tín Dụng',
            prompt:
              'Nếu anh Hùng để yên 50.000.000 ₫ quỹ dự phòng không gửi ngân hàng suốt 5 năm (lạm phát 4%/năm), sức mua theo công thức SGK P(1 − g)ⁿ còn lại bao nhiêu (₫)?',
            unit: '₫',
            expectedValue: infReserve.primaryValue,
            tolerance: TOLERANCE_VND,
            hint: 'Tính 50.000.000 × (1 − 0,04)⁵ = 50.000.000 × 0,96⁵.',
            formulaLatex: 'A = 50\\,000\\,000\\,(1 - 0{,}04)^5',
            xpReward: 35,
            energyGain: 15,
            energyPenalty: 8,
            quickFillLabel: `Điền mẫu (${Math.round(infReserve.primaryValue).toLocaleString('vi-VN')})`,
            wrongQuips: [
              'Coi chừng bấm nhầm số mũ 4 hoặc 6 thay vì 5 năm nhé!',
              'Lạm phát làm giảm sức mua nên phải dùng (1 − 0,04), không phải cộng đâu!',
            ],
            successNote: 'Chuẩn xác! Giữ tiền mặt quá lâu làm mất gần 1/5 giá trị thực.',
          },
          {
            ...giftLoanChallenge,
            id: 'ah-inf-2',
            badge: 'Trạm 2 · Câu 2/2 · Bài 6',
            prompt:
              'Qua trạm kiểm soát dòng tiền: vay mua xe 500.000.000 ₫ trong 60 tháng, lãi 7,4%/năm theo dư nợ giảm dần. Khoản trả cố định hàng tháng M là bao nhiêu (₫)?',
          },
        ],
        dock: [
          pvBaseChallenge(
            'ah-dock-1',
            'Trạm 3 · Câu 1/2 · Bài 7',
            40,
            'Mục tiêu đặt ra: có đúng 100.000.000 ₫ sau 2 năm (lãi 6%/năm, ghép lãi tháng n = 12). Vốn gốc P cần chuẩn bị ngay hôm nay là bao nhiêu (₫)?',
          ),
          {
            id: 'ah-dock-2',
            station: 'dock',
            subLabel: 'Gửi quỹ 12A1',
            badge: 'Trạm 3 · Câu 2/2 · Quỹ lớp 12A1',
            title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
            prompt:
              `Quỹ lớp 12A1 đang dư ${fund.balance.toLocaleString('vi-VN')} ₫ (thu 12,5tr − chi 3,55tr). Nếu gửi tiết kiệm 1 năm lãi 5%/năm (ghép lãi năm n = 1), tổng tiền nhận được là bao nhiêu (₫)?`,
            unit: '₫',
            expectedValue: fundAfter1Year5Pct.primaryValue,
            tolerance: TOLERANCE_VND,
            hint: `Nhân trực tiếp ${fund.balance.toLocaleString('vi-VN')} với (1 + 0,05).`,
            formulaLatex: 'A = 8\\,950\\,000\\,(1 + 0{,}05)^1',
            xpReward: 35,
            energyGain: 15,
            energyPenalty: 8,
            quickFillLabel: `Điền mẫu (${Math.round(fundAfter1Year5Pct.primaryValue).toLocaleString('vi-VN')})`,
            wrongQuips: [
              'Kiểm tra số dư quỹ gốc là 8.950.000 ₫ (chứ không phải tổng thu 12,5tr) nhé!',
              'Ghép lãi 1 năm 5% chỉ cần nhân 1,05 thôi, đừng chia 12 kẻo rối!',
            ],
            successNote: 'Quỹ lớp 12A1 vừa sinh thêm 447.500 ₫ đủ bao trọn tiền in đề cương!',
          },
        ],
      },
    },

    fund12a1: {
      id: 'fund12a1',
      shortLabel: 'Quỹ 12A1',
      title: 'Giải Cứu Quỹ Lớp 12A1',
      tagline: 'Tập thể lớp · Sổ thu chi thật',
      originBrief:
        'Bạn được giao vai Thủ quỹ 12A1! Đợt hội thao, in đề cương và 20/11 sắp ập tới — hãy giữ sổ quỹ minh bạch, đề phòng bão trượt giá vật tư và nhân nguồn lực thông minh.',
      victoryBadge: 'Thủ Quỹ 12A1 Xuất Sắc Nhất Năm',
      victorySummary:
        'Quỹ lớp 12A1 an toàn tuyệt đối! Mọi khoản thu 12,5tr, chi 3,55tr, tồn 8,95tr đều được bảo vệ khỏi trượt giá và cám dỗ vay nóng.',
      stationDescs: {
        overview:
          'Dữ liệu gắn trực tiếp với file Bang_Thu_Chi_Quy_Lop_Chi_Tiet.xlsx (HK I 2026–2027, thủ quỹ Nguyễn Văn A).',
        origin:
          `Sổ quỹ 12A1 hiện ghi nhận Tổng thu ${fund.income.toLocaleString('vi-VN')} ₫ · Tổng chi ${fund.expense.toLocaleString('vi-VN')} ₫ · Dư ${fund.balance.toLocaleString('vi-VN')} ₫.`,
        bank:
          'Mô phỏng kịch bản gửi nhàn rỗi dài hạn để xem lãi kép bảo vệ ngân sách tập thể như thế nào.',
        inflation:
          'Gồm 2 ải: trượt giá vật tư in ấn của lớp và cảnh báo trả góp mua thiết bị vượt tầm chi.',
        dock:
          'Gồm 2 ải: chốt sổ số dư thực tế 12A1 và tính vốn gốc PV cho mục tiêu quỹ hoạt động.',
      },
      challenges: {
        bank: [
          compoundBankChallenge(
            'f12-bank-1',
            'Giả lập quỹ dự phòng liên khóa 100.000.000 ₫ gửi tiết kiệm 6%/năm, ghép lãi hàng tháng (n = 12) trong 2 năm. Tổng giá trị tích lũy đạt bao nhiêu (₫)?',
          ),
        ],
        inflation: [
          {
            id: 'f12-inf-1',
            station: 'inflation',
            subLabel: 'Trượt giá vật tư',
            badge: 'Trạm 2 · Câu 1/2 · Bài 5C',
            title: 'Phố Lạm Phát & Tháp Tín Dụng',
            prompt:
              'Gói ngân sách in đề cương & vật tư 10.000.000 ₫ cất trong tủ lớp 2 năm liền, lạm phát 4%/năm. Theo công thức SGK P(1 − g)ⁿ, sức mua thực còn bao nhiêu (₫)?',
            unit: '₫',
            expectedValue: infSupplies.primaryValue,
            tolerance: TOLERANCE_VND,
            hint: 'Tính 10.000.000 × (1 − 0,04)² = 10.000.000 × 0,9216.',
            formulaLatex: 'A = 10\\,000\\,000\\,(1 - 0{,}04)^2',
            xpReward: 35,
            energyGain: 15,
            energyPenalty: 8,
            quickFillLabel: `Điền mẫu (${Math.round(infSupplies.primaryValue).toLocaleString('vi-VN')})`,
            wrongQuips: [
              'Coi chừng tính nhầm lạm phát cộng! Giá tăng thì sức mua còn lại là (1 − 0,04)².',
              'Hơi lệch rồi — 0,96 bình phương bằng 0,9216 nhé!',
            ],
            successNote: 'Bóc tách chính xác! Trượt giá 2 năm làm hụt mất 784.000 ₫ tiền vật tư của lớp.',
          },
          {
            ...giftLoanChallenge,
            id: 'f12-inf-2',
            badge: 'Trạm 2 · Câu 2/2 · Bài 6',
            prompt:
              'Nếu lớp muốn mua trả góp thiết bị âm thanh/phòng học trị giá 500.000.000 ₫ trong 60 tháng (7,4%/năm), áp lực trả đều mỗi tháng M là bao nhiêu (₫)?',
          },
        ],
        dock: [
          {
            id: 'f12-dock-1',
            station: 'dock',
            subLabel: 'Sổ quỹ thật 12A1',
            badge: 'Trạm 3 · Câu 1/2 · Sổ quỹ 12A1',
            title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
            prompt:
              'Kiểm toán nhanh sổ quỹ lớp 12A1 từ file Excel: Tổng thu 5 khoản là 12.500.000 ₫ và Tổng chi 8 khoản là 3.550.000 ₫. Quỹ tồn thực tế hiện tại là bao nhiêu (₫)?',
            unit: '₫',
            expectedValue: fund.balance,
            tolerance: TOLERANCE_VND,
            hint: 'Lấy Tổng thu trừ Tổng chi (lưu ý file Excel cũ từng tham chiếu lệch dòng F18 thay vì F17).',
            formulaLatex: 'Q = 12\\,500\\,000 - 3\\,550\\,000',
            xpReward: 35,
            energyGain: 15,
            energyPenalty: 8,
            quickFillLabel: `Điền mẫu (${fund.balance.toLocaleString('vi-VN')})`,
            wrongQuips: [
              'Ôi, coi chừng trừ nhầm giống lỗi ô A6 trong file Excel cũ nhé!',
              '12,5 triệu trừ 3,55 triệu — kiểm tra lại hàng chục nghìn nào!',
            ],
            successNote: 'Chuẩn sổ sách! Thủ quỹ Nguyễn Văn A xác nhận quỹ lớp khớp từng đồng.',
          },
          pvBaseChallenge(
            'f12-dock-2',
            'Trạm 3 · Câu 2/2 · Bài 7',
            40,
            'Để gây quỹ dài hạn đạt 100.000.000 ₫ sau 2 năm (lãi 6%/năm, ghép hàng tháng n = 12), vốn gốc P cần huy động ngay hôm nay là bao nhiêu (₫)?',
          ),
        ],
      },
    },
  };
}

export const STATION_INFO: Record<
  CitadelStationKey,
  {
    tag: string;
    title: string;
    shortLabel: string;
  }
> = {
  overview: {
    tag: 'Toàn cảnh',
    title: 'Thành Phố Dòng Tiền',
    shortLabel: 'Toàn cảnh',
  },
  origin: {
    tag: 'Trạm 0 · Khởi hành',
    title: 'Cổng Khởi Hành (Chọn kịch bản)',
    shortLabel: '0. Khởi hành',
  },
  bank: {
    tag: 'Trạm 1 · Bài 5A & 5B',
    title: 'Ngân Hàng Lãi Suất',
    shortLabel: '1. Lãi suất',
  },
  inflation: {
    tag: 'Trạm 2 · Bài 5C & Bài 6',
    title: 'Phố Lạm Phát & Tháp Tín Dụng',
    shortLabel: '2. Lạm phát & Vay',
  },
  dock: {
    tag: 'Trạm 3 · Bài 7 & Quỹ 12A1',
    title: 'Bến Đầu Tư & Sổ Quỹ 12A1',
    shortLabel: '3. Đầu tư & Quỹ',
  },
};

export const NEXT_STATION_MAP: Record<CitadelStationKey, CitadelStationKey | null> = {
  overview: 'origin',
  origin: 'bank',
  bank: 'inflation',
  inflation: 'dock',
  dock: null,
};
