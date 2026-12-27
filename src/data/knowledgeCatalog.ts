import type { FormulaCode } from '../engines/financialEngine.ts';

export interface LessonItem {
  slug: string;
  chapter: 'Bài 5' | 'Bài 6' | 'Bài 7';
  chapterTitle: string;
  title: string;
  shortDesc: string;
  duration: string;
  relatedFormula: FormulaCode;
  objectives: string[];
  concept: string;
  keyTakeaway: string;
  formulaLatex: string;
  workedExample: {
    problem: string;
    steps: string[];
    answer: string;
  };
  terms: Array<{ symbol: string; title: string; detail: string }>;
}

export const LESSONS: LessonItem[] = [
  {
    slug: 'money-and-simple-interest',
    chapter: 'Bài 5',
    chapterTitle: 'Tiền tệ, Lãi suất & Lạm phát',
    title: '01. Giá trị tiền tệ & Lãi đơn',
    shortDesc: 'Hiểu nguyên lý thời gian của tiền và cách tính tiền lãi không nhập gốc.',
    duration: '6 phút',
    relatedFormula: 'FIN-01',
    objectives: [
      'Giải thích vì sao 100 triệu hôm nay giá trị hơn 100 triệu của 10 năm sau.',
      'Tính chính xác tổng số tiền nhận được theo công thức lãi đơn.',
      'Áp dụng lãi đơn theo ngày cho kỳ gửi ngắn hạn.',
    ],
    concept:
      'Tiền có giá trị theo thời gian (Time Value of Money) vì cùng một khoản tiền hôm nay có thể sinh lời khi gửi tiết kiệm hoặc đầu tư. Với lãi đơn, tiền lãi mỗi kỳ chỉ được tính trên vốn gốc ban đầu P, hoàn toàn không cộng dồn phần lãi cũ vào vốn mới.',
    keyTakeaway: 'Đồ thị lãi đơn luôn là một đường thẳng tăng đều qua từng năm.',
    formulaLatex: 'A = P(1 + rt)',
    workedExample: {
      problem: 'Gửi 100.000.000 ₫ kỳ hạn lãi đơn 6%/năm trong 5 năm. Hỏi cuối kỳ nhận bao nhiêu?',
      steps: [
        'Chuẩn hóa lãi suất: r = 6% = 0,06.',
        'Tính tiền lãi 5 năm: I = P × r × t = 100.000.000 × 0,06 × 5 = 30.000.000 ₫.',
        'Cộng với vốn gốc: A = 100.000.000 + 30.000.000 = 130.000.000 ₫.',
      ],
      answer: '130.000.000 ₫ (lãi 30.000.000 ₫)',
    },
    terms: [
      { symbol: 'P', title: 'Vốn gốc', detail: 'Số tiền ban đầu gửi vào hoặc cho vay.' },
      { symbol: 'r', title: 'Lãi suất năm', detail: 'Dạng thập phân (ví dụ 6% → 0,06).' },
      { symbol: 't', title: 'Thời gian', detail: 'Đơn vị năm (nếu là ngày thì chia 365).' },
      { symbol: 'A', title: 'Tổng cuối kỳ', detail: 'Tổng cả gốc lẫn lãi nhận về.' },
    ],
  },
  {
    slug: 'compound-interest',
    chapter: 'Bài 5',
    chapterTitle: 'Tiền tệ, Lãi suất & Lạm phát',
    title: '02. Lãi kép — Sức mạnh hàm mũ',
    shortDesc: 'Tiền lãi mỗi kỳ nhập vào gốc tạo nên đường cong tăng trưởng bùng nổ.',
    duration: '8 phút',
    relatedFormula: 'FIN-03',
    objectives: [
      'Phân biệt rõ bản chất tuyến tính của lãi đơn và hàm mũ của lãi kép.',
      'Hiểu vai trò của tần suất ghép lãi n (năm, quý, tháng).',
      'Vận dụng công thức lãi kép và quy tắc 72 để ước lượng thời gian nhân đôi vốn.',
    ],
    concept:
      'Trong lãi kép, cuối mỗi kỳ ghép lãi, tiền lãi được cộng thẳng vào vốn gốc để tiếp tục sinh lãi ở kỳ tiếp theo. Chính cơ chế “lãi sinh ra lãi” khiến khoảng cách giữa lãi kép và lãi đơn tăng vọt sau năm thứ 7–10 trở đi.',
    keyTakeaway: 'Quy tắc 72: Số năm để nhân đôi vốn xấp xỉ 72 ÷ (lãi suất %/năm).',
    formulaLatex: 'A = P\\left(1 + \\frac{r}{n}\\right)^{nt}',
    workedExample: {
      problem: 'Gửi 100.000.000 ₫, lãi suất 6%/năm, ghép lãi hàng tháng trong 10 năm.',
      steps: [
        'Lãi suất mỗi tháng: r/n = 0,06 / 12 = 0,005.',
        'Tổng số kỳ ghép lãi: nt = 12 × 10 = 120 tháng.',
        'Áp dụng công thức: A = 100.000.000 × (1,005)^{120} ≈ 181.939.673 ₫.',
      ],
      answer: '181.939.673 ₫ (hơn lãi đơn 21,94 triệu ₫)',
    },
    terms: [
      { symbol: 'P', title: 'Vốn gốc', detail: 'Khoản đầu tư ban đầu.' },
      { symbol: 'r', title: 'Lãi suất năm', detail: 'Lãi suất danh nghĩa niêm yết.' },
      { symbol: 'n', title: 'Tần suất ghép', detail: '12 nếu ghép lãi hàng tháng.' },
      { symbol: 'nt', title: 'Tổng số kỳ', detail: 'Số lần tiền lãi được nhập vào gốc.' },
    ],
  },
  {
    slug: 'inflation-and-real-rate',
    chapter: 'Bài 5',
    chapterTitle: 'Tiền tệ, Lãi suất & Lạm phát',
    title: '03. Lạm phát & Lãi suất thực',
    shortDesc: 'Phân biệt giữa tiền danh nghĩa trên sổ tiết kiệm và sức mua thật ngoài đời.',
    duration: '7 phút',
    relatedFormula: 'FIN-06',
    objectives: [
      'Tính được sức mua thực còn lại của tiền mặt sau n năm lạm phát.',
      'Tính lãi suất thực chính xác bằng phương trình Fisher.',
      'Nhận diện rủi ro lãi suất thực âm khi giữ tiền mặt hoặc gửi lãi suất thấp.',
    ],
    concept:
      'Lạm phát làm giảm sức mua của mỗi đồng tiền theo thời gian. Nếu bạn gửi tiết kiệm 5%/năm trong khi lạm phát là 4%/năm, tài sản thực sự của bạn không tăng thêm 5% mà chỉ tăng gần 0,96% theo công thức Fisher chính xác.',
    keyTakeaway: 'Đừng chỉ nhìn con số lãi suất ngân hàng — hãy luôn so sánh với lạm phát CPI.',
    formulaLatex: 'r_{\\text{real}} = \\frac{r - g}{1 + g}',
    workedExample: {
      problem: 'Lãi suất tiết kiệm 7,2%/năm, lạm phát 4%/năm. Tính lãi suất thực.',
      steps: [
        'Đổi sang thập phân: r = 0,072; g = 0,04.',
        'Thay vào Fisher: r_real = (0,072 − 0,04) / (1 + 0,04) = 0,032 / 1,04.',
        'Kết quả ≈ 0,03077 = 3,08%/năm.',
      ],
      answer: '3,08%/năm (thấp hơn phép trừ nhẩm 3,2%)',
    },
    terms: [
      { symbol: 'r', title: 'Lãi suất danh nghĩa', detail: 'Mức lãi công bố trên hợp đồng.' },
      { symbol: 'g', title: 'Tỷ lệ lạm phát', detail: 'Mức tăng giá tiêu dùng bình quân.' },
      { symbol: 'r_{\\text{real}}', title: 'Lãi suất thực', detail: 'Tốc độ tăng trưởng sức mua thật.' },
    ],
  },
  {
    slug: 'credit-card-and-fees',
    chapter: 'Bài 6',
    chapterTitle: 'Tín dụng, Thẻ & Khoản vay',
    title: '04. Thẻ tín dụng & Bẫy lãi suất cao',
    shortDesc: 'Cơ chế miễn lãi 45 ngày, phí thanh toán tối thiểu và cách tránh nợ xấu.',
    duration: '6 phút',
    relatedFormula: 'FIN-02',
    objectives: [
      'Hiểu nguyên lý “tiêu trước, trả sau” của thẻ tín dụng.',
      'Tính được chi phí lãi khi chỉ thanh toán mức tối thiểu 5%.',
      'Xây dựng thói quen kiểm soát tín dụng cá nhân lành mạnh.',
    ],
    concept:
      'Thẻ tín dụng cho phép miễn lãi tối đa 45–55 ngày nếu thanh toán 100% dư nợ đúng hạn. Tuy nhiên, nếu chỉ trả mức tối thiểu hoặc trả trễ dù 1 ngày, lãi suất phạt thường dao động 25%–35%/năm tính theo số ngày thực tế trên toàn bộ dư nợ.',
    keyTakeaway: 'Thẻ tín dụng là công cụ quản lý dòng tiền tốt khi và chỉ khi luôn trả đủ đúng hạn.',
    formulaLatex: 'I = \\frac{P \\cdot r \\cdot d}{365}',
    workedExample: {
      problem: 'Quên thanh toán 20.000.000 ₫ dư nợ thẻ trong 45 ngày với lãi suất 30%/năm.',
      steps: [
        'Áp dụng lãi theo ngày: I = 20.000.000 × 0,30 × 45 / 365.',
        'Kết quả tiền lãi phát sinh ≈ 739.726 ₫ (chưa tính phí phạt trả chậm).',
      ],
      answer: '739.726 ₫ chỉ sau 45 ngày',
    },
    terms: [
      { symbol: 'P', title: 'Dư nợ quá hạn', detail: 'Tổng số tiền chưa thanh toán đầy đủ.' },
      { symbol: 'r', title: 'Lãi suất thẻ/năm', detail: 'Thường rất cao (25%–35%).' },
      { symbol: 'd', title: 'Số ngày tính lãi', detail: 'Số ngày kể từ ngày phát sinh giao dịch.' },
    ],
  },
  {
    slug: 'installment-loan',
    chapter: 'Bài 6',
    chapterTitle: 'Tín dụng, Thẻ & Khoản vay',
    title: '05. Vay trả góp & Lịch dư nợ giảm dần',
    shortDesc: 'Giải mã cách ngân hàng tính số tiền trả đều M mỗi tháng (gốc + lãi).',
    duration: '9 phút',
    relatedFormula: 'FIN-07',
    objectives: [
      'Tính được số tiền phải trả hàng tháng M cho khoản vay cố định.',
      'Hiểu vì sao những tháng đầu tiền lãi chiếm tỷ trọng rất lớn.',
      'So sánh tổng chi phí lãi khi kéo dài kỳ hạn vay.',
    ],
    concept:
      'Khoản trả đều M (niên kim cố định) được thiết kế để tổng số tiền bạn đóng mỗi tháng luôn giống nhau. Trong các tháng đầu, dư nợ còn cao nên phần lãi rất lớn và phần trả gốc nhỏ; càng về sau, gốc giảm dần nên lãi giảm và gốc tăng lên tương ứng.',
    keyTakeaway: 'Kỳ hạn vay càng dài thì mỗi tháng trả nhẹ hơn, nhưng tổng tiền lãi phải trả đội lên rất nhiều.',
    formulaLatex: 'M = V \\cdot \\frac{i}{1 - (1+i)^{-n}}',
    workedExample: {
      problem: 'Vay mua xe 200.000.000 ₫ lãi suất 10,5%/năm trong 36 tháng.',
      steps: [
        'Lãi suất tháng: i = 0,105 / 12 = 0,00875.',
        'Thay vào công thức: M ≈ 6.500.489 ₫/tháng.',
        'Tổng tiền trả: 6.500.489 × 36 ≈ 234.017.600 ₫ (lãi hơn 34 triệu ₫).',
      ],
      answer: '6.500.489 ₫/tháng',
    },
    terms: [
      { symbol: 'V', title: 'Số tiền vay', detail: 'Dư nợ gốc ban đầu.' },
      { symbol: 'i', title: 'Lãi suất tháng', detail: 'Lãi suất năm chia cho 12.' },
      { symbol: 'n', title: 'Số kỳ trả góp', detail: 'Tổng số tháng thanh toán.' },
      { symbol: 'M', title: 'Khoản trả đều', detail: 'Số tiền đóng cố định cuối mỗi tháng.' },
    ],
  },
  {
    slug: 'present-value-and-investing',
    chapter: 'Bài 7',
    chapterTitle: 'Đầu tư & Kế hoạch tài chính',
    title: '06. Giá trị hiện tại (PV) & Quy hoạch mục tiêu',
    shortDesc: 'Tư duy ngược từ mục tiêu tương lai để tính khoản vốn cần chuẩn bị hôm nay.',
    duration: '7 phút',
    relatedFormula: 'FIN-08',
    objectives: [
      'Hiểu bản chất chiết khấu dòng tiền tương lai về hiện tại.',
      'Tính số tiền cần tích lũy một lần (PV) hoặc gửi đều hàng tháng (FIN-09).',
      'Lập kế hoạch quỹ học tập / quỹ dự phòng có cơ sở toán học.',
    ],
    concept:
      'Thay vì chỉ hỏi “hôm nay có P thì tương lai thành bao nhiêu”, người lập kế hoạch tài chính hỏi ngược lại: “Muốn có 500 triệu sau 8 năm thì hôm nay cần bao nhiêu vốn P?”. Đây chính là bài toán Giá trị hiện tại (Present Value).',
    keyTakeaway: 'Bắt đầu sớm giúp lãi kép gánh hộ bạn phần lớn gánh nặng tài chính.',
    formulaLatex: 'P = A\\left(1 + \\frac{r}{n}\\right)^{-nt}',
    workedExample: {
      problem: 'Cần 500.000.000 ₫ sau 8 năm, kỳ vọng sinh lời 7%/năm ghép hàng tháng.',
      steps: [
        'Lãi suất mỗi kỳ: r/n = 0,07 / 12 ≈ 0,005833.',
        'Tổng số kỳ: nt = 12 × 8 = 96 tháng.',
        'P = 500.000.000 × (1 + 0,07/12)^{-96} ≈ 286.028.720 ₫.',
      ],
      answer: '286.028.720 ₫ ngay hôm nay',
    },
    terms: [
      { symbol: 'P', title: 'Giá trị hiện tại', detail: 'Số vốn cần chuẩn bị hôm nay.' },
      { symbol: 'A', title: 'Mục tiêu tương lai', detail: 'Con số kỳ vọng cuối kế hoạch.' },
      { symbol: 'r/n', title: 'Tỷ suất chiết khấu kỳ', detail: 'Lãi suất sinh lời kỳ vọng mỗi kỳ.' },
    ],
  },
  {
    slug: 'budgeting-and-class-fund',
    chapter: 'Bài 7',
    chapterTitle: 'Đầu tư & Kế hoạch tài chính',
    title: '07. Quản trị ngân sách & Thu chi thực tế',
    shortDesc: 'Quy tắc phân bổ 50/30/20 và nguyên tắc minh bạch hóa sổ quỹ lớp 12A1.',
    duration: '6 phút',
    relatedFormula: 'FIN-09',
    objectives: [
      'Áp dụng quy tắc 50/30/20 (Thiết yếu / Mong muốn / Tiết kiệm).',
      'Kiểm soát tính toàn vẹn dữ liệu thu chi: không nhập tay số tổng.',
      'Phát hiện sai sót tham chiếu công thức trong bảng tính thực tế.',
    ],
    concept:
      'Một sổ quỹ đáng tin cậy tuân theo nguyên tắc Một nguồn dữ liệu duy nhất: Tổng thu, Tổng chi và Số dư phải luôn được tính tự động từ danh sách giao dịch gốc. Ví dụ thực tế từ bảng tính lớp 12A1 cho thấy ô A6 trỏ nhầm tới F18 thay vì F17 khiến tổng thu bị sai lệch.',
    keyTakeaway: 'Số dư quỹ = Tổng tất cả khoản thu − Tổng tất cả khoản chi (luôn kiểm tra công thức tự động).',
    formulaLatex: '\\text{Số dư} = \\sum_{i=1}^{m} \\text{Thu}_i - \\sum_{j=1}^{k} \\text{Chi}_j',
    workedExample: {
      problem: 'Quỹ lớp 12A1 HK I có 5 khoản thu (tổng 12.500.000 ₫) và 8 khoản chi (tổng 3.550.000 ₫).',
      steps: [
        'Sửa tham chiếu ô Tổng thu từ =F18 thành =F17 → đúng 12.500.000 ₫.',
        'Tổng chi thực tế tính lại từ 8 khoản chi = 3.550.000 ₫.',
        'Số dư khả dụng = 12.500.000 − 3.550.000 = 8.950.000 ₫.',
      ],
      answer: '8.950.000 ₫ quỹ tồn khả dụng',
    },
    terms: [
      { symbol: '50\\%', title: 'Thiết yếu', detail: 'Học tập, đi lại, ăn uống cơ bản.' },
      { symbol: '30\\%', title: 'Mong muốn', detail: 'Giải trí, hoạt động cá nhân linh hoạt.' },
      { symbol: '20\\%', title: 'Tích lũy', detail: 'Tiết kiệm dự phòng và đầu tư tương lai.' },
    ],
  },
];

