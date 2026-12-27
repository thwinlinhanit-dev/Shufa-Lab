import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface DominoChainProps {
  steps: string[];
  activeKey: string;
}

export const DominoChain: React.FC<DominoChainProps> = ({ steps, activeKey }) => {
  const [revealedCount, setRevealedCount] = useState(steps.length);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || steps.length <= 1) {
      setRevealedCount(steps.length);
      return;
    }

    setRevealedCount(1);
    let current = 1;
    const timer = window.setInterval(() => {
      current += 1;
      setRevealedCount(current);
      if (current >= steps.length) {
        window.clearInterval(timer);
      }
    }, 320);

    return () => window.clearInterval(timer);
  }, [activeKey, steps.length]);

  if (steps.length === 0) return null;

  return (
    <div
      aria-label="Second-order causal domino chain"
      className="pt-3 border-t border-slate-100 dark:border-[#1a2230] space-y-2"
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span>Second-Order Causal Chain</span>
        <span>
          {Math.min(revealedCount, steps.length)} / {steps.length}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((step, idx) => {
          const visible = idx < revealedCount;
          return (
            <React.Fragment key={`${activeKey}-${idx}`}>
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-all duration-300 ${
                  visible
                    ? 'opacity-100 translate-y-0 border-slate-200 dark:border-[#242f42] bg-[#f8f9fb] dark:bg-[#141a25] text-slate-900 dark:text-slate-100'
                    : 'opacity-25 translate-y-1 border-slate-200/50 dark:border-[#1b2230] bg-transparent text-slate-400'
                }`}
              >
                <span className="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                  {idx + 1}.
                </span>
                <span>{step}</span>
              </div>
              {idx < steps.length - 1 && (
                <ArrowRight
                  className={`w-3.5 h-3.5 shrink-0 transition-opacity duration-300 ${
                    idx + 1 < revealedCount
                      ? 'text-sky-600 dark:text-sky-400 opacity-100'
                      : 'text-slate-400 dark:text-slate-600 opacity-25'
                  }`}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
