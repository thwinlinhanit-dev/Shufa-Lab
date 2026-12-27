import React, { useMemo } from 'react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import { simulateCentralLimit, type CltParams, type ParentDistribution } from './cltMath';

function toCltParams(p: ParamMap): CltParams {
  const raw = String(p.parentDist ?? 'exponential');
  const parentDist: ParentDistribution =
    raw === 'uniform' || raw === 'exponential' || raw === 'cauchy' ? raw : 'exponential';
  return {
    parentDist,
    sampleSizeN: Number(p.sampleSizeN ?? 1),
  };
}

export const CltView: React.FC<InstrumentViewProps> = ({ params }) => {
  const cp = toCltParams(params);
  const m = useMemo(() => simulateCentralLimit(cp), [cp]);

  const maxY = Math.max(14, ...m.bins.map((b) => Math.max(b.empiricalPct, b.gaussianPct))) * 1.1;
  const x0 = 34;
  const gw = 456;
  const barW = gw / m.bins.length;
  const py = (pct: number) => 176 - (pct / maxY) * 140;

  const gaussPath = m.bins
    .map((b, i) => `${i === 0 ? 'M' : 'L'} ${(x0 + (i + 0.5) * barW).toFixed(1)} ${py(b.gaussianPct).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 206" className="w-full h-auto select-none" role="img" aria-label="Sample mean histogram vs Gaussian normal bell curve overlay">
          <line x1={x0} y1="176" x2={x0 + gw} y2="176" stroke="#475569" strokeWidth="1.2" />
          <line x1={x0 + gw / 2} y1="26" x2={x0 + gw / 2} y2="176" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />

          {m.bins.map((b, i) => {
            const bx = x0 + i * barW + 1;
            const bh = (b.empiricalPct / maxY) * 140;
            return (
              <rect
                key={i}
                x={bx}
                y={176 - bh}
                width={Math.max(2, barW - 2)}
                height={bh}
                rx="1.5"
                fill={cp.parentDist === 'cauchy' ? '#f43f5e' : '#38bdf8'}
                opacity="0.78"
              />
            );
          })}

          {m.cltHolds && (
            <path d={gaussPath} fill="none" stroke="#10b981" strokeWidth="2.3" />
          )}

          <text x={x0} y="18" className="fill-slate-300 font-mono text-[9.5px]">
            1,200 Sample Means (n = {cp.sampleSizeN}) · Parent: {cp.parentDist}
          </text>
          <text x={x0 + gw} y="18" textAnchor="end" className={m.cltHolds ? 'fill-emerald-400 font-mono text-[9.5px]' : 'fill-rose-400 font-mono text-[9.5px]'}>
            {m.cltHolds ? `Gaussian Fit ${m.gaussianFitPct.toFixed(1)}%` : `INFINITE VARIANCE (${m.outlierPct.toFixed(1)}% > ±2.4)`}
          </text>
          <text x={x0 + gw / 2} y="194" textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
            −2.4 ────────────── μ = 0 ────────────── +2.4
          </text>
        </svg>
      </div>
    </div>
  );
};

export const CltControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const cp = toCltParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-xs font-medium">Parent Distribution Shape</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            ['uniform', 'Uniform Flat'],
            ['exponential', 'Skewed Exp'],
            ['cauchy', 'Cauchy (Fat)'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeParams({ parentDist: id })}
              className={`py-1.5 px-2 rounded border text-[11px] font-medium ${
                cp.parentDist === id
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-semibold'
                  : 'border-slate-200 dark:border-[#232c40]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="clt-n" className="font-medium">Sample Averaging Size (n)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">n = {cp.sampleSizeN}</span></div>
        <input id="clt-n" type="range" min={1} max={36} step={1} value={cp.sampleSizeN} onChange={(e) => onChangeParams({ sampleSizeN: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateCltChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const cp = toCltParams(params);
  const sd = Number(metrics.sampleMeanSd ?? 99);
  const fit = Number(metrics.gaussianFitPct ?? 0);

  const distOk = cp.parentDist === 'exponential';
  const sdOk = sd <= 0.22;
  const fitOk = fit >= 91;
  const passed = distOk && sdOk && fitOk;

  const misses: string[] = [];
  if (!distOk) misses.push(`Keep Parent Distribution on Skewed Exponential to prove non-Gaussian shapes converge to a bell curve.`);
  if (!sdOk) misses.push(`Sample mean SD is ${sd.toFixed(3)} (increase sample size n so 1/√n shrinks SD ≤ 0.220).`);
  if (!fitOk) misses.push(`Gaussian fit is ${fit.toFixed(1)}% (needs ≥ 91.0% symmetry).`);

  return {
    passed,
    summary: passed
      ? `CLT universality confirmed! Averaging n = ${cp.sampleSizeN} draws from a heavily skewed exponential curve shrank SD to ${sd.toFixed(3)} with ${fit.toFixed(1)}% Gaussian bell fit.`
      : 'Sample means have not yet converged tightly enough into the Gaussian limit.',
    misses,
    reflectionPrompt: 'Why did averaging 36 Cauchy samples fail completely to collapse into a thin bell curve while Exponential converged effortlessly?',
    expertReasoning:
      'The Central Limit Theorem strictly requires finite variance σ² < ∞. Exponential tails decay fast enough for variance to be finite (σ²/n → 0), whereas Cauchy tails fall so slowly (1/x²) that a single extreme draw dominates the average of 36 or even 1,000,000 samples.',
  };
}

export const cltPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'maths-central-limit',
  subject: 'maths',
  name: 'Central Limit Theorem & Fat Tails Lab',
  defaultParams: { parentDist: 'exponential', sampleSizeN: 1 },
  computeMetrics: (params) => {
    const m = simulateCentralLimit(toCltParams(params));
    return {
      sampleMeanSd: m.sampleMeanSd,
      theoreticalSd: m.theoreticalSd ?? 999,
      gaussianFitPct: m.gaussianFitPct,
      outlierPct: m.outlierPct,
      cltHolds: m.cltHolds,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'sd', label: 'Mean Spread (SD)', value: Number(metrics.sampleMeanSd ?? 0).toFixed(3), status: Number(metrics.sampleMeanSd ?? 9) <= 0.22 ? 'nominal' : 'warning' },
    { id: 'fit', label: 'Gaussian Fit', value: Number(metrics.gaussianFitPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.gaussianFitPct ?? 0) >= 91 ? 'nominal' : 'neutral' },
    { id: 'out', label: 'Extreme Tails (>2.4)', value: Number(metrics.outlierPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.outlierPct ?? 0) > 5 ? 'critical' : 'neutral' },
    { id: 'thm', label: 'Variance Finite?', value: Boolean(metrics.cltHolds) ? 'Yes (1/√n)' : 'Infinite!', status: Boolean(metrics.cltHolds) ? 'nominal' : 'critical' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateCltChallenge(params, metrics),
  Component: CltView,
  ControlsComponent: CltControls,
};