export interface QuizQuestion {
  id: string;
  chapter: 'Bài 5' | 'Bài 6' | 'Bài 7';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xp: number;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    chapter: 'Bài 5',
    prompt: 'Điểm khác biệt cốt lõi nhất giữa lãi kép và lãi đơn là gì?',
    options: [
      'Lãi kép chỉ áp dụng cho khoản vay ngân hàng.',
      'Trong lãi kép, tiền lãi sau mỗi kỳ được nhập vào vốn gốc để tiếp tục sinh lãi.',
      'Lãi đơn luôn cho số tiền lớn hơn lãi kép sau 10 năm.',
      'Lãi kép không phụ thuộc vào thời gian gửi.',
    ],
    correctIndex: 1,
    explanation: 'Chính cơ chế “lãi nhập gốc” tạo ra đường cong tăng trưởng hàm mũ trong lãi kép.',
    xp: 25,
  },
  {
    id: 'q2',
    chapter: 'Bài 5',
    prompt: 'Theo quy tắc 72, với lãi suất kép 8%/năm, vốn của bạn sẽ xấp xỉ tăng gấp đôi sau bao nhiêu năm?',
    options: ['6 năm', '8 năm', '9 năm', '12 năm'],
    correctIndex: 2,
    explanation: '72 ÷ 8 = 9 năm. Thực tế (1,08)^9 ≈ 1,999 — gần đúng tuyệt vời!',
    xp: 25,
  },
  {
    id: 'q3',
    chapter: 'Bài 5',
    prompt: 'Nếu gửi tiết kiệm lãi suất 5%/năm nhưng lạm phát CPI là 6%/năm, khẳng định nào đúng?',
    options: [
      'Lãi suất thực dương 1%.',
      'Sức mua thực tế của bạn bị giảm (lãi suất thực âm).',
      'Số tiền trên sổ tiết kiệm giảm xuống.',
      'Lạm phát không ảnh hưởng đến tiền gửi ngân hàng.',
    ],
    correctIndex: 1,
    explanation: 'r_real = (0,05 − 0,06)/(1 + 0,06) ≈ −0,94%. Tiền danh nghĩa tăng nhưng sức mua giảm.',
    xp: 30,
  },
  {
    id: 'q4',
    chapter: 'Bài 6',
    prompt: 'Trong khoản vay trả góp cố định hàng tháng (dư nợ giảm dần), nhận xét nào đúng?',
    options: [
      'Tiền lãi trả mỗi tháng giữ nguyên không đổi.',
      'Những tháng đầu tiên, phần tiền trả lãi chiếm tỷ trọng cao hơn những tháng cuối.',
      'Dư nợ gốc giảm đều nhau từng đồng mỗi tháng.',
      'Thời hạn vay càng dài thì tổng tiền lãi càng thấp.',
    ],
    correctIndex: 1,
    explanation: 'Ban đầu dư nợ còn lớn nên lãi cao; về sau dư nợ giảm dần nên lãi giảm và phần gốc tăng lên.',
    xp: 30,
  },
  {
    id: 'q5',
    chapter: 'Bài 6',
    prompt: 'Khi sử dụng thẻ tín dụng, cách tốt nhất để không phải trả lãi suất 25–35%/năm là gì?',
    options: [
      'Chỉ thanh toán mức tối thiểu 5% mỗi tháng.',
      'Rút tiền mặt bằng thẻ tín dụng để gửi tiết kiệm.',
      'Thanh toán đầy đủ 100% dư nợ trước ngày đến hạn.',
      'Mở thật nhiều thẻ để đảo nợ qua lại.',
    ],
    correctIndex: 2,
    explanation: 'Thanh toán đủ 100% trước hạn giúp bạn tận dụng trọn vẹn thời gian miễn lãi.',
    xp: 25,
  },
  {
    id: 'q6',
    chapter: 'Bài 7',
    prompt: 'Nguyên tắc “Một nguồn dữ liệu duy nhất” trong quản lý quỹ lớp 12A1 có nghĩa là gì?',
    options: [
      'Nhập tay trực tiếp số dư cuối kỳ cho nhanh.',
      'Tổng thu, tổng chi và số dư phải tự động tính lại từ danh sách giao dịch gốc.',
      'Chỉ lưu các khoản chi, bỏ qua các khoản thu.',
      'Ghi chung nhiều khoản thu chi vào một dòng duy nhất.',
    ],
    correctIndex: 1,
    explanation: 'Tính toán tổng hợp tự động ngăn ngừa triệt để lỗi sai lệch như tham chiếu nhầm F18 thay vì F17.',
    xp: 30,
  },
];

