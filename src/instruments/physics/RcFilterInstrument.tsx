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
import { computeRcFilter, type RcFilterParams } from './rcFilterMath';

function toRcParams(p: ParamMap): RcFilterParams {
  return {
    resistorKOhm: Number(p.resistorKOhm ?? 1.0),
    capacitanceNf: Number(p.capacitanceNf ?? 1000),
    probeFreqHz: Number(p.probeFreqHz ?? 160),
  };
}

export const RcFilterView: React.FC<InstrumentViewProps> = ({ params }) => {
  const rp = toRcParams(params);
  const m = useMemo(() => computeRcFilter(rp), [rp]);

  const w = 520;
  const h = 166;
  const padL = 46;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const fx = (logF: number) => padL + ((logF - 1) / 3) * plotW;
  const gy = (db: number) => padT + ((0 - Math.max(-40, Math.min(2, db))) / 40) * plotH;

  const bodePath = m.bodeCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${fx(pt.logFreq).toFixed(1)} ${gy(pt.gainDb).toFixed(1)}`)
    .join(' ');

  const fcLog = Math.max(1, Math.min(4, Math.log10(m.cutoffHz)));
  const probeLog = Math.max(1, Math.min(4, Math.log10(rp.probeFreqHz)));

  // Time-domain signal preview
  const wavePathIn = m.waveCycles
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(40 + pt.t * 440).toFixed(1)} ${(48 - pt.input * 32).toFixed(1)}`)
    .join(' ');
  const wavePathOut = m.waveCycles
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(40 + pt.t * 440).toFixed(1)} ${(48 - pt.output * 32).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-3">
      {/* Bode Magnitude Plot */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3 space-y-1">
        <div className="flex justify-between text-[11px] font-mono text-slate-400 px-1">
          <span>Bode Magnitude |H(jω)| (dB vs log Frequency)</span>
          <span className="text-emerald-400">−3 dB Cutoff f꜀ = {m.cutoffHz.toFixed(1)} Hz</span>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="RC low-pass filter Bode magnitude frequency response">
          {[0, -3, -10, -20, -30, -40].map((db) => (
            <g key={db}>
              <line
                x1={padL}
                y1={gy(db)}
                x2={w - padR}
                y2={gy(db)}
                stroke={db === -3 ? '#10b981' : '#1e293b'}
                strokeDasharray={db === -3 ? '4 4' : undefined}
                strokeWidth="1"
                opacity={db === -3 ? 0.55 : 1}
              />
              <text x={padL - 6} y={gy(db) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8px]">
                {db}dB
              </text>
            </g>
          ))}
          {[1, 2, 3, 4].map((d) => (
            <g key={d}>
              <line x1={fx(d)} y1={padT} x2={fx(d)} y2={padT + plotH} stroke="#1e293b" strokeWidth="1" />
              <text x={fx(d)} y={h - 8} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">
                {Math.pow(10, d)}Hz
              </text>
            </g>
          ))}

          {/* Cutoff marker */}
          <line x1={fx(fcLog)} y1={padT} x2={fx(fcLog)} y2={padT + plotH} stroke="#10b981" strokeDasharray="3 3" strokeWidth="1.2" opacity="0.7" />
          <path d={bodePath} fill="none" stroke="#38bdf8" strokeWidth="2.5" />

          {/* Active probe dot */}
          <circle cx={fx(probeLog)} cy={gy(m.probeGainDb)} r="5" fill="#f59e0b" stroke="#020617" strokeWidth="1.5" />
          <circle cx={fx(fcLog)} cy={gy(-3.01)} r="4" fill="#10b981" stroke="#020617" strokeWidth="1.4" />
        </svg>
      </div>

      {/* Time-Domain Input vs Output Wave */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3 space-y-1">
        <div className="flex justify-between text-[11px] font-mono text-slate-400 px-1">
          <span>Steady-State Sine Probe @ {rp.probeFreqHz} Hz</span>
          <span className="text-amber-300">Amplitude {(m.probeGainLinear * 100).toFixed(0)}% · Phase lag {m.probePhaseDeg.toFixed(1)}°</span>
        </div>
        <svg viewBox="0 0 520 96" className="w-full h-auto select-none" role="img" aria-label="Time-domain input versus filtered output sine wave showing phase lag">
          <line x1="40" y1="48" x2="480" y2="48" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
          <path d={wavePathIn} fill="none" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.5" />
          <path d={wavePathOut} fill="none" stroke="#f59e0b" strokeWidth="2.4" />
          <text x="480" y="16" textAnchor="end" className="fill-slate-400 font-mono text-[8px]">Dashed = Vin · Amber = Vout</text>
        </svg>
      </div>
    </div>
  );
};

export const RcFilterControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const rp = toRcParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="rc-r" className="font-medium">Resistance (R)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{rp.resistorKOhm.toFixed(2)} kΩ</span></div>
        <input id="rc-r" type="range" min={0.2} max={10} step={0.1} value={rp.resistorKOhm} onChange={(e) => onChangeParams({ resistorKOhm: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="rc-c" className="font-medium">Capacitance (C)</label><span className="font-mono font-semibold">{rp.capacitanceNf} nF</span></div>
        <input id="rc-c" type="range" min={20} max={2000} step={20} value={rp.capacitanceNf} onChange={(e) => onChangeParams({ capacitanceNf: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="rc-f" className="font-medium">Input Signal Frequency</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{rp.probeFreqHz} Hz</span></div>
        <input id="rc-f" type="range" min={20} max={5000} step={10} value={rp.probeFreqHz} onChange={(e) => onChangeParams({ probeFreqHz: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ resistorKOhm: 1.0, capacitanceNf: 1000, probeFreqHz: 160 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Subwoofer (159 Hz)</button>
        <button type="button" onClick={() => onChangeParams({ resistorKOhm: 1.0, capacitanceNf: 100, probeFreqHz: 1590 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Bright (1.59 kHz)</button>
      </div>
    </div>
  );
};

export function evaluateRcChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const fc = Number(metrics.cutoffHz ?? 0);
  const atten1k = Number(metrics.attenuationAt1kHzDb ?? 0);

  const fcOk = fc >= 150 && fc <= 170;
  const attenOk = atten1k <= -15;
  const passed = fcOk && attenOk;

  const misses: string[] = [];
  if (!fcOk) misses.push(`Cutoff frequency fc is ${fc.toFixed(1)} Hz (target subwoofer crossover 150–170 Hz).`);
  if (!attenOk) misses.push(`Gain at 1,000 Hz is ${atten1k.toFixed(1)} dB (needs ≤ −15 dB treble rejection).`);

  return {
    passed,
    summary: passed
      ? `Clean subwoofer crossover! At fc = ${fc.toFixed(1)} Hz, bass passes cleanly while 1 kHz treble drops by ${atten1k.toFixed(1)} dB.`
      : 'Filter cutoff is still outside the 150–170 Hz crossover band or lets too much 1 kHz treble bleed through.',
    misses,
    reflectionPrompt: 'Why does a first-order RC filter always drop −20 dB per tenfold increase in frequency—and never form a brick-wall cliff?',
    expertReasoning:
      'Capacitor reactance Xc = 1/(2πfC) shrinks inversely with f. Once f ≫ fc, Vout/Vin scales strictly as 1/f. Taking 20 log10(1/10) yields exactly −20 dB per decade—forcing engineers to cascade multi-pole filters when steeper roll-off is required.',
  };
}

export const rcFilterPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'physics-rc-bode',
  subject: 'physics',
  name: 'RC Low-Pass Filter & Bode Analyzer',
  defaultParams: { resistorKOhm: 1.0, capacitanceNf: 1000, probeFreqHz: 160 },
  computeMetrics: (params) => {
    const m = computeRcFilter(toRcParams(params));
    return {
      cutoffHz: m.cutoffHz,
      tauMs: m.tauMs,
      probeGainDb: m.probeGainDb,
      probePhaseDeg: m.probePhaseDeg,
      attenuationAt1kHzDb: m.attenuationAt1kHzDb,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'fc', label: 'Cutoff (f꜀, −3 dB)', value: Number(metrics.cutoffHz ?? 0).toFixed(1), unit: 'Hz', status: Number(metrics.cutoffHz) >= 150 && Number(metrics.cutoffHz) <= 170 ? 'nominal' : 'neutral' },
    { id: 'gain', label: 'Probe Gain', value: Number(metrics.probeGainDb ?? 0).toFixed(1), unit: 'dB', status: 'neutral' },
    { id: 'phase', label: 'Phase Lag', value: Number(metrics.probePhaseDeg ?? 0).toFixed(1), unit: '°', status: 'neutral' },
    { id: 'rej', label: '1 kHz Rejection', value: Number(metrics.attenuationAt1kHzDb ?? 0).toFixed(1), unit: 'dB', status: Number(metrics.attenuationAt1kHzDb ?? 0) <= -15 ? 'nominal' : 'warning' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateRcChallenge(params, metrics),
  Component: RcFilterView,
  ControlsComponent: RcFilterControls,
};
