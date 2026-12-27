import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, PartyPopper, RotateCcw, X } from 'lucide-react';

export interface TourStep {
  target: string; // matches [data-tour="..."]
  emoji: string;
  tag: string;
  title: string;
  body: string;
  tip?: string;
}

export const FINMATH_TOUR_STEPS: TourStep[] = [
  {
    target: 'nav-roadmap',
    emoji: '🗺️',
    tag: 'Bước 01 / 05',
    title: 'Lộ trình chuyên đề (Bài 5 · 6 · 7)',
    body: 'Khởi đầu từ trang tổng quan và đi thẳng vào từng bài học theo luồng 4 bước: Bối cảnh & Lý thuyết → Kể chuyện & Mô phỏng → Đề mẫu & Lời giải → Mini-quiz.',
    tip: 'Bài 5 có sẵn hoạt ảnh tương tác “Tờ 100k và cú lừa vô hình” ngay trên web!',
  },
  {
    target: 'nav-sandbox',
    emoji: '🧪',
    tag: 'Bước 02 / 05',
    title: 'Phòng thí nghiệm tự do (2D/3D + 9 Máy tính)',
    body: 'Chuyển nhanh giữa Mặt cong 3D tương tác, Cỗ máy thời gian 2D, What-If 3 kịch bản và 9 máy tính chuẩn Decimal.js kèm nút nạp đề mẫu SGK.',
    tip: 'Mở mục nâng cao dưới máy tính để thử giới hạn liên tục e và bài toán ngược t!',
  },
  {
    target: 'nav-finance',
    emoji: '💰',
    tag: 'Bước 03 / 05',
    title: 'Sổ quỹ lớp 12A1 & Mô phỏng định lượng',
    body: 'Quản lý thu chi minh bạch, đồng bộ Google Sheets và chạy mô phỏng dự báo 6 tháng tới kèm lãi gửi tiết kiệm ngắn hạn & cảnh báo thâm hụt.',
    tip: 'Kéo thanh sĩ số và mức đóng quỹ để tìm ngay mức đóng hòa vốn!',
  },
  {
    target: 'nav-practice',
    emoji: '🏆',
    tag: 'Bước 04 / 05',
    title: 'Luyện tập tổng hợp & Chấm Rubric',
    body: 'Trắc nghiệm nhanh, 7 bài tính toán lớp 12 (gồm logarit, vay ô tô 500tr, anh Hùng 2 giai đoạn) và phân tích tình huống thực tế để tích lũy XP.',
  },
  {
    target: 'controls-dock',
    emoji: '🎨',
    tag: 'Bước 05 / 05',
    title: 'Đổi Sáng/Tối, Kiểu chữ & Thuyết trình',
    body: 'Chuyển đổi giữa 3 phong cách Tạp chí / Swiss / Tối giản, bật nền Sáng/Tối và mở chế độ Trình chiếu lớp học toàn màn hình bất cứ lúc nào.',
    tip: 'Trên điện thoại, thanh điều hướng 4 mục nằm gọn ở cạnh dưới màn hình!',
  },
];

