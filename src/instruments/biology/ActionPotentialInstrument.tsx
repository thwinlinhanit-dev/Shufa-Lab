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
import { simulateHodgkinHuxley, type ActionPotentialParams } from './actionPotentialMath';

function toApParams(p: ParamMap): ActionPotentialParams {
  return {
    stimulusCurrentUa: Number(p.stimulusCurrentUa ?? 14),
    secondPulseDelayMs: Number(p.secondPulseDelayMs ?? 11),
    naChannelBlockPct: Number(p.naChannelBlockPct ?? 0),
  };
}

export const ActionPotentialView: React.FC<InstrumentViewProps> = ({ params }) => {
  const ap = toApParams(params);
  const m = useMemo(() => simulateHodgkinHuxley(ap), [ap]);

  const w = 520;
  const px = (t: number) => 40 + (t / 22) * (w - 60);
  const pyV = (vm: number) => 126 - ((vm + 85) / 135) * 108;
  const pyG = (g: number) => 196 - (Math.min(45, g) / 45) * 44;

  const vmPath = m.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${px(s.tMs).toFixed(1)} ${pyV(s.vmMv).toFixed(1)}`)
    .join(' ');
  const gNaPath = m.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${px(s.tMs).toFixed(1)} ${pyG(s.gNaMs).toFixed(1)}`)
    .join(' ');
  const gKPath = m.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'} ${px(s.tMs).toFixed(1)} ${pyG(s.gKMs).toFixed(1)}`)
    .join(' ');

  const threshY = pyV(-55);
  const p2x = px(2 + ap.secondPulseDelayMs);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 218" className="w-full h-auto select-none" role="img" aria-label="Hodgkin-Huxley membrane voltage and sodium-potassium conductance trace">
          {/* Voltage Plot */}
          <line x1="40" y1={threshY} x2={w - 20} y2={threshY} stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1" opacity="0.6" />
          <line x1="40" y1={pyV(0)} x2={w - 20} y2={pyV(0)} stroke="#334155" strokeDasharray="2 3" strokeWidth="1" />
          <line x1={px(2)} y1="18" x2={px(2)} y2="132" stroke="#38bdf8" strokeDasharray="2 2" strokeWidth="1" opacity="0.5" />
          <line x1={p2x} y1="18" x2={p2x} y2="132" stroke="#a855f7" strokeDasharray="2 2" strokeWidth="1" opacity="0.6" />

          <path d={vmPath} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <text x="42" y="16" className="fill-slate-300 font-mono text-[9.5px]">Membrane Potential Vm(t) (−85 to +50 mV)</text>
          <text x={w - 22} y={threshY - 4} textAnchor="end" className="fill-amber-400 font-mono text-[8px]">−55 mV Threshold</text>
          <text x={p2x + 4} y="28" className="fill-purple-300 font-mono text-[8px]">Pulse 2</text>

          {/* Ion Conductance Channels Plot */}
          <line x1="40" y1="196" x2={w - 20} y2="196" stroke="#334155" strokeWidth="1" />
          <path d={gNaPath} fill="none" stroke="#10b981" strokeWidth="2" />
          <path d={gKPath} fill="none" stroke="#f43f5e" strokeWidth="2" />
          <text x="42" y="148" className="fill-slate-400 font-mono text-[8.5px]">
            Conductance: <tspan className="fill-emerald-400">gNa (fast influx)</tspan> vs <tspan className="fill-rose-400">gK (delayed efflux)</tspan>
          </text>
          <text x={w / 2} y="211" textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">Time (0 → 22 ms)</text>
        </svg>
      </div>
    </div>
  );
};

