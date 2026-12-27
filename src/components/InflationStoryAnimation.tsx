import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { MathExpression } from './MathExpression.tsx';
import { formatVND } from '../engines/financialEngine.ts';

interface InflationStoryAnimationProps {
  onJumpToLab?: () => void;
}

const SCENES = [
  {
    id: 0,
    label: '1. Năm 2026',
    title: 'Cầm 100k, sống như đại gia',
    narration:
      'Năm 2026, cầm đúng tờ một trăm nghìn đồng đi học hôm nay, bạn mua thoải mái ba món: một ly trà sữa bốn mươi nghìn, một phần bánh tráng ba mươi nghìn, và một ly cà phê ba mươi nghìn. Sức mua tròn một trăm phần trăm.',
  },
  {
    id: 1,
    label: '2. 10 năm sau',
    title: 'Tiền không rách, nhưng món đồ biến mất',
    narration:
      'Mười năm trôi qua, đến năm 2036. Tờ tiền vẫn in số một trăm nghìn đồng, không hề rách. Nhưng lạm phát đã âm thầm đẩy giá từng món tăng lên mỗi năm. Cùng tờ tiền đó, giờ bạn không thể mua đủ cả ba món nữa.',
  },
  {
    id: 2,
    label: '3. Toán học hóa',
    title: 'Công thức chiết khấu & Fisher',
    narration:
      'Đứng sau ly cà phê biến mất là hai công thức rất quan trọng của Toán lớp 12: công thức chiết khấu sức mua thực tế sau mười năm, và phương trình Fisher để tìm lãi suất thực sau khi trừ lạm phát.',
  },
  {
    id: 3,
    label: '4. Chốt vấn đề',
    title: 'Lãi suất danh nghĩa ≠ sức mua thật',
    narration:
      'Bài học cốt lõi cần nhớ: đừng bao giờ tin con số lãi suất ghi trên quảng cáo nếu chưa trừ đi tỷ lệ lạm phát. Chỉ khi lãi suất thực lớn hơn không, đồng tiền của bạn mới thực sự sinh lời.',
  },
] as const;

