import React from 'react';
import type { DepthLevel } from '../core/types';

interface DepthLadderProps {
  depth: DepthLevel;
  onSelectDepth: (depth: DepthLevel) => void;
}

const DEPTH_OPTIONS: { id: DepthLevel; label: string; duration: string; hint: string }[] = [
  { id: 'spark', label: 'Spark', duration: '60s', hint: 'What · How · Real Use' },
  { id: 'first', label: 'First Principles', duration: '3m', hint: '+ Why · Why Not' },
  { id: 'engineer', label: 'Engineer', duration: '5m', hint: 'All 7 Beats + Solve It' },
];

export const DepthLadder: React.FC<DepthLadderProps> = ({ depth, onSelectDepth }) => {
  return (
    <div
      role="tablist"
      aria-label="Lesson depth level"
      className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-[#f1f4f8] dark:bg-[#0b0f16] p-1"
    >
      {DEPTH_OPTIONS.map((opt) => {
        const active = depth === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            title={opt.hint}
            onClick={() => onSelectDepth(opt.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              active
                ? 'bg-white dark:bg-[#171f2e] text-slate-950 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span>{opt.label}</span>
            <span className="ml-1.5 font-mono text-[10px] text-slate-400 dark:text-slate-500">
              {opt.duration}
            </span>
          </button>
        );
      })}
    </div>
  );
};
