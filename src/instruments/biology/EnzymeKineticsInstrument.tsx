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
import {
  computeEnzymeKinetics,
  type EnzymeParams,
  type EnzymeViewMode,
  type InhibitionType,
} from './enzymeMath';

function toEnzParams(p: ParamMap): EnzymeParams {
  const raw = String(p.inhibition ?? 'competitive');
  const inhibition: InhibitionType =
    raw === 'none' || raw === 'noncompetitive' || raw === 'uncompetitive' ? raw : 'competitive';
  return {
    inhibition,
    inhibitorMm: Number(p.inhibitorMm ?? 4),
    substrateMm: Number(p.substrateMm ?? 10),
    viewMode: (p.viewMode === 'lb' ? 'lb' : 'mm') as EnzymeViewMode,
  };
}

export const EnzymeKineticsView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const ep = toEnzParams(params);
  const m = useMemo(() => computeEnzymeKinetics(ep), [ep]);

  const w = 520;
  const h = 246;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const sx = (s: number) => padL + (s / 50) * plotW;
  const vy = (v: number) => padT + plotH - (v / 110) * plotH;

  const basePath = m.curveBaseline.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.s).toFixed(1)} ${vy(pt.v).toFixed(1)}`).join(' ');
  const inhPath = m.curveInhibited.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.s).toFixed(1)} ${vy(pt.v).toFixed(1)}`).join(' ');

  // Lineweaver-Burk coords: x = 1/[S] in [-0.25, 0.55], y = 1/v in [0, 0.08]
  const lx = (invS: number) => padL + ((invS + 0.25) / 0.8) * plotW;
  const ly = (invV: number) => padT + plotH - (invV / 0.09) * plotH;
  const lbLine = (vm: number, km: number) => {
    const x1 = -1 / km;
    const x2 = 0.52;
    const y1 = 0;
    const y2 = 1 / vm + (km / vm) * x2;
    return { x1: lx(Math.max(-0.24, x1)), y1: ly(Math.max(0, y1)), x2: lx(x2), y2: ly(Math.min(0.09, y2)) };
  };
  const lbBase = lbLine(m.vmaxTrue, m.kmTrue);
  const lbInh = lbLine(m.appVmax, m.appKm);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {ep.viewMode === 'mm'
            ? 'Reaction velocity v([S]) vs uninhibited baseline (dashed)'
            : 'Lineweaver-Burk double-reciprocal plot (1/v vs 1/[S])'}
        </div>
        <div className="inline-flex rounded-md border border-slate-200 dark:border-[#232c40] overflow-hidden text-xs">
          <button type="button" onClick={() => onChangeParams({ viewMode: 'mm' })} className={`px-3 py-1 font-medium ${ep.viewMode === 'mm' ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950' : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'}`}>
            Hyperbola
          </button>
          <button type="button" onClick={() => onChangeParams({ viewMode: 'lb' })} className={`px-3 py-1 font-medium border-l border-slate-200 dark:border-[#232c40] ${ep.viewMode === 'lb' ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950' : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'}`}>
            Lineweaver-Burk
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        {ep.viewMode === 'mm' ? (
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Michaelis-Menten enzyme velocity curve">
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line x1={padL} y1={vy(v)} x2={w - padR} y2={vy(v)} stroke={v === 100 ? '#475569' : '#1e293b'} strokeDasharray={v === 100 ? '4 4' : undefined} strokeWidth="1" />
                <text x={padL - 6} y={vy(v) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">{v}</text>
              </g>
            ))}
            {[0, 10, 20, 30, 40, 50].map((s) => (
              <text key={s} x={sx(s)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">{s} mM</text>
            ))}

            <path d={basePath} fill="none" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="1.5" />
            <path d={inhPath} fill="none" stroke="#10b981" strokeWidth="2.4" />

            {/* Apparent Vmax asymptote */}
            <line x1={padL} y1={vy(m.appVmax)} x2={w - padR} y2={vy(m.appVmax)} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.65" />
            <text x={w - padR - 4} y={vy(m.appVmax) - 4} textAnchor="end" className="fill-amber-300 font-mono text-[8.5px]">
              Vmax′ = {m.appVmax.toFixed(1)}
            </text>

            {/* Current [S] marker */}
            <circle cx={sx(ep.substrateMm)} cy={vy(m.velocity)} r="5" fill="#38bdf8" stroke="#020617" strokeWidth="1.5" />
          </svg>
        ) : (
          <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Lineweaver-Burk reciprocal enzyme kinetics plot">
            {/* Axes x=0 and y=0 */}
            <line x1={lx(0)} y1={padT} x2={lx(0)} y2={padT + plotH} stroke="#64748b" strokeWidth="1.2" />
            <line x1={padL} y1={ly(0)} x2={w - padR} y2={ly(0)} stroke="#64748b" strokeWidth="1.2" />

            <line x1={lbBase.x1} y1={lbBase.y1} x2={lbBase.x2} y2={lbBase.y2} stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="1.6" />
            <line x1={lbInh.x1} y1={lbInh.y1} x2={lbInh.x2} y2={lbInh.y2} stroke="#10b981" strokeWidth="2.4" />

            <circle cx={lx(0)} cy={ly(1 / m.appVmax)} r="4" fill="#f59e0b" />
            <text x={lx(0) + 7} y={ly(1 / m.appVmax) - 4} className="fill-amber-300 font-mono text-[8.5px]">1/Vmax′ = {(1 / m.appVmax).toFixed(3)}</text>
            <text x={padL + plotW / 2} y={h - 10} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">1 / [S] (mM⁻¹) · X-intercept = −1/Km′</text>
          </svg>
        )}
      </div>
    </div>
  );
};