export interface CalcChallenge {
  id: string;
  chapter: 'Bài 5' | 'Bài 6' | 'Bài 7';
  prompt: string;
  unit: string;
  expectedValue: number;
  tolerance: number;
  formulaHint: string;
  xp: number;
}

export const CALC_CHALLENGES: CalcChallenge[] = [
  {
    id: 'c1',
    chapter: 'Bài 5',
    prompt: 'Bạn gửi 50.000.000 ₫ lãi đơn 6%/năm trong 4 năm. Tổng số tiền cuối kỳ là bao nhiêu?',
    unit: '₫',
    expectedValue: 62_000_000,
    tolerance: 50_000,
    formulaHint: 'A = P(1 + rt) = 50.000.000 × (1 + 0,06 × 4)',
    xp: 40,
  },
  {
    id: 'c2',
    chapter: 'Bài 5',
    prompt: 'Gửi 100.000.000 ₫ lãi kép 6%/năm ghép theo năm trong 2 năm. Tổng cuối kỳ là bao nhiêu?',
    unit: '₫',
    expectedValue: 112_360_000,
    tolerance: 100_000,
    formulaHint: 'A = 100.000.000 × (1,06)^2',
    xp: 45,
  },
  {
    id: 'c3',
    chapter: 'Bài 5',
    prompt: 'Lãi suất danh nghĩa 8%/năm, lạm phát 3%/năm. Tính lãi suất thực theo công thức Fisher (%) (làm tròn 2 chữ số thập phân).',
    unit: '%',
    expectedValue: 4.85,
    tolerance: 0.08,
    formulaHint: 'r_real = (0,08 − 0,03) / (1 + 0,03)',
    xp: 50,
  },
  {
    id: 'c4',
    chapter: 'Bài 7',
    prompt: 'Quỹ lớp 12A1 thu 12.500.000 ₫, chi 3.550.000 ₫. Nếu phát sinh thêm khoản chi 450.000 ₫ in ấn, số dư mới là bao nhiêu?',
    unit: '₫',
    expectedValue: 8_500_000,
    tolerance: 10_000,
    formulaHint: 'Số dư mới = (12.500.000 − 3.550.000) − 450.000',
    xp: 35,
  },
  {
    id: 'c5',
    chapter: 'Bài 5',
    prompt: 'Gửi tiết kiệm lãi kép 8%/năm ghép hàng tháng. Hỏi tối thiểu mất khoảng bao nhiêu NĂM để vốn tăng gấp đôi? (Làm tròn 2 chữ số thập phân)',
    unit: 'năm',
    expectedValue: 8.69,
    tolerance: 0.15,
    formulaHint: 't = ln(2) / (12 × ln(1 + 0,08/12))',
    xp: 60,
  },
  {
    id: 'c6',
    chapter: 'Bài 6',
    prompt: 'Vay ô tô 500.000.000 ₫ trong 60 tháng với lãi suất 7,4%/năm theo dư nợ giảm dần. Tiền trả đều mỗi tháng xấp xỉ bao nhiêu ₫?',
    unit: '₫',
    expectedValue: 9_995_231,
    tolerance: 50_000,
    formulaHint: 'M = V × i / (1 − (1+i)^(−60)), với i = 0,074/12',
    xp: 65,
  },
  {
    id: 'c7',
    chapter: 'Bài 5',
    prompt: 'Đề Sở GD&ĐT Nghệ An — Anh Hùng gửi 10 triệu/tháng đầu kỳ: 12 tháng đầu lãi 4%/năm, 12 tháng sau lãi 5%/năm. Cuối tháng 24 anh nhận tổng bao nhiêu ₫?',
    unit: '₫',
    expectedValue: 252_206_306,
    tolerance: 100_000,
    formulaHint: 'S12 = 10tr × [(1+i1)^12 − 1]/i1 × (1+i1), rồi tính tiếp giai đoạn 2 với i2 = 0,05/12',
    xp: 75,
  },
];