export function InflationStoryAnimation({ onJumpToLab }: InflationStoryAnimationProps) {
  const [scene, setScene] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [inflationPct, setInflationPct] = useState<number>(4);
  const [savingRatePct, setSavingRatePct] = useState<number>(6);
  const fallbackTimerRef = useRef<number | null>(null);

  const stopSpeech = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }, []);

  // Stop narration when component unmounts
  useEffect(() => stopSpeech, [stopSpeech]);

  useEffect(() => {
    stopSpeech();
    if (!playing) return;

    const advance = () => {
      setScene((prev) => {
        if (prev >= SCENES.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    };

    const canSpeak =
      voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window;

    if (canSpeak) {
      try {
        const utter = new SpeechSynthesisUtterance(SCENES[scene].narration);
        utter.lang = 'vi-VN';
        utter.rate = speechRate;
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const viVoice = voices.find((v) => v.lang.toLowerCase().includes('vi'));
        if (viVoice) utter.voice = viVoice;

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          fallbackTimerRef.current = window.setTimeout(advance, 900);
        };
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);

        // Safety fallback in case browser speech engine stalls silently
        fallbackTimerRef.current = window.setTimeout(finish, 18000);
        return stopSpeech;
      } catch {
        // Fall through to slower reading timer
      }
    }

    // Slower reading interval when voice is muted or unavailable
    fallbackTimerRef.current = window.setTimeout(advance, 8000);
    return stopSpeech;
  }, [playing, scene, voiceEnabled, speechRate, stopSpeech]);

  const g = inflationPct / 100;
  const years = 10;
  const factor = Math.pow(1 + g, years);
  const purchasingPower = Math.round(100_000 / factor);
  const priceTea = Math.round(40_000 * factor);
  const priceSnack = Math.round(30_000 * factor);
  const priceCoffee = Math.round(30_000 * factor);
  const canAffordCoffee = 100_000 >= priceTea + priceSnack + priceCoffee;
  const canAffordSnack = 100_000 >= priceTea + priceSnack;
  const rRealExact = ((savingRatePct / 100 - g) / (1 + g)) * 100;
  const rRealApprox = savingRatePct - inflationPct;

  const progressPct = ((scene + 1) / SCENES.length) * 100;

  return (
    <div className="surface-card overflow-hidden">
      {/* Header bar with scene step controls */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="kicker text-xs">Câu chuyện trực quan · Bài 5</div>
          <h3 className="font-editorial text-lg sm:text-xl font-medium">
            Tờ 100k và cú lừa vô hình
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-mono">
            {[0.75, 0.85, 1.0].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSpeechRate(r)}
                className={`px-2 py-1 rounded-[6px] cursor-pointer transition-colors ${
                  speechRate === r ? 'segment-active' : 'text-[var(--text-muted)]'
                }`}
                title="Tốc độ kể chuyện"
              >
                {r}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setVoiceEnabled((v) => {
                if (v) stopSpeech();
                return !v;
              });
            }}
            aria-label={voiceEnabled ? 'Tắt giọng đọc tiếng Việt' : 'Bật giọng đọc tiếng Việt'}
            title={voiceEnabled ? 'Đang bật giọng đọc tiếng Việt' : 'Đã tắt giọng đọc'}
            className="btn-secondary p-2 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            {voiceEnabled ? <Volume2 className="h-3.5 w-3.5 accent-text" /> : <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!playing && scene === SCENES.length - 1) setScene(0);
              setPlaying((p) => !p);
            }}
            className="accent-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap min-h-[38px]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {playing ? 'Tạm dừng' : scene === SCENES.length - 1 ? 'Nghe lại' : 'Kể chuyện (Audio)'}
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setPlaying(false);
              setScene(0);
            }}
            aria-label="Quay về cảnh 1"
            className="btn-secondary p-2 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live subtitle script bar */}
      <div className="px-4 sm:px-6 py-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] italic">
        <span className="not-italic font-mono text-[10.5px] accent-text mr-2">Lời dẫn:</span>
        {SCENES[scene].narration}
      </div>

      {/* Slim animated progress line */}
      <div className="h-0.5 w-full bg-[var(--border-subtle)]">
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%`, backgroundColor: 'var(--accent-primary)' }}
        />
      </div>

      {/* Interactive Story Canvas */}
      <div className="p-5 sm:p-8 min-h-[310px] flex flex-col justify-between gap-6">
        {scene === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex flex-col items-center">
              {/* Stylized 100k VND SVG Bill */}
              <svg
                viewBox="0 0 280 132"
                className="w-full max-w-[260px] drop-shadow-sm transition-transform duration-500"
                role="img"
                aria-label="Tờ tiền 100.000 đồng năm 2026"
              >
                <rect x="4" y="4" width="272" height="124" rx="12" fill="#1B5E4A" stroke="#BCEB72" strokeWidth="2" />
                <rect x="14" y="14" width="252" height="104" rx="8" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="26" y="38" fill="#E6F4EE" fontSize="11" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="600">
                  NĂM 2026
                </text>
                <text x="140" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="34" fontFamily="Fraunces, Georgia, serif" fontWeight="600">
                  100.000 ₫
                </text>
                <text x="140" y="100" textAnchor="middle" fill="#BCEB72" fontSize="11" fontFamily="Be Vietnam Pro, sans-serif">
                  Sức mua chuẩn: 100%
                </text>
              </svg>
            </div>

            <div className="md:col-span-7 space-y-4">
              <div className="text-sm sm:text-base font-medium leading-relaxed">
                “Cầm đúng tờ 100k đi học hôm nay, bạn chốt nhẹ combo 3 món mà chẳng phải đắn đo.”
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-center">
                {[
                  { emoji: '🧋', name: 'Trà sữa', price: '40.000 ₫' },
                  { emoji: '🥨', name: 'Bánh tráng', price: '30.000 ₫' },
                  { emoji: '☕', name: 'Cà phê', price: '30.000 ₫' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="surface-elevated py-3.5 px-2 transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <div className="text-2xl sm:text-3xl" aria-hidden="true">{item.emoji}</div>
                    <div className="mt-1.5 text-xs font-medium">{item.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] accent-text tabular-nums whitespace-nowrap">
                      {item.price}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {scene === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm sm:text-base font-medium">
                  Chạy nhanh thời gian: <span className="font-mono font-semibold accent-text">2026 → 2036</span>
                </div>
                <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-0.5">
                  Tờ tiền vẫn in số 100.000 ₫, không hề rách — nhưng giá từng món đã âm thầm nhảy số.
                </p>
              </div>
              <div className="font-mono text-xs px-3 py-1.5 rounded-[8px] border border-[var(--border-strong)] whitespace-nowrap">
                Sức mua còn ≈ <strong className="accent-tertiary-text tabular-nums">{formatVND(purchasingPower)}</strong>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 text-center">
              {[
                { emoji: '🧋', name: 'Trà sữa', price: priceTea, ok: 100_000 >= priceTea },
                { emoji: '🥨', name: 'Bánh tráng', price: priceSnack, ok: canAffordSnack },
                { emoji: '☕', name: 'Cà phê', price: priceCoffee, ok: canAffordCoffee },
              ].map((item) => (
                <div
                  key={item.name}
                  className={`surface-elevated p-3 sm:p-4 transition-all duration-500 ${
                    item.ok ? 'opacity-100' : 'opacity-35 grayscale scale-[0.97]'
                  }`}
                >
                  <div className="text-2xl sm:text-3xl" aria-hidden="true">{item.emoji}</div>
                  <div className="mt-1.5 text-xs font-medium">{item.name}</div>
                  <div className="mt-0.5 font-mono text-[11px] sm:text-xs font-semibold tabular-nums whitespace-nowrap accent-tertiary-text">
                    {formatVND(item.price)}
                  </div>
                  <div className="mt-1 text-[10.5px] text-[var(--text-muted)]">
                    {item.ok ? 'Vẫn mua được' : 'Đứng hình · Hết tiền'}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 max-w-md">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[var(--text-secondary)]">Kéo thử lạm phát bình quân (g)</span>
                <span className="font-mono font-semibold tabular-nums">{inflationPct.toFixed(1)}%/năm</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={inflationPct}
                onChange={(e) => setInflationPct(Number(e.target.value))}
                className="fin-slider w-full"
              />
            </div>
          </div>
        )}

        {scene === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-sm font-medium text-[var(--text-secondary)]">
                Đứng sau ly cà phê biến mất là hai phương trình chiết khấu và Fisher:
              </div>
              <div className="surface-elevated p-4 overflow-x-auto">
                <div className="text-[11.5px] text-[var(--text-muted)] mb-1">Sức mua thực tế sau 10 năm</div>
                <MathExpression
                  latex={`PV = \\frac{100\\,000}{(1 + ${(g).toFixed(3).replace('.', '{,}')})^{10}} \\approx ${purchasingPower.toLocaleString('de-DE')}\\text{ ₫}`}
                  display
                  className="text-sm"
                />
              </div>
              <div className="surface-elevated p-4 overflow-x-auto">
                <div className="text-[11.5px] text-[var(--text-muted)] mb-1">Lãi suất thực (Phương trình Fisher)</div>
                <MathExpression
                  latex={`r_{\\text{thực}} = \\frac{1 + ${(savingRatePct / 100).toFixed(2).replace('.', '{,}')}}{1 + ${g.toFixed(3).replace('.', '{,}')}} - 1 \\approx ${rRealExact.toFixed(2).replace('.', '{,}')}\\%\\text{/năm}`}
                  display
                  className="text-sm"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4 text-xs">
              <label className="block">
                <div className="flex justify-between mb-1.5">
                  <span>Lãi suất tiết kiệm (r)</span>
                  <span className="font-mono font-semibold tabular-nums">{savingRatePct.toFixed(1)}%/năm</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={14}
                  step={0.5}
                  value={savingRatePct}
                  onChange={(e) => setSavingRatePct(Number(e.target.value))}
                  className="fin-slider w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between mb-1.5">
                  <span>Lạm phát CPI (g)</span>
                  <span className="font-mono font-semibold tabular-nums">{inflationPct.toFixed(1)}%/năm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={inflationPct}
                  onChange={(e) => setInflationPct(Number(e.target.value))}
                  className="fin-slider w-full"
                />
              </label>

              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1 text-[13px]">
                <div>
                  Xấp xỉ nhanh <code className="font-mono text-xs">r − g</code>:{' '}
                  <strong className="font-mono tabular-nums">{rRealApprox.toFixed(2).replace('.', ',')}%</strong>
                </div>
                <div>
                  Chính xác Fisher:{' '}
                  <strong className={`font-mono tabular-nums ${rRealExact < 0 ? 'accent-tertiary-text' : 'accent-text'}`}>
                    {rRealExact.toFixed(2).replace('.', ',')}%/năm
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {scene === 3 && (
          <div className="text-center max-w-2xl mx-auto py-4 space-y-4">
            <div className="text-xs font-medium text-[var(--text-muted)]">
              Kết luận cốt lõi
            </div>
            <h4 className="font-editorial text-2xl sm:text-3xl font-medium leading-snug">
              Đừng bao giờ tin con số lãi suất trên màn hình nếu chưa trừ đi lạm phát.
            </h4>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {rRealExact >= 0
                ? `Với gửi tiết kiệm ${savingRatePct.toFixed(1)}%/năm và lạm phát ${inflationPct.toFixed(1)}%/năm, sức mua thực tế của bạn tăng dương ${rRealExact.toFixed(2).replace('.', ',')}% mỗi năm.`
                : `Với lãi suất ${savingRatePct.toFixed(1)}%/năm thấp hơn lạm phát ${inflationPct.toFixed(1)}%/năm, bạn đang âm thầm mất ${Math.abs(rRealExact).toFixed(2).replace('.', ',')}% sức mua mỗi năm.`}
            </p>
            {onJumpToLab && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onJumpToLab}
                  className="accent-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm cursor-pointer whitespace-nowrap"
                >
                  Tự kéo mô hình lạm phát 3D
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Scene Switcher Buttons */}
        <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setPlaying(false);
                setScene(s.id);
              }}
              className={`px-2.5 py-2 text-left rounded-[8px] transition-all cursor-pointer min-h-[44px] ${
                scene === s.id
                  ? 'nav-item-active'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
            >
              <div className="text-[11px] font-medium truncate">{s.label}</div>
              <div className="text-[11px] opacity-80 truncate">{s.title}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
