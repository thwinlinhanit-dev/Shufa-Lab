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
import { computeArrhenius, type ArrheniusParams } from './arrheniusMath';

function toArrhParams(p: ParamMap): ArrheniusParams {
  return {
    tempK: Number(p.tempK ?? 330),
    activationEnergyKJ: Number(p.activationEnergyKJ ?? 75),
    catalyzed: Boolean(p.catalyzed ?? false),
  };
}

export const ArrheniusView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const ap = toArrhParams(params);
  const m = useMemo(() => computeArrhenius(ap), [ap]);

  const maxD = Math.max(0.5, ...m.distributionCurve.map((pt) => pt.density));
  const px = (e: number) => 36 + (e / 120) * 234;
  const py = (d: number) => 172 - (d / maxD) * 126;

  const curvePath = m.distributionCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.energyKJ).toFixed(1)} ${py(pt.density).toFixed(1)}`)
    .join(' ');

  const tailPts = m.distributionCurve.filter((pt) => pt.aboveEa);
  const tailAreaPath = tailPts.length > 0
    ? `M ${px(tailPts[0].energyKJ).toFixed(1)} 172 ` +
      tailPts.map((pt) => `L ${px(pt.energyKJ).toFixed(1)} ${py(pt.density).toFixed(1)}`).join(' ') +
      ` L ${px(tailPts[tailPts.length - 1].energyKJ).toFixed(1)} 172 Z`
    : '';

  const eaX = px(m.effectiveEaKJ);
  // Right side: Reaction Coordinate (x: 316..502)
  const peakYUncat = 115 - Math.min(82, ap.activationEnergyKJ * 0.72);
  const peakYCat = 115 - Math.min(82, m.effectiveEaKJ * 0.72);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Effective Barrier Ea = {m.effectiveEaKJ.toFixed(0)} kJ/mol · ΔH = {m.deltaH_KJ} kJ/mol (constant!)
        </div>
        <button
          type="button"
          onClick={() => onChangeParams({ catalyzed: !ap.catalyzed })}
          className={`px-3 py-1 rounded-md border text-xs font-medium transition-colors ${
            ap.catalyzed
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'
          }`}
        >
          {ap.catalyzed ? 'Catalyst Pathway: ON (−28 kJ/mol)' : 'Catalyst Pathway: OFF'}
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 208" className="w-full h-auto select-none" role="img" aria-label="Maxwell-Boltzmann kinetic energy distribution and reaction coordinate energy barrier">
          {/* Left: Boltzmann Energy Tail */}
          <line x1="36" y1="172" x2="274" y2="172" stroke="#475569" strokeWidth="1.2" />
          {tailAreaPath && <path d={tailAreaPath} fill="rgba(16,185,129,0.35)" />}
          <path d={curvePath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
          <line x1={eaX} y1="30" x2={eaX} y2="172" stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1.6" />
          <text x={eaX + 4} y="38" className="fill-amber-400 font-mono text-[8.5px]">Ea = {m.effectiveEaKJ.toFixed(0)}</text>
          <text x="36" y="20" className="fill-slate-300 font-mono text-[9.5px]">Maxwell–Boltzmann Molecular Energies</text>
          <text x="155" y="192" textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">Kinetic Energy (0 → 120 kJ/mol)</text>

          {/* Right: Reaction Coordinate Barrier */}
          <line x1="300" y1="20" x2="300" y2="190" stroke="#1e293b" strokeWidth="1" />
          <text x="316" y="20" className="fill-slate-300 font-mono text-[9.5px]">Reaction Coordinate (ΔH Fixed)</text>

          {/* Uncatalyzed dashed reference */}
          <path
            d={`M 316 115 Q 350 115, 398 ${peakYUncat.toFixed(1)} Q 446 154, 502 154`}
            fill="none"
            stroke="#64748b"
            strokeDasharray="4 3"
            strokeWidth="1.4"
          />
          {/* Active pathway */}
          <path
            d={`M 316 115 Q 350 115, 398 ${peakYCat.toFixed(1)} Q 446 154, 502 154`}
            fill="none"
            stroke={ap.catalyzed ? '#10b981' : '#f59e0b'}
            strokeWidth="2.4"
          />
          <text x="316" y="106" className="fill-slate-400 font-mono text-[8px]">Reactants</text>
          <text x="500" y="146" textAnchor="end" className="fill-slate-400 font-mono text-[8px]">Products (−42 kJ)</text>
          <text x="398" y={Math.max(36, peakYCat - 6)} textAnchor="middle" className={ap.catalyzed ? 'fill-emerald-400 font-mono text-[8.5px]' : 'fill-amber-400 font-mono text-[8.5px]'}>
            {ap.catalyzed ? 'Catalyzed TS' : 'Transition State'}
          </text>
        </svg>
      </div>
    </div>
  );
};

export const ArrheniusControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const ap = toArrhParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ar-t" className="font-medium">Temperature (T)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{ap.tempK} K ({(ap.tempK - 273.15).toFixed(0)} °C)</span></div>
        <input id="ar-t" type="range" min={280} max={650} step={5} value={ap.tempK} onChange={(e) => onChangeParams({ tempK: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ar-ea" className="font-medium">Uncatalyzed Barrier (Ea)</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{ap.activationEnergyKJ} kJ/mol</span></div>
        <input id="ar-ea" type="range" min={45} max={105} step={1} value={ap.activationEnergyKJ} onChange={(e) => onChangeParams({ activationEnergyKJ: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateArrheniusChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const ap = toArrhParams(params);
  const mult = Number(metrics.rateMultiplier ?? 0);

  const tempOk = ap.tempK <= 375;
  const catOk = ap.catalyzed;
  const rateOk = mult >= 120;
  const passed = tempOk && catOk && rateOk;

  const misses: string[] = [];
  if (!tempOk) misses.push(`Temperature is ${ap.tempK} K (keep ≤ 375 K / 102 °C so sensitive bio-feedstock does not decompose).`);
  if (!catOk) misses.push('Engage the Catalyst Pathway instead of overheating the reactor.');
  if (!rateOk) misses.push(`Relative rate is ${mult.toFixed(1)}× baseline (reach ≥ 120×).`);

  return {
    passed,
    summary: passed
      ? `Catalytic speed without scorching heat! Dropping Ea by 28 kJ/mol boosted reaction speed to ${mult.toFixed(0)}× baseline at a gentle ${ap.tempK} K—leaving ΔH completely unchanged.`
      : 'Reaction is still too slow or overheats past the 375 K thermal limit.',
    misses,
    reflectionPrompt: 'Why does a catalyst speed up both forward and reverse reactions identically without ever shifting chemical equilibrium?',
    expertReasoning:
      'A catalyst lowers the transition-state mountain peak equally from both sides (Ea,fwd and Ea,rev drop by the same ΔEa), leaving the reactant-to-product enthalpy difference ΔH intact—accelerating approach to equilibrium without altering K_eq.',
  };
}

export const arrheniusPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'chemistry-arrhenius-catalysis',
  subject: 'chemistry',
  name: 'Arrhenius Kinetics & Catalysis Lab',
  defaultParams: { tempK: 330, activationEnergyKJ: 75, catalyzed: false },
  computeMetrics: (params) => {
    const m = computeArrhenius(toArrhParams(params));
    return {
      effectiveEaKJ: m.effectiveEaKJ,
      boltzmannTailFraction: m.boltzmannTailFraction,
      rateMultiplier: m.rateMultiplier,
      deltaH_KJ: m.deltaH_KJ,
      isFastEnough: m.isFastEnough,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'ea', label: 'Effective Ea', value: Number(metrics.effectiveEaKJ ?? 75).toFixed(0), unit: 'kJ/mol', status: 'neutral' },
    { id: 'rate', label: 'Relative Rate k/k₀', value: Number(metrics.rateMultiplier ?? 1) >= 1000 ? `${(Number(metrics.rateMultiplier) / 1000).toFixed(1)}k` : Number(metrics.rateMultiplier ?? 1).toFixed(1), unit: '×', status: Number(metrics.rateMultiplier ?? 0) >= 120 ? 'nominal' : 'warning' },
    { id: 'tail', label: 'Active Molecules', value: Number(metrics.boltzmannTailFraction ?? 0).toExponential(2), status: 'neutral' },
    { id: 'dh', label: 'Enthalpy (ΔH)', value: `${Number(metrics.deltaH_KJ ?? -42)}`, unit: 'kJ/mol', status: 'nominal' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateArrheniusChallenge(params, metrics),
  Component: ArrheniusView,
  ControlsComponent: ArrheniusControls,
};
