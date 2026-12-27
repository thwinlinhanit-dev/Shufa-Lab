import React from 'react';
import { Code2, Moon, Search, Sun } from 'lucide-react';
import { useUiStore } from '../core/stores/uiStore';

interface AppShellProps {
  activeLabTitle?: string;
  onGoHome: () => void;
  onNavigateSubjects: () => void;
  onNavigateModels: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeLabTitle,
  onGoHome,
  onNavigateSubjects,
  onNavigateModels,
  children,
}) => {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const setSearchOpen = useUiStore((s) => s.setSearchOpen);
  const setInspectJsonOpen = useUiStore((s) => s.setInspectJsonOpen);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fb] dark:bg-[#090c11] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Three-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-[#1e2635] bg-[#f8f9fb]/92 dark:bg-[#090c11]/90 backdrop-blur-md">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-[60px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Editorial Wordmark */}
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-500 rounded"
          >
            Axiom Lab
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-600 dark:text-slate-400"
          >
            <button
              type="button"
              onClick={onGoHome}
              className="hover:text-slate-950 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={onNavigateSubjects}
              className="hover:text-slate-950 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Instruments
            </button>
            <button
              type="button"
              onClick={onNavigateModels}
              className="hover:text-slate-950 dark:hover:text-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Mental Models
            </button>
            {activeLabTitle && (
              <button
                type="button"
                onClick={() => setInspectJsonOpen(true)}
                className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-400 hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inspect JSON</span>
              </button>
            )}
          </nav>

          {/* Zone 3: Search & Theme controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-[#2d384d] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span>Search</span>
              <kbd className="hidden sm:inline font-mono text-[10px] text-slate-400 dark:text-slate-500">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-[#2d384d] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-5 sm:px-8 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
};
