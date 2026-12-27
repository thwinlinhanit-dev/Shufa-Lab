import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import { computeBezierMetrics, sampleCubicBezierY, type BezierParams } from './bezierMath';

function toBezParams(p: ParamMap): BezierParams {
  return {
    x1: Number(p.x1 ?? 0.22),
    y1: Number(p.y1 ?? 1.0),
    x2: Number(p.x2 ?? 0.36),
    y2: Number(p.y2 ?? 1.0),
  };
}

export const BezierEasingView: React.FC<InstrumentViewProps> = ({ params }) => {
  const bp = toBezParams(params);
  const m = useMemo(() => computeBezierMetrics(bp), [bp]);
  const [animProgress, setAnimProgress] = useState(0);
  const [runCount, setRunCount] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (runCount === 0) return;
    const duration = 1100;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setAnimProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [runCount]);

  const linearY = animProgress;
  const easedY = sampleCubicBezierY(bp, animProgress);

  // Curve box coordinates inside 520x236 SVG
  const bx = 54;
  const by = 40;
  const bw = 190;
  const bh = 152;
  const sx = (x: number) => bx + x * bw;
  const sy = (y: number) => by + bh - y * bh;

  const pathD = m.samples
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.x).toFixed(1)} ${sy(pt.y).toFixed(1)}`)
    .join(' ');

  // Velocity plot on right side
  const vx0 = 294;
  const vw = 198;
  const vZeroY = by + bh * 0.72;
  const vScale = (bh * 0.55) / Math.max(2.5, m.maxVelocity);
  const velPath = m.samples
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(vx0 + pt.x * vw).toFixed(1)} ${(vZeroY - pt.velocity * vScale).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
          {m.cssString}
        </div>
        <button
          type="button"
          onClick={() => {
            setAnimProgress(0);
            setRunCount((c) => c + 1);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors"
        >
          <Play className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span>Run Motion Race</span>
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 236" className="w-full h-auto select-none" role="img" aria-label="Cubic Bezier easing curve and velocity derivative chart">
          {/* Left: Easing unit square */}
          <rect x={bx} y={by} width={bw} height={bh} fill="#0b111c" stroke="#334155" strokeWidth="1" />
          <line x1={bx} y1={by + bh} x2={bx + bw} y2={by} stroke="#334155" strokeDasharray="4 4" strokeWidth="1" />

          {/* Control handle lines */}
          <line x1={sx(0)} y1={sy(0)} x2={sx(bp.x1)} y2={sy(bp.y1)} stroke="#f59e0b" strokeWidth="1.2" opacity="0.8" />
          <line x1={sx(1)} y1={sy(1)} x2={sx(bp.x2)} y2={sy(bp.y2)} stroke="#10b981" strokeWidth="1.2" opacity="0.8" />

          {/* Main Bezier curve */}
          <path d={pathD} fill="none" stroke="#38bdf8" strokeWidth="2.8" />

          {/* Control dots */}
          <circle cx={sx(bp.x1)} cy={sy(bp.y1)} r="5" fill="#f59e0b" stroke="#020617" strokeWidth="1.5" />
          <circle cx={sx(bp.x2)} cy={sy(bp.y2)} r="5" fill="#10b981" stroke="#020617" strokeWidth="1.5" />

          {/* Animated tracer dot */}
          <circle cx={sx(animProgress)} cy={sy(easedY)} r="4.5" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.5" />

          <text x={bx} y="24" className="fill-slate-300 font-mono text-[9.5px]">Position y(t)</text>
          <text x={bx + bw / 2} y={by + bh + 18} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">Normalized Time (0 → 1)</text>

          {/* Right: Velocity dy/dx */}
          <rect x={vx0} y={by} width={vw} height={bh} fill="#0b111c" stroke="#334155" strokeWidth="1" />
          <line x1={vx0} y1={vZeroY} x2={vx0 + vw} y2={vZeroY} stroke="#475569" strokeDasharray="3 3" strokeWidth="1" />
          <path d={velPath} fill="none" stroke="#f59e0b" strokeWidth="2.2" />
          <text x={vx0} y="24" className="fill-amber-300 font-mono text-[9.5px]">Velocity dy/dt (Slope)</text>
          <text x={vx0 + vw} y={by + bh + 18} textAnchor="end" className="fill-slate-500 font-mono text-[8.5px]">
            Launch {m.initialVelocity.toFixed(1)}× · Land {m.finalVelocity.toFixed(2)}×
          </text>
        </svg>
      </div>

      {/* Motion race track */}
      <div className="space-y-2 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3.5">
        <div className="flex items-center gap-3">
          <span className="w-20 text-[11px] font-mono text-slate-500">Linear</span>
          <div className="flex-1 h-2 rounded bg-slate-200 dark:bg-[#1a2234] relative">
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-slate-400" style={{ left: `${linearY * 100}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-20 text-[11px] font-mono text-sky-600 dark:text-sky-400 font-semibold">Bézier</span>
          <div className="flex-1 h-2 rounded bg-slate-200 dark:bg-[#1a2234] relative">
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-sky-500" style={{ left: `${Math.max(-8, Math.min(108, easedY * 100))}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const BezierEasingControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const bp = toBezParams(params);
  return (
    <div className="space-y-3">
      {([
        ['x1', 'P1 Time (x₁)', 0, 1, 'text-amber-600 dark:text-amber-400'],
        ['y1', 'P1 Value (y₁)', -0.35, 1.35, 'text-amber-600 dark:text-amber-400'],
        ['x2', 'P2 Time (x₂)', 0, 1, 'text-emerald-600 dark:text-emerald-400'],
        ['y2', 'P2 Value (y₂)', -0.35, 1.35, 'text-emerald-600 dark:text-emerald-400'],
      ] as const).map(([key, label, min, max, color]) => (
        <div key={key} className="space-y-0.5">
          <div className="flex justify-between text-xs">
            <label htmlFor={`bz-${key}`} className="font-medium">{label}</label>
            <span className={`font-mono font-semibold ${color}`}>{bp[key].toFixed(2)}</span>
          </div>
          <input id={`bz-${key}`} type="range" min={min} max={max} step={0.02} value={bp[key]} onChange={(e) => onChangeParams({ [key]: Number(e.target.value) })} className="w-full" />
        </div>
      ))}

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ x1: 0, y1: 0, x2: 1, y2: 1 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Linear</button>
        <button type="button" onClick={() => onChangeParams({ x1: 0.22, y1: 1, x2: 0.36, y2: 1 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Crisp Out</button>
        <button type="button" onClick={() => onChangeParams({ x1: 0.34, y1: 1.32, x2: 0.64, y2: 1 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Spring Overshoot</button>
      </div>
    </div>
  );
};

export function evaluateBezierChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const initV = Number(metrics.initialVelocity ?? 0);
  const finalV = Number(metrics.finalVelocity ?? 99);
  const overshoot = Boolean(metrics.hasOvershoot ?? true);
  const anticipation = Boolean(metrics.hasAnticipation ?? true);

  const launchOk = initV >= 2.0;
  const landOk = finalV <= 0.3;
  const cleanOk = !overshoot && !anticipation;
  const passed = launchOk && landOk && cleanOk;

  const misses: string[] = [];
  if (!launchOk) misses.push(`Launch velocity is ${initV.toFixed(2)}× (needs ≥ 2.00× for instant responsiveness).`);
  if (!landOk) misses.push(`Landing velocity is ${finalV.toFixed(2)}× (needs ≤ 0.30× for soft deceleration).`);
  if (!cleanOk) misses.push('Keep curve strictly between 0 and 1 (no overshoot or backward anticipation).');

  return {
    passed,
    summary: passed
      ? `Natural deceleration achieved! Instant ${initV.toFixed(1)}× launch tapers smoothly to ${finalV.toFixed(2)}× rest with zero jarring overshoot.`
      : 'Motion curve still feels sluggish off the line, stops too abruptly, or overshoots past its target.',
    misses,
    reflectionPrompt: 'Why does linear motion feel robotic even when duration is identical to an ease-out Bézier curve?',
    expertReasoning:
      'Linear motion implies infinite acceleration at t = 0 and infinite braking deceleration at t = 1—impossible for real objects with mass. Steep launch tapering to near-zero landing velocity mirrors physical friction bringing an object smoothly to rest.',
  };
}

export const bezierEasingPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'art-bezier-easing',
  subject: 'art',
  name: 'Cubic Bézier Easing & Motion Physics',
  defaultParams: { x1: 0.22, y1: 1.0, x2: 0.36, y2: 1.0 },
  computeMetrics: (params) => {
    const m = computeBezierMetrics(toBezParams(params));
    return {
      initialVelocity: m.initialVelocity,
      finalVelocity: m.finalVelocity,
      maxVelocity: m.maxVelocity,
      hasOvershoot: m.hasOvershoot,
      hasAnticipation: m.hasAnticipation,
      cssString: m.cssString,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'v0', label: 'Launch Speed', value: Number(metrics.initialVelocity ?? 0).toFixed(2), unit: '×', status: Number(metrics.initialVelocity ?? 0) >= 2 ? 'nominal' : 'warning' },
    { id: 'v1', label: 'Landing Speed', value: Number(metrics.finalVelocity ?? 0).toFixed(2), unit: '×', status: Number(metrics.finalVelocity ?? 9) <= 0.3 ? 'nominal' : 'warning' },
    { id: 'over', label: 'Overshoot', value: Boolean(metrics.hasOvershoot) ? 'Yes' : 'None', status: Boolean(metrics.hasOvershoot) ? 'warning' : 'nominal' },
    { id: 'ant', label: 'Anticipation', value: Boolean(metrics.hasAnticipation) ? 'Yes' : 'None', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateBezierChallenge(params, metrics),
  Component: BezierEasingView,
  ControlsComponent: BezierEasingControls,
};
