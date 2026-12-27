import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { getAllLabs, getSubjectCounts } from '../core/registry/labsRegistry';
import { MENTAL_MODELS } from '../core/registry/mentalModels';
import { SUBJECT_LABELS, type Subject } from '../core/types';
import { useUiStore } from '../core/stores/uiStore';
import { usePlayerStore } from '../core/stores/playerStore';
import { SpecimenThumbnail } from './SpecimenThumbnail';

interface HomeViewProps {
  onSelectLab: (labId: string) => void;
}

const ALL_SUBJECTS: readonly Subject[] = [
  'music',
  'biology',
  'finance',
  'cs',
  'art',
  'chemistry',
  'physics',
  'maths',
];

export const HomeView: React.FC<HomeViewProps> = ({ onSelectLab }) => {
  const [selectedSubject, setSelectedSubject] = useState<Subject | 'all'>('all');
  const openMentalModel = useUiStore((s) => s.openMentalModel);
  const completedBeats = usePlayerStore((s) => s.completedBeats);

  const allLabs = useMemo(() => getAllLabs(), []);
  const subjectCounts = useMemo(() => getSubjectCounts(), []);
  const totalBeats = useMemo(
    () => allLabs.reduce((sum, item) => sum + item.lesson.beats.length, 0),
    [allLabs]
  );

  const displayedLabs = useMemo(() => {
    if (selectedSubject === 'all') return allLabs;
    return allLabs.filter((item) => item.lesson.subject === selectedSubject);
  }, [allLabs, selectedSubject]);

  const featuredLab = allLabs[0];

  return (
    <div className="space-y-14 pb-16">
      {/* Open-Canvas Asymmetric Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-4 pb-2 border-b border-slate-200 dark:border-[#1e2635]">
        <div className="lg:col-span-7 space-y-5 pb-8 lg:pb-10">
          <p className="font-mono text-xs text-sky-700 dark:text-sky-400">
            Interactive First-Principles Atlas · Zero Login · Browser-Native
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-slate-900 dark:text-slate-50 text-balance">
            Reason from first principles across {allLabs.length} living instruments.
          </h1>
          <p className="text-base sm:text-[17px] leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
            One unified 7-Beat lesson engine—What, How, Why, Why Not, Second-Order Effects,
            Real Use, and Solve It—powering playable pianos, heart cutaways, Monte Carlo fans,
            logic breadboards, optics benches, and chemical reactors.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            {featuredLab && (
              <button
                type="button"
                onClick={() => onSelectLab(featuredLab.lesson.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
              >
                <span>Open {featuredLab.lesson.title}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <a
              href="#disciplines"
              className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-400 transition-colors underline underline-offset-4 decoration-slate-300 dark:decoration-slate-700"
            >
              Explore All {allLabs.length} Instruments
            </a>
          </div>
        </div>

        {/* Right Hero Specimen Index */}
        <div className="lg:col-span-5 pb-8 lg:pb-10">
          <div className="specimen-grid-bg rounded-xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] overflow-hidden">
            {featuredLab && (
              <SpecimenThumbnail subject={featuredLab.lesson.subject} lessonId={featuredLab.lesson.id} className="h-[132px]" />
            )}
            <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-[#1e2635]">
              <div className="p-4">
                <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  {allLabs.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Instruments
                </div>
              </div>
              <div className="p-4">
                <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  {totalBeats}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Guided Beats
                </div>
              </div>
              <div className="p-4">
                <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  {MENTAL_MODELS.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Mental Models
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Disciplines & Interactive Specimen Plates */}
      <section id="disciplines" className="space-y-6 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-[#1e2635] pb-0">
          <div className="space-y-1 pb-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Specimen Instruments
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Every model computes real equations live and explicitly states its assumptions.
            </p>
          </div>

          {/* Clean Hairline Underline Filter Ribbon */}
          <div
            role="tablist"
            aria-label="Filter labs by discipline"
            className="flex items-center gap-5 overflow-x-auto no-scrollbar -mb-px"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSubject === 'all'}
              onClick={() => setSelectedSubject('all')}
              className={`pb-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                selectedSubject === 'all'
                  ? 'border-sky-600 dark:border-sky-400 text-slate-950 dark:text-slate-50'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              All ({allLabs.length})
            </button>
            {ALL_SUBJECTS.map((subj) => {
              const count = subjectCounts[subj] ?? 0;
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSubject(subj)}
                  className={`pb-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-sky-600 dark:border-sky-400 text-slate-950 dark:text-slate-50'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {SUBJECT_LABELS[subj]} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Plate Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayedLabs.map(({ lesson }, idx) => {
            const doneCount = (completedBeats[lesson.id] ?? []).length;
            const totalLabBeats = lesson.beats.length;
            const plateNum = String(idx + 1).padStart(2, '0');

            return (
              <article
                key={lesson.id}
                onClick={() => onSelectLab(lesson.id)}
                className="group cursor-pointer rounded-xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] overflow-hidden flex flex-col justify-between transition-all duration-200 hover:border-sky-500/60 dark:hover:border-sky-400/50 hover:-translate-y-0.5"
              >
                <div>
                  <SpecimenThumbnail subject={lesson.subject} lessonId={lesson.id} />

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono">
                        Plate {plateNum} · {SUBJECT_LABELS[lesson.subject]}
                      </span>
                      <span className="font-mono">
                        {doneCount > 0 ? `${doneCount}/${totalLabBeats} done` : `${lesson.estimatedMinutes ?? 5}m`}
                      </span>
                    </div>

                    <h3 className="font-display text-[17px] leading-snug font-semibold text-slate-900 dark:text-slate-50 group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLab(lesson.id);
                        }}
                        className="text-left focus-visible:outline-2 focus-visible:outline-sky-500 rounded"
                      >
                        {lesson.title}
                      </button>
                    </h3>

                    {lesson.subtitle && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {lesson.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-100 dark:border-[#19202e] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    {lesson.mentalModels.slice(0, 2).map((mId) => (
                      <button
                        key={mId}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openMentalModel(mId);
                        }}
                        className="font-mono text-[11px] text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-400 truncate"
                      >
                        #{mId}
                      </button>
                    ))}
                  </div>

                  <ArrowUpRight
                    className="w-4 h-4 text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Open Hairline-Ruled Mental Models Ledger */}
      <section id="mental-models" className="space-y-6 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Transferable Mental Models
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select any structural pattern to see how it connects across disciplines.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-slate-200 dark:border-[#1e2635]">
          {MENTAL_MODELS.map((model, idx) => {
            const count = allLabs.filter((l) =>
              l.lesson.mentalModels.includes(model.id)
            ).length;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => openMentalModel(model.id)}
                className={`group p-5 text-left border-b border-slate-200 dark:border-[#1e2635] transition-colors hover:bg-white dark:hover:bg-[#0f141c] flex flex-col justify-between gap-3 ${
                  idx % 2 === 0 ? 'md:border-r' : 'md:border-r-0'
                } ${idx % 4 !== 3 ? 'lg:border-r' : 'lg:border-r-0'}`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-sky-700 dark:text-sky-400">
                      {model.tag}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                      {count} {count === 1 ? 'lab' : 'labs'}
                    </span>
                  </div>
                  <div className="font-display text-[17px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors">
                    {model.title}
                  </div>
                  <p className="text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {model.summary}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-sky-700 dark:group-hover:text-sky-400 inline-flex items-center gap-1">
                  View connected labs
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
