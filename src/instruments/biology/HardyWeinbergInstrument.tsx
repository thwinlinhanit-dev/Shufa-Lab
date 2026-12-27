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
import { simulatePopulationGenetics, type PopGenParams } from './hardyWeinbergMath';

function toPopParams(p: ParamMap): PopGenParams {
  return {
    wAA: Number(p.wAA ?? 0.85),
    wAa: Number(p.wAa ?? 1.0),
    waa: Number(p.waa ?? 0.25),
    popSizeN: Number(p.popSizeN ?? 600),
    initQ: Number(p.initQ ?? 0.4),
  };
}

export const HardyWeinbergView: React.FC<InstrumentViewProps> = ({ params }) => {
  const gp = toPopParams(params);
  const m = useMemo(() => simulatePopulationGenetics(gp), [gp]);

  const w = 520;
  const h = 238;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const gx = (gen: number) => padL + (gen / 60) * plotW;
  const qy = (q: number) => padT + plotH - q * plotH;

  const detPath = m.trajectory.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${gx(pt.gen).toFixed(1)} ${qy(pt.detQ).toFixed(1)}`).join(' ');
  const driftPath = m.trajectory.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${gx(pt.gen).toFixed(1)} ${qy(pt.driftQ).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Allele frequency q trajectory under selection and genetic drift">
          {[0, 0.25, 0.5, 0.75, 1].map((q) => (
            <g key={q}>
              <line x1={padL} y1={qy(q)} x2={w - padR} y2={qy(q)} stroke="#1e293b" strokeWidth="1" />
              <text x={padL - 6} y={qy(q) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
                {q.toFixed(2)}
              </text>
            </g>
          ))}
          {[0, 15, 30, 45, 60].map((g) => (
            <text key={g} x={gx(g)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">
              Gen {g}
            </text>
          ))}

          {/* Theoretical balancing equilibrium line */}
          {m.theoreticalEqQ !== null && (
            <g>
              <line x1={padL} y1={qy(m.theoreticalEqQ)} x2={w - padR} y2={qy(m.theoreticalEqQ)} stroke="#10b981" strokeDasharray="4 4" strokeWidth="1.2" opacity="0.7" />
              <text x={w - padR - 4} y={qy(m.theoreticalEqQ) - 4} textAnchor="end" className="fill-emerald-300 font-mono text-[8.5px]">
                q* = {m.theoreticalEqQ.toFixed(3)}
              </text>
            </g>
          )}

          {/* Deterministic infinite-N selection curve */}
          <path d={detPath} fill="none" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="1.7" />
          {/* Wright-Fisher finite-N trajectory */}
          <path d={driftPath} fill="none" stroke="#38bdf8" strokeWidth="2.3" />

          <text x={padL + 8} y={padT + 14} className="fill-slate-300 font-mono text-[8.5px]">
            Dashed = Infinite-N Selection · Solid = Finite N ({gp.popSizeN}) + Drift
          </text>
        </svg>
      </div>

      {/* Hardy-Weinberg Genotype Bar */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono space-y-1.5">
        <div className="flex justify-between">
          <span>Final Genotype Pool (p² AA / 2pq Aa / q² aa)</span>
          <span className="font-semibold">q = {m.driftFinalQ.toFixed(3)}</span>
        </div>
        {(() => {
          const q = m.driftFinalQ;
          const p = 1 - q;
          return (
            <div className="h-2.5 rounded overflow-hidden flex bg-slate-200 dark:bg-[#1a2234]">
              <div className="bg-sky-500 h-full" style={{ width: `${p * p * 100}%` }} title={`AA ${(p * p * 100).toFixed(1)}%`} />
              <div className="bg-emerald-500 h-full" style={{ width: `${2 * p * q * 100}%` }} title={`Aa ${(2 * p * q * 100).toFixed(1)}%`} />
              <div className="bg-rose-500 h-full" style={{ width: `${q * q * 100}%` }} title={`aa ${(q * q * 100).toFixed(1)}%`} />
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export const HardyWeinbergControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const gp = toPopParams(params);
  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hw-waa2" className="font-medium">Heterozygote Fitness (wAa)</label><span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{gp.wAa.toFixed(2)}</span></div>
        <input id="hw-waa2" type="range" min={0.6} max={1.15} step={0.01} value={gp.wAa} onChange={(e) => onChangeParams({ wAa: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hw-waa1" className="font-medium">Dominant Fitness (wAA)</label><span className="font-mono font-semibold">{gp.wAA.toFixed(2)}</span></div>
        <input id="hw-waa1" type="range" min={0.6} max={1.05} step={0.01} value={gp.wAA} onChange={(e) => onChangeParams({ wAA: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hw-waa3" className="font-medium">Recessive Fitness (waa)</label><span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{gp.waa.toFixed(2)}</span></div>
        <input id="hw-waa3" type="range" min={0.05} max={1.05} step={0.05} value={gp.waa} onChange={(e) => onChangeParams({ waa: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="hw-n" className="font-medium">Population Size (N)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{gp.popSizeN}</span></div>
        <input id="hw-n" type="range" min={20} max={1500} step={20} value={gp.popSizeN} onChange={(e) => onChangeParams({ popSizeN: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateHardyWeinbergChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const gp = toPopParams(params);
  const detQ = Number(metrics.detFinalQ ?? 0);
  const driftQ = Number(metrics.driftFinalQ ?? 0);
  const bal = Boolean(metrics.isBalancingSelection ?? false);

  const constraintsOk = gp.waa <= 0.3 && gp.wAA <= 0.88;
  const polyOk = bal && detQ >= 0.12 && detQ <= 0.32 && driftQ >= 0.1 && driftQ <= 0.35;
  const passed = constraintsOk && polyOk;

  const misses: string[] = [];
  if (!constraintsOk) misses.push('Keep disease burden realistic: waa ≤ 0.30 and wAA ≤ 0.88.');
  if (!bal) misses.push('Carrier heterozygotes must out-survive both homozygotes (wAa > wAA and wAa > waa).');
  if (!polyOk) misses.push(`Recessive allele settled at q = ${driftQ.toFixed(3)} (must stabilize polymorphism inside 0.10–0.35 without drifting out).`);

  return {
    passed,
    summary: passed
      ? `Balanced polymorphism preserved! Carrier advantage (wAa = ${gp.wAa.toFixed(2)}) in N = ${gp.popSizeN} locks recessive allele near q = ${driftQ.toFixed(3)} despite harsh aa selection.`
      : 'Recessive allele either purged by directional selection or scrambled away by small-population genetic drift.',
    misses,
    reflectionPrompt: 'Why has the severe sickle-cell allele persisted at 10–20% frequency across malaria-endemic regions for millennia instead of disappearing?',
    expertReasoning:
      'Heterozygote carriers (Aa) resist severe malaria better than AA while avoiding sickle-cell crisis seen in aa (wAa > wAA > waa). Because Aa individuals carry one copy of each allele, balancing selection dynamically protects q at equilibrium q* = s₁/(s₁ + s₂).',
  };
}

export const hardyWeinbergPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'biology-hardy-weinberg',
  subject: 'biology',
  name: 'Hardy-Weinberg Selection & Drift Simulator',
  defaultParams: { wAA: 0.85, wAa: 1.0, waa: 0.25, popSizeN: 600, initQ: 0.4 },
  computeMetrics: (params) => {
    const m = simulatePopulationGenetics(toPopParams(params));
    return {
      detFinalQ: m.detFinalQ,
      driftFinalQ: m.driftFinalQ,
      isBalancingSelection: m.isBalancingSelection,
      theoreticalEqQ: m.theoreticalEqQ ?? -1,
      driftFixedOrLost: m.driftFixedOrLost,
      regimeLabel: m.regimeLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'regime', label: 'Evolution Regime', value: String(metrics.regimeLabel ?? '—'), status: String(metrics.regimeLabel) === 'Balancing Polymorphism' ? 'nominal' : 'warning' },
    { id: 'q-fin', label: 'Final Recessive (q)', value: Number(metrics.driftFinalQ ?? 0).toFixed(3), status: 'neutral' },
    { id: 'q-eq', label: 'Eq. Target (q*)', value: Number(metrics.theoreticalEqQ ?? -1) >= 0 ? Number(metrics.theoreticalEqQ).toFixed(3) : 'None (0/1)', status: 'neutral' },
    { id: 'het', label: 'Carrier Share (2pq)', value: `${(2 * Number(metrics.driftFinalQ ?? 0) * (1 - Number(metrics.driftFinalQ ?? 0)) * 100).toFixed(1)}`, unit: '%', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateHardyWeinbergChallenge(params, metrics),
  Component: HardyWeinbergView,
  ControlsComponent: HardyWeinbergControls,
};
