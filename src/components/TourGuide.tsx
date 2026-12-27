import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, PartyPopper, RotateCcw, X } from 'lucide-react';

export type TourContext = 'roadmap' | 'curriculum' | 'sandbox' | 'game' | 'finance' | 'practice';

export interface TourStep {
  target: string; // matches [data-tour="..."]
  emoji: string;
  title: string;
  body: string;
  tip?: string;
}

const TOURS_BY_CONTEXT: Record<TourContext, TourStep[]> = {
  roadmap: [
    {
      target: 'roadmap-hero-actions',
      emoji: '👋',
      title: 'Khởi đầu nhanh với FinMath 12',
      body: 'Bấm mở mô phỏng 3D, vào ngay bài học hoặc bật chế độ trình chiếu toàn màn hình khi thuyết trình trước lớp.',
      tip: 'Trên điện thoại, thanh điều hướng 5 mục luôn nằm gọn ở cạnh dưới màn hình.',
    },
    {
      target: 'roadmap-pillars',
      emoji: '📚',
      title: '3 trụ cột Toán Tài Chính 12',
      body: 'Mỗi thẻ dẫn thẳng vào luồng học 4 bước của Bài 5, Bài 6 hoặc Bài 7 kèm mô hình 3D riêng biệt.',
    },
    {
      target: 'roadmap-kpi-strip',
      emoji: '📊',
      title: 'Bảng tóm tắt tiến độ & sổ quỹ',
      body: 'Theo dõi nhanh số dư quỹ lớp 12A1, tổng thu chi và điểm XP hiện tại của bạn.',
    },
    {
      target: 'mobile-bottom-nav',
      emoji: '📱',
      title: 'Chuyển tab nhanh trên di động',
      body: 'Chạm trực tiếp vào thanh đáy để nhảy qua Lộ trình, Thí nghiệm, Game 3D, Quỹ 12A1 hoặc Luyện tập.',
    },
    {
      target: 'nav-roadmap',
      emoji: '🗺️',
      title: 'Thanh điều hướng 5 mục chính',
      body: 'Trên máy tính và máy tính bảng, toàn bộ 5 khu vực học tập và trò chơi nằm gọn ở thanh bên trái.',
    },
  ],
  curriculum: [
    {
      target: 'curriculum-chapters',
      emoji: '📖',
      title: 'Chuyển nhanh Bài 5 · 6 · 7',
      body: 'Dễ dàng chuyển đổi giữa ba bài trọng tâm. Mỗi bài hoàn thành sẽ cộng ngay +40 XP.',
    },
    {
      target: 'curriculum-stepper',
      emoji: '🧭',
      title: 'Luồng học 4 tầng rõ ràng',
      body: 'Đi lần lượt từ Bối cảnh & Lý thuyết → Mô phỏng 3D riêng → Đề mẫu & Lời giải → Mini-quiz chốt bài.',
      tip: 'Ở bước 2, mỗi bài đều có một mô hình Three.js riêng biệt để xoay và kéo thanh trượt!',
    },
    {
      target: 'curriculum-content',
      emoji: '✨',
      title: 'Khu vực tương tác trực quan',
      body: 'Mở thẻ gấp khi cần xem lý thuyết sâu, kéo thanh trượt mô phỏng hoặc xem lời giải từng bước không bị cắt công thức.',
    },
  ],
  sandbox: [
    {
      target: 'sandbox-switcher',
      emoji: '🧪',
      title: 'Chuyển 2D/3D và 9 Máy tính',
      body: 'Một nơi duy nhất để chuyển đổi giữa phòng mô phỏng trực quan và 9 công cụ tính toán độ chính xác cao.',
    },
    {
      target: 'sandbox-mode-tabs',
      emoji: '🧊',
      title: 'Chọn mô hình 3D hoặc biểu đồ',
      body: 'Bạn có thể mở Mặt cong 3D, 3 mô hình riêng của Bài 5–6–7, Cỗ máy thời gian 2D, What-If hoặc Trả góp.',
    },
    {
      target: 'sandbox-stage',
      emoji: '🎮',
      title: 'Kéo chuột xoay 360° & thu gọn bảng',
      body: 'Bấm nút Ẩn/Hiện điều khiển ở cạnh dưới khung 3D để quan sát mô hình rõ hơn trên màn hình nhỏ.',
    },
  ],
  game: [
    {
      target: 'citadel-hud-strip',
      emoji: '⚡',
      title: 'Thanh chỉ số hành trình',
      body: 'Theo dõi Năng lượng, Số trạm đã vượt và tổng điểm XP thật được cộng trực tiếp vào hồ sơ học tập.',
    },
    {
      target: 'citadel-canvas',
      emoji: '🏝️',
      title: 'Đảo nổi 3D Cashflow Citadel',
      body: 'Chạm trực tiếp vào từng trạm trên đảo 3D (Ngân hàng, Lạm phát & Vay, Đầu tư & Quỹ 12A1) để xe Rover chạy tới.',
      tip: 'Kéo để xoay góc nhìn, cuộn/chụm ngón tay để phóng to hoặc thu nhỏ.',
    },
    {
      target: 'citadel-station-bar',
      emoji: '🚦',
      title: 'Nút chọn trạm nhanh',
      body: 'Nếu khó bấm trúng trên điện thoại, hãy dùng thanh nút chọn trạm này để di chuyển Rover và mở thử thách ngay.',
    },
  ],
  finance: [
    {
      target: 'finance-kpi',
      emoji: '💰',
      title: 'Tổng quan khớp Excel gốc 12A1',
      body: 'Số dư tự động tính từ 5 khoản thu (12.500.000 ₫, Thủ quỹ Nguyễn Văn A) và 8 khoản chi (3.550.000 ₫).',
    },
    {
      target: 'finance-forecast',
      emoji: '📈',
      title: 'Mô phỏng dự báo 6 tháng',
      body: 'Điều chỉnh sĩ số, mức đóng quỹ và lãi suất gửi ngắn hạn để xem điểm hòa vốn và cảnh báo thâm hụt.',
    },
    {
      target: 'finance-sheets',
      emoji: '📊',
      title: 'Nhập/Xuất Excel & Google Sheets',
      body: 'Đăng nhập Google để đồng bộ sổ quỹ trực tuyến hoặc xuất file Excel sạch cho báo cáo lớp.',
    },
  ],
  practice: [
    {
      target: 'practice-xp',
      emoji: '🏆',
      title: 'Cấp độ & Chuỗi ngày học',
      body: 'Mỗi câu trắc nghiệm, bài tính toán và thử thách trong Game 3D đều cộng chung vào thanh XP này.',
    },
    {
      target: 'practice-tabs',
      emoji: '📝',
      title: '3 chế độ rèn luyện',
      body: 'Chọn Trắc nghiệm nhanh, 7 bài Tính nhanh nâng cao hoặc viết phân tích Tình huống chấm theo thang Rubric.',
    },
  ],
};

