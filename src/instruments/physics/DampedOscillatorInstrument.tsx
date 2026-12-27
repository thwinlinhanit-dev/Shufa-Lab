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
import { computeDampedOscillator, type OscillatorParams } from './oscillatorMath';

function toOscParams(p: ParamMap): OscillatorParams {
  return {
    dampingC: Number(p.dampingC ?? 2.0),
    stiffnessK: Number(p.stiffnessK ?? 16),
    massM: Number(p.massM ?? 1.0),
  };
}

export const DampedOscillatorView: React.FC<InstrumentViewProps> = ({ params }) => {
  const op = toOscParams(params);
  const m = useMemo(() => computeDampedOscillator(op), [op]);

  const w = 520;
  const h = 248;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const tx = (t: number) => padL + (t / 6.0) * plotW;
  const xy = (x: number) => padT + plotH * 0.52 - x * (plotH * 0.42);

  const wavePath = m.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${tx(pt.t).toFixed(1)} ${xy(pt.x).toFixed(1)}`).join(' ');
  const envTop = m.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${tx(pt.t).toFixed(1)} ${xy(pt.envelope).toFixed(1)}`).join(' ');
  const envBot = m.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${tx(pt.t).toFixed(1)} ${xy(-pt.envelope).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Damped harmonic oscillator displacement versus time response">
          {/* 5% settling tolerance band */}
          <rect x={padL} y={xy(0.05)} width={plotW} height={xy(-0.05) - xy(0.05)} fill="rgba(16,185,129,0.14)" />
          <line x1={padL} y1={xy(0)} x2={w - padR} y2={xy(0)} stroke="#475569" strokeDasharray="4 4" strokeWidth="1" />

          {[0, 1, 2, 3, 4, 5, 6].map((t) => (
            <text key={t} x={tx(t)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">{t}s</text>
          ))}
          {[-1, 0, 1].map((v) => (
            <text key={v} x={padL - 8} y={xy(v) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">{v.toFixed(1)}</text>
          ))}

          {/* Decay envelope for underdamped */}
          {m.zeta < 0.96 && (
            <>
              <path d={envTop} fill="none" stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.55" />
              <path d={envBot} fill="none" stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.55" />
            </>
          )}

          {/* Settling time vertical guide */}
          <line x1={tx(m.settlingTimeS)} y1={padT} x2={tx(m.settlingTimeS)} y2={padT + plotH} stroke="#10b981" strokeDasharray="3 3" strokeWidth="1.2" opacity="0.7" />
          <text x={Math.min(w - padR - 4, tx(m.settlingTimeS) + 4)} y={padT + 14} textAnchor={m.settlingTimeS > 4.6 ? 'end' : 'start'} className="fill-emerald-300 font-mono text-[8.5px]">
            t_settle = {m.settlingTimeS.toFixed(2)}s
          </text>

          {/* Response curve */}
          <path d={wavePath} fill="none" stroke={m.regime === 'Critically Damped' ? '#10b981' : m.regime === 'Underdamped' ? '#38bdf8' : '#f59e0b'} strokeWidth="2.6" />
        </svg>
      </div>

      {/* Damping ratio indicator */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono flex flex-wrap justify-between gap-2">
        <span>Damping Ratio ζ = c / {m.criticalC.toFixed(1)} = <strong>{m.zeta.toFixed(2)}</strong></span>
        <span className={m.regime === 'Critically Damped' ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
          {m.regime} · Overshoot {m.overshootPct.toFixed(1)}%
        </span>
      </div>
    </div>
  );
};

export const DampedOscillatorControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const op = toOscParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="osc-c" className="font-medium">Damping Coefficient (c)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{op.dampingC.toFixed(1)} N·s/m</span>
        </div>
        <input id="osc-c" type="range" min={0.4} max={22} step={0.2} value={op.dampingC} onChange={(e) => onChangeParams({ dampingC: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="osc-k" className="font-medium">Spring Stiffness (k)</label>
          <span className="font-mono font-semibold">{op.stiffnessK.toFixed(0)} N/m</span>
        </div>
        <input id="osc-k" type="range" min={4} max={36} step={1} value={op.stiffnessK} onChange={(e) => onChangeParams({ stiffnessK: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="osc-m" className="font-medium">Mass (m)</label>
          <span className="font-mono font-semibold">{op.massM.toFixed(1)} kg</span>
        </div>
        <input id="osc-m" type="range" min={0.5} max={3.0} step={0.1} value={op.massM} onChange={(e) => onChangeParams({ massM: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ dampingC: 1.6, stiffnessK: 16, massM: 1 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Bouncy (ζ=0.2)</button>
        <button type="button" onClick={() => onChangeParams({ dampingC: 8.0, stiffnessK: 16, massM: 1 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Critical (ζ=1.0)</button>
        <button type="button" onClick={() => onChangeParams({ dampingC: 20, stiffnessK: 16, massM: 1 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Overdamped (ζ=2.5)</button>
      </div>
    </div>
  );
};

export function evaluateOscillatorChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const zeta = Number(metrics.zeta ?? 0);
  const overshoot = Number(metrics.overshootPct ?? 99);
  const passed = zeta >= 0.94 && zeta <= 1.06 && overshoot <= 0.5;

  const misses: string[] = [];
  if (zeta < 0.94) misses.push(`Underdamped (ζ = ${zeta.toFixed(2)}): raise damping closer to c_crit = ${Number(metrics.criticalC ?? 8).toFixed(1)} N·s/m.`);
  if (zeta > 1.06) misses.push(`Overdamped (ζ = ${zeta.toFixed(2)}): reduce damping so the mass returns promptly.`);

  return {
    passed,
    summary: passed
      ? `Critically damped sweet spot! At ζ = ${zeta.toFixed(2)}, the system settles in ${Number(metrics.settlingTimeS ?? 0).toFixed(2)} s with zero overshoot.`
      : 'Suspension either rings past zero (underdamped) or crawls back too slowly (overdamped).',
    misses,
    reflectionPrompt: 'Why do car shock absorbers and screen door closers aim near ζ ≈ 0.7–1.0 instead of maximizing damping?',
    expertReasoning:
      'Overdamping slows return to rest exponentially because the dominant decay root approaches zero. Critical damping (ζ = 1, c = 2√km) sits on the razor edge between oscillation and sluggishness, minimizing return time with zero bounce.',
  };
}

export const dampedOscillatorPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'physics-damped-oscillator',
  subject: 'physics',
  name: 'Damped Harmonic Oscillator & Control Bench',
  defaultParams: { dampingC: 2.0, stiffnessK: 16, massM: 1.0 },
  computeMetrics: (params) => {
    const m = computeDampedOscillator(toOscParams(params));
    return {
      zeta: m.zeta,
      criticalC: m.criticalC,
      omega0: m.omega0,
      overshootPct: m.overshootPct,
      settlingTimeS: m.settlingTimeS,
      regime: m.regime,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'regime', label: 'Damping Regime', value: String(metrics.regime ?? '—'), status: String(metrics.regime) === 'Critically Damped' ? 'nominal' : 'warning' },
    { id: 'zeta', label: 'Damping Ratio (ζ)', value: Number(metrics.zeta ?? 0).toFixed(2), status: Number(metrics.zeta) >= 0.94 && Number(metrics.zeta) <= 1.06 ? 'nominal' : 'neutral' },
    { id: 'settle', label: 'Settling Time (±5%)', value: Number(metrics.settlingTimeS ?? 0).toFixed(2), unit: 's', status: 'neutral' },
    { id: 'over', label: 'Overshoot', value: Number(metrics.overshootPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.overshootPct ?? 0) <= 0.5 ? 'nominal' : 'warning' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateOscillatorChallenge(params, metrics),
  Component: DampedOscillatorView,
  ControlsComponent: DampedOscillatorControls,
};
