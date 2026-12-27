import React, { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { MENTAL_MODEL_MAP } from '../core/registry/mentalModels';
import { getLabsForMentalModel } from '../core/registry/labsRegistry';
import { SUBJECT_LABELS } from '../core/types';
import { useUiStore } from '../core/stores/uiStore';

interface MentalModelModalProps {
  onSelectLab: (labId: string) => void;
}

export const MentalModelModal: React.FC<MentalModelModalProps> = ({ onSelectLab }) => {
  const activeId = useUiStore((s) => s.activeMentalModelId);
  const openMentalModel = useUiStore((s) => s.openMentalModel);

  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openMentalModel(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId, openMentalModel]);

  if (!activeId) return null;
  const model = MENTAL_MODEL_MAP[activeId];
  if (!model) return null;

  const linkedLabs = getLabsForMentalModel(activeId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mental-model-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={() => openMentalModel(null)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400">
              {model.tag}
            </span>
            <h2
              id="mental-model-title"
              className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50"
            >
              {model.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openMentalModel(null)}
            aria-label="Close mental model dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#171f2e] focus-visible:outline-2 focus-visible:outline-sky-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {model.summary}
        </p>

        <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-[#1e2635]">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Connected Instruments ({linkedLabs.length})
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#19202e]">
            {linkedLabs.map(({ lesson }) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => {
                  onSelectLab(lesson.id);
                  openMentalModel(null);
                }}
                className="w-full flex items-center justify-between gap-3 py-3 text-left hover:text-sky-700 dark:hover:text-sky-400 transition-colors focus-visible:outline-2 focus-visible:outline-sky-500 rounded"
              >
                <div className="min-w-0">
                  <div className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {lesson.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {SUBJECT_LABELS[lesson.subject]} · {lesson.id}
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
