import React from 'react';
import type { MetricStatus, TelemetryMetric } from '../core/types';

interface TelemetryBarProps {
  metrics: TelemetryMetric[];
}

const STATUS_STYLE: Record<MetricStatus, { glyph: string; textClass: string }> = {
  nominal: {
    glyph: '●',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  warning: {
    glyph: '▲',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  critical: {
    glyph: '✖',
    textClass: 'text-rose-700 dark:text-rose-400',
  },
  neutral: {
    glyph: '',
    textClass: 'text-slate-500 dark:text-slate-400',
  },
};

export const TelemetryBar: React.FC<TelemetryBarProps> = ({ metrics }) => {
  return (
    <div
      aria-label="Live instrument telemetry"
      className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200 dark:divide-[#1e2635] border-b border-slate-200 dark:border-[#1e2635] bg-[#fafbfd] dark:bg-[#0b0f16]"
    >
      {metrics.map((m) => {
        const status = m.status ?? 'neutral';
        const style = STATUS_STYLE[status];
        return (
          <div key={m.id} className="px-4 py-3 flex flex-col justify-between gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {m.label}
              </span>
              {m.statusLabel && (
                <span className={`font-mono text-[11px] font-medium whitespace-nowrap ${style.textClass}`}>
                  {style.glyph ? `${style.glyph} ` : ''}
                  {m.statusLabel}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                {m.value}
              </span>
              {m.unit && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {m.unit}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
