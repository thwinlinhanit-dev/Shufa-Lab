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
import { computeCarnotCycle, type CarnotParams } from './carnotMath';

function toCarnotParams(p: ParamMap): CarnotParams {
  return {
    hotTempK: Number(p.hotTempK ?? 800),
    coldTempK: Number(p.coldTempK ?? 300),
    heatInputKJ: Number(p.heatInputKJ ?? 350),
    irreversibilityPct: Number(p.irreversibilityPct ?? 15),
  };
}

export const CarnotEngineView: React.FC<InstrumentViewProps> = ({ params }) => {
  const cp = toCarnotParams(params);
  const m = useMemo(() => computeCarnotCycle(cp), [cp]);

  const maxV = Math.max(4, ...m.cycleLoop.map((pt) => pt.volumeL)) * 1.06;
  const maxP = Math.max(4, ...m.cycleLoop.map((pt) => pt.pressureAtm)) * 1.1;

  const px = (v: number) => 44 + (v / maxV) * 230;
  const py = (p: number) => 176 - (p / maxP) * 140;

  const loopPath = m.cycleLoop
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.volumeL).toFixed(1)} ${py(pt.pressureAtm).toFixed(1)}`)
    .join(' ') + ' Z';

  // Energy flow bars on right side (x: 315..500)
  const qInW = 140;
  const workW = qInW * (m.actualEfficiencyPct / 100);
  const qOutW = qInW - workW;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 212" className="w-full h-auto select-none" role="img" aria-label="Carnot cycle P-V indicator diagram and thermal energy Sankey balance">
          {/* Left: P-V Diagram */}
          <line x1="44" y1="26" x2="44" y2="176" stroke="#475569" strokeWidth="1.2" />
          <line x1="44" y1="176" x2="282" y2="176" stroke="#475569" strokeWidth="1.2" />
          <path d={loopPath} fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="2.2" />
          <text x="163" y="196" textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">Volume V (Work W = ∮ P dV)</text>
          <text x="48" y="20" className="fill-slate-300 font-mono text-[9.5px]">P–V Indicator Loop</text>
          <text x="163" y="114" textAnchor="middle" className="fill-sky-300 font-mono text-[10px] font-bold">
            W = {m.workOutputKJ.toFixed(0)} kJ
          </text>

          {/* Right: Reservoir Energy Balance */}
          <line x1="302" y1="20" x2="302" y2="192" stroke="#1e293b" strokeWidth="1" />
          <text x="318" y="24" className="fill-slate-300 font-mono text-[9.5px]">Energy &amp; Entropy Balance</text>

          <rect x="318" y="40" width={qInW} height="24" rx="3" fill="#f59e0b" opacity="0.88" />
          <text x="324" y="55" className="fill-slate-950 font-mono text-[9px] font-bold">
            QH = {cp.heatInputKJ.toFixed(0)} kJ @ {cp.hotTempK}K
          </text>

          <rect x="318" y="84" width={Math.max(6, workW)} height="24" rx="3" fill="#10b981" />
          <text x="324" y="99" className="fill-slate-950 font-mono text-[9px] font-bold">
            Work {m.workOutputKJ.toFixed(0)} kJ ({m.actualEfficiencyPct.toFixed(1)}%)
          </text>

          <rect x="318" y="124" width={Math.max(6, qOutW)} height="24" rx="3" fill="#38bdf8" opacity="0.8" />
          <text x="324" y="139" className="fill-slate-950 font-mono text-[9px] font-bold">
            QC Waste {m.rejectedHeatKJ.toFixed(0)} kJ @ {cp.coldTempK}K
          </text>

          <text x="318" y="172" className="fill-slate-400 font-mono text-[8.5px]">
            Carnot Limit ηC = {m.carnotEfficiencyPct.toFixed(1)}%
          </text>
          <text x="318" y="188" className={m.entropyGeneratedJK > 5 ? 'fill-rose-400 font-mono text-[8.5px]' : 'fill-emerald-400 font-mono text-[8.5px]'}>
            ΔS_univ = +{m.entropyGeneratedJK.toFixed(1)} J/K
          </text>
        </svg>
      </div>
    </div>
  );
};

export const CarnotEngineControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const cp = toCarnotParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="cn-th" className="font-medium">Hot Reservoir (TH)</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{cp.hotTempK} K</span></div>
        <input id="cn-th" type="range" min={400} max={1200} step={10} value={cp.hotTempK} onChange={(e) => onChangeParams({ hotTempK: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="cn-tc" className="font-medium">Cold Sink (TC)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{cp.coldTempK} K</span></div>
        <input id="cn-tc" type="range" min={200} max={450} step={5} value={cp.coldTempK} onChange={(e) => onChangeParams({ coldTempK: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="cn-q" className="font-medium">Heat Input (QH)</label><span className="font-mono font-semibold">{cp.heatInputKJ} kJ</span></div>
        <input id="cn-q" type="range" min={100} max={500} step={10} value={cp.heatInputKJ} onChange={(e) => onChangeParams({ heatInputKJ: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="cn-ir" className="font-medium">Friction / Irreversibility</label><span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{cp.irreversibilityPct}%</span></div>
        <input id="cn-ir" type="range" min={0} max={60} step={1} value={cp.irreversibilityPct} onChange={(e) => onChangeParams({ irreversibilityPct: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateCarnotChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const cp = toCarnotParams(params);
  const eta = Number(metrics.actualEfficiencyPct ?? 0);
  const work = Number(metrics.workOutputKJ ?? 0);

  const thOk = cp.hotTempK <= 950;
  const tcOk = cp.coldTempK >= 290;
  const etaOk = eta >= 52;
  const workOk = work >= 220;
  const passed = thOk && tcOk && etaOk && workOk;

  const misses: string[] = [];
  if (!thOk) misses.push(`Hot turbine temp is ${cp.hotTempK} K (exceeds 950 K alloy limit).`);
  if (!tcOk) misses.push(`Cold sink is ${cp.coldTempK} K (cannot chill below 290 K ambient cooling water).`);
  if (!etaOk) misses.push(`Actual thermal efficiency is ${eta.toFixed(1)}% (needs ≥ 52.0% by cutting friction/raising ΔT).`);
  if (!workOk) misses.push(`Net work output is ${work.toFixed(0)} kJ (needs ≥ 220 kJ).`);

  return {
    passed,
    summary: passed
      ? `Turbine spec cleared! Within a 950 K / 290 K thermal span, minimizing irreversibility yielded ${eta.toFixed(1)}% thermal efficiency and ${work.toFixed(0)} kJ useful work.`
      : 'Cycle either violates turbine thermal limits or loses too much exergy to cold-sink rejection and friction.',
    misses,
    reflectionPrompt: 'Why can no power plant convert 100% of heat into mechanical work—even with zero piston friction?',
    expertReasoning:
      'Heat carrying thermal energy ΔQ enters at entropy ΔS = QH/TH. Because cyclic engines cannot accumulate entropy, every joule of entropy entering must leave to a cold sink at TC (QC ≥ TC·QH/TH). Only by dropping TC → 0 K could efficiency ever reach 100%.',
  };
}

export const carnotEnginePlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'physics-carnot-engine',
  subject: 'physics',
  name: 'Carnot Heat Engine & Entropy Lab',
  defaultParams: { hotTempK: 800, coldTempK: 300, heatInputKJ: 350, irreversibilityPct: 15 },
  computeMetrics: (params) => {
    const m = computeCarnotCycle(toCarnotParams(params));
    return {
      carnotEfficiencyPct: m.carnotEfficiencyPct,
      actualEfficiencyPct: m.actualEfficiencyPct,
      workOutputKJ: m.workOutputKJ,
      rejectedHeatKJ: m.rejectedHeatKJ,
      entropyGeneratedJK: m.entropyGeneratedJK,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'eta-c', label: 'Carnot Ceiling', value: Number(metrics.carnotEfficiencyPct ?? 0).toFixed(1), unit: '%', status: 'neutral' },
    { id: 'eta-a', label: 'Actual Efficiency', value: Number(metrics.actualEfficiencyPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.actualEfficiencyPct ?? 0) >= 52 ? 'nominal' : 'warning' },
    { id: 'work', label: 'Net Work (W)', value: Number(metrics.workOutputKJ ?? 0).toFixed(0), unit: 'kJ', status: Number(metrics.workOutputKJ ?? 0) >= 220 ? 'nominal' : 'neutral' },
    { id: 'ds', label: 'Entropy Created', value: `+${Number(metrics.entropyGeneratedJK ?? 0).toFixed(1)}`, unit: 'J/K', status: Number(metrics.entropyGeneratedJK ?? 0) > 60 ? 'critical' : 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateCarnotChallenge(params, metrics),
  Component: CarnotEngineView,
  ControlsComponent: CarnotEngineControls,
};
