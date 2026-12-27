import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import type {
  BeatAction,
  BeatId,
  ChallengeResult,
  ParamMap,
  RegisteredLab,
} from '../core/types';
import { BEAT_ORDER, SUBJECT_LABELS } from '../core/types';
import { getAllLabs } from '../core/registry/labsRegistry';
import { useLabParamsStore } from '../core/stores/labParamsStore';
import { usePlayerStore } from '../core/stores/playerStore';
import { useUiStore } from '../core/stores/uiStore';
import { MENTAL_MODEL_MAP } from '../core/registry/mentalModels';
import { gradePluginChallenge } from '../core/engine/ChallengeGrader';
import { DepthLadder } from './DepthLadder';
import { TelemetryBar } from './TelemetryBar';
import { LessonDock } from './LessonDock';
import { ModelHonestyCard } from './ModelHonestyCard';
import { ChallengePanel } from './ChallengePanel';
import { InspectJsonModal } from './InspectJsonModal';

interface LabWorkspaceProps {
  lab: RegisteredLab;
  onBack: () => void;
  onSelectLab: (labId: string) => void;
}

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({ lab, onBack, onSelectLab }) => {
  const { lesson, plugin } = lab;

  const params = useLabParamsStore((s) => s.params);
  const initParams = useLabParamsStore((s) => s.initParams);
  const setParamsImmediate = useLabParamsStore((s) => s.setParamsImmediate);
  const tweenParamsTo = useLabParamsStore((s) => s.tweenParamsTo);
  const setLayers = useLabParamsStore((s) => s.setLayers);

  const activeBeatId = usePlayerStore((s) => s.activeBeatId);
  const depth = usePlayerStore((s) => s.depth);
  const setBeat = usePlayerStore((s) => s.setBeat);
  const setDepth = usePlayerStore((s) => s.setDepth);
  const stopNarration = usePlayerStore((s) => s.stopNarration);
  const markBeatCompleted = usePlayerStore((s) => s.markBeatCompleted);

  const openMentalModel = useUiStore((s) => s.openMentalModel);

  const triggersRef = useRef<Record<string, () => void>>({});
  const [challengeResult, setChallengeResult] = useState<ChallengeResult | null>(null);

  const allLabs = useMemo(() => getAllLabs(), []);
  const currentLabIdx = useMemo(
    () => allLabs.findIndex((l) => l.lesson.id === lesson.id),
    [allLabs, lesson.id]
  );
  const prevLab = currentLabIdx > 0 ? allLabs[currentLabIdx - 1] : null;
  const nextLab =
    currentLabIdx >= 0 && currentLabIdx < allLabs.length - 1
      ? allLabs[currentLabIdx + 1]
      : null;

  const registerTrigger = useCallback((name: string, fn: () => void) => {
    triggersRef.current[name] = fn;
  }, []);

  useEffect(() => {
    triggersRef.current = {};
    setChallengeResult(null);
    initParams({ ...plugin.defaultParams, ...lesson.initialParams });
    return () => {
      stopNarration();
    };
  }, [lesson.id, plugin.defaultParams, lesson.initialParams, initParams, stopNarration]);

  const visibleBeats = useMemo(
    () => lesson.beats.filter((b) => BEAT_ORDER.includes(b.id)),
    [lesson.beats]
  );

  const activeBeat = useMemo(() => {
    return lesson.beats.find((b) => b.id === activeBeatId) ?? lesson.beats[0];
  }, [lesson.beats, activeBeatId]);

  const mergedParams = useMemo<ParamMap>(() => {
    return { ...plugin.defaultParams, ...lesson.initialParams, ...params };
  }, [plugin.defaultParams, lesson.initialParams, params]);

  const metrics = useMemo(() => {
    return plugin.computeMetrics(mergedParams);
  }, [plugin, mergedParams]);

  const telemetry = useMemo(() => {
    return plugin.formatTelemetry(mergedParams, metrics);
  }, [plugin, mergedParams, metrics]);

  const handleSelectBeat = useCallback(
    (beatId: BeatId) => {
      setBeat(beatId, true);
      markBeatCompleted(lesson.id, beatId);
      setChallengeResult(null);

      const targetBeat = lesson.beats.find((b) => b.id === beatId);
      if (!targetBeat) return;

      if (targetBeat.targetLayers) {
        setLayers(targetBeat.targetLayers);
      }
      if (targetBeat.targetParams) {
        tweenParamsTo(targetBeat.targetParams, 520);
      }
    },
    [lesson.id, lesson.beats, setBeat, markBeatCompleted, setLayers, tweenParamsTo]
  );

  // Keyboard ArrowLeft / ArrowRight navigation across beats
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      const idx = visibleBeats.findIndex((b) => b.id === activeBeat.id);
      if (e.key === 'ArrowRight' && idx < visibleBeats.length - 1) {
        handleSelectBeat(visibleBeats[idx + 1].id);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        handleSelectBeat(visibleBeats[idx - 1].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visibleBeats, activeBeat.id, handleSelectBeat]);

  const handleExecuteAction = useCallback(
    (action: BeatAction) => {
      if (action.setParams) {
        tweenParamsTo(action.setParams, 480);
      }
      if (action.trigger) {
        const fn = triggersRef.current[action.trigger];
        if (fn) fn();
      }
    },
    [tweenParamsTo]
  );

  const handleManualChange = useCallback(
    (patch: Partial<ParamMap>) => {
      const cleanPatch: ParamMap = {};
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) cleanPatch[k] = v;
      }
      setParamsImmediate(cleanPatch);
    },
    [setParamsImmediate]
  );

  const handleResetLab = useCallback(() => {
    setChallengeResult(null);
    initParams({ ...plugin.defaultParams, ...lesson.initialParams });
  }, [initParams, plugin.defaultParams, lesson.initialParams]);

  const handleEvaluateChallenge = useCallback(() => {
    const res = gradePluginChallenge(plugin, lesson.id, mergedParams, metrics);
    setChallengeResult(res);
    if (res.passed) {
      markBeatCompleted(lesson.id, 'solve');
    }
    return res;
  }, [plugin, lesson.id, mergedParams, metrics, markBeatCompleted]);

  const InstrumentComponent = plugin.Component;
  const ControlsComponent = plugin.ControlsComponent;

  return (
    <div className="space-y-5 pb-12">
      {/* Compact Lab Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Atlas</span>
            </button>
            <span aria-hidden="true">/</span>
            <span>{SUBJECT_LABELS[lesson.subject]}</span>
            <span aria-hidden="true">·</span>
            {lesson.mentalModels.map((modelId) => {
              const model = MENTAL_MODEL_MAP[modelId];
              if (!model) return null;
              return (
                <button
                  key={modelId}
                  type="button"
                  onClick={() => openMentalModel(modelId)}
                  className="font-mono text-sky-700 dark:text-sky-400 hover:underline focus-visible:outline-2 focus-visible:outline-sky-500 rounded"
                >
                  {model.tag}
                </button>
              );
            })}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {lesson.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DepthLadder depth={depth} onSelectDepth={setDepth} />
          <button
            type="button"
            onClick={handleResetLab}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#161c28] whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 7-Beat Guided Lesson Player — Immediately Above the Live Instrument */}
      <LessonDock
        lessonId={lesson.id}
        beats={lesson.beats}
        activeBeat={activeBeat}
        onSelectBeat={handleSelectBeat}
        onExecuteAction={handleExecuteAction}
      />

      {/* Unified Instrument Workbench: Telemetry + Stage + Side Console */}
      <section className="rounded-xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] overflow-hidden">
        <TelemetryBar metrics={telemetry} />

        <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200 dark:divide-[#1e2635]">
          <div className={ControlsComponent ? 'xl:col-span-8 p-4 sm:p-6' : 'xl:col-span-12 p-4 sm:p-6'}>
            <InstrumentComponent
              params={mergedParams}
              metrics={metrics}
              onChangeParams={handleManualChange}
              activeBeat={activeBeat}
              registerTrigger={registerTrigger}
            />
          </div>

          {ControlsComponent && (
            <aside className="xl:col-span-4 p-4 sm:p-6 bg-[#fafbfd] dark:bg-[#0c1017]">
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-4 pb-2 border-b border-slate-200/80 dark:border-[#1c2433]">
                Instrument Controls
              </div>
              <ControlsComponent
                params={mergedParams}
                metrics={metrics}
                onChangeParams={handleManualChange}
              />
            </aside>
          )}
        </div>
      </section>

      {/* Solve It Challenge Grader (Active on 'solve' beat) */}
      {activeBeat.id === 'solve' && (
        <ChallengePanel
          onEvaluate={handleEvaluateChallenge}
          onReset={handleResetLab}
          lastResult={challengeResult}
        />
      )}

      {/* Epistemic Honesty Colophon */}
      <ModelHonestyCard
        honestyNote={lesson.honestyNote}
        references={lesson.references}
        licenseNote={lesson.licenseNote}
      />

      {/* Prev / Next Lab Navigation */}
      <nav
        aria-label="Adjacent labs"
        className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-[#1e2635]"
      >
        {prevLab ? (
          <button
            type="button"
            onClick={() => onSelectLab(prevLab.lesson.id)}
            className="group text-left space-y-0.5 max-w-[46%]"
          >
            <div className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-sky-700 dark:group-hover:text-sky-400">
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous Instrument</span>
            </div>
            <div className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {prevLab.lesson.title}
            </div>
          </button>
        ) : (
          <div />
        )}

        {nextLab && (
          <button
            type="button"
            onClick={() => onSelectLab(nextLab.lesson.id)}
            className="group text-right space-y-0.5 max-w-[46%] ml-auto"
          >
            <div className="inline-flex items-center justify-end gap-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-sky-700 dark:group-hover:text-sky-400">
              <span>Next Instrument</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
            <div className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              {nextLab.lesson.title}
            </div>
          </button>
        )}
      </nav>

      {/* Live JSON Inspector */}
      <InspectJsonModal
        lesson={lesson}
        activeBeat={activeBeat}
        params={mergedParams}
        metrics={metrics}
      />
    </div>
  );
};