export const EnzymeKineticsControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const ep = toEnzParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-xs font-medium">Inhibition Mechanism</div>
        <div className="grid grid-cols-2 gap-1.5">
          {([
            ['none', 'None'],
            ['competitive', 'Competitive'],
            ['noncompetitive', 'Non-comp.'],
            ['uncompetitive', 'Uncomp.'],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => onChangeParams({ inhibition: id })} className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${ep.inhibition === id ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200' : 'border-slate-200 dark:border-[#232c40] hover:bg-slate-50 dark:hover:bg-[#1a2234]'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="enz-s" className="font-medium">Substrate [S]</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{ep.substrateMm.toFixed(1)} mM</span>
        </div>
        <input id="enz-s" type="range" min={0.5} max={50} step={0.5} value={ep.substrateMm} onChange={(e) => onChangeParams({ substrateMm: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="enz-i" className="font-medium">Inhibitor [I]</label>
          <span className="font-mono font-semibold">{ep.inhibitorMm.toFixed(1)} mM</span>
        </div>
        <input id="enz-i" type="range" min={0} max={10} step={0.5} value={ep.inhibitorMm} onChange={(e) => onChangeParams({ inhibitorMm: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateEnzymeChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const ep = toEnzParams(params);
  const pct = Number(metrics.pctOfVmax ?? 0);
  const inhOk = ep.inhibitorMm >= 4.0;
  const speedOk = pct >= 72;
  const passed = inhOk && speedOk;

  const misses: string[] = [];
  if (!inhOk) misses.push(`Keep inhibitor concentration [I] ≥ 4.0 mM (currently ${ep.inhibitorMm.toFixed(1)} mM).`);
  if (!speedOk) misses.push(`Reaction speed is ${pct.toFixed(1)}% of Vmax (needs ≥ 72%—only Competitive inhibition can be overcome by flooding [S]!).`);

  return {
    passed,
    summary: passed
      ? `Substrate saturation overcame the competitive blocker! With [I] = ${ep.inhibitorMm.toFixed(1)} mM and [S] = ${ep.substrateMm.toFixed(1)} mM, rate hit ${pct.toFixed(1)}% of Vmax.`
      : 'Velocity remains suppressed—noncompetitive/uncompetitive inhibitors cap Vmax permanently regardless of [S].',
    misses,
    reflectionPrompt: 'Why does hospital ethanol therapy work as an emergency antidote for methanol poisoning?',
    expertReasoning:
      'Ethanol binds competitively to the active site of alcohol dehydrogenase. Flooding the bloodstream with harmless ethanol outcompetes toxic methanol by raising apparent Km, slowing toxic formaldehyde production while the kidneys clear methanol safely.',
  };
}

export const enzymeKineticsPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'biology-enzyme-kinetics',
  subject: 'biology',
  name: 'Michaelis-Menten Enzyme Kinetics Lab',
  defaultParams: { inhibition: 'competitive', inhibitorMm: 4, substrateMm: 10, viewMode: 'mm' },
  computeMetrics: (params) => {
    const m = computeEnzymeKinetics(toEnzParams(params));
    return {
      velocity: m.velocity,
      appVmax: m.appVmax,
      appKm: m.appKm,
      pctOfVmax: m.pctOfVmax,
      recoveryPct: m.recoveryPct,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'vel', label: 'Reaction Rate (v)', value: Number(metrics.velocity ?? 0).toFixed(1), unit: 'μmol/m', status: Number(metrics.pctOfVmax ?? 0) >= 72 ? 'nominal' : 'neutral' },
    { id: 'vmax', label: 'Apparent Vmax', value: Number(metrics.appVmax ?? 100).toFixed(1), status: Number(metrics.appVmax ?? 100) < 95 ? 'warning' : 'nominal' },
    { id: 'km', label: 'Apparent Km', value: Number(metrics.appKm ?? 5).toFixed(1), unit: 'mM', status: 'neutral' },
    { id: 'pct', label: '% of True Vmax', value: Number(metrics.pctOfVmax ?? 0).toFixed(1), unit: '%', status: Number(metrics.pctOfVmax ?? 0) >= 72 ? 'nominal' : 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateEnzymeChallenge(params, metrics),
  Component: EnzymeKineticsView,
  ControlsComponent: EnzymeKineticsControls,
};
