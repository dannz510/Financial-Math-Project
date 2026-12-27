import { useEffect, useRef } from 'react';
import { Award, CheckCircle2, RotateCcw, Sparkles, X } from 'lucide-react';

interface FireworksCelebrationProps {
  open: boolean;
  xp: number;
  studySeconds: number;
  onClose: () => void;
  onReview: () => void;
}

function formatStudyTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m >= 60) {
    return `${Math.floor(m / 60)}g ${m % 60}p`;
  }
  return `${m}p ${s}s`;
}

export function FireworksCelebration({
  open,
  xp,
  studySeconds,
  onClose,
  onReview,
}: FireworksCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    type Dot = { x: number; y: number; vx: number; vy: number; age: number; ttl: number; c: string; r: number };
    const colors = ['#BFE87A', '#22D3EE', '#FBBF24', '#F472B6', '#A78BFA', '#34D399'];
    let dots: Dot[] = [];

    const burst = () => {
      const cx = canvas.width * (0.2 + Math.random() * 0.6);
      const cy = canvas.height * (0.15 + Math.random() * 0.4);
      const col = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 40; i++) {
        const ang = (Math.PI * 2 * i) / 40 + (Math.random() - 0.5) * 0.2;
        const spd = 2.0 + Math.random() * 4.5;
        dots.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          age: 0,
          ttl: 50 + Math.random() * 30,
          c: Math.random() > 0.25 ? col : '#FFFFFF',
          r: 2 + Math.random() * 2.2,
        });
      }
    };

    burst();
    burst();
    const timer = window.setInterval(burst, 700);
    let raf = 0;

    const tick = () => {
      ctx.fillStyle = 'rgba(8, 12, 18, 0.22)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      dots = dots.filter((d) => d.age < d.ttl);
      for (const d of dots) {
        d.age += 1;
        d.vy += 0.06;
        d.vx *= 0.985;
        d.x += d.vx;
        d.y += d.vy;
        const a = Math.max(0, 1 - d.age / d.ttl);
        ctx.globalAlpha = a;
        ctx.fillStyle = d.c;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.clearInterval(timer);
      cancelAnimationFrame(raf);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none" />
      <div className="relative z-10 max-w-md w-full rounded-[20px] border-2 border-[#BFE87A]/70 bg-[#0d1519]/95 p-6 sm:p-8 text-center text-[#F2F1EC] shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full hover:bg-white/10 text-slate-300 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto w-16 h-16 rounded-full bg-[#BFE87A]/15 border-2 border-[#BFE87A]/70 flex items-center justify-center">
          <Sparkles className="h-8 w-8 text-[#BFE87A]" />
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#BFE87A]">
            Hoàn thành 100% · THPT Châu Thành
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight">
            Bạn đã chinh phục trọn bộ chuyên đề!
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Cả 3 bài học cốt lõi (Bài 5, Bài 6, Bài 7) đều đã hoàn tất.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div className="rounded-[12px] border border-white/10 bg-white/5 p-3">
            <Award className="h-4 w-4 text-[#BFE87A] mx-auto mb-1" />
            <div className="text-lg font-bold text-[#BFE87A]">{xp} XP</div>
            <div className="text-[10.5px] text-slate-400">Tổng điểm XP</div>
          </div>
          <div className="rounded-[12px] border border-white/10 bg-white/5 p-3">
            <CheckCircle2 className="h-4 w-4 text-cyan-400 mx-auto mb-1" />
            <div className="text-sm font-bold text-cyan-300 mt-1">{formatStudyTime(studySeconds)}</div>
            <div className="text-[10.5px] text-slate-400">Thời gian học</div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReview();
            }}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[10px] bg-[#BFE87A] text-[#0E1113] font-semibold text-xs sm:text-sm cursor-pointer hover:brightness-105"
          >
            <RotateCcw className="h-4 w-4" />
            Xem lại chuyên đề
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-[10px] border border-white/20 text-white text-xs sm:text-sm font-medium hover:bg-white/10 cursor-pointer"
          >
            Đóng
          </button>
        </div>

        <div className="text-[10.5px] text-slate-400">
          Tác giả: Bùi Anh Đức · Lớp 12A1 — Nhóm 03
        </div>
      </div>
    </div>
  );
}
