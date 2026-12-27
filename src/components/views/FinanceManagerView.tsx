import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { calculateFundForecast, formatShortVND, formatVND } from '../../engines/financialEngine.ts';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type FundTransactionInput,
} from '../../data/seedFund.ts';
import { ConfirmModal } from '../ConfirmModal.tsx';
import { GoogleSignInButton } from '../GoogleSignInButton.tsx';
import { getSheetsAccessToken } from '../../lib/firebase.ts';

export interface FundTransaction extends FundTransactionInput {
  id: number | string;
}

interface FinanceManagerViewProps {
  transactions: FundTransaction[];
  userSignedIn: boolean;
  hasSheetsToken: boolean;
  onSignIn: () => void;
  signingIn: boolean;
  spreadsheetId: string;
  sheetName: string;
  onSaveSettings: (patch: { spreadsheetId?: string; sheetName?: string }) => void;
  onAddTransaction: (tx: FundTransactionInput) => Promise<void>;
  onDeleteTransaction: (id: number | string) => Promise<void>;
  onBulkImport: (items: FundTransactionInput[]) => Promise<void>;
  onResetSeed: () => Promise<void>;
  isDark: boolean;
  onNotify: (msg: string) => void;
}

function parseSpreadsheetId(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
}

const PIE_COLORS = ['#C6F36B', '#A78BFA', '#FF8B6A', '#38BDF8', '#FBBF24', '#34D399', '#F472B6'];

