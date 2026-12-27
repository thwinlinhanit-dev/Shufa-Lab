import React from 'react';
import { BookOpen, ExternalLink, Info } from 'lucide-react';
import type { LessonReference } from '../core/types';

interface ModelHonestyCardProps {
  honestyNote: string;
  references: LessonReference[];
  licenseNote?: string;
}

export const ModelHonestyCard: React.FC<ModelHonestyCardProps> = ({
  honestyNote,
  references,
  licenseNote,
}) => {
  return (
    <section
      aria-label="Model assumptions and references"
      className="pt-5 border-t border-slate-200 dark:border-[#1e2635] grid grid-cols-1 md:grid-cols-12 gap-5 text-xs"
    >
      <div className="md:col-span-7 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            Where This Model Lies (Assumptions &amp; Limits)
          </h3>
          <p className="leading-relaxed text-slate-600 dark:text-slate-400">
            {honestyNote}
          </p>
          {licenseNote && (
            <p className="text-[11px] text-slate-500 dark:text-slate-500 pt-1">
              Asset Attribution: {licenseNote}
            </p>
          )}
        </div>
      </div>

      <div className="md:col-span-5 space-y-1.5">
        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
          <BookOpen className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <span>References</span>
        </div>
        <ul className="space-y-1">
          {references.map((ref, idx) => (
            <li key={idx}>
              {ref.url ? (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
                >
                  <span>{ref.title}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <span className="text-slate-600 dark:text-slate-400">{ref.title}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