interface TourGuideProps {
  open: boolean;
  context: TourContext;
  onClose: () => void;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

function isElementVisible(el: HTMLElement | null): el is HTMLElement {
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  const r = el.getBoundingClientRect();
  return r.width > 4 && r.height > 4;
}

export function TourGuide({ open, context, onClose }: TourGuideProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<RectBox | null>(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  // Filter strictly to steps whose target is currently mounted & visible on this viewport
  const visibleSteps = useMemo(() => {
    if (!open || typeof document === 'undefined') return [];
    const list = TOURS_BY_CONTEXT[context] ?? TOURS_BY_CONTEXT.roadmap;
    const matched = list.filter((s) => {
      const el = document.querySelector(`[data-tour="${s.target}"]`) as HTMLElement | null;
      return isElementVisible(el);
    });
    return matched.length > 0 ? matched : list.slice(0, 1);
  }, [open, context]);

  const current = visibleSteps[Math.min(stepIdx, Math.max(0, visibleSteps.length - 1))];

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open, context]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const measureRect = useCallback((el: HTMLElement | null) => {
    if (!el || !isElementVisible(el)) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const top = Math.max(4, r.top - pad);
    const left = Math.max(4, r.left - pad);
    const right = Math.min(window.innerWidth - 4, r.right + pad);
    const bottom = Math.min(window.innerHeight - 4, r.bottom + pad);
    setRect({
      top,
      left,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    });
  }, []);

  useEffect(() => {
    if (!open || !current) return;
    const el = document.querySelector(`[data-tour="${current.target}"]`) as HTMLElement | null;
    if (el && isElementVisible(el)) {
      const isFixed = window.getComputedStyle(el).position === 'fixed';
      if (!isFixed) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }

    const t1 = window.setTimeout(() => measureRect(el), 60);
    const t2 = window.setTimeout(() => measureRect(el), 320);

    const handleSync = () => measureRect(el);
    window.addEventListener('resize', handleSync);
    window.addEventListener('scroll', handleSync, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', handleSync);
      window.removeEventListener('scroll', handleSync, true);
    };
  }, [open, current, measureRect]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setStepIdx((i) => Math.min(visibleSteps.length - 1, i + 1));
      }
      if (e.key === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, visibleSteps.length]);

  if (!open || !current) return null;

  const isLast = stepIdx >= visibleSteps.length - 1;
  const tagLabel = `Bước ${String(stepIdx + 1).padStart(2, '0')} / ${String(visibleSteps.length).padStart(2, '0')}`;

  // Desktop smart positioning (mobile uses crisp fixed bottom-sheet)
  const cardWidth = Math.min(360, window.innerWidth - 32);
  let desktopStyle: React.CSSProperties = {
    top: Math.max(24, Math.round(window.innerHeight / 2 - 120)),
    left: Math.round(window.innerWidth / 2 - cardWidth / 2),
    width: cardWidth,
  };

