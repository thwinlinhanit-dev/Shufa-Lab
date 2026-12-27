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
import { GAS_SPECS, computeRealGas, type GasId, type GasParams } from './gasLawMath';

function toGasParams(p: ParamMap): GasParams {
  const raw = String(p.gasId ?? 'co2');
  const gasId: GasId = raw in GAS_SPECS ? (raw as GasId) : 'co2';
  return {
    gasId,
    temperatureK: Number(p.temperatureK ?? 310),
    volumeL: Number(p.volumeL ?? 0.25),
  };
}

export const RealGasView: React.FC<InstrumentViewProps> = ({ params }) => {
  const gp = toGasParams(params);
  const m = useMemo(() => computeRealGas(gp), [gp]);

  const w = 520;
  const h = 250;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const pMax = 260;
  const vx = (v: number) => padL + ((v - 0.08) / 1.44) * plotW;
  const py = (p: number) => padT + plotH - (Math.max(0, Math.min(pMax, p)) / pMax) * plotH;

  const idealPath = m.isothermIdeal.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${vx(pt.v).toFixed(1)} ${py(pt.p).toFixed(1)}`).join(' ');
  const realPath = m.isothermReal.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${vx(pt.v).toFixed(1)} ${py(pt.p).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Van der Waals real gas versus ideal gas pressure-volume isotherm">
          {[0, 65, 130, 195, 260].map((p) => (
            <g key={p}>
              <line x1={padL} y1={py(p)} x2={w - padR} y2={py(p)} stroke="#1e293b" strokeWidth="1" />
              <text x={padL - 6} y={py(p) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">{p}</text>
            </g>
          ))}
          {[0.2, 0.5, 0.8, 1.1, 1.4].map((v) => (
            <text key={v} x={vx(v)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">{v.toFixed(1)}L</text>
          ))}

          {/* Ideal gas curve */}
          <path d={idealPath} fill="none" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="1.6" />
          {/* Real Van der Waals curve */}
          <path d={realPath} fill="none" stroke="#38bdf8" strokeWidth="2.4" />

          {/* Current Volume comparison markers */}
          {gp.volumeL <= 1.5 && (
            <g>
              <line x1={vx(gp.volumeL)} y1={py(m.idealPAtm)} x2={vx(gp.volumeL)} y2={py(m.realPAtm)} stroke="#f59e0b" strokeWidth="1.5" />
              <circle cx={vx(gp.volumeL)} cy={py(m.idealPAtm)} r="4" fill="#94a3b8" stroke="#020617" strokeWidth="1.2" />
              <circle cx={vx(gp.volumeL)} cy={py(m.realPAtm)} r="5" fill="#38bdf8" stroke="#020617" strokeWidth="1.5" />
            </g>
          )}

          <text x={w - padR - 4} y={padT + 14} textAnchor="end" className="fill-sky-300 font-mono text-[9px]">
            {m.spec.name} ({m.spec.formula}) · T = {gp.temperatureK} K (T꜀ = {m.spec.criticalTK} K)
          </text>
          <text x={padL + 8} y={padT + 14} className="fill-slate-300 font-mono text-[8.5px]">
            Dashed = Ideal (PV=nRT) · Solid = Van der Waals
          </text>
        </svg>
      </div>

      {/* Z factor bar */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
        <span>Compressibility Z = PV / RT = <strong>{m.compressibilityZ.toFixed(3)}</strong></span>
        <span className={Math.abs(m.compressibilityZ - 1) <= 0.12 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
          {m.dominantEffect} ({m.deviationPct >= 0 ? '+' : ''}{m.deviationPct.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
};

export const RealGasControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const gp = toGasParams(params);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5">
        {(Object.keys(GAS_SPECS) as GasId[]).map((id) => (
          <button key={id} type="button" onClick={() => onChangeParams({ gasId: id })} className={`px-2.5 py-1.5 rounded-md border text-xs font-medium flex justify-between ${gp.gasId === id ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200' : 'border-slate-200 dark:border-[#232c40] hover:bg-slate-50 dark:hover:bg-[#1a2234]'}`}>
            <span>{GAS_SPECS[id].name}</span>
            <span className="font-mono text-[10px] opacity-75">{GAS_SPECS[id].formula}</span>
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="rg-t" className="font-medium">Temperature (T)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{gp.temperatureK} K</span>
        </div>
        <input id="rg-t" type="range" min={250} max={750} step={5} value={gp.temperatureK} onChange={(e) => onChangeParams({ temperatureK: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="rg-v" className="font-medium">Molar Volume (V / n)</label>
          <span className="font-mono font-semibold">{gp.volumeL.toFixed(2)} L/mol</span>
        </div>
        <input id="rg-v" type="range" min={0.1} max={1.5} step={0.02} value={gp.volumeL} onChange={(e) => onChangeParams({ volumeL: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateRealGasChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const gp = toGasParams(params);
  const z = Number(metrics.compressibilityZ ?? 0);

  const gasOk = gp.gasId === 'co2';
  const volOk = gp.volumeL <= 0.25;
  const zOk = Math.abs(z - 1) <= 0.08;
  const passed = gasOk && volOk && zOk;

  const misses: string[] = [];
  if (!gasOk) misses.push('Keep gas set to Carbon Dioxide (CO₂).');
  if (!volOk) misses.push(`Keep compressed molar volume V ≤ 0.25 L/mol (currently ${gp.volumeL.toFixed(2)} L).`);
  if (!zOk) misses.push(`Compressibility factor Z = ${z.toFixed(3)} (raise T so thermal energy balances a & b inside 0.92–1.08).`);

  return {
    passed,
    summary: passed
      ? `Near-ideal balance under high compression! At T = ${gp.temperatureK} K and V = ${gp.volumeL.toFixed(2)} L/mol, CO₂ reaches Z = ${z.toFixed(3)}.`
      : 'Molecular attractions or excluded volume still push CO₂ strongly away from PV = nRT.',
    misses,
    reflectionPrompt: 'Why can a real gas still obey Z ≈ 1 at a specific temperature even at high pressure (the Boyle temperature)?',
    expertReasoning:
      'Intermolecular attractions pull pressure down (Z < 1), while finite molecular volume pushes pressure up (Z > 1). Near the Boyle temperature, those two opposing errors cancel out cleanly—yielding deceptive ideal behavior despite intense compression.',
  };
}

export const realGasPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'chemistry-real-gas',
  subject: 'chemistry',
  name: 'Ideal vs Real Gas (Van der Waals) Lab',
  defaultParams: { gasId: 'co2', temperatureK: 310, volumeL: 0.25 },
  computeMetrics: (params) => {
    const m = computeRealGas(toGasParams(params));
    return {
      idealPAtm: m.idealPAtm,
      realPAtm: m.realPAtm,
      compressibilityZ: m.compressibilityZ,
      deviationPct: m.deviationPct,
      dominantEffect: m.dominantEffect,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'real-p', label: 'Real Pressure', value: Number(metrics.realPAtm ?? 0).toFixed(1), unit: 'atm', status: 'neutral' },
    { id: 'ideal-p', label: 'Ideal PV=nRT', value: Number(metrics.idealPAtm ?? 0).toFixed(1), unit: 'atm', status: 'neutral' },
    { id: 'z-fac', label: 'Compressibility (Z)', value: Number(metrics.compressibilityZ ?? 1).toFixed(3), status: Math.abs(Number(metrics.compressibilityZ ?? 1) - 1) <= 0.08 ? 'nominal' : 'warning' },
    { id: 'dev', label: 'Model Error', value: `${Number(metrics.deviationPct ?? 0) >= 0 ? '+' : ''}${Number(metrics.deviationPct ?? 0).toFixed(1)}`, unit: '%', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateRealGasChallenge(params, metrics),
  Component: RealGasView,
  ControlsComponent: RealGasControls,
};
