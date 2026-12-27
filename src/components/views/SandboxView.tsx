import { useEffect, useState } from 'react';
import { Box, Calculator } from 'lucide-react';
import type { FormulaCode } from '../../engines/financialEngine.ts';
import { SimulationLabView } from './SimulationLabView.tsx';
import { ToolkitView, type HistoryItem } from './ToolkitView.tsx';

export type SandboxMode = 'lab' | 'tools';

interface SandboxViewProps {
  initialMode?: SandboxMode;
  initialTool?: FormulaCode;
  history: HistoryItem[];
  onSaveHistory: (item: {
    formulaCode: string;
    title: string;
    inputsJson: string;
    resultSummary: string;
  }) => void;
  isDark: boolean;
}

export function SandboxView({
  initialMode = 'lab',
  initialTool = 'FIN-03',
  history,
  onSaveHistory,
  isDark,
}: SandboxViewProps) {
  const [mode, setMode] = useState<SandboxMode>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div data-tour="sandbox-switcher" className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[var(--bg-secondary)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setMode('lab')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-[13px] rounded-[7px] transition-all whitespace-nowrap cursor-pointer ${
              mode === 'lab'
                ? 'segment-active'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
            }`}
          >
            <Box className="h-4 w-4" />
            Mô phỏng 2D & 3D
          </button>
          <button
            type="button"
            onClick={() => setMode('tools')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-[13px] rounded-[7px] transition-all whitespace-nowrap cursor-pointer ${
              mode === 'tools'
                ? 'segment-active'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
            }`}
          >
            <Calculator className="h-4 w-4" />
            9 Máy tính chuẩn
          </button>
        </div>
      </div>

      {mode === 'lab' ? (
        <SimulationLabView isDark={isDark} />
      ) : (
        <ToolkitView
          initialTool={initialTool}
          history={history}
          onSaveHistory={onSaveHistory}
          isDark={isDark}
        />
      )}
    </div>
  );
}
