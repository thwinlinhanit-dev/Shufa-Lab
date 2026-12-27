import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Captions,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
  Lock,
  Check,
} from 'lucide-react';
import type { BeatAction, BeatDefinition, BeatId } from '../core/types';
import { BEAT_ORDER, DEPTH_BEATS } from '../core/types';
import { usePlayerStore } from '../core/stores/playerStore';
import type { PlaybackSpeed } from '../core/engine/VoiceController';
import { DominoChain } from './DominoChain';

interface LessonDockProps {
  lessonId: string;
  beats: BeatDefinition[];
  activeBeat: BeatDefinition;
  onSelectBeat: (beatId: BeatId) => void;
  onExecuteAction: (action: BeatAction) => void;
}

const SPEEDS: readonly PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export const LessonDock: React.FC<LessonDockProps> = ({
  lessonId,
  beats,
  activeBeat,
  onSelectBeat,
  onExecuteAction,
}) => {
  const depth = usePlayerStore((s) => s.depth);
  const completedMap = usePlayerStore((s) => s.completedBeats);
  const isNarrating = usePlayerStore((s) => s.isNarrating);
  const isPaused = usePlayerStore((s) => s.isPaused);
  const voiceEnabled = usePlayerStore((s) => s.voiceEnabled);
  const captionsEnabled = usePlayerStore((s) => s.captionsEnabled);
  const speed = usePlayerStore((s) => s.speed);

  const startNarration = usePlayerStore((s) => s.startNarration);
  const pauseNarration = usePlayerStore((s) => s.pauseNarration);
  const resumeNarration = usePlayerStore((s) => s.resumeNarration);
  const stopNarration = usePlayerStore((s) => s.stopNarration);
  const toggleVoice = usePlayerStore((s) => s.toggleVoice);
  const toggleCaptions = usePlayerStore((s) => s.toggleCaptions);
  const setSpeed = usePlayerStore((s) => s.setSpeed);
  const markBeatCompleted = usePlayerStore((s) => s.markBeatCompleted);

  const completed = completedMap[lessonId] ?? [];
  const allowedBeats = DEPTH_BEATS[depth];
  const visibleBeats = beats.filter((b) => BEAT_ORDER.includes(b.id));
  const currentIndex = visibleBeats.findIndex((b) => b.id === activeBeat.id);
  const progressPct =
    visibleBeats.length > 0 ? ((currentIndex + 1) / visibleBeats.length) * 100 : 0;

  const handlePlayPause = () => {
    if (isNarrating && !isPaused) {
      pauseNarration();
    } else if (isNarrating && isPaused) {
      resumeNarration();
    } else {
      markBeatCompleted(lessonId, activeBeat.id);
      startNarration(activeBeat.narration, activeBeat.audioUrl);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      onSelectBeat(visibleBeats[currentIndex - 1].id);
    }
  };

  const goNext = () => {
    markBeatCompleted(lessonId, activeBeat.id);
    if (currentIndex < visibleBeats.length - 1) {
      onSelectBeat(visibleBeats[currentIndex + 1].id);
    }
  };

  return (
    <section
      aria-label="7-Beat Guided Lesson Player"
      className="rounded-xl border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0f141c] overflow-hidden"
    >
      {/* Clean Horizontal 7-Beat Chapter Stepper */}
      <div className="border-b border-slate-200 dark:border-[#1e2635] bg-[#f4f6fa] dark:bg-[#0b0f16]">
        <div
          role="tablist"
          aria-label="Lesson beats"
          className="flex items-stretch overflow-x-auto no-scrollbar divide-x divide-slate-200/70 dark:divide-[#19202e]"
        >
          {visibleBeats.map((beat, idx) => {
            const isActive = beat.id === activeBeat.id;
            const isLocked = !allowedBeats.includes(beat.id);
            const isDone = completed.includes(beat.id);

            return (
              <button
                key={beat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectBeat(beat.id)}
                title={
                  isLocked
                    ? `Click to unlock "${beat.shortLabel}" (auto-upgrades depth)`
                    : beat.shortLabel
                }
                className={`relative flex-1 min-w-[106px] flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-500 ${
                  isActive
                    ? 'bg-white dark:bg-[#0f141c] text-slate-950 dark:text-slate-50 font-semibold'
                    : isLocked
                    ? 'text-slate-400 dark:text-slate-500 hover:bg-white/60 dark:hover:bg-[#0f141c]/50'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-[#0f141c]/50'
                }`}
              >
                <span className="font-mono text-[11px] opacity-60">{idx + 1}</span>
                <span>{beat.shortLabel}</span>
                {isLocked ? (
                  <Lock className="w-3 h-3 opacity-55 shrink-0" aria-hidden="true" />
                ) : isDone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                ) : null}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-sky-600 dark:bg-sky-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
        {/* Thin subtle overall progress track */}
        <div className="h-[1px] w-full bg-slate-200 dark:bg-[#1e2635]">
          <div
            className="h-full bg-sky-600/70 dark:bg-sky-400/70 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Active Beat Reading & Action Deck */}
      <div className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5 flex-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                {activeBeat.badge}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {activeBeat.prompt}
              </span>
            </div>

            {captionsEnabled && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {activeBeat.narration}
              </p>
            )}
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous beat"
              title="Previous beat (←)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1e2635] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#161c28] disabled:opacity-35 disabled:pointer-events-none whitespace-nowrap shrink-0 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              onClick={handlePlayPause}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
            >
              {isNarrating && !isPaused ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isPaused ? 'Resume' : 'Narrate'}</span>
                </>
              )}
            </button>

            {isNarrating && (
              <button
                type="button"
                onClick={stopNarration}
                aria-label="Stop narration"
                className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#1e2635] p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161c28] shrink-0"
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={goNext}
              disabled={currentIndex >= visibleBeats.length - 1}
              aria-label="Next beat"
              title="Next beat (→)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1e2635] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#161c28] disabled:opacity-35 disabled:pointer-events-none whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <span className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-[#1e2635]" aria-hidden="true" />

            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={voiceEnabled}
              aria-label={voiceEnabled ? 'Mute voice narration' : 'Enable voice narration'}
              title={voiceEnabled ? 'Voice On' : 'Voice Off'}
              className={`rounded-lg border p-1.5 transition-colors shrink-0 ${
                voiceEnabled
                  ? 'border-slate-200 dark:border-[#1e2635] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#161c28]'
                  : 'border-slate-200 dark:border-[#1e2635] text-slate-400 dark:text-slate-600'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={toggleCaptions}
              aria-pressed={captionsEnabled}
              aria-label="Toggle closed captions"
              title="Toggle captions"
              className={`rounded-lg border p-1.5 transition-colors shrink-0 ${
                captionsEnabled
                  ? 'border-sky-500/40 bg-sky-50 dark:bg-sky-950/35 text-sky-700 dark:text-sky-400'
                  : 'border-slate-200 dark:border-[#1e2635] text-slate-400 dark:text-slate-500'
              }`}
            >
              <Captions className="w-3.5 h-3.5" />
            </button>

            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value) as PlaybackSpeed)}
              aria-label="Narration playback speed"
              className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-white dark:bg-[#0b0f16] px-2 py-1.5 font-mono text-xs text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-sky-500"
            >
              {SPEEDS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}×
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Second-Order Domino Chain */}
        {activeBeat.dominoSteps && activeBeat.dominoSteps.length > 0 && (
          <DominoChain steps={activeBeat.dominoSteps} activeKey={`${lessonId}-${activeBeat.id}`} />
        )}

        {/* Contextual Action Triggers */}
        {activeBeat.actions && activeBeat.actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {activeBeat.actions.map((action, idx) => {
              const variantClass =
                action.variant === 'primary'
                  ? 'border-sky-600/40 dark:border-sky-400/40 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/60'
                  : action.variant === 'warn'
                  ? 'border-amber-600/40 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50'
                  : action.variant === 'good'
                  ? 'border-emerald-600/40 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/50'
                  : 'border-slate-200 dark:border-[#242f42] bg-slate-50 dark:bg-[#141a25] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1b2332]';
              return (
                <button
                  key={`${action.label}-${idx}`}
                  type="button"
                  onClick={() => onExecuteAction(action)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-500 ${variantClass}`}
                >
                  {action.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
