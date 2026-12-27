import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { getAllLabs } from '../core/registry/labsRegistry';
import { MENTAL_MODELS } from '../core/registry/mentalModels';
import { SUBJECT_LABELS } from '../core/types';
import { useUiStore } from '../core/stores/uiStore';

interface SearchCommandModalProps {
  onSelectLab: (labId: string) => void;
}

export const SearchCommandModal: React.FC<SearchCommandModalProps> = ({ onSelectLab }) => {
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const openMentalModel = useUiStore((s) => s.openMentalModel);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allLabs = useMemo(() => getAllLabs(), []);

  const filteredLabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allLabs;
    return allLabs.filter(({ lesson }) => {
      const hay = `${lesson.title} ${lesson.subtitle ?? ''} ${lesson.subject} ${SUBJECT_LABELS[lesson.subject]} ${lesson.mentalModels.join(' ')} ${lesson.id}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allLabs, query]);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MENTAL_MODELS;
    return MENTAL_MODELS.filter((m) =>
      `${m.tag} ${m.title} ${m.summary}`.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search labs and mental models"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 pt-16 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-[#1e2635]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search instruments, subjects, or mental models..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline font-mono text-[10px] text-slate-400 border border-slate-200 dark:border-[#1e2635] rounded px-1.5 py-0.5">
            ESC
          </kbd>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100 dark:divide-[#19202e]">
          <div className="p-3">
            <div className="px-2.5 pb-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Instruments ({filteredLabs.length})
            </div>
            {filteredLabs.length === 0 ? (
              <p className="px-2.5 py-4 text-xs text-slate-500">No matching instruments found.</p>
            ) : (
              <div className="space-y-0.5">
                {filteredLabs.map(({ lesson }) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      onSelectLab(lesson.id);
                      setOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-[#171f2e] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {lesson.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {SUBJECT_LABELS[lesson.subject]} · {lesson.subtitle ?? lesson.id}
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3">
            <div className="px-2.5 pb-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Mental Models ({filteredModels.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 px-1">
              {filteredModels.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openMentalModel(model.id);
                  }}
                  className="flex flex-col items-start rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-[#171f2e] transition-colors"
                >
                  <span className="font-mono text-xs text-sky-700 dark:text-sky-400">
                    {model.tag}
                  </span>
                  <span className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {model.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