  if (!isMobile && rect) {
    const spaceRight = window.innerWidth - (rect.left + rect.width);
    const spaceLeft = rect.left;
    const spaceBottom = window.innerHeight - (rect.top + rect.height);
    if (spaceRight >= cardWidth + 24) {
      desktopStyle = {
        left: rect.left + rect.width + 16,
        top: Math.max(16, Math.min(rect.top, window.innerHeight - 280)),
        width: cardWidth,
      };
    } else if (spaceBottom >= 240) {
      desktopStyle = {
        top: rect.top + rect.height + 14,
        left: Math.max(16, Math.min(rect.left, window.innerWidth - cardWidth - 16)),
        width: cardWidth,
      };
    } else if (spaceLeft >= cardWidth + 24) {
      desktopStyle = {
        left: rect.left - cardWidth - 16,
        top: Math.max(16, Math.min(rect.top, window.innerHeight - 280)),
        width: cardWidth,
      };
    } else {
      desktopStyle = {
        top: Math.max(16, rect.top - 235),
        left: Math.max(16, Math.min(rect.left, window.innerWidth - cardWidth - 16)),
        width: cardWidth,
      };
    }
  }

  return (
    <div className="fixed inset-0 z-[110] pointer-events-none" aria-live="polite">
      {/* 4-panel dark mask (accurate inside overflow/scroll containers on mobile) */}
      {rect ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 pointer-events-auto"
            style={{ height: rect.top, backgroundColor: 'rgba(8, 11, 20, 0.68)' }}
            onClick={onClose}
          />
          <div
            className="fixed left-0 right-0 bottom-0 pointer-events-auto"
            style={{ top: rect.top + rect.height, backgroundColor: 'rgba(8, 11, 20, 0.68)' }}
            onClick={onClose}
          />
          <div
            className="fixed left-0 pointer-events-auto"
            style={{
              top: rect.top,
              height: rect.height,
              width: rect.left,
              backgroundColor: 'rgba(8, 11, 20, 0.68)',
            }}
            onClick={onClose}
          />
          <div
            className="fixed right-0 pointer-events-auto"
            style={{
              top: rect.top,
              height: rect.height,
              left: rect.left + rect.width,
              backgroundColor: 'rgba(8, 11, 20, 0.68)',
            }}
            onClick={onClose}
          />
          {/* Crisp Highlight Ring around cutout */}
          <div
            className="fixed pointer-events-none transition-all duration-200 ease-out"
            style={{
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
              borderRadius: 12,
              border: '2px solid var(--accent-primary)',
              boxShadow: '0 0 0 3px rgba(191, 232, 122, 0.20)',
            }}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 pointer-events-auto"
          style={{ backgroundColor: 'rgba(8, 11, 20, 0.68)' }}
          onClick={onClose}
        />
      )}

      {/* Tooltip Card: Bottom-Sheet on Mobile, Floating Popover on Desktop */}
      <div
        key={`${context}-${stepIdx}`}
        className={`fixed z-[112] pointer-events-auto border shadow-2xl tour-popover-enter ${
          isMobile
            ? 'left-3 right-3 bottom-3 rounded-[16px] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]'
            : 'rounded-[12px] p-5'
        }`}
        style={{
          ...(isMobile ? {} : desktopStyle),
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-highlight)',
          color: 'var(--text-primary)',
        }}
        role="dialog"
        aria-modal="true"
        aria-label={current.title}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[10px] text-lg shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)' }}
              aria-hidden="true"
            >
              {current.emoji}
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">{tagLabel}</div>
              <h3 className="font-editorial text-[16px] sm:text-[17px] font-semibold leading-snug">
                {current.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn"
            className="p-1.5 rounded-[7px] opacity-65 hover:opacity-100 hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-[13px] sm:text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          {current.body}
        </p>

        {current.tip && (
          <div
            className="mt-2.5 rounded-[8px] px-3 py-2 text-xs leading-relaxed border border-[var(--border-subtle)]"
            style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}
          >
            {current.tip}
          </div>
        )}

        <div className="mt-3.5 flex items-center gap-1.5">
          {visibleSteps.map((s, idx) => (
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

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap cursor-pointer"
            >
              Bỏ qua
            </button>
            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx(0)}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Đầu
              </button>
            )}
          </div>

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
              onClick={() => (isLast ? onClose() : setStepIdx((i) => i + 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs accent-btn whitespace-nowrap cursor-pointer"
            >
              {isLast ? (
                <>
                  <PartyPopper className="h-3.5 w-3.5" />
                  Xong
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
    </div>
  );
}

export function TourTriggerButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-secondary group inline-flex items-center gap-1.5 h-9 px-3 text-[12.5px] whitespace-nowrap shrink-0 cursor-pointer"
      title="Mở hướng dẫn theo màn hình hiện tại"
    >
      <Compass className="h-3.5 w-3.5 accent-text transition-transform duration-300 group-hover:rotate-45" />
      <span>Hướng dẫn</span>
    </button>
  );
}
