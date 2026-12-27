import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, RotateCcw, XCircle } from 'lucide-react';
import type { ChallengeResult } from '../core/types';

interface ChallengePanelProps {
  onEvaluate: () => ChallengeResult;
  onReset: () => void;
  lastResult: ChallengeResult | null;
}

export const ChallengePanel: React.FC<ChallengePanelProps> = ({
  onEvaluate,
  onReset,
  lastResult,
}) => {
  const [showExpert, setShowExpert] = useState(false);

  return (
    <section
      aria-label="Solve It verification challenge"
      className="rounded-xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            Verify Challenge Constraints
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tune the instrument above, then verify your configuration against the exact target criteria.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1e2635] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#161c28] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onEvaluate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold transition-colors"
          >
            Check Solution
          </button>
        </div>
      </div>

      {lastResult && (
        <div
          className={`rounded-lg border p-4 space-y-3 ${
            lastResult.passed
              ? 'border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/20'
              : 'border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {lastResult.passed ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1.5 flex-1">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {lastResult.passed ? 'Pass — All constraints satisfied' : 'Not yet — Adjust & re-check'}
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {lastResult.summary}
              </p>
              {lastResult.misses.length > 0 && (
                <ul className="list-disc pl-4 space-y-0.5 text-xs text-amber-900 dark:text-amber-300">
                  {lastResult.misses.map((miss, idx) => (
                    <li key={idx}>{miss}</li>
                  ))}
                </ul>
              )}
              <p className="text-xs italic text-slate-600 dark:text-slate-400 pt-1">
                Reflection: {lastResult.reflectionPrompt}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70 dark:border-[#1e2635]">
            <button
              type="button"
              onClick={() => setShowExpert((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline"
            >
              {showExpert ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Hide Expert Reasoning</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Show Expert Reasoning</span>
                </>
              )}
            </button>
            {showExpert && (
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 max-w-3xl">
                {lastResult.expertReasoning}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
