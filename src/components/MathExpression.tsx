import { useMemo } from 'react';
import katex from 'katex';

interface MathExpressionProps {
  latex: string;
  display?: boolean;
  className?: string;
}

export function MathExpression({ latex, display = false, className = '' }: MathExpressionProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return '';
    }
  }, [latex, display]);

  if (!html) {
    return <code className={`font-mono text-sm ${className}`}>{latex}</code>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
