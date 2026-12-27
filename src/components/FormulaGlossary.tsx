import { useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronUp, Info } from 'lucide-react';

export interface GlossaryItem {
  symbol: string;
  name: string;
  meaning: string;
  unit?: string;
}

export const COMMON_FORMULA_GLOSSARY: Record<string, GlossaryItem[]> = {
  bai5: [
    { symbol: 'P', name: 'Vốn gốc ban đầu', meaning: 'Số tiền gửi hoặc đầu tư lúc ban đầu (kỳ t = 0).', unit: '₫' },
    { symbol: 'A / T', name: 'Tổng giá trị tương lai', meaning: 'Tổng cả gốc lẫn lãi nhận được sau thời gian gửi.', unit: '₫' },
    { symbol: 'r', name: 'Lãi suất danh nghĩa năm', meaning: 'Tỷ lệ phần trăm lãi công bố mỗi năm (vd 6% = 0,06).', unit: '%/năm' },
    { symbol: 'n', name: 'Số kỳ ghép lãi/năm', meaning: '1 (năm), 2 (6 tháng), 4 (quý), 12 (tháng), 365 (ngày).', unit: 'kỳ/năm' },
    { symbol: 't', name: 'Thời gian gửi', meaning: 'Tổng số năm tiền được sinh lãi.', unit: 'năm' },
    { symbol: 'g', name: 'Tỷ lệ lạm phát (CPI)', meaning: 'Tốc độ tăng giá hàng hóa trung bình mỗi năm.', unit: '%/năm' },
    { symbol: 'e', name: 'Hằng số Euler (≈ 2,71828)', meaning: 'Giới hạn của (1 + 1/n)^n khi ghép lãi liên tục n → ∞.' },
    { symbol: 'i₁, i₂', name: 'Lãi suất từng giai đoạn', meaning: 'Lãi suất mỗi tháng ở từng chặng (vd i₁ = 4%/12, i₂ = 5%/12).', unit: '%/tháng' },
  ],
  bai6: [
    { symbol: 'M', name: 'Khoản trả góp hàng tháng', meaning: 'Số tiền cố định phải đóng mỗi tháng (gồm cả trả gốc lẫn lãi).', unit: '₫/tháng' },
    { symbol: 'V', name: 'Số tiền vay gốc', meaning: 'Tổng dư nợ ban đầu khi bắt đầu vay mua xe/nhà.', unit: '₫' },
    { symbol: 'i', name: 'Lãi suất theo tháng', meaning: 'Bằng lãi suất năm chia 12 (i = r / 12).', unit: '%/tháng' },
    { symbol: 'n', name: 'Tổng số tháng trả góp', meaning: 'Tổng kỳ thanh toán khoản vay (vd 5 năm = 60 tháng).', unit: 'tháng' },
  ],
  bai7: [
    { symbol: 'PV / P', name: 'Giá trị hiện tại', meaning: 'Số vốn cần chuẩn bị ngay hôm nay để tương lai đạt mục tiêu A.', unit: '₫' },
    { symbol: 'A / FV', name: 'Mục tiêu tương lai', meaning: 'Số tiền mong muốn tích lũy được sau t năm.', unit: '₫' },
    { symbol: 'r', name: 'Tỷ suất chiết khấu / sinh lời', meaning: 'Lãi suất kỳ vọng mỗi năm dùng để quy đổi về hiện tại.', unit: '%/năm' },
    { symbol: 'n', name: 'Số kỳ ghép lãi/năm', meaning: 'Thường là 1 (theo năm) hoặc 12 (theo tháng).', unit: 'kỳ/năm' },
    { symbol: 't', name: 'Thời gian chờ', meaning: 'Số năm từ hiện tại tới thời điểm cần tiền.', unit: 'năm' },
  ],
};

interface FormulaSymbolProps {
  symbol: string;
  meaning: string;
  unit?: string;
}

export function FormulaSymbol({ symbol, meaning, unit }: FormulaSymbolProps) {
  return (
    <span className="group relative inline-flex items-center px-1.5 py-0.5 rounded-[5px] bg-[var(--accent-soft)] accent-text font-mono text-[12px] font-semibold cursor-help border border-[var(--accent-primary)]/25">
      {symbol}
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-56 rounded-[9px] px-3 py-2 text-left text-[11px] font-sans font-normal leading-snug shadow-xl border border-[var(--border-strong)]"
        style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }}
      >
        <strong className="font-mono accent-text">{symbol}</strong>: {meaning}
        {unit && <span className="block mt-0.5 text-[10px] text-[var(--text-muted)]">Đơn vị: {unit}</span>}
      </span>
    </span>
  );
}

interface FormulaGlossaryPanelProps {
  title?: string;
  items: GlossaryItem[];
  defaultOpen?: boolean;
}

export function FormulaGlossaryPanel({
  title = 'Chú thích ký hiệu trong công thức',
  items,
  defaultOpen = false,
}: FormulaGlossaryPanelProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
      >
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <BookOpenCheck className="h-3.5 w-3.5 accent-text shrink-0" />
          {title}
          <span className="text-[10.5px] font-normal text-[var(--text-muted)]">({items.length} ký hiệu)</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] whitespace-nowrap">
          {open ? 'Thu gọn' : 'Mở xem'}
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <Info className="h-3 w-3 shrink-0" />
            Di chuột vào từng ký hiệu bên dưới hoặc trong bài để xem giải thích nhanh:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {items.map((item) => (
              <div
                key={item.symbol}
                className="flex items-start gap-2.5 p-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs"
              >
                <FormulaSymbol symbol={item.symbol} meaning={item.meaning} unit={item.unit} />
                <div className="min-w-0 flex-1 leading-snug">
                  <div className="font-semibold text-[var(--text-primary)]">{item.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{item.meaning}</div>
                  {item.unit && (
                    <div className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">Đơn vị: {item.unit}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
