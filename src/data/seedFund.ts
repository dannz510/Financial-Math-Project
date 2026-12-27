export interface FundTransactionInput {
  transactionDate: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  unitPrice: number;
  quantity: number;
  amount: number;
  recipient?: string;
  note?: string;
}

export const INITIAL_CLASS_FUND_SETTINGS = {
  className: '12A1',
  schoolYear: '2026–2027',
  semester: 'Học kỳ I',
  spreadsheetId: '',
  sheetName: '',
};

/**
 * Reference ledger from the 12A1 Team 03 workbook (Thu Chi Quy Lop, HK I 2026-2027).
 * Income sum = 12,500,000 VND (5 items)
 * Expense sum = 3,550,000 VND (8 items)
 * Remaining balance = 8,950,000 VND
 * Note: Fixes the original workbook formula bug where A6 referenced F18 instead of F17.
 */
export const SEED_CLASS_FUND_TRANSACTIONS: FundTransactionInput[] = [
  // 5 khoản thu = 12.500.000 ₫
  {
    transactionDate: '2026-09-06',
    type: 'income',
    category: 'Đóng quỹ lớp',
    description: 'Thu quỹ lớp đợt 1 (40 học sinh)',
    unitPrice: 200000,
    quantity: 40,
    amount: 8000000,
    recipient: 'Thủ quỹ 12A1',
    note: 'Đủ 40/40 thành viên nộp đợt 1',
  },
  {
    transactionDate: '2026-09-20',
    type: 'income',
    category: 'Đóng quỹ lớp',
    description: 'Thu quỹ bổ sung hoạt động 20/11',
    unitPrice: 50000,
    quantity: 40,
    amount: 2000000,
    recipient: 'Thủ quỹ 12A1',
    note: 'Phục vụ trang trí & văn nghệ',
  },
  {
    transactionDate: '2026-10-05',
    type: 'income',
    category: 'Tài trợ & Ủng hộ',
    description: 'Ban đại diện phụ huynh tài trợ học tập',
    unitPrice: 1500000,
    quantity: 1,
    amount: 1500000,
    recipient: 'GVCN & Thủ quỹ',
    note: 'Hỗ trợ photo đề ôn thi và giải thưởng',
  },
  {
    transactionDate: '2026-10-18',
    type: 'income',
    category: 'Gây quỹ lớp',
    description: 'Bán gian hàng đồ uống hội trại',
    unitPrice: 25000,
    quantity: 28,
    amount: 700000,
    recipient: 'Nhóm 03',
    note: 'Lãi ròng sau khi trừ nguyên liệu',
  },
  {
    transactionDate: '2026-11-12',
    type: 'income',
    category: 'Tái chế & Khác',
    description: 'Thu kế hoạch nhỏ (bán giấy vụn, chai nhựa)',
    unitPrice: 10000,
    quantity: 30,
    amount: 300000,
    recipient: 'Bí thư lớp',
    note: 'Đợt thu gom học kỳ I',
  },
  // 8 khoản chi = 3.550.000 ₫
  {
    transactionDate: '2026-09-10',
    type: 'expense',
    category: 'Học tập & Đề thi',
    description: 'In ấn chuyên đề Toán & đề cương ôn tập',
    unitPrice: 12000,
    quantity: 40,
    amount: 480000,
    recipient: 'Tiệm photo Thanh Bình',
    note: '40 bộ tài liệu chuyên đề',
  },
  {
    transactionDate: '2026-09-18',
    type: 'expense',
    category: 'Trang trí & Vệ sinh',
    description: 'Bảng nội quy, khăn trải bàn & cây xanh lớp học',
    unitPrice: 350000,
    quantity: 1,
    amount: 350000,
    recipient: 'Cửa hàng Minh Khai',
    note: 'Có hóa đơn bán lẻ',
  },
  {
    transactionDate: '2026-10-02',
    type: 'expense',
    category: 'Sinh hoạt lớp',
    description: 'Nước uống & bánh kẹo sinh hoạt tháng 9–10',
    unitPrice: 20000,
    quantity: 22,
    amount: 440000,
    recipient: 'Siêu thị Co.op',
    note: '2 đợt sinh hoạt tập thể',
  },
  {
    transactionDate: '2026-10-15',
    type: 'expense',
    category: 'Học tập & Đề thi',
    description: 'Mua bút lông bảng, phấn không bụi, giấy A4',
    unitPrice: 70000,
    quantity: 4,
    amount: 280000,
    recipient: 'VPP Hồng Hà',
    note: 'Dùng cho học kỳ I',
  },
  {
    transactionDate: '2026-10-28',
    type: 'expense',
    category: 'Khen thưởng & Quà',
    description: 'Phần thưởng thi đua kiểm tra giữa kỳ',
    unitPrice: 60000,
    quantity: 8,
    amount: 480000,
    recipient: '8 học sinh đạt giải',
    note: 'Khuyến khích học tập nhóm',
  },
  {
    transactionDate: '2026-11-08',
    type: 'expense',
    category: 'Phong trào & Sự kiện',
    description: 'Hoa tươi & thiệp tri ân ngày 20/11',
    unitPrice: 450000,
    quantity: 1,
    amount: 450000,
    recipient: 'Shop hoa Lan Anh',
    note: 'Tri ân thầy cô bộ môn',
  },
  {
    transactionDate: '2026-11-16',
    type: 'expense',
    category: 'Phong trào & Sự kiện',
    description: 'Đạo cụ và in ấn thuyết trình chuyên đề',
    unitPrice: 110000,
    quantity: 5,
    amount: 550000,
    recipient: 'Các nhóm trình bày',
    note: 'Hỗ trợ vật tư mô hình',
  },
  {
    transactionDate: '2026-11-28',
    type: 'expense',
    category: 'Thăm hỏi & Dự phòng',
    description: 'Quà sinh nhật tập thể & thăm bạn ốm',
    unitPrice: 130000,
    quantity: 4,
    amount: 520000,
    recipient: 'Đại diện lớp',
    note: 'Ghi nhận đầy đủ phiếu chi',
  },
];

export const INCOME_CATEGORIES = [
  'Đóng quỹ lớp',
  'Tài trợ & Ủng hộ',
  'Gây quỹ lớp',
  'Tái chế & Khác',
];

export const EXPENSE_CATEGORIES = [
  'Học tập & Đề thi',
  'Trang trí & Vệ sinh',
  'Sinh hoạt lớp',
  'Khen thưởng & Quà',
  'Phong trào & Sự kiện',
  'Thăm hỏi & Dự phòng',
  'Khác',
];