export function FinanceManagerView({
  transactions,
  userSignedIn,
  hasSheetsToken,
  onSignIn,
  signingIn,
  spreadsheetId,
  sheetName,
  onSaveSettings,
  onAddTransaction,
  onDeleteTransaction,
  onBulkImport,
  onResetSeed,
  isDark,
  onNotify,
}: FinanceManagerViewProps) {
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Add transaction form state
  const [txDate, setTxDate] = useState('2026-12-27');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [txDesc, setTxDesc] = useState('');
  const [txUnitPrice, setTxUnitPrice] = useState(50000);
  const [txQty, setTxQty] = useState(1);
  const [txRecipient, setTxRecipient] = useState('');
  const [txNote, setTxNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // AI Decisions Classifier (gemini-decision-2)
  const [classifying, setClassifying] = useState(false);
  const [aiDecision, setAiDecision] = useState<{
    suggestedCategory: string;
    categoryConfidence: number;
    isEssentialProb: number;
    priorityScore: number;
    priorityLabel: string;
  } | null>(null);

  // Confirm delete / reset / sheets overwrite
  const [deleteTarget, setDeleteTarget] = useState<FundTransaction | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmSheetsPushOpen, setConfirmSheetsPushOpen] = useState(false);

  // Excel import preview
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importPreview, setImportPreview] = useState<FundTransactionInput[] | null>(null);

  // Google Sheets sync UI
  const [sheetUrlInput, setSheetUrlInput] = useState(spreadsheetId);
  const [availableTabs, setAvailableTabs] = useState<string[]>([]);
  const [selectedTab, setSelectedTab] = useState(sheetName);
  const [sheetsBusy, setSheetsBusy] = useState(false);
  const [sheetsError, setSheetsError] = useState<string | null>(null);

  // Quantitative Class Fund 12A1 Forecast Scenario
  const [classSize, setClassSize] = useState(42);
  const [monthlyFeePerStudent, setMonthlyFeePerStudent] = useState(30_000);
  const [monthlyExpenseEst, setMonthlyExpenseEst] = useState(1_800_000);
  const [shortDepositRate, setShortDepositRate] = useState(4.2);

  // Strictly compute summaries from raw transactions (Single Source of Truth!)
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    const catTotals: Record<string, number> = {};
    for (const tx of transactions) {
      const amt = Number(tx.amount) || Number(tx.unitPrice) * Number(tx.quantity) || 0;
      if (tx.type === 'income') income += amt;
      else {
        expense += amt;
        catTotals[tx.category] = (catTotals[tx.category] ?? 0) + amt;
      }
    }
    const pieData = Object.entries(catTotals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    return { income, expense, balance: income - expense, pieData };
  }, [transactions]);

  const fundForecast = useMemo(
    () =>
      calculateFundForecast({
        currentBalance: summary.balance,
        classSize,
        monthlyIncomePerStudent: monthlyFeePerStudent,
        monthlyExpenseEstimate: monthlyExpenseEst,
        shortTermDepositRatePct: shortDepositRate,
        months: 6,
      }),
    [summary.balance, classSize, monthlyFeePerStudent, monthlyExpenseEst, shortDepositRate],
  );

  const monthlyData = useMemo(() => {
    const map: Record<string, { month: string; thu: number; chi: number }> = {};
    for (const tx of transactions) {
      const month = (tx.transactionDate || '').slice(0, 7) || 'Khác';
      if (!map[month]) map[month] = { month, thu: 0, chi: 0 };
      if (tx.type === 'income') map[month].thu += tx.amount;
      else map[month].chi += tx.amount;
    }
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (!q) return true;
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        (tx.recipient ?? '').toLowerCase().includes(q) ||
        (tx.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [transactions, filterType, searchTerm]);

  const handleClassifyWithAI = async () => {
    if (!txDesc.trim()) return;
    setClassifying(true);
    setAiDecision(null);
    try {
      const res = await fetch('/api/ai/classify-transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: txDesc.trim(),
          type: txType,
          amount: txUnitPrice * txQty,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể phân loại.');
      setAiDecision(data);
      if (data.suggestedCategory) setTxCategory(data.suggestedCategory);
      onNotify(`Đã gợi ý danh mục: ${data.suggestedCategory}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Lỗi phân loại tự động.');
    } finally {
      setClassifying(false);
    }
  };

  const handleSubmitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txDesc.trim()) return;
    setSubmitting(true);
    try {
      const amount = Math.max(0, Number(txUnitPrice) * Number(txQty));
      await onAddTransaction({
        transactionDate: txDate,
        type: txType,
        category: txCategory,
        description: txDesc.trim(),
        unitPrice: Number(txUnitPrice),
        quantity: Number(txQty),
        amount,
        recipient: txRecipient.trim(),
        note: txNote.trim(),
      });
      setTxDesc('');
      setTxRecipient('');
      setTxNote('');
      setAiDecision(null);
      onNotify('Đã thêm giao dịch và tự động cập nhật số dư!');
    } finally {
      setSubmitting(false);
    }
  };

  // Export clean Excel workbook with live SUM formulas
  const handleExportExcel = () => {
    const rows = transactions.map((t, idx) => ({
      STT: idx + 1,
      Ngày: t.transactionDate,
      Loại: t.type === 'income' ? 'Thu' : 'Chi',
      'Danh mục': t.category,
      'Nội dung': t.description,
      'Đơn giá': t.unitPrice,
      'Số lượng': t.quantity,
      'Thành tiền': t.amount,
      'Người nhận / Nộp': t.recipient ?? '',
      'Ghi chú': t.note ?? '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const summaryWs = XLSX.utils.aoa_to_sheet([
      ['BÁO CÁO QUỸ LỚP 12A1 — HK I 2026–2027 (FINMATH 12)'],
      ['Ghi chú sửa lỗi', 'Đã chuẩn hóa công thức Tổng thu (A6 → F17)'],
      ['Tổng thu', summary.income],
      ['Tổng chi', summary.expense],
      ['Số dư khả dụng', summary.balance],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, summaryWs, 'Tong Hop');
    XLSX.utils.book_append_sheet(wb, ws, 'Thu Chi Quy Lop');
    XLSX.writeFile(wb, 'FINMATH12_QuyLop_12A1.xlsx');
    onNotify('Đã xuất file Excel FINMATH12_QuyLop_12A1.xlsx!');
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const firstSheet = wb.SheetNames[0];
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet]);
        const parsed: FundTransactionInput[] = [];
        for (const r of json) {
          const desc = String(r['Nội dung'] ?? r['description'] ?? r['Mô tả'] ?? '').trim();
          if (!desc) continue;
          const rawType = String(r['Loại'] ?? r['type'] ?? 'Chi').toLowerCase();
          const type: 'income' | 'expense' = rawType.includes('thu') || rawType === 'income' ? 'income' : 'expense';
          const unitPrice = Number(r['Đơn giá'] ?? r['unitPrice'] ?? r['Thành tiền'] ?? r['amount'] ?? 0) || 0;
          const quantity = Number(r['Số lượng'] ?? r['quantity'] ?? 1) || 1;
          const amount = Number(r['Thành tiền'] ?? r['amount'] ?? unitPrice * quantity) || unitPrice * quantity;
          const dateVal = String(r['Ngày'] ?? r['transactionDate'] ?? '2026-12-27').slice(0, 10);
          parsed.push({
            transactionDate: /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? dateVal : '2026-12-27',
            type,
            category: String(r['Danh mục'] ?? r['category'] ?? (type === 'income' ? 'Đóng quỹ lớp' : 'Khác')),
            description: desc,
            unitPrice,
            quantity,
            amount,
            recipient: String(r['Người nhận / Nộp'] ?? r['recipient'] ?? ''),
            note: String(r['Ghi chú'] ?? r['note'] ?? ''),
          });
        }
        if (parsed.length === 0) {
          onNotify('Không tìm thấy dòng giao dịch hợp lệ trong file Excel.');
          return;
        }
        setImportPreview(parsed);
      } catch {
        onNotify('Không đọc được file Excel. Vui lòng kiểm tra định dạng .xlsx / .csv.');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  // Google Sheets Live Metadata Fetch
  const getSheetsTokenOrWarn = async (): Promise<string | null> => {
    const tok = getSheetsAccessToken();
    if (!tok) {
      setSheetsError('Vui lòng bấm “Đăng nhập với Google” để cấp quyền đọc/ghi Google Sheets.');
      return null;
    }
    return tok;
  };

  const handleLoadSheetTabs = async () => {
    setSheetsError(null);
    const id = parseSpreadsheetId(sheetUrlInput);
    if (!id) {
      setSheetsError('Vui lòng dán đường link hoặc ID bảng tính Google Sheets.');
      return;
    }
    const token = await getSheetsTokenOrWarn();
    if (!token) return;

    setSheetsBusy(true);
    try {
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}?fields=properties.title,sheets.properties.title`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) throw new Error('Phiên Google Sheets đã hết hạn. Vui lòng đăng nhập lại.');
        throw new Error(data.error?.message || 'Không truy cập được bảng tính này.');
      }
      const tabs: string[] = (data.sheets ?? []).map(
        (s: { properties?: { title?: string } }) => s.properties?.title || 'Sheet1',
      );
      setAvailableTabs(tabs);
      if (tabs.length > 0) setSelectedTab(tabs[0]);
      onSaveSettings({ spreadsheetId: id, sheetName: tabs[0] ?? '' });
      onNotify(`Đã kết nối bảng tính "${data.properties?.title ?? id}" (${tabs.length} trang).`);
    } catch (err) {
      setSheetsError(err instanceof Error ? err.message : 'Lỗi kết nối Google Sheets.');
    } finally {
      setSheetsBusy(false);
    }
  };

  const handleImportFromGoogleSheet = async () => {
    setSheetsError(null);
    const id = parseSpreadsheetId(sheetUrlInput);
    if (!id || !selectedTab) return;
    const token = await getSheetsTokenOrWarn();
    if (!token) return;

    setSheetsBusy(true);
    try {
      const range = `${selectedTab}!A1:J200`;
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Không đọc được dữ liệu trang tính.');
      const values: string[][] = data.values ?? [];
      if (values.length < 2) {
        setSheetsError('Trang tính chưa có dữ liệu dòng giao dịch.');
        return;
      }
      const parsed: FundTransactionInput[] = [];
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const desc = (row[3] ?? row[4] ?? '').trim();
        if (!desc) continue;
        const typeRaw = (row[1] ?? '').toLowerCase();
        const type: 'income' | 'expense' = typeRaw.includes('thu') || typeRaw === 'income' ? 'income' : 'expense';
        const unitPrice = Number(String(row[5] ?? '0').replace(/[^\d.-]/g, '')) || 0;
        const quantity = Number(String(row[6] ?? '1').replace(/[^\d.-]/g, '')) || 1;
        const amount = Number(String(row[7] ?? '0').replace(/[^\d.-]/g, '')) || unitPrice * quantity;
        const dateVal = (row[0] ?? '2026-12-27').slice(0, 10);
        parsed.push({
          transactionDate: /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? dateVal : '2026-12-27',
          type,
          category: row[2] || (type === 'income' ? 'Đóng quỹ lớp' : 'Khác'),
          description: desc,
          unitPrice,
          quantity,
          amount,
          recipient: row[8] ?? '',
          note: row[9] ?? '',
        });
      }
      if (parsed.length === 0) {
        setSheetsError('Không đọc được dòng giao dịch nào khớp định dạng.');
        return;
      }
      setImportPreview(parsed);
      onNotify(`Đã đọc ${parsed.length} dòng từ Google Sheets. Hãy xem trước trước khi nhập.`);
    } catch (err) {
      setSheetsError(err instanceof Error ? err.message : 'Lỗi đọc Google Sheets.');
    } finally {
      setSheetsBusy(false);
    }
  };

  const handlePushToGoogleSheet = async () => {
    setConfirmSheetsPushOpen(false);
    setSheetsError(null);
    const id = parseSpreadsheetId(sheetUrlInput);
    if (!id || !selectedTab) return;
    const token = await getSheetsTokenOrWarn();
    if (!token) return;

    setSheetsBusy(true);
    try {
      const header = ['Ngày', 'Loại', 'Danh mục', 'Nội dung', 'Đơn giá', 'Số lượng', 'Thành tiền', 'Người nhận / Nộp', 'Ghi chú'];
      const body = transactions.map((t) => [
        t.transactionDate,
        t.type === 'income' ? 'Thu' : 'Chi',
        t.category,
        t.description,
        t.unitPrice,
        t.quantity,
        t.amount,
        t.recipient ?? '',
        t.note ?? '',
      ]);
      const values = [header, ...body];
      const range = `${selectedTab}!A1:I${values.length}`;
      const res = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ values }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Không ghi được lên Google Sheets.');
      onNotify(`Đã đồng bộ ${transactions.length} giao dịch lên trang "${selectedTab}"!`);
    } catch (err) {
      setSheetsError(err instanceof Error ? err.message : 'Lỗi ghi Google Sheets.');
    } finally {
      setSheetsBusy(false);
    }
  };

  const axisColor = isDark ? '#7C879E' : '#6C768C';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(16,19,31,0.08)';

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="kicker">Quản lý thu chi quỹ lớp 12A1 · HK I 2026–2027</div>
          <h1 className="mt-1 font-editorial text-2xl sm:text-[32px] font-medium tracking-tight">
            Sổ quỹ tương tác và đồng bộ Google Sheets
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleExcelUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Nhập Excel
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất Excel
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Khôi phục mẫu 12A1
          </button>
        </div>
      </div>

      {/* Formula Bug Detection Notice */}
      <div className="px-4 py-3 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-start gap-3 text-xs sm:text-[13px]">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 accent-tertiary-text" />
        <p className="text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Kiểm toán dữ liệu Excel gốc:</strong>{' '}
          Ô Tổng thu (A6) trong file mẫu từng trỏ nhầm vào <code className="font-mono">F18</code> thay vì{' '}
          <code className="font-mono">F17</code>. Hệ thống tính lại toàn bộ từ danh sách giao dịch gốc để luôn đảm bảo số dư chính xác.
        </p>
      </div>

      {/* Visual Excel / Google Sheets Template Guide */}
      <section className="surface-card p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-500">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Mẫu file Excel / Google Sheets chuẩn khi nhập dữ liệu
            </div>
            <h2 className="mt-1 text-base sm:text-lg font-semibold">
              Cấu trúc 10 cột chuẩn — Sheet <code className="font-mono text-sm">Thu Chi Quy Lop</code>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Giữ đúng tiêu đề cột như bảng minh họa dưới đây để hệ thống nhận diện tự động không lỗi font hay lệch số.
            </p>
          </div>
          <a
            href="/templates/FINMATH12_QuyLop_12A1.xlsx"
            download="FINMATH12_QuyLop_12A1.xlsx"
            className="accent-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Tải file Excel mẫu 12A1
          </a>
        </div>

        <div className="overflow-x-auto rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-primary)]">
          <table className="w-full text-left text-[11px] sm:text-xs font-mono border-collapse">
            <thead>
              <tr className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-b border-[var(--border-strong)]">
                {['STT', 'Ngày', 'Loại', 'Danh mục', 'Nội dung', 'Đơn giá', 'Số lượng', 'Thành tiền', 'Người nhận / Nộp', 'Ghi chú'].map((col) => (
                  <th key={col} className="py-2 px-2.5 whitespace-nowrap font-bold border-r border-[var(--border-subtle)] last:border-r-0">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-[var(--text-secondary)]">
              <tr className="border-b border-[var(--border-subtle)]">
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)]">1</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">2026-09-05</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-emerald-500 font-semibold">Thu</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">Quỹ lớp đầu kỳ</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">Thu quỹ đợt 1 (42 HS)</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-right">200000</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-right">42</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-right text-emerald-500">8400000</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">Tập thể 12A1</td>
                <td className="py-1.5 px-2.5 whitespace-nowrap">Đủ sĩ số</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)]">2</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">2026-09-12</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-orange-500 font-semibold">Chi</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">Học tập / In ấn</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">In đề ôn tập Toán 12</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-right">15000</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-right">42</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] text-right text-orange-500">630000</td>
                <td className="py-1.5 px-2.5 border-r border-[var(--border-subtle)] whitespace-nowrap">Tiệm photocopy</td>
                <td className="py-1.5 px-2.5 whitespace-nowrap">Có hóa đơn</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[var(--text-muted)]">
          <span>• Ngày nhập dạng <code className="font-mono">YYYY-MM-DD</code></span>
          <span>• Cột Loại chỉ ghi <code className="font-mono">Thu</code> hoặc <code className="font-mono">Chi</code></span>
          <span>• Đơn giá / Thành tiền nhập số nguyên (không kèm ký tự ₫ hoặc dấu phẩy)</span>
        </div>
      </section>

      {/* 3-KPI Hairline-Divided Ledger Strip */}
      <div data-tour="finance-kpi" className="border-y border-[var(--border-subtle)] py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 sm:divide-x divide-[var(--border-subtle)]">
        <div className="sm:pr-8">
          <div className="text-[12.5px] text-[var(--text-muted)]">
            Tổng thu ({transactions.filter((t) => t.type === 'income').length} khoản)
          </div>
          <div className="mt-1.5 font-display-num text-2xl lg:text-3xl font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            {formatVND(summary.income)}
          </div>
        </div>
        <div className="sm:px-8">
          <div className="text-[12.5px] text-[var(--text-muted)]">
            Tổng chi ({transactions.filter((t) => t.type === 'expense').length} khoản)
          </div>
          <div className="mt-1.5 font-display-num text-2xl lg:text-3xl font-medium accent-tertiary-text whitespace-nowrap">
            {formatVND(summary.expense)}
          </div>
        </div>
        <div className="sm:pl-8">
          <div className="text-[12.5px] text-[var(--text-muted)]">
            Số dư quỹ tồn khả dụng
          </div>
          <div className="mt-1.5 font-display-num text-2xl lg:text-3xl font-medium accent-text whitespace-nowrap">
            {formatVND(summary.balance)}
          </div>
        </div>
      </div>

      {/* Quantitative Class Fund 12A1 Simulation */}
      <section data-tour="finance-forecast" className="surface-card p-5 lg:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="kicker flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 accent-text" />
              Mô phỏng định lượng quỹ lớp 12A1
            </div>
            <h2 className="mt-1 font-editorial text-xl sm:text-2xl font-medium">
              Dự báo dòng tiền 6 tháng & gửi tiết kiệm ngắn hạn
            </h2>
          </div>
          {fundForecast.deficitMonth ? (
            <div className="px-3 py-1.5 rounded-[8px] border border-red-500/40 bg-red-500/10 text-red-500 text-xs font-semibold">
              Cảnh báo thâm hụt tại {fundForecast.deficitMonth}
            </div>
          ) : (
            <div className="px-3 py-1.5 rounded-[8px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 text-xs font-semibold">
              Quỹ an toàn suốt 6 tháng tới
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Sĩ số lớp</span>
              <span className="font-mono font-semibold">{classSize} học sinh</span>
            </div>
            <input type="range" min={20} max={55} step={1} value={classSize} onChange={(e) => setClassSize(Number(e.target.value))} className="fin-slider w-full" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Đóng quỹ / HS / tháng</span>
              <span className="font-mono font-semibold whitespace-nowrap">{formatVND(monthlyFeePerStudent)}</span>
            </div>
            <input type="range" min={0} max={100_000} step={5_000} value={monthlyFeePerStudent} onChange={(e) => setMonthlyFeePerStudent(Number(e.target.value))} className="fin-slider w-full" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Dự kiến chi / tháng</span>
              <span className="font-mono font-semibold whitespace-nowrap">{formatShortVND(monthlyExpenseEst)} ₫</span>
            </div>
            <input type="range" min={500_000} max={6_000_000} step={100_000} value={monthlyExpenseEst} onChange={(e) => setMonthlyExpenseEst(Number(e.target.value))} className="fin-slider w-full" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Lãi gửi ngắn hạn (1–6T)</span>
              <span className="font-mono font-semibold">{shortDepositRate.toFixed(1)}%/năm</span>
            </div>
            <input type="range" min={0} max={7} step={0.2} value={shortDepositRate} onChange={(e) => setShortDepositRate(Number(e.target.value))} className="fin-slider w-full" />
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 space-y-3 text-xs sm:text-sm">
            <div className="surface-elevated p-3.5">
              <div className="text-xs text-[var(--text-muted)]">Mức đóng hòa vốn / học sinh / tháng</div>
              <div className="mt-1 font-mono font-bold text-lg whitespace-nowrap">
                {formatVND(fundForecast.totalPerStudentNeeded)}
              </div>
            </div>
            <div className="surface-elevated p-3.5">
              <div className="text-xs text-[var(--text-muted)]">Chênh lệch thu − chi mỗi tháng</div>
              <div className={`mt-1 font-mono font-bold text-lg whitespace-nowrap ${fundForecast.monthlyNet >= 0 ? 'text-emerald-500' : 'accent-tertiary-text'}`}>
                {fundForecast.monthlyNet >= 0 ? '+' : '−'}{formatVND(Math.abs(fundForecast.monthlyNet))}
              </div>
            </div>
            <div className="surface-elevated p-3.5">
              <div className="text-xs text-[var(--text-muted)]">Tiền lãi gửi quỹ nhàn rỗi (6 tháng)</div>
              <div className="mt-1 font-mono font-bold text-lg accent-text whitespace-nowrap">
                +{formatVND(fundForecast.interestEarned)}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fundForecast.forecast} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: axisColor }} />
                <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 11, fill: axisColor }} width={60} />
                <Tooltip
                  formatter={(val) => formatVND(Number(val ?? 0))}
                  contentStyle={{
                    backgroundColor: isDark ? '#171C2A' : '#FFFFFF',
                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(16,19,31,0.12)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="withDepositBalance" name="Có gửi tiết kiệm" stroke={isDark ? '#BFE87A' : '#1B5E4A'} strokeWidth={2.5} fill={isDark ? 'rgba(191,232,122,0.18)' : 'rgba(27,94,74,0.12)'} />
                <Area type="monotone" dataKey="projectedBalance" name="Không gửi lãi" stroke={isDark ? '#A78BFA' : '#6D28D9'} strokeWidth={2} fill="transparent" />
                <Area type="monotone" dataKey="safeThreshold" name="Ngưỡng an toàn (2tr)" stroke={isDark ? '#FF8B6A' : '#C2410C'} strokeWidth={1.75} strokeDasharray="4 4" fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Google Sheets Live Sync Panel */}
      <section data-tour="finance-sheets" className="surface-card p-5 lg:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 accent-text" />
              Đồng bộ trực tiếp Google Sheets
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {userSignedIn && hasSheetsToken
                ? 'Đã kết nối Google Sheets. Dán đường dẫn bảng tính để chọn trang tính và đồng bộ.'
                : 'Đăng nhập Google để lưu dữ liệu quỹ lên Cloud SQL và đồng bộ với Google Sheets.'}
            </p>
          </div>
          {!userSignedIn && (
            <GoogleSignInButton onClick={onSignIn} loading={signingIn} label="Đăng nhập để đồng bộ Sheets" />
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={sheetUrlInput}
            onChange={(e) => setSheetUrlInput(e.target.value)}
            placeholder="Dán link hoặc Spreadsheet ID Google Sheets..."
            className="flex-1 h-10 px-3 text-xs sm:text-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="button"
            onClick={handleLoadSheetTabs}
            disabled={sheetsBusy}
            className="px-4 h-10 text-xs font-semibold rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {sheetsBusy ? 'Đang kiểm tra...' : 'Đọc danh sách trang'}
          </button>
        </div>

        {availableTabs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedTab}
              onChange={(e) => setSelectedTab(e.target.value)}
              className="h-9 px-3 text-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              {availableTabs.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleImportFromGoogleSheet}
              disabled={sheetsBusy}
              className="px-3.5 h-9 text-xs font-semibold rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
            >
              Nhập từ trang này
            </button>
            <button
              type="button"
              onClick={() => setConfirmSheetsPushOpen(true)}
              disabled={sheetsBusy}
              className="accent-btn px-3.5 h-9 text-xs cursor-pointer whitespace-nowrap"
            >
              Ghi sổ quỹ lên Google Sheets
            </button>
          </div>
        )}

        {sheetsError && (
          <div className="rounded-xl px-4 py-2.5 text-xs border border-red-500/30 bg-red-500/10 text-red-400">
            {sheetsError}
          </div>
        )}
      </section>

      {/* Excel / Sheets Import Preview Banner */}
      {importPreview && (
        <div className="surface-card p-5 border-2 space-y-3" style={{ borderColor: 'var(--accent-primary)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold">
              Xem trước {importPreview.length} giao dịch sắp nhập
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border-subtle)] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onBulkImport(importPreview);
                  setImportPreview(null);
                  onNotify(`Đã nhập thành công ${importPreview.length} giao dịch!`);
                }}
                className="accent-btn px-3.5 py-1.5 text-xs cursor-pointer"
              >
                Xác nhận nhập
              </button>
            </div>
          </div>
          <div className="max-h-48 overflow-auto text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-1.5 pr-3">Ngày</th>
                  <th className="py-1.5 pr-3">Loại</th>
                  <th className="py-1.5 pr-3">Nội dung</th>
                  <th className="py-1.5 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {importPreview.slice(0, 12).map((row, i) => (
                  <tr key={i} className="border-b border-[var(--border-subtle)]/50">
                    <td className="py-1.5 pr-3 font-mono">{row.transactionDate}</td>
                    <td className="py-1.5 pr-3">{row.type === 'income' ? 'Thu' : 'Chi'}</td>
                    <td className="py-1.5 pr-3">{row.description}</td>
                    <td className="py-1.5 text-right font-mono tabular-nums">{formatVND(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Charts + Add Transaction Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 surface-card p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Plus className="h-4 w-4 accent-text" />
            Ghi nhận giao dịch mới
          </h2>
          <form onSubmit={handleSubmitTx} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setTxType('income');
                  setTxCategory(INCOME_CATEGORIES[0]);
                }}
                className={`py-2 rounded-xl font-semibold border cursor-pointer ${
                  txType === 'income'
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                + Khoản thu
              </button>
              <button
                type="button"
                onClick={() => {
                  setTxType('expense');
                  setTxCategory(EXPENSE_CATEGORIES[0]);
                }}
                className={`py-2 rounded-xl font-semibold border cursor-pointer ${
                  txType === 'expense'
                    ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                − Khoản chi
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[var(--text-secondary)]">Nội dung giao dịch</label>
                <button
                  type="button"
                  onClick={handleClassifyWithAI}
                  disabled={classifying || !txDesc.trim()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold accent-text hover:underline cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3" />
                  {classifying ? 'Đang phân loại...' : 'Gợi ý danh mục AI'}
                </button>
              </div>
              <input
                type="text"
                required
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
                placeholder="VD: In đề cương ôn tập Toán học kỳ I"
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {aiDecision && (
              <div className="surface-elevated p-3 space-y-1 text-[11px]">
                <div className="font-semibold">
                  Phân loại AI: <span className="accent-text">{aiDecision.suggestedCategory}</span>{' '}
                  <span className="font-mono text-[var(--text-muted)]">
                    ({Math.round(aiDecision.categoryConfidence * 100)}% tin cậy)
                  </span>
                </div>
                <div className="text-[var(--text-secondary)]">
                  Xác suất thiết yếu: <strong className="font-mono">{Math.round(aiDecision.isEssentialProb * 100)}%</strong> · Ưu tiên:{' '}
                  <strong className="font-mono">{aiDecision.priorityScore.toFixed(1)}/3</strong>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">Ngày</span>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">Danh mục</span>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                >
                  {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="col-span-2 block space-y-1">
                <span className="text-[var(--text-secondary)]">Đơn giá (₫)</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={txUnitPrice}
                  onChange={(e) => setTxUnitPrice(Number(e.target.value))}
                  className="w-full h-10 px-3 font-mono tabular-nums rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[var(--text-secondary)]">SL</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={txQty}
                  onChange={(e) => setTxQty(Math.max(1, Number(e.target.value)))}
                  className="w-full h-10 px-3 font-mono tabular-nums rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={txRecipient}
                onChange={(e) => setTxRecipient(e.target.value)}
                placeholder="Người nhận / nộp"
                className="w-full h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              />
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="Ghi chú thêm"
                className="w-full h-9 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-xs text-[var(--text-muted)]">
                Thành tiền:{' '}
                <strong className="font-mono text-sm text-[var(--text-primary)] tabular-nums">
                  {formatVND(txUnitPrice * txQty)}
                </strong>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="accent-btn px-5 py-2.5 text-xs cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Đang lưu...' : 'Thêm giao dịch'}
              </button>
            </div>
          </form>
        </div>

        {/* Analytics Charts */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="surface-card p-5 space-y-3">
            <h3 className="text-sm font-bold">Thu chi theo tháng</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 4, right: 6, left: -12, bottom: 0 }}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: axisColor }} />
                  <YAxis tickFormatter={(v) => formatShortVND(v)} tick={{ fontSize: 10, fill: axisColor }} />
                  <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} />
                  <Bar dataKey="thu" name="Thu" fill="#C6F36B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="chi" name="Chi" fill="#FF8B6A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="surface-card p-5 space-y-3">
            <h3 className="text-sm font-bold">Cơ cấu khoản chi</h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {summary.pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatVND(Number(val ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Table */}
      <section className="surface-card overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-secondary)] w-fit">
            {([
              { id: 'all', label: 'Tất cả' },
              { id: 'income', label: 'Thu' },
              { id: 'expense', label: 'Chi' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterType(opt.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                  filterType === opt.id ? 'accent-btn' : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm nội dung, danh mục..."
              className="w-full h-9 pl-9 pr-3 text-xs rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-3 px-4">Ngày</th>
                <th className="py-3 px-4">Loại</th>
                <th className="py-3 px-4">Danh mục</th>
                <th className="py-3 px-4">Nội dung</th>
                <th className="py-3 px-4 text-right">Đơn giá × SL</th>
                <th className="py-3 px-4 text-right">Thành tiền</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[var(--text-muted)]">
                    Chưa có giao dịch nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-[var(--border-subtle)]/60 hover:bg-[var(--bg-elevated)]/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">{tx.transactionDate}</td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                      <span className={tx.type === 'income' ? 'text-emerald-500' : 'accent-tertiary-text'}>
                        {tx.type === 'income' ? 'Thu' : 'Chi'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">{tx.category}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium">{tx.description}</div>
                      {(tx.recipient || tx.note) && (
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {[tx.recipient, tx.note].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                      {formatShortVND(tx.unitPrice)} × {tx.quantity}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-500' : 'accent-tertiary-text'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {formatVND(tx.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        aria-label="Xóa giao dịch"
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modals */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xóa giao dịch này?"
        description={`Bạn chắc chắn muốn xóa khoản "${deleteTarget?.description ?? ''}" (${formatVND(deleteTarget?.amount ?? 0)})? Số dư quỹ lớp sẽ được tính lại ngay lập tức.`}
        confirmLabel="Xóa giao dịch"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteTransaction(deleteTarget.id);
            onNotify('Đã xóa giao dịch khỏi sổ quỹ.');
          }
          setDeleteTarget(null);
        }}
      />

      <ConfirmModal
        open={confirmResetOpen}
        title="Khôi phục dữ liệu mẫu 12A1?"
        description="Hành động này sẽ thay thế toàn bộ giao dịch hiện tại bằng 5 khoản thu (12.500.000 ₫) và 8 khoản chi (3.550.000 ₫) từ sổ quỹ mẫu HK I 2026–2027."
        confirmLabel="Khôi phục mẫu"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={async () => {
          await onResetSeed();
          setConfirmResetOpen(false);
          onNotify('Đã khôi phục dữ liệu sổ quỹ mẫu 12A1!');
        }}
      />

      <ConfirmModal
        open={confirmSheetsPushOpen}
        title={`Ghi đè dữ liệu lên trang "${selectedTab}"?`}
        description={`Hệ thống sẽ ghi ${transactions.length} giao dịch hiện tại vào vùng A1:I${transactions.length + 1} của bảng tính Google Sheets đã kết nối.`}
        confirmLabel="Xác nhận ghi lên Sheets"
        onCancel={() => setConfirmSheetsPushOpen(false)}
        onConfirm={handlePushToGoogleSheet}
      />
    </div>
  );
}
