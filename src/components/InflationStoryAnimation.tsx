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
    title: 'Cầm một trăm nghìn, mua sắm thoải mái',
    narration:
      'Hôm nay là năm hai nghìn không trăm hai mươi sáu. Bạn Minh cầm đúng tờ một trăm nghìn đồng đến cổng trường. Minh mua được trọn bộ ba món quen thuộc. Một ly trà sữa bốn mươi nghìn đồng. Một phần bánh tráng trộn ba mươi nghìn đồng. Và thêm một ly cà phê sữa ba mươi nghìn đồng. Lúc này, tờ tiền vẫn giữ nguyên sức mua, tròn một trăm phần trăm.',
  },
  {
    id: 1,
    label: '2. Mười năm sau',
    title: 'Tiền không rách, nhưng đồ mua được ít đi',
    narration:
      'Thời gian trôi nhanh. Mười năm sau, đã là năm hai nghìn không trăm ba mươi sáu. Tờ một trăm nghìn đồng vẫn nằm gọn trong ví, mới tinh, không hề rách. Nhưng bạn Minh bỗng giật mình. Giá trà sữa, bánh tráng, và cà phê đều đã âm thầm tăng lên qua từng năm. Cùng một tờ tiền năm xưa, giờ Minh không còn mua đủ cả ba món nữa.',
  },
  {
    id: 2,
    label: '3. Lời giải toán học',
    title: 'Công thức chiết khấu và Phi-sơ',
    narration:
      'Vì sao lại có chuyện lạ như vậy. Câu trả lời nằm ở hai công thức quen thuộc trong sách Toán lớp mười hai. Công thức thứ nhất giúp bạn tính sức mua thật sự còn lại sau mười năm. Công thức thứ hai mang tên nhà kinh tế Phi-sơ, dùng để tìm lãi suất thật sau khi đã trừ đi phần lạm phát.',
  },
  {
    id: 3,
    label: '4. Lời nhắn cuối bài',
    title: 'Lãi suất ghi trên giấy khác sức mua thật',
    narration:
      'Bài học quan trọng nhất dành cho chúng ta rất giản dị. Đừng vội mừng khi thấy con số lãi suất ghi trên bảng quảng cáo, nếu bạn chưa trừ đi mức tăng giá hằng năm. Chỉ khi lãi suất thật lớn hơn không, số tiền bạn để dành mới thật sự sinh lời, và bảo vệ được công sức của mình.',
  },
] as const;

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function InflationStoryAnimation({ onJumpToLab }: InflationStoryAnimationProps) {
  const [scene, setScene] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [volume, setVolume] = useState<number>(0.8);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [audioStatus, setAudioStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [inflationPct, setInflationPct] = useState<number>(4);
  const [savingRatePct, setSavingRatePct] = useState<number>(6);

  const stopAndResetAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore reset errors while metadata is not ready.
    }
    setPlaying(false);
    setCurrentTime(0);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore reset errors while metadata is not ready.
    }
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioStatus('loading');
  }, [scene]);

  useEffect(() => () => stopAndResetAudio(), [stopAndResetAudio]);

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
          <div className="kicker text-xs">Câu chuyện bằng giọng đọc · Bài 5</div>
          <h3 className="font-editorial text-lg sm:text-xl font-medium">
            Tờ một trăm nghìn và nỗi lo vô hình
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <audio
            ref={audioRef}
            src={`/audio/narration/voice-${scene + 1}.mp3`}
            preload="metadata"
            playsInline
            onLoadedMetadata={(event) => {
              const audio = event.currentTarget;
              setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
              setAudioStatus('ready');
              audio.volume = voiceEnabled ? volume : 0;
              audio.playbackRate = speechRate;
            }}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
            onEnded={() => {
              if (scene < SCENES.length - 1) setScene((value) => value + 1);
              else {
                setPlaying(false);
                setCurrentTime(0);
              }
            }}
            onWaiting={() => setAudioStatus('loading')}
            onCanPlay={() => setAudioStatus('ready')}
            onError={() => setAudioStatus('error')}
          />
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-mono">
            {[0.75, 0.85, 1.0].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setSpeechRate(r);
                  if (audioRef.current) audioRef.current.playbackRate = r;
                }}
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
              const nextMuted = voiceEnabled;
              setVoiceEnabled(!nextMuted);
              if (audioRef.current) audioRef.current.volume = nextMuted ? 0 : volume;
            }}
            aria-label={voiceEnabled ? 'Tắt giọng đọc tiếng Việt' : 'Bật giọng đọc tiếng Việt'}
            title={voiceEnabled ? 'Đang bật giọng đọc tiếng Việt' : 'Đã tắt giọng đọc'}
            className="btn-secondary p-2 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            {voiceEnabled ? <Volume2 className="h-3.5 w-3.5 accent-text" /> : <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" />}
          </button>
          <button
            type="button"
            onClick={async () => {
              const audio = audioRef.current;
              if (!audio) return;
              if (playing) {
                audio.pause();
                setPlaying(false);
                return;
              }
              if (!voiceEnabled) setVoiceEnabled(true);
              if (scene === SCENES.length - 1 && audio.ended) setScene(0);
              audio.volume = voiceEnabled ? volume : 0;
              audio.playbackRate = speechRate;
              try {
                await audio.play();
                setPlaying(true);
                setAudioStatus('ready');
              } catch {
                setAudioStatus('error');
              }
            }}
            className="accent-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer whitespace-nowrap min-h-[38px]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {playing ? 'Tạm dừng' : scene === SCENES.length - 1 ? 'Nghe lại' : 'Nghe kể chuyện'}
          </button>
          <button
            type="button"
            onClick={() => {
              stopAndResetAudio();
              setScene(0);
            }}
            aria-label="Quay về cảnh 1"
            className="btn-secondary p-2 cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35">
        <input
          aria-label="Tua bài nghe"
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audioRef.current) audioRef.current.currentTime = next;
            setCurrentTime(next);
          }}
          className="fin-slider flex-1 min-w-[160px]"
        />
        <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
          {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
        </span>
        <div className="flex items-center gap-2">
          <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            aria-label="Âm lượng"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(event) => {
              const next = Number(event.target.value);
              setVolume(next);
              if (audioRef.current) audioRef.current.volume = voiceEnabled ? next : 0;
            }}
            className="fin-slider w-20"
          />
        </div>
        <span className={`text-[10.5px] ${audioStatus === 'error' ? 'text-rose-500' : 'text-[var(--text-muted)]'}`}>
          {audioStatus === 'loading' ? 'Đang tải giọng đọc...' : audioStatus === 'error' ? 'Không tải được VOICE' : 'Giọng thật MP3'}
        </span>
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
                “Cầm đúng tờ một trăm nghìn đi học hôm nay, bạn Minh mua thoải mái ba món quen thuộc mà chẳng phải đắn đo.”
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
                  Đi nhanh qua thời gian:{' '}
                  <span className="font-mono font-semibold accent-text">từ năm 2026 đến năm 2036</span>
                </div>
                <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] mt-0.5">
                  Tờ tiền vẫn in số một trăm nghìn đồng, không hề rách — nhưng giá từng món đã âm thầm tăng lên từng ngày.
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
                    {item.ok ? 'Vẫn mua được' : 'Không đủ tiền mua'}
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
                Đứng sau ly cà phê không còn mua được là hai công thức chiết khấu và Phi-sơ:
              </div>
              <div className="surface-elevated p-4 overflow-x-auto">
                <div className="text-[11.5px] text-[var(--text-muted)] mb-1">Sức mua thực tế sau mười năm</div>
                <MathExpression
                  latex={`PV = \\frac{100\\,000}{(1 + ${(g).toFixed(3).replace('.', '{,}')})^{10}} \\approx ${purchasingPower.toLocaleString('de-DE')}\\text{ ₫}`}
                  display
                  className="text-sm"
                />
              </div>
              <div className="surface-elevated p-4 overflow-x-auto">
                <div className="text-[11.5px] text-[var(--text-muted)] mb-1">Lãi suất thực theo phương trình Phi-sơ</div>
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
                  <span>Mức tăng giá hằng năm (g)</span>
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
                  Kết quả theo Phi-sơ:{' '}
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
                  Tự thử mô hình lạm phát ba chiều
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