interface TourGuideProps {
  open: boolean;
  onClose: () => void;
  onStepChange?: (stepIndex: number) => void;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TourGuide({ open, onClose, onStepChange }: TourGuideProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<RectBox | null>(null);

  const current = FINMATH_TOUR_STEPS[stepIdx];

  const measureTarget = useCallback(() => {
    if (!open || !current) return;
    const el = document.querySelector(`[data-tour="${current.target}"]`) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    const pad = 6;
    setRect({
      top: Math.max(8, r.top - pad),
      left: Math.max(8, r.left - pad),
      width: Math.min(window.innerWidth - 16, r.width + pad * 2),
      height: Math.min(window.innerHeight - 16, r.height + pad * 2),
    });
  }, [open, current]);

  useLayoutEffect(() => {
    if (!open) return;
    setStepIdx(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    onStepChange?.(stepIdx);
    const id = window.setTimeout(measureTarget, 80);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, stepIdx, measureTarget, onStepChange]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setStepIdx((i) => (i < FINMATH_TOUR_STEPS.length - 1 ? i + 1 : i));
      }
      if (e.key === 'ArrowLeft') {
        setStepIdx((i) => (i > 0 ? i - 1 : 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !current) return null;

  const isLast = stepIdx === FINMATH_TOUR_STEPS.length - 1;

  // Smart positioning for the playful tooltip card so it never clips off-screen
  const cardWidth = Math.min(360, window.innerWidth - 32);
  let cardTop = Math.round(window.innerHeight / 2 - 120);
  let cardLeft = Math.round(window.innerWidth / 2 - cardWidth / 2);

  if (rect) {
    const spaceRight = window.innerWidth - (rect.left + rect.width);
    const spaceBottom = window.innerHeight - (rect.top + rect.height);
    if (spaceRight >= cardWidth + 28 && window.innerWidth >= 768) {
      cardLeft = rect.left + rect.width + 18;
      cardTop = Math.max(16, Math.min(rect.top, window.innerHeight - 280));
    } else if (spaceBottom >= 240) {
      cardTop = rect.top + rect.height + 16;
      cardLeft = Math.max(16, Math.min(rect.left, window.innerWidth - cardWidth - 16));
    } else {
      cardTop = Math.max(16, rect.top - 230);
      cardLeft = Math.max(16, Math.min(rect.left, window.innerWidth - cardWidth - 16));
    }
  }

  return (
    <div className="fixed inset-0 z-[110]" aria-live="polite">
      {/* Click outside overlay */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: rect ? 'transparent' : 'rgba(8, 11, 20, 0.72)' }}
        onClick={onClose}
      />

      {/* Crisp spotlight ring created via huge box-shadow around target */}
      {rect && (
        <div
          className="fixed pointer-events-none transition-all duration-300 ease-out"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: 16,
            boxShadow:
              '0 0 0 9999px rgba(8, 11, 20, 0.70), 0 0 0 3px var(--accent-primary), 0 12px 32px rgba(198, 243, 107, 0.28)',
          }}
        />
      )}

      {/* Playful Floating Guide Card */}
      <div
        key={stepIdx}
        className="fixed z-[112] tour-popover-enter rounded-[12px] p-5 border shadow-2xl"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-highlight)',
          color: 'var(--text-primary)',
        }}
        role="dialog"
        aria-modal="true"
        aria-label={current.title}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-[10px] text-lg shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)' }}
              aria-hidden="true"
            >
              {current.emoji}
            </span>
            <div>
              <div className="text-[11.5px] font-medium text-[var(--text-muted)]">
                {current.tag}
              </div>
              <h3 className="font-editorial text-[17px] font-semibold leading-snug">{current.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn"
            className="p-1.5 rounded-[7px] opacity-60 hover:opacity-100 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          {current.body}
        </p>

        {current.tip && (
          <div
            className="mt-3 rounded-[8px] px-3 py-2 text-xs leading-relaxed border border-[var(--border-subtle)]"
            style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
          >
            {current.tip}
          </div>
        )}

        {/* Step dots progress */}
        <div className="mt-4 flex items-center gap-1.5">
          {FINMATH_TOUR_STEPS.map((s, idx) => (
            <button
              key={s.target}
              type="button"
              onClick={() => setStepIdx(idx)}
              aria-label={`Chuyển đến bước ${idx + 1}`}
              className="h-1.5 rounded-full transition-all duration-200 cursor-pointer"
              style={{
                width: idx === stepIdx ? 20 : 7,
                backgroundColor:
                  idx === stepIdx ? 'var(--accent-primary)' : 'var(--border-strong)',
              }}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
          >
            Bỏ qua
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Trước
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStepIdx((i) => i + 1);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs accent-btn whitespace-nowrap cursor-pointer"
            >
              {isLast ? (
                <>
                  <PartyPopper className="h-3.5 w-3.5" />
                  Khám phá ngay
                </>
              ) : (
                <>
                  Tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tiny quick restart hint in bottom-left when spotlight active */}
      <button
        type="button"
        onClick={() => setStepIdx(0)}
        className="fixed bottom-4 left-4 z-[112] hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-medium border border-white/15 bg-black/65 text-white hover:bg-black/80 transition-colors cursor-pointer"
      >
        <RotateCcw className="h-3 w-3" />
        Xem lại từ đầu
      </button>
    </div>
  );
}

export function TourTriggerButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-secondary group inline-flex items-center gap-1.5 h-9 px-3 text-[12.5px] whitespace-nowrap shrink-0 cursor-pointer"
      title="Mở hướng dẫn sử dụng tương tác"
    >
      <Compass className="h-3.5 w-3.5 accent-text transition-transform duration-300 group-hover:rotate-45" />
      <span>Hướng dẫn</span>
    </button>
  );
}