export const ActionPotentialControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const ap = toApParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hh-stim" className="font-medium">Pulse 1 Current (I_stim)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{ap.stimulusCurrentUa.toFixed(1)} µA/cm²</span></div>
        <input id="hh-stim" type="range" min={0} max={25} step={0.5} value={ap.stimulusCurrentUa} onChange={(e) => onChangeParams({ stimulusCurrentUa: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hh-del" className="font-medium">Pulse 2 Delay (Δt)</label><span className="font-mono font-semibold text-purple-600 dark:text-purple-400">{ap.secondPulseDelayMs.toFixed(1)} ms</span></div>
        <input id="hh-del" type="range" min={2} max={15} step={0.5} value={ap.secondPulseDelayMs} onChange={(e) => onChangeParams({ secondPulseDelayMs: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hh-blk" className="font-medium">Na⁺ Channel Block (Lidocaine)</label><span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{ap.naChannelBlockPct}%</span></div>
        <input id="hh-blk" type="range" min={0} max={85} step={5} value={ap.naChannelBlockPct} onChange={(e) => onChangeParams({ naChannelBlockPct: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateActionPotentialChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const p1 = Number(metrics.peak1Mv ?? -65);
  const p2 = Number(metrics.peak2Mv ?? -65);
  const s1Ok = p1 >= 20;
  const s2Ok = p2 >= 15;
  const passed = s1Ok && s2Ok;

  const misses: string[] = [];
  if (!s1Ok) misses.push(`Primary spike peaked at ${p1.toFixed(1)} mV (needs ≥ +20 mV: raise Pulse 1 above threshold and clear Na⁺ channel block).`);
  if (!s2Ok) misses.push(`Pulse 2 only reached ${p2.toFixed(1)} mV (needs ≥ +15 mV: move Pulse 2 Delay past the absolute refractory window!).`);

  return {
    passed,
    summary: passed
      ? `Double action potential fired! Pulse 1 spiked to +${p1.toFixed(1)} mV and Pulse 2 escaped Na⁺ inactivation to fire cleanly at +${p2.toFixed(1)} mV.`
      : 'Either the primary spike failed to ignite or Pulse 2 hit the Na⁺ refractory wall.',
    misses,
    reflectionPrompt: 'Why do action potentials travel strictly one way down an axon instead of bouncing backward?',
    expertReasoning:
      'Immediately after depolarization, voltage-gated Na⁺ inactivation (h) gates slam shut while delayed K⁺ channels stay open. That refractory wake temporarily prevents backward re-excitation behind the wavefront, enforcing unidirectional nerve propagation.',
  };
}

export const actionPotentialPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'biology-hodgkin-huxley',
  subject: 'biology',
  name: 'Hodgkin–Huxley Neuron Action Potential Lab',
  defaultParams: { stimulusCurrentUa: 14, secondPulseDelayMs: 11, naChannelBlockPct: 0 },
  computeMetrics: (params) => {
    const m = simulateHodgkinHuxley(toApParams(params));
    return {
      peak1Mv: m.peak1Mv,
      peak2Mv: m.peak2Mv,
      minHyperpolMv: m.minHyperpolMv,
      firedPrimary: m.firedPrimary,
      firedSecond: m.firedSecond,
      refractoryBlocked: m.refractoryBlocked,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'pk1', label: 'Spike 1 Peak', value: `${Number(metrics.peak1Mv ?? -65).toFixed(1)}`, unit: 'mV', status: Number(metrics.peak1Mv ?? -65) >= 20 ? 'nominal' : 'warning' },
    { id: 'pk2', label: 'Spike 2 Peak', value: `${Number(metrics.peak2Mv ?? -65).toFixed(1)}`, unit: 'mV', status: Number(metrics.peak2Mv ?? -65) >= 15 ? 'nominal' : 'critical' },
    { id: 'hyp', label: 'Undershoot Min', value: `${Number(metrics.minHyperpolMv ?? -65).toFixed(1)}`, unit: 'mV', status: 'neutral' },
    { id: 'ref', label: 'Refractory State', value: Boolean(metrics.refractoryBlocked) ? 'Blocked' : Boolean(metrics.firedSecond) ? 'Recovered' : 'Subthreshold', status: Boolean(metrics.refractoryBlocked) ? 'warning' : 'nominal' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateActionPotentialChallenge(params, metrics),
  Component: ActionPotentialView,
  ControlsComponent: ActionPotentialControls,
};
