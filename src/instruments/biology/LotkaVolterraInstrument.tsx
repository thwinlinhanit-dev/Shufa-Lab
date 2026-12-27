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
  simulateRosenzweigMacArthur,
  type LotkaParams,
  type LotkaViewMode,
} from './lotkaVolterraMath';

function toLotkaParams(p: ParamMap): LotkaParams {
  return {
    carryingCapacity: Number(p.carryingCapacity ?? 9.5),
    attackRate: Number(p.attackRate ?? 0.4),
    predatorMortality: Number(p.predatorMortality ?? 0.4),
    viewMode: (p.viewMode === 'phase' ? 'phase' : 'time') as LotkaViewMode,
  };
}

export const LotkaVolterraView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const lp = toLotkaParams(params);
  const sim = useMemo(() => simulateRosenzweigMacArthur(lp), [lp]);

  const w = 520;
  const h = 250;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const yMax = Math.max(12, Math.ceil(Math.max(sim.maxPrey, sim.maxPredator * 2.2) / 4) * 4);
  const preyToY = (v: number) => padT + plotH - (v / yMax) * plotH;
  const tToX = (t: number) => padL + (t / 100) * plotW;

  const preyPath = sim.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${tToX(pt.t).toFixed(1)} ${preyToY(pt.prey).toFixed(1)}`)
    .join(' ');
  const predPath = sim.points
    .map(
      (pt, i) =>
        `${i === 0 ? 'M' : 'L'} ${tToX(pt.t).toFixed(1)} ${preyToY(pt.predator * 2).toFixed(1)}`
    )
    .join(' ');

  // Phase plane scales
  const phaseXMax = Math.max(14, Math.ceil((Math.max(sim.maxPrey, lp.carryingCapacity) * 1.05) / 4) * 4);
  const phaseYMax = Math.max(8, Math.ceil((Math.max(sim.maxPredator, sim.eqPredator) * 1.3) / 2) * 2);
  const px = (x: number) => padL + (x / phaseXMax) * plotW;
  const py = (y: number) => padT + plotH - (y / phaseYMax) * plotH;

  const orbitPath = sim.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.prey).toFixed(1)} ${py(pt.predator).toFixed(1)}`)
    .join(' ');

  // Prey nullcline curve y = (r/a)(1 - x/K)(1 + a*h*x)
  const preyIsoPath = Array.from({ length: 60 }, (_, i) => {
    const x = (i / 59) * Math.min(phaseXMax, lp.carryingCapacity);
    const y = (0.8 / lp.attackRate) * (1 - x / lp.carryingCapacity) * (1 + lp.attackRate * 0.5 * x);
    return `${i === 0 ? 'M' : 'L'} ${px(x).toFixed(1)} ${py(Math.max(0, y)).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {lp.viewMode === 'time'
            ? 'Population trajectory (lynx scaled 2× for visual clarity)'
            : 'Phase-plane orbit with predator & prey nullclines'}
        </div>
        <div className="inline-flex rounded-md border border-slate-200 dark:border-[#232c40] overflow-hidden text-xs">
          <button
            type="button"
            onClick={() => onChangeParams({ viewMode: 'time' })}
            className={`px-3 py-1 font-medium transition-colors whitespace-nowrap ${
              lp.viewMode === 'time'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161e2b]'
            }`}
          >
            Time Series
          </button>
          <button
            type="button"
            onClick={() => onChangeParams({ viewMode: 'phase' })}
            className={`px-3 py-1 font-medium transition-colors whitespace-nowrap border-l border-slate-200 dark:border-[#232c40] ${
              lp.viewMode === 'phase'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#161e2b]'
            }`}
          >
            Phase Plane
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        {lp.viewMode === 'time' ? (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Rosenzweig-MacArthur predator and prey population time series"
          >
            {/* Survival floor bands */}
            <rect
              x={padL}
              y={preyToY(0.75)}
              width={plotW}
              height={Math.max(2, padT + plotH - preyToY(0.75))}
              fill="rgba(244,63,94,0.16)"
            />
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padT + plotH - frac * plotH;
              const val = Math.round(frac * yMax);
              return (
                <g key={frac}>
                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1e293b" strokeWidth="1" />
                  <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[9px]">
                    {val}
                  </text>
                </g>
              );
            })}
            {[0, 25, 50, 75, 100].map((tick) => (
              <text
                key={tick}
                x={tToX(tick)}
                y={h - 12}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[9px]"
              >
                {tick}y
              </text>
            ))}

            {/* Carrying capacity dashed guide */}
            {lp.carryingCapacity <= yMax && (
              <g>
                <line
                  x1={padL}
                  y1={preyToY(lp.carryingCapacity)}
                  x2={w - padR}
                  y2={preyToY(lp.carryingCapacity)}
                  stroke="#38bdf8"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                  opacity="0.45"
                />
                <text
                  x={w - padR - 4}
                  y={preyToY(lp.carryingCapacity) - 4}
                  textAnchor="end"
                  className="fill-sky-300 font-mono text-[8.5px]"
                >
                  K = {lp.carryingCapacity.toFixed(1)}
                </text>
              </g>
            )}

            <path d={preyPath} fill="none" stroke="#10b981" strokeWidth="2.2" />
            <path d={predPath} fill="none" stroke="#f59e0b" strokeWidth="2" />

            {/* Legend */}
            <g transform={`translate(${padL + 8}, ${padT + 8})`}>
              <line x1="0" y1="4" x2="14" y2="4" stroke="#10b981" strokeWidth="2.2" />
              <text x="18" y="7" className="fill-emerald-300 font-mono text-[9px]">Prey (hares)</text>
              <line x1="94" y1="4" x2="108" y2="4" stroke="#f59e0b" strokeWidth="2" />
              <text x="112" y="7" className="fill-amber-300 font-mono text-[9px]">Predator (lynx ×2)</text>
            </g>
          </svg>
        ) : (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Phase plane portrait of predator versus prey density"
          >
            {/* Grid */}
            <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#1e293b" strokeWidth="1" />
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <text
                  x={padL - 6}
                  y={padT + plotH - f * plotH + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[9px]"
                >
                  {(f * phaseYMax).toFixed(1)}
                </text>
                <text
                  x={padL + f * plotW}
                  y={h - 12}
                  textAnchor="middle"
                  className="fill-slate-400 font-mono text-[9px]"
                >
                  {(f * phaseXMax).toFixed(0)}
                </text>
              </g>
            ))}

            {/* Prey nullcline */}
            <path d={preyIsoPath} fill="none" stroke="#10b981" strokeWidth="1.4" strokeDasharray="5 4" opacity="0.7" />
            {/* Predator vertical nullcline x* */}
            {sim.eqPrey <= phaseXMax && (
              <line
                x1={px(sim.eqPrey)}
                y1={padT}
                x2={px(sim.eqPrey)}
                y2={padT + plotH}
                stroke="#f59e0b"
                strokeWidth="1.4"
                strokeDasharray="5 4"
                opacity="0.75"
              />
            )}

            {/* Orbit trajectory */}
            <path d={orbitPath} fill="none" stroke="#38bdf8" strokeWidth="2" opacity="0.92" />

            {/* Equilibrium point */}
            {sim.eqPrey <= phaseXMax && sim.eqPredator >= 0 && sim.eqPredator <= phaseYMax && (
              <circle
                cx={px(sim.eqPrey)}
                cy={py(sim.eqPredator)}
                r="4.5"
                fill={sim.isUnstable ? '#f43f5e' : '#10b981'}
                stroke="#020617"
                strokeWidth="1.5"
              />
            )}
            {/* Start point */}
            <circle cx={px(6)} cy={py(2)} r="3.5" fill="#e2e8f0" />

            <text x={w - padR - 4} y={padT + 14} textAnchor="end" className="fill-slate-300 font-mono text-[9px]">
              {sim.isUnstable ? 'Unstable node → Limit Cycle' : 'Stable node → Damped Spiral'}
            </text>
            <text x={padL + plotW / 2} y={h - 1} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
              Prey Density (x)
            </text>
            <text x={14} y={padT + plotH / 2} transform={`rotate(-90 14 ${padT + plotH / 2})`} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
              Predator (y)
            </text>
          </svg>
        )}
      </div>

      {/* Hopf Bifurcation Bar */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs space-y-1.5">
        <div className="flex items-center justify-between font-mono">
          <span className="text-slate-600 dark:text-slate-400">
            Hopf Bifurcation Threshold (K<sub>crit</sub>)
          </span>
          <span className={sim.isUnstable ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
            K = {lp.carryingCapacity.toFixed(1)} vs K<sub>crit</sub> = {sim.hopfK.toFixed(1)}
          </span>
        </div>
        <div className="h-2 rounded bg-slate-200 dark:bg-[#1a2234] relative overflow-hidden">
          <div
            className={`h-full transition-all ${sim.extinctionRisk ? 'bg-rose-500' : sim.isUnstable ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${Math.min(100, (lp.carryingCapacity / 36) * 100)}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white"
            style={{ left: `${Math.min(99, (sim.hopfK / 36) * 100)}%` }}
            title={`Hopf threshold K = ${sim.hopfK.toFixed(1)}`}
          />
        </div>
      </div>
    </div>
  );
};

