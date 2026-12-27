import React, { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { BeatDefinition, LessonScript, MetricMap, ParamMap } from '../core/types';
import { useUiStore } from '../core/stores/uiStore';

interface InspectJsonModalProps {
  lesson: LessonScript | null;
  activeBeat: BeatDefinition | null;
  params: ParamMap;
  metrics: MetricMap;
}

export const InspectJsonModal: React.FC<InspectJsonModalProps> = ({
  lesson,
  activeBeat,
  params,
  metrics,
}) => {
  const open = useUiStore((s) => s.inspectJsonOpen);
  const setOpen = useUiStore((s) => s.setInspectJsonOpen);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open || !lesson) return null;

  const payload = {
    lessonId: lesson.id,
    instrumentId: lesson.instrumentId,
    activeBeat: activeBeat ?? null,
    liveParams: params,
    liveMetrics: metrics,
    honestyNote: lesson.honestyNote,
    references: lesson.references,
  };

  const formatted = JSON.stringify(payload, null, 2);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(formatted).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspect-json-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 dark:border-[#1e2635]">
          <div>
            <h2
              id="inspect-json-title"
              className="text-sm font-semibold text-slate-900 dark:text-slate-50"
            >
              Live Lesson Script &amp; Telemetry State
            </h2>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {lesson.id} · Beat: {activeBeat?.id ?? 'none'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242f42] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#171f2e]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close JSON inspector"
              className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#171f2e]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <pre className="flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 bg-[#f8f9fb] dark:bg-[#090c11]">
          {formatted}
        </pre>
      </div>
    </div>
  );
};