export interface CaseStudyPrompt {
  id: string;
  title: string;
  scenario: string;
  rubricGuide: string;
  xp: number;
}

export const CASE_STUDIES: CaseStudyPrompt[] = [
  {
    id: 'cs1',
    title: 'Bài toán 100 triệu trước ngưỡng cửa Đại học',
    scenario:
      'Gia đình bạn trao cho bạn 100.000.000 ₫ làm vốn học tập trong 4 năm đại học. Bạn cân nhắc giữa: (A) Để nguyên tiền mặt trong tủ, (B) Gửi tiết kiệm lãi kép 6%/năm khi lạm phát 3,8%/năm, (C) Chi tiêu 40% mua đồ công nghệ bằng trả góp thẻ tín dụng 28%/năm. Hãy trình bày quyết định của bạn và giải thích bằng toán tài chính.',
    rubricGuide:
      'Nêu rõ tác động của lạm phát lên tiền mặt, tính được lãi suất thực xấp xỉ dương 2,12% của phương án gửi tiết kiệm, cảnh báo rủi ro lãi suất cao của thẻ tín dụng 28%/năm.',
    xp: 75,
  },
  {
    id: 'cs2',
    title: 'Tối ưu quỹ lớp 12A1 cuối năm học',
    scenario:
      'Quỹ lớp 12A1 hiện dư 8.950.000 ₫ sau Học kỳ I (sau khi sửa lỗi công thức Excel A6 từ F18 thành F17). Dự kiến Học kỳ II cần chi 5.500.000 ₫ chụp kỷ yếu và 2.200.000 ₫ tổng kết. Lớp phó đề xuất tạm ứng hết mua áo đồng phục 3.000.000 ₫ ngay. Bạn tư vấn thế nào?',
    rubricGuide:
      'Tính được tổng chi dự kiến 5,5 + 2,2 = 7,7 triệu, cộng thêm 3 triệu thành 10,7 triệu sẽ bị thâm hụt 1,75 triệu ₫. Đề xuất kế hoạch thu bổ sung hoặc cắt giảm hợp lý và giữ quỹ dự phòng.',
    xp: 75,
  },
];

export interface SearchableDoc {
  id: string;
  type: 'lesson' | 'formula' | 'quiz';
  title: string;
  subtitle: string;
  content: string;
  targetView: 'learn' | 'tools' | 'practice';
  targetId: string;
}

export const SEARCHABLE_CORPUS: SearchableDoc[] = [
  ...LESSONS.map((l) => ({
    id: `lesson:${l.slug}`,
    type: 'lesson' as const,
    title: l.title,
    subtitle: `${l.chapter} · ${l.chapterTitle}`,
    content: `${l.title} ${l.shortDesc} ${l.concept} ${l.keyTakeaway} ${l.workedExample.problem}`,
    targetView: 'learn' as const,
    targetId: l.slug,
  })),
  ...QUIZ_QUESTIONS.map((q) => ({
    id: `quiz:${q.id}`,
    type: 'quiz' as const,
    title: q.prompt,
    subtitle: `Câu hỏi trắc nghiệm · ${q.chapter}`,
    content: `${q.prompt} ${q.explanation}`,
    targetView: 'practice' as const,
    targetId: q.id,
  })),
];