export const LotkaVolterraControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const lp = toLotkaParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="lv-k" className="font-medium">Prey Carrying Capacity (K)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {lp.carryingCapacity.toFixed(1)}
          </span>
        </div>
        <input
          id="lv-k"
          type="range"
          min={6}
          max={36}
          step={0.5}
          value={lp.carryingCapacity}
          onChange={(e) => onChangeParams({ carryingCapacity: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="lv-m" className="font-medium">Predator Mortality (m)</label>
          <span className="font-mono font-semibold">{lp.predatorMortality.toFixed(2)}</span>
        </div>
        <input
          id="lv-m"
          type="range"
          min={0.25}
          max={0.7}
          step={0.01}
          value={lp.predatorMortality}
          onChange={(e) => onChangeParams({ predatorMortality: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="lv-a" className="font-medium">Attack Rate (a)</label>
          <span className="font-mono font-semibold">{lp.attackRate.toFixed(2)}</span>
        </div>
        <input
          id="lv-a"
          type="range"
          min={0.2}
          max={0.7}
          step={0.02}
          value={lp.attackRate}
          onChange={(e) => onChangeParams({ attackRate: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button
          type="button"
          onClick={() => onChangeParams({ carryingCapacity: 9.5, predatorMortality: 0.4, attackRate: 0.4 })}
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Balanced Forest (K=9.5)
        </button>
        <button
          type="button"
          onClick={() => onChangeParams({ carryingCapacity: 28, predatorMortality: 0.4, attackRate: 0.4 })}
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Enriched Boom-Bust (K=28)
        </button>
      </div>
    </div>
  );
};

export function evaluateLotkaVolterraChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const lp = toLotkaParams(params);
  const minPrey = Number(metrics.minPrey ?? 0);
  const minPred = Number(metrics.minPredator ?? 0);
  const ratio = Number(metrics.peakToTroughPrey ?? 999);
  const isUnstable = Boolean(metrics.isUnstable ?? true);

  const preyOk = minPrey >= 1.2;
  const predOk = minPred >= 0.8;
  const ratioOk = ratio <= 4.5 && !isUnstable;
  const kOk = lp.carryingCapacity >= 8;
  const passed = preyOk && predOk && ratioOk && kOk;

  const misses: string[] = [];
  if (!kOk) misses.push(`Carrying capacity K = ${lp.carryingCapacity.toFixed(1)} (must remain ≥ 8.0 so habitat stays productive).`);
  if (!preyOk) misses.push(`Prey trough dropped to ${minPrey.toFixed(2)} (must stay ≥ 1.20).`);
  if (!predOk) misses.push(`Predator trough dropped to ${minPred.toFixed(2)} (must stay ≥ 0.80).`);
  if (!ratioOk) misses.push(`Cycle is unstable or peak/trough ratio is ${ratio.toFixed(1)}× (needs damped spiral with ratio ≤ 4.5×).`);

  return {
    passed,
    summary: passed
      ? `Ecosystem stabilized! With K = ${lp.carryingCapacity.toFixed(1)}, both species spiral cleanly toward equilibrium (min prey ${minPrey.toFixed(2)}, min lynx ${minPred.toFixed(2)}, ratio ${ratio.toFixed(1)}×).`
      : 'Enrichment or predator parameters still drive wild oscillations or push a species near collapse.',
    misses,
    reflectionPrompt:
      'Why does feeding prey (raising carrying capacity K) actually increase predator extinction risk in a saturating food web?',
    expertReasoning:
      'Because predator handling time caps intake (Holling Type II), higher K pushes the prey nullcline peak past the predator vertical nullcline (K > K_crit). The stable spiral flips across a Hopf bifurcation into a giant limit cycle whose troughs skim dangerously close to zero, where stochastic winter shocks wipe out finite populations.',
  };
}

export const lotkaVolterraPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'biology-lotka-volterra',
  subject: 'biology',
  name: 'Rosenzweig-MacArthur Predator-Prey Simulator',
  defaultParams: {
    carryingCapacity: 10.0,
    attackRate: 0.4,
    predatorMortality: 0.4,
    viewMode: 'time',
  },
  computeMetrics: (params) => {
    const m = simulateRosenzweigMacArthur(toLotkaParams(params));
    return {
      eqPrey: m.eqPrey,
      eqPredator: m.eqPredator,
      hopfK: m.hopfK,
      isUnstable: m.isUnstable,
      minPrey: m.minPrey,
      minPredator: m.minPredator,
      peakToTroughPrey: m.peakToTroughPrey,
      extinctionRisk: m.extinctionRisk,
      stabilityLabel: m.stabilityLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const minPrey = Number(metrics.minPrey ?? 0);
    const minPred = Number(metrics.minPredator ?? 0);
    const ratio = Number(metrics.peakToTroughPrey ?? 0);
    const label = String(metrics.stabilityLabel ?? 'Stable Spiral');
    const isRisk = Boolean(metrics.extinctionRisk ?? false);
    const isUnstable = Boolean(metrics.isUnstable ?? false);

    return [
      {
        id: 'stability',
        label: 'Dynamics Regime',
        value: label,
        status: isRisk ? 'critical' : isUnstable ? 'warning' : 'nominal',
      },
      {
        id: 'min-prey',
        label: 'Prey Floor (t ≥ 20)',
        value: minPrey.toFixed(2),
        status: minPrey >= 1.2 ? 'nominal' : minPrey >= 0.75 ? 'warning' : 'critical',
      },
      {
        id: 'min-pred',
        label: 'Predator Floor',
        value: minPred.toFixed(2),
        status: minPred >= 0.8 ? 'nominal' : minPred >= 0.5 ? 'warning' : 'critical',
      },
      {
        id: 'swing',
        label: 'Prey Peak/Trough',
        value: ratio > 90 ? '>90' : ratio.toFixed(1),
        unit: '×',
        status: ratio <= 4.5 && !isUnstable ? 'nominal' : 'warning',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateLotkaVolterraChallenge(params, metrics),
  Component: LotkaVolterraView,
  ControlsComponent: LotkaVolterraControls,
};
