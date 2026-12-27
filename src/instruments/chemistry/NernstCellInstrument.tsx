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
import { computeNernstCell, type CellMode, type NernstParams } from './nernstMath';

function toNernstParams(p: ParamMap): NernstParams {
  return {
    cellMode: (p.cellMode === 'concentration' ? 'concentration' : 'daniell') as CellMode,
    anodeLogM: Number(p.anodeLogM ?? 0),
    cathodeLogM: Number(p.cathodeLogM ?? 0),
    temperatureK: Number(p.temperatureK ?? 298.15),
  };
}

function formatM(m: number): string {
  return m >= 0.1 ? `${m.toFixed(2)} M` : m >= 0.01 ? `${m.toFixed(3)} M` : `${m.toExponential(1)} M`;
}

export const NernstCellView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const np = toNernstParams(params);
  const m = useMemo(() => computeNernstCell(np), [np]);

  const w = 520;
  const h = 238;
  const padL = 50;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vMin = np.cellMode === 'daniell' ? 0.85 : -0.16;
  const vMax = np.cellMode === 'daniell' ? 1.35 : 0.16;
  const qx = (lq: number) => padL + ((lq + 4) / 8) * plotW;
  const vy = (v: number) => padT + plotH - ((v - vMin) / (vMax - vMin)) * plotH;

  const linePath = m.sweepCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${qx(pt.logQ).toFixed(1)} ${vy(pt.voltageV).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {np.cellMode === 'daniell'
            ? 'Daniell Cell: Zn(s) | Zn²⁺ || Cu²⁺ | Cu(s) · E° = +1.10 V'
            : 'Concentration Cell: Cu(s) | Cu²⁺(dilute) || Cu²⁺(conc) | Cu(s) · E° = 0.00 V'}
        </div>
        <div className="inline-flex rounded-md border border-slate-200 dark:border-[#232c40] overflow-hidden text-xs">
          <button type="button" onClick={() => onChangeParams({ cellMode: 'daniell' })} className={`px-3 py-1 font-medium ${np.cellMode === 'daniell' ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950' : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'}`}>Daniell Cell</button>
          <button type="button" onClick={() => onChangeParams({ cellMode: 'concentration' })} className={`px-3 py-1 font-medium border-l border-slate-200 dark:border-[#232c40] ${np.cellMode === 'concentration' ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950' : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'}`}>Conc. Cell</button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Nernst potential voltage versus logarithmic reaction quotient Q">
          {/* Standard E° line */}
          <line x1={padL} y1={vy(m.eStandardV)} x2={w - padR} y2={vy(m.eStandardV)} stroke="#475569" strokeDasharray="4 4" strokeWidth="1" />
          <line x1={qx(0)} y1={padT} x2={qx(0)} y2={padT + plotH} stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />

          {[-4, -2, 0, 2, 4].map((lq) => (
            <text key={lq} x={qx(lq)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">
              10^{lq}
            </text>
          ))}
          {[0, 0.5, 1].map((frac) => {
            const val = vMin + frac * (vMax - vMin);
            return (
              <text key={frac} x={padL - 6} y={vy(val) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
                {val.toFixed(2)}V
              </text>
            );
          })}

          <path d={linePath} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
          <circle cx={qx(0)} cy={vy(m.eStandardV)} r="4" fill="#94a3b8" stroke="#020617" strokeWidth="1.2" />
          <circle cx={qx(Math.max(-4, Math.min(4, m.logQ)))} cy={vy(Math.max(vMin, Math.min(vMax, m.voltageV)))} r="5.5" fill={m.isSpontaneous ? '#10b981' : '#f43f5e'} stroke="#020617" strokeWidth="1.5" />

          <text x={padL + 8} y={padT + 12} className="fill-slate-300 font-mono text-[8.5px]">
            Slope = −{m.slopeMvPerDecade.toFixed(1)} mV / decade of Q
          </text>
          <text x={w - padR - 4} y={padT + 12} textAnchor="end" className={m.isSpontaneous ? 'fill-emerald-300 font-mono text-[9px] font-semibold' : 'fill-rose-400 font-mono text-[9px] font-semibold'}>
            E_cell = {m.voltageV >= 0 ? '+' : ''}{m.voltageV.toFixed(3)} V
          </text>
        </svg>
      </div>

      {/* Half-cell concentration summary */}
      <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono">
        <div>
          <span className="text-slate-500 dark:text-slate-400">Anode [Oxidation]: </span>
          <strong>{formatM(m.anodeM)}</strong>
        </div>
        <div className="text-right">
          <span className="text-slate-500 dark:text-slate-400">Cathode [Reduction]: </span>
          <strong>{formatM(m.cathodeM)}</strong>
        </div>
      </div>
    </div>
  );
};

export const NernstCellControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const np = toNernstParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="nr-an" className="font-medium">Anode log₁₀[M] (Products)</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{formatM(Math.pow(10, np.anodeLogM))}</span></div>
        <input id="nr-an" type="range" min={-3.5} max={0.3} step={0.1} value={np.anodeLogM} onChange={(e) => onChangeParams({ anodeLogM: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="nr-ca" className="font-medium">Cathode log₁₀[M] (Reactants)</label><span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{formatM(Math.pow(10, np.cathodeLogM))}</span></div>
        <input id="nr-ca" type="range" min={-3.5} max={0.3} step={0.1} value={np.cathodeLogM} onChange={(e) => onChangeParams({ cathodeLogM: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="nr-t" className="font-medium">Temperature (T)</label><span className="font-mono font-semibold">{np.temperatureK.toFixed(0)} K</span></div>
        <input id="nr-t" type="range" min={273} max={350} step={1} value={np.temperatureK} onChange={(e) => onChangeParams({ temperatureK: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateNernstChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const np = toNernstParams(params);
  const v = Number(metrics.voltageV ?? 0);
  const modeOk = np.cellMode === 'concentration';
  const vOk = v >= 0.08;
  const passed = modeOk && vOk;

  const misses: string[] = [];
  if (!modeOk) misses.push('Switch to Concentration Cell mode (identical Cu/Cu²⁺ electrodes with E° = 0.00 V).');
  if (!vOk) misses.push(`Cell voltage is ${v.toFixed(3)} V (generate ≥ +0.080 V purely from ion concentration gradient).`);

  return {
    passed,
    summary: passed
      ? `Voltage from pure entropy! With E° = 0.00 V, a ${Math.round(1 / Math.max(1e-6, Number(metrics.reactionQ)))}× concentration gradient generates +${v.toFixed(3)} V (ΔG = ${Number(metrics.deltaGKJ).toFixed(1)} kJ/mol).`
      : 'Concentration difference is still too small (or mode is not Concentration Cell).',
    misses,
    reflectionPrompt: 'How can two identical copper electrodes in copper sulfate produce electricity when their standard cell potential E° is zero?',
    expertReasoning:
      'Mixing concentrated and dilute solutions increases total entropy (ΔG = RT ln Q < 0 when Q < 1). Electrons flow from the dilute anode—dissolving Cu to raise low Cu²⁺—to plate onto the concentrated cathode until both half-cells reach identical concentration (Q = 1, E = 0).',
  };
}

export const nernstCellPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'chemistry-nernst-cell',
  subject: 'chemistry',
  name: 'Nernst Electrochemistry & Concentration Cell',
  defaultParams: { cellMode: 'daniell', anodeLogM: 0, cathodeLogM: 0, temperatureK: 298.15 },
  computeMetrics: (params) => {
    const m = computeNernstCell(toNernstParams(params));
    return {
      voltageV: m.voltageV,
      deltaGKJ: m.deltaGKJ,
      reactionQ: m.reactionQ,
      slopeMvPerDecade: m.slopeMvPerDecade,
      isSpontaneous: m.isSpontaneous,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'volt', label: 'Cell Voltage (E)', value: `${Number(metrics.voltageV ?? 0) >= 0 ? '+' : ''}${Number(metrics.voltageV ?? 0).toFixed(3)}`, unit: 'V', status: Number(metrics.voltageV ?? 0) > 0 ? 'nominal' : 'critical' },
    { id: 'dg', label: 'Free Energy (ΔG)', value: Number(metrics.deltaGKJ ?? 0).toFixed(1), unit: 'kJ/mol', status: Number(metrics.deltaGKJ ?? 0) < 0 ? 'nominal' : 'warning' },
    { id: 'q', label: 'Quotient (Q)', value: Number(metrics.reactionQ ?? 1).toExponential(1), status: 'neutral' },
    { id: 'slope', label: 'Nernst Slope', value: Number(metrics.slopeMvPerDecade ?? 29.6).toFixed(1), unit: 'mV/dec', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateNernstChallenge(params, metrics),
  Component: NernstCellView,
  ControlsComponent: NernstCellControls,
};
