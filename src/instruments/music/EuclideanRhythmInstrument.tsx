import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import { computeEuclideanMetrics, type EuclideanParams } from './euclideanMath';

function toEucParams(p: ParamMap): EuclideanParams {
  return {
    pulsesK: Number(p.pulsesK ?? 5),
    stepsN: Number(p.stepsN ?? 8),
    rotation: Number(p.rotation ?? 0),
    bpm: Number(p.bpm ?? 116),
  };
}

export const EuclideanRhythmView: React.FC<InstrumentViewProps> = ({ params }) => {
  const ep = toEucParams(params);
  const m = useMemo(() => computeEuclideanMetrics(ep), [ep]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = (60_000 / Math.max(60, ep.bpm)) / 2; // eighth-note grid
    let idx = 0;

    const playClick = (accent: boolean, isHit: boolean) => {
      if (typeof window === 'undefined') return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isHit ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isHit ? (accent ? 660 : 480) : 190, now);
      g.gain.setValueAtTime(isHit ? 0.2 : 0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isHit ? 0.11 : 0.04));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    };

    setActiveStep(0);
    playClick(true, m.rotatedPattern[0]);

    const timer = window.setInterval(() => {
      idx = (idx + 1) % ep.stepsN;
      setActiveStep(idx);
      playClick(idx === 0, m.rotatedPattern[idx]);
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, ep.bpm, ep.stepsN, m.rotatedPattern]);

  const cx = 260;
  const cy = 112;
  const r = 82;

  const hitCoords = m.rotatedPattern
    .map((on, i) => {
      if (!on) return null;
      const angle = ((i / ep.stepsN) * Math.PI * 2) - Math.PI / 2;
      return { i, x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    })
    .filter((pt): pt is { i: number; x: number; y: number } => pt !== null);

  const polygonPath = hitCoords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ') + (hitCoords.length > 2 ? ' Z' : '');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {m.presetName} · Gaps: [{m.interOnsetIntervals.join(', ')}]
        </div>
        <button
          type="button"
          onClick={() => setIsPlaying((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 text-rose-500" /> : <Play className="w-3.5 h-3.5 text-emerald-500" />}
          <span>{isPlaying ? 'Stop Groove' : 'Play Groove'}</span>
        </button>
      </div>

      {/* Circular rhythm clock */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 226" className="w-full h-auto select-none" role="img" aria-label="Circular Euclidean rhythm polygon">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e293b" strokeWidth="1.5" />
          {hitCoords.length > 1 && (
            <path d={polygonPath} fill="rgba(56,189,248,0.12)" stroke="#38bdf8" strokeWidth="2" />
          )}

          {m.rotatedPattern.map((on, i) => {
            const angle = ((i / ep.stepsN) * Math.PI * 2) - Math.PI / 2;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            const isNow = isPlaying && activeStep === i;
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r={isNow ? 10 : on ? 7 : 4}
                  fill={isNow ? '#f59e0b' : on ? '#10b981' : '#334155'}
                  stroke="#020617"
                  strokeWidth="1.5"
                />
                <text
                  x={cx + (r + 18) * Math.cos(angle)}
                  y={cy + (r + 18) * Math.sin(angle) + 3}
                  textAnchor="middle"
                  className={`font-mono text-[8.5px] ${on ? 'fill-emerald-300' : 'fill-slate-500'}`}
                >
                  {i + 1}
                </text>
              </g>
            );
          })}

          <text x={cx} y={cy - 4} textAnchor="middle" className="fill-slate-100 font-mono text-sm font-semibold">
            E({ep.pulsesK}, {ep.stepsN})
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
            {m.isAsymmetric ? 'Asymmetric Groove' : 'Symmetric Grid'}
          </text>
        </svg>
      </div>

      {/* Linear step strip */}
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${ep.stepsN}, minmax(0, 1fr))` }}>
        {m.rotatedPattern.map((on, i) => (
          <div
            key={i}
            className={`h-8 rounded flex items-center justify-center font-mono text-[10px] border transition-colors ${
              isPlaying && activeStep === i
                ? 'border-amber-400 bg-amber-500 text-slate-950 font-bold'
                : on
                ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold'
                : 'border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] text-slate-400'
            }`}
          >
            {on ? '●' : '·'}
          </div>
        ))}
      </div>
    </div>
  );
};

export const EuclideanRhythmControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const ep = toEucParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="euc-k" className="font-medium">Hits / Pulses (k)</label>
          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{ep.pulsesK}</span>
        </div>
        <input id="euc-k" type="range" min={1} max={ep.stepsN} step={1} value={ep.pulsesK} onChange={(e) => onChangeParams({ pulsesK: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="euc-n" className="font-medium">Total Steps (n)</label>
          <span className="font-mono font-semibold">{ep.stepsN}</span>
        </div>
        <input id="euc-n" type="range" min={4} max={16} step={1} value={ep.stepsN} onChange={(e) => {
          const nextN = Number(e.target.value);
          onChangeParams({ stepsN: nextN, pulsesK: Math.min(ep.pulsesK, nextN) });
        }} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="euc-rot" className="font-medium">Phase Rotation</label>
          <span className="font-mono font-semibold">{ep.rotation} steps</span>
        </div>
        <input id="euc-rot" type="range" min={0} max={Math.max(1, ep.stepsN - 1)} step={1} value={ep.rotation} onChange={(e) => onChangeParams({ rotation: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="euc-bpm" className="font-medium">Tempo (BPM)</label>
          <span className="font-mono font-semibold">{ep.bpm} BPM</span>
        </div>
        <input id="euc-bpm" type="range" min={70} max={170} step={2} value={ep.bpm} onChange={(e) => onChangeParams({ bpm: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ pulsesK: 3, stepsN: 8, rotation: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Tresillo (3,8)</button>
        <button type="button" onClick={() => onChangeParams({ pulsesK: 5, stepsN: 8, rotation: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Cinquillo (5,8)</button>
        <button type="button" onClick={() => onChangeParams({ pulsesK: 7, stepsN: 12, rotation: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Afro Bell (7,12)</button>
      </div>
    </div>
  );
};

export function evaluateEuclideanChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const ep = toEucParams(params);
  const coprime = Boolean(metrics.isCoprime ?? false);
  const asym = Boolean(metrics.isAsymmetric ?? false);

  const stepsOk = ep.stepsN === 12;
  const pulsesOk = ep.pulsesK >= 5 && ep.pulsesK <= 7;
  const passed = stepsOk && pulsesOk && coprime && asym;

  const misses: string[] = [];
  if (!stepsOk) misses.push(`Set cycle length n = 12 steps (currently ${ep.stepsN}).`);
  if (!pulsesOk) misses.push(`Pick between 5 and 7 hits inside 12 steps (currently ${ep.pulsesK}).`);
  if (!coprime) misses.push(`gcd(${ep.pulsesK}, ${ep.stepsN}) ≠ 1 — pattern subdivides symmetrically instead of forming a rotating clave.`);

  return {
    passed,
    summary: passed
      ? `Iconic asymmetric clave! E(${ep.pulsesK}, 12) has coprime spacing, producing maximally even tension across the entire 12-step bar.`
      : 'Pattern still collapses into a symmetric subdivision rather than a coprime asymmetric timeline.',
    misses,
    reflectionPrompt: 'Why do West African, Cuban, and Brazilian master rhythms all converge on E(5,12) and E(7,12) instead of E(4,12) or E(6,12)?',
    expertReasoning:
      'When k and n share no common factor (coprime), the inter-onset gaps differ by exactly 1 step with no symmetric mirror split. That creates continuous forward groove—every rotation gives a distinct listener anchor without losing maximal evenness.',
  };
}

export const euclideanRhythmPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'music-euclidean-rhythm',
  subject: 'music',
  name: 'Euclidean Rhythm Circle & Polyrhythm Lab',
  defaultParams: { pulsesK: 3, stepsN: 8, rotation: 0, bpm: 116 },
  computeMetrics: (params) => {
    const m = computeEuclideanMetrics(toEucParams(params));
    return {
      isCoprime: m.isCoprime,
      isAsymmetric: m.isAsymmetric,
      evennessSpread: m.evennessSpread,
      presetName: m.presetName,
      gapsText: m.interOnsetIntervals.join('-'),
    };
  },
  formatTelemetry: (params, metrics): TelemetryMetric[] => [
    { id: 'pattern', label: 'Pattern E(k, n)', value: `(${Number(params.pulsesK ?? 3)}, ${Number(params.stepsN ?? 8)})`, status: 'neutral' },
    { id: 'gaps', label: 'Step Intervals', value: String(metrics.gapsText ?? '—'), status: 'neutral' },
    { id: 'coprime', label: 'Coprime Check', value: Boolean(metrics.isCoprime) ? 'Yes' : 'No', status: Boolean(metrics.isCoprime) ? 'nominal' : 'warning' },
    { id: 'style', label: 'Tradition', value: String(metrics.presetName ?? 'Custom'), status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateEuclideanChallenge(params, metrics),
  Component: EuclideanRhythmView,
  ControlsComponent: EuclideanRhythmControls,
};
