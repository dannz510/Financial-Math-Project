import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  FlaskConical,
  Gamepad2,
  LogOut,
  Menu,
  Moon,
  Presentation,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import {
  authFetch,
  getSheetsAccessToken,
  initAuthListener,
  logOut,
  signInWithGoogle,
} from './lib/firebase.ts';
import {
  SEED_CLASS_FUND_TRANSACTIONS,
  type FundTransactionInput,
} from './data/seedFund.ts';
import type { FormulaCode } from './engines/financialEngine.ts';
import { HomeView, type AppView } from './components/views/HomeView.tsx';
import { CurriculumView, type ChapterId } from './components/views/CurriculumView.tsx';
import { SandboxView, type SandboxMode } from './components/views/SandboxView.tsx';
import type { HistoryItem } from './components/views/ToolkitView.tsx';
import {
  FinanceManagerView,
  type FundTransaction,
} from './components/views/FinanceManagerView.tsx';
import { PracticeView } from './components/views/PracticeView.tsx';
import { CashflowCitadelView } from './components/views/CashflowCitadelView.tsx';
import { PresentationView } from './components/views/PresentationView.tsx';
import { TourGuide, TourTriggerButton, type TourContext } from './components/TourGuide.tsx';
import { GoogleSignInButton } from './components/GoogleSignInButton.tsx';

type StylePreset = 'electric' | 'swiss' | 'neoglass';

const STORAGE_KEYS = {
  theme: 'finmath12_theme',
  preset: 'finmath12_preset',
  txs: 'finmath12_local_txs',
  xp: 'finmath12_local_xp',
  lessons: 'finmath12_local_lessons',
  history: 'finmath12_local_history',
};

type PrimaryTab = 'roadmap' | 'sandbox' | 'game' | 'finance' | 'practice';

const NAV_ITEMS: Array<{
  id: PrimaryTab;
  label: string;
  shortLabel: string;
  targetView: AppView;
  tourId: string;
  icon: typeof BookOpen;
}> = [
  { id: 'roadmap', label: 'Lộ trình chuyên đề', shortLabel: 'Lộ trình', targetView: 'home', tourId: 'nav-roadmap', icon: BookOpen },
  { id: 'sandbox', label: 'Phòng thí nghiệm', shortLabel: 'Thí nghiệm', targetView: 'lab', tourId: 'nav-sandbox', icon: FlaskConical },
  { id: 'game', label: 'Game 3D', shortLabel: 'Game 3D', targetView: 'game', tourId: 'nav-game', icon: Gamepad2 },
  { id: 'finance', label: 'Sổ quỹ lớp 12A1', shortLabel: 'Quỹ 12A1', targetView: 'finance', tourId: 'nav-finance', icon: Wallet },
  { id: 'practice', label: 'Luyện tập tổng hợp', shortLabel: 'Luyện tập', targetView: 'practice', tourId: 'nav-practice', icon: Award },
];

const VIEW_LABELS: Record<AppView, string> = {
  home: 'Lộ trình chuyên đề',
  learn: 'Bài học theo luồng 4 bước',
  lab: 'Phòng thí nghiệm tự do · 2D/3D',
  tools: 'Phòng thí nghiệm tự do · 9 Máy tính',
  game: 'Game 3D · Cashflow Citadel',
  finance: 'Sổ quỹ lớp 12A1',
  practice: 'Luyện tập tổng hợp',
  present: 'Chế độ Thuyết trình',
};

function getActivePrimaryTab(view: AppView): PrimaryTab {
  if (view === 'home' || view === 'learn') return 'roadmap';
  if (view === 'lab' || view === 'tools') return 'sandbox';
  if (view === 'game') return 'game';
  if (view === 'finance') return 'finance';
  return 'practice';
}

function getTourContext(view: AppView): TourContext {
  if (view === 'home') return 'roadmap';
  if (view === 'learn') return 'curriculum';
  if (view === 'lab' || view === 'tools') return 'sandbox';
  if (view === 'game') return 'game';
  if (view === 'finance') return 'finance';
  return 'practice';
}

function safeGetStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or iframe restrictions
  }
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = safeGetStorage(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [activeChapter, setActiveChapter] = useState<ChapterId>('bai5');
  const [sandboxMode, setSandboxMode] = useState<SandboxMode>('lab');
  const [toolTargetCode, setToolTargetCode] = useState<FormulaCode>('FIN-03');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dual Theme (Dark default) + Live Style Preset
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = safeGetStorage(STORAGE_KEYS.theme);
    return saved ? saved === 'dark' : true;
  });
  const [preset, setPreset] = useState<StylePreset>(() => {
    const saved = safeGetStorage(STORAGE_KEYS.preset) as StylePreset | null;
    return saved && ['electric', 'swiss', 'neoglass'].includes(saved) ? saved : 'electric';
  });

  // Playful Tour Guide
  const [tourOpen, setTourOpen] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Sync theme & preset classes to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    safeSetStorage(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    document.documentElement.setAttribute('data-preset', preset);
    safeSetStorage(STORAGE_KEYS.preset, preset);
  }, [preset]);

  // Auth & Cloud SQL State
  const [user, setUser] = useState<User | null>(null);
  const [hasSheetsToken, setHasSheetsToken] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  // App Data (synced to Cloud SQL when signed in, localStorage for guest browsing)
  const [transactions, setTransactions] = useState<FundTransaction[]>(() =>
    loadLocal<FundTransaction[]>(
      STORAGE_KEYS.txs,
      SEED_CLASS_FUND_TRANSACTIONS.map((tx, idx) => ({ ...tx, id: `seed-${idx + 1}` })),
    ),
  );
  const [xp, setXp] = useState<number>(() => loadLocal<number>(STORAGE_KEYS.xp, 0));
  const [streakDays, setStreakDays] = useState<number>(1);
  const [completedLessons, setCompletedLessons] = useState<string[]>(() =>
    loadLocal<string[]>(STORAGE_KEYS.lessons, []),
  );
  const [history, setHistory] = useState<HistoryItem[]>(() =>
    loadLocal<HistoryItem[]>(STORAGE_KEYS.history, []),
  );
  const [spreadsheetId, setSpreadsheetId] = useState('');
  const [sheetName, setSheetName] = useState('');

  // Persist guest fallback state cleanly
  useEffect(() => {
    if (user) return;
    safeSetStorage(STORAGE_KEYS.txs, JSON.stringify(transactions));
    safeSetStorage(STORAGE_KEYS.xp, JSON.stringify(xp));
    safeSetStorage(STORAGE_KEYS.lessons, JSON.stringify(completedLessons));
    safeSetStorage(STORAGE_KEYS.history, JSON.stringify(history));
  }, [user, transactions, xp, completedLessons, history]);

  const hydrateFromCloudSql = useCallback(async () => {
    try {
      const res = await authFetch('/api/db/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) {
        setXp(data.user.xp ?? 0);
        setStreakDays(data.user.streakDays ?? 1);
      }
      if (Array.isArray(data.transactions)) {
        setTransactions(data.transactions);
      }
      if (Array.isArray(data.completedLessons)) {
        setCompletedLessons(data.completedLessons);
      }
      if (Array.isArray(data.history)) {
        setHistory(data.history);
      }
      if (data.settings) {
        setSpreadsheetId(data.settings.spreadsheetId ?? '');
        setSheetName(data.settings.sheetName ?? '');
      }
    } catch (err) {
      console.error('Bootstrap sync failed:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = initAuthListener((u, token) => {
      setUser(u);
      setHasSheetsToken(Boolean(token || getSheetsAccessToken()));
      if (u) {
        hydrateFromCloudSql();
      }
    });
    return unsub;
  }, [hydrateFromCloudSql]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      const result = await signInWithGoogle();
      setUser(result.user);
      setHasSheetsToken(Boolean(result.sheetsToken));
      await hydrateFromCloudSql();
      notify(`Xin chào ${result.user.displayName || result.user.email}! Đã bật đồng bộ Cloud SQL & Sheets.`);
    } catch (err) {
      console.error('Google sign in cancelled/failed:', err);
      notify('Đăng nhập bị hủy hoặc trình duyệt chặn popup.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logOut();
    setUser(null);
    setHasSheetsToken(false);
    notify('Đã đăng xuất. Chế độ xem cục bộ đang hoạt động.');
  };

  // Single-source fund totals
  const fundSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      const amt = Number(tx.amount) || Number(tx.unitPrice) * Number(tx.quantity) || 0;
      if (tx.type === 'income') income += amt;
      else expense += amt;
    }
    return { income, expense, balance: income - expense };
  }, [transactions]);

  // Handlers
  const handleNavigate = (nextView: AppView, payload?: string) => {
    if (nextView === 'learn') {
      if (payload === 'bai5' || payload === 'bai6' || payload === 'bai7') {
        setActiveChapter(payload);
      } else if (payload?.includes('loan') || payload?.includes('credit')) {
        setActiveChapter('bai6');
      } else if (payload?.includes('present') || payload?.includes('budget')) {
        setActiveChapter('bai7');
      } else {
        setActiveChapter('bai5');
      }
    }
    if (nextView === 'lab') setSandboxMode('lab');
    if (nextView === 'tools') {
      setSandboxMode('tools');
      if (payload) setToolTargetCode(payload as FormulaCode);
    }
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLesson = async (slug: string, completed: boolean) => {
    setCompletedLessons((prev) =>
      completed ? Array.from(new Set([...prev, slug])) : prev.filter((s) => s !== slug),
    );
    const delta = completed ? 40 : -40;
    setXp((x) => Math.max(0, x + delta));
    notify(completed ? 'Hoàn thành bài học! +40 XP' : 'Đã bỏ đánh dấu bài học.');

    if (user) {
      try {
        const res = await authFetch('/api/db/progress', {
          method: 'POST',
          body: JSON.stringify({ lessonSlug: slug, completed }),
        });
        if (res.ok) {
          const out = await res.json();
          if (typeof out.xp === 'number') setXp(out.xp);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSaveHistory = async (item: {
    formulaCode: string;
    title: string;
    inputsJson: string;
    resultSummary: string;
  }) => {
    const temp: HistoryItem = {
      id: `local-${Date.now()}`,
      formulaCode: item.formulaCode,
      title: item.title,
      resultSummary: item.resultSummary,
    };
    setHistory((prev) => [temp, ...prev].slice(0, 40));
    notify('Đã lưu phép tính vào lịch sử!');

    if (user) {
      try {
        const res = await authFetch('/api/db/history', {
          method: 'POST',
          body: JSON.stringify(item),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.item) {
            setHistory((prev) => [data.item, ...prev.filter((h) => h.id !== temp.id)]);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleRecordAttempt = async (attempt: {
    questionId: string;
    questionType: 'quiz' | 'calculation' | 'case-study';
    isCorrect: boolean;
    score: number;
    xpEarned: number;
  }) => {
    setXp((prev) => prev + attempt.xpEarned);
    if (user) {
      try {
        const res = await authFetch('/api/db/practice', {
          method: 'POST',
          body: JSON.stringify(attempt),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.xp === 'number') setXp(data.xp);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAddTx = async (tx: FundTransactionInput) => {
    if (user) {
      const res = await authFetch('/api/db/transactions', {
        method: 'POST',
        body: JSON.stringify(tx),
      });
      if (!res.ok) {
        const err = await res.json();
        notify(err.error || 'Không lưu được giao dịch.');
        return;
      }
      const data = await res.json();
      setTransactions((prev) => [data.transaction, ...prev]);
    } else {
      setTransactions((prev) => [{ ...tx, id: `local-${Date.now()}` }, ...prev]);
    }
  };

  const handleDeleteTx = async (id: number | string) => {
    if (user && typeof id === 'number') {
      const res = await authFetch(`/api/db/transactions/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        notify('Không thể xóa giao dịch.');
        return;
      }
    }
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  const handleBulkImport = async (items: FundTransactionInput[]) => {
    if (user) {
      const res = await authFetch('/api/db/transactions/import', {
        method: 'POST',
        body: JSON.stringify({ items }),
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions((prev) => [...data.transactions, ...prev]);
        return;
      }
    }
    setTransactions((prev) => [
      ...items.map((it, idx) => ({ ...it, id: `imp-${Date.now()}-${idx}` })),
      ...prev,
    ]);
  };

  const handleResetSeed = async () => {
    if (user) {
      const res = await authFetch('/api/db/transactions/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions);
        return;
      }
    }
    setTransactions(
      SEED_CLASS_FUND_TRANSACTIONS.map((tx, idx) => ({ ...tx, id: `seed-${idx + 1}` })),
    );
  };

  const handleSaveSettings = async (patch: { spreadsheetId?: string; sheetName?: string }) => {
    if (patch.spreadsheetId !== undefined) setSpreadsheetId(patch.spreadsheetId);
    if (patch.sheetName !== undefined) setSheetName(patch.sheetName);
    if (user) {
      await authFetch('/api/db/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      }).catch(() => {});
    }
  };

  if (view === 'present') {
    return (
      <PresentationView
        onExit={() => setView('home')}
        isDark={isDark}
        onToggleTheme={() => setIsDark((v) => !v)}
        fundIncome={fundSummary.income}
        fundExpense={fundSummary.expense}
        fundBalance={fundSummary.balance}
      />
    );
  }

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[244px] shrink-0 border-r surface-sidebar flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-4 py-6 flex flex-col gap-7 overflow-y-auto">
          {/* Brand Wordmark */}
          <div className="flex items-center justify-between px-2">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="text-left cursor-pointer group"
            >
              <div className="font-editorial text-[22px] font-semibold leading-none tracking-tight">
                FinMath <span className="italic accent-text">12</span>
              </div>
              <div className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                Lớp 12A1 · Nhóm 03
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              aria-label="Đóng menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Primary 5-Tab Navigation */}
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = getActivePrimaryTab(view) === item.id;
              return (
                <button
                  key={item.id}
                  data-tour={item.tourId}
                  type="button"
                  onClick={() => handleNavigate(item.targetView)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-[13.5px] rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'nav-item-active'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)]/60 font-normal'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'opacity-100' : 'opacity-70'}`} strokeWidth={active ? 2 : 1.75} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Subtle divider + Presentation Launch */}
          <div className="pt-4 border-t border-[var(--border-subtle)] px-1">
            <button
              type="button"
              onClick={() => handleNavigate('present')}
              className="btn-secondary w-full flex items-center justify-center gap-2 px-3 py-2 text-[13px] cursor-pointer whitespace-nowrap"
            >
              <Presentation className="h-3.5 w-3.5 accent-text" />
              Trình chiếu lớp học
            </button>
          </div>
        </div>

        {/* Sidebar Footer: Typography Preset + Google Auth */}
        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3" data-tour="controls-dock">
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--text-muted)] px-1">
              Kiểu chữ & màu sắc
            </div>
            <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-[9px] bg-[var(--bg-primary)] border border-[var(--border-subtle)]">
              {([
                { id: 'electric', label: 'Tạp chí' },
                { id: 'swiss', label: 'Swiss' },
                { id: 'neoglass', label: 'Tối giản' },
              ] as const).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPreset(p.id);
                    notify(`Đã đổi phong cách: ${p.label}`);
                  }}
                  className={`py-1.5 text-[11.5px] rounded-[7px] transition-all cursor-pointer whitespace-nowrap ${
                    preset === p.id
                      ? 'segment-active'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] bg-[var(--bg-card)] border border-[var(--border-subtle)]">
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{user.displayName || 'Học sinh'}</div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Đăng xuất"
                className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-red-500 cursor-pointer shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <GoogleSignInButton
              onClick={handleSignIn}
              loading={signingIn}
              label="Đăng nhập Google"
              className="w-full"
            />
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Slim Header */}
        <header
          className="sticky top-0 z-30 h-14 px-4 sm:px-8 lg:px-10 border-b border-[var(--border-subtle)] flex items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--bg-primary)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-[8px] border border-[var(--border-subtle)] cursor-pointer"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-[13.5px] font-medium text-[var(--text-secondary)] truncate">
              {VIEW_LABELS[view]}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <TourTriggerButton onClick={() => setTourOpen(true)} />
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              className="btn-secondary inline-flex items-center gap-1.5 h-9 px-3 text-[12.5px] cursor-pointer whitespace-nowrap"
              title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-8 lg:px-10 pt-6 sm:pt-9 pb-20 md:pb-8">
          {view === 'home' && (
            <HomeView
              onNavigate={handleNavigate}
              completedLessons={completedLessons}
              xp={xp}
              fundBalance={fundSummary.balance}
              fundIncome={fundSummary.income}
              fundExpense={fundSummary.expense}
              isDark={isDark}
            />
          )}

          {view === 'learn' && (
            <CurriculumView
              initialChapter={activeChapter}
              completedLessons={completedLessons}
              onToggleComplete={handleToggleLesson}
              onBackToRoadmap={() => handleNavigate('home')}
              onOpenSandbox={(mode, toolCode) => {
                setSandboxMode(mode);
                if (toolCode) setToolTargetCode(toolCode);
                setView(mode === 'tools' ? 'tools' : 'lab');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenFinance={() => handleNavigate('finance')}
              isDark={isDark}
            />
          )}

          {(view === 'lab' || view === 'tools') && (
            <SandboxView
              initialMode={sandboxMode}
              initialTool={toolTargetCode}
              history={history}
              onSaveHistory={handleSaveHistory}
              isDark={isDark}
            />
          )}

          {view === 'game' && (
            <CashflowCitadelView
              xp={xp}
              isDark={isDark}
              onRecordAttempt={handleRecordAttempt}
              onNotify={notify}
            />
          )}

          {view === 'finance' && (
            <FinanceManagerView
              transactions={transactions}
              userSignedIn={Boolean(user)}
              hasSheetsToken={hasSheetsToken}
              onSignIn={handleSignIn}
              signingIn={signingIn}
              spreadsheetId={spreadsheetId}
              sheetName={sheetName}
              onSaveSettings={handleSaveSettings}
              onAddTransaction={handleAddTx}
              onDeleteTransaction={handleDeleteTx}
              onBulkImport={handleBulkImport}
              onResetSeed={handleResetSeed}
              isDark={isDark}
              onNotify={notify}
            />
          )}

          {view === 'practice' && (
            <PracticeView
              xp={xp}
              streakDays={streakDays}
              onRecordAttempt={handleRecordAttempt}
            />
          )}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-[var(--border-subtle)] px-4 sm:px-8 lg:px-10 py-6 mb-16 md:mb-0 text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
          <span>FinMath 12 · Chuyên đề Toán Tài Chính lớp 12A1 — Nhóm 03</span>
          <span>Năm học 2026–2027</span>
        </footer>
      </div>

      {/* Fixed Mobile Bottom Tab Bar (phones < 768px) */}
      <nav
        data-tour="mobile-bottom-nav"
        aria-label="Điều hướng chính trên di động"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[var(--border-subtle)] px-1 pb-[env(safe-area-inset-bottom)]"
        style={{ backgroundColor: 'var(--bg-card)' }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = getActivePrimaryTab(view) === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.targetView)}
              className={`min-h-[54px] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'accent-text' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.75} />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Playful Interactive Spotlight Tour Guide */}
      <TourGuide
        open={tourOpen}
        context={getTourContext(view)}
        onClose={() => setTourOpen(false)}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 md:right-5 z-[130] rounded-[10px] px-4 py-2.5 text-[13px] font-medium shadow-lg border tour-popover-enter"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-highlight)',
            color: 'var(--text-primary)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
