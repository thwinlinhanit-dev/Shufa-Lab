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
import { computeHaberMetrics, type HaberParams } from './haberMath';

function toHaberParams(p: ParamMap): HaberParams {
  return {
    temperatureC: Number(p.temperatureC ?? 450),
    pressureAtm: Number(p.pressureAtm ?? 200),
    catalystOn: Boolean(p.catalystOn ?? true),
    removeAmmonia: Boolean(p.removeAmmonia ?? true),
  };
}

export const HaberProcessView: React.FC<InstrumentViewProps> = ({ params }) => {
  const hp = toHaberParams(params);
  const current = useMemo(() => computeHaberMetrics(hp), [hp]);

  const curvePoints = useMemo(() => {
    const temps: number[] = [];
    for (let t = 200; t <= 650; t += 15) temps.push(t);
    return temps.map((t) => {
      const m = computeHaberMetrics({ ...hp, temperatureC: t });
      return { t, eq: m.equilibriumYieldPct, rate: m.reactionRatePct, net: m.netOutputPct };
    });
  }, [hp]);

  const w = 560;
  const h = 250;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const toX = (t: number) => padL + ((t - 200) / 450) * pw;
  const toY = (pct: number) => padT + ph - (pct / 100) * ph;

  const eqPath = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.t).toFixed(1)} ${toY(pt.eq).toFixed(1)}`)
    .join(' ');
  const ratePath = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.t).toFixed(1)} ${toY(pt.rate).toFixed(1)}`)
    .join(' ');
  const netPath = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.t).toFixed(1)} ${toY(pt.net).toFixed(1)}`)
    .join(' ');

  const curX = toX(hp.temperatureC);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-slate-600 dark:text-slate-300">
          N₂(g) + 3H₂(g) ⇌ 2NH₃(g) · ΔH = −92.4 kJ/mol
        </span>
        <div className="flex items-center gap-4">
          <span className="text-sky-500">— Eq. Yield</span>
          <span className="text-amber-500">— Rate</span>
          <span className="text-emerald-500">— Net Output</span>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-3">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Haber process equilibrium yield versus reaction rate chart"
        >
          {[0, 25, 50, 75, 100].map((pct) => (
            <g key={pct}>
              <line
                x1={padL}
                y1={toY(pct)}
                x2={padL + pw}
                y2={toY(pct)}
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="1"
              />
              <text x={padL - 6} y={toY(pct) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[10px]">
                {pct}%
              </text>
            </g>
          ))}

          {[200, 300, 400, 500, 600].map((t) => (
            <text
              key={t}
              x={toX(t)}
              y={h - 8}
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[10px]"
            >
              {t}°C
            </text>
          ))}

          <path d={eqPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
          <path d={ratePath} fill="none" stroke="#f59e0b" strokeWidth="2.2" />
          <path d={netPath} fill="none" stroke="#10b981" strokeWidth="2.8" />

          {/* Active temperature cursor */}
          <line x1={curX} y1={padT} x2={curX} y2={padT + ph} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1.2" />
          <circle cx={curX} cy={toY(current.equilibriumYieldPct)} r="4" fill="#38bdf8" />
          <circle cx={curX} cy={toY(current.reactionRatePct)} r="4" fill="#f59e0b" />
          <circle cx={curX} cy={toY(current.netOutputPct)} r="5" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
};

export const HaberControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const hp = toHaberParams(params);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="haber-temp" className="font-medium">Reactor Temperature</label>
          <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
            {hp.temperatureC.toFixed(0)} °C
          </span>
        </div>
        <input
          id="haber-temp"
          type="range"
          min={200}
          max={650}
          step={5}
          value={hp.temperatureC}
          onChange={(e) => onChangeParams({ temperatureC: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="haber-press" className="font-medium">Reactor Pressure</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {hp.pressureAtm.toFixed(0)} atm
          </span>
        </div>
        <input
          id="haber-press"
          type="range"
          min={50}
          max={400}
          step={5}
          value={hp.pressureAtm}
          onChange={(e) => onChangeParams({ pressureAtm: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-[#1c2436] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">Iron (Fe) Catalyst</span>
          <button
            type="button"
            onClick={() => onChangeParams({ catalystOn: !hp.catalystOn })}
            className={`rounded-md border px-3 py-1 text-xs font-medium ${
              hp.catalystOn
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-[#232c40] text-slate-500'
            }`}
          >
            {hp.catalystOn ? 'Catalyst Active' : 'Uncatalyzed'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium">Condense &amp; Remove NH₃</span>
          <button
            type="button"
            onClick={() => onChangeParams({ removeAmmonia: !hp.removeAmmonia })}
            className={`rounded-md border px-3 py-1 text-xs font-medium ${
              hp.removeAmmonia
                ? 'border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-[#232c40] text-slate-500'
            }`}
          >
            {hp.removeAmmonia ? 'Continuous Purge' : 'Closed Batch'}
          </button>
        </div>
      </div>
    </div>
  );
};

export function evaluateHaberChallenge(
  _params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const net = Number(metrics.netOutputPct ?? 0);
  const cost = Number(metrics.energyCostIndex ?? 999);
  const netOk = net >= 54;
  const costOk = cost <= 56;
  const passed = netOk && costOk;

  const misses: string[] = [];
  if (!netOk) misses.push(`Net NH₃ output is ${net.toFixed(1)}% (target ≥ 54.0%).`);
  if (!costOk) misses.push(`Compressor & thermal energy cost is ${cost.toFixed(1)} units (cap ≤ 56.0 units).`);

  return {
    passed,
    summary: passed
      ? `Optimal compromise achieved: ${net.toFixed(1)}% net NH₃ output at ${cost.toFixed(1)} energy cost units.`
      : 'Reactor either misses the ammonia output target or blows past the compressor/heating energy cap.',
    misses,
    reflectionPrompt:
      'Why does an industrial Haber plant run around 400–450°C and ~200 atm instead of 200°C (for 99% equilibrium) or 400 atm (for maximum Le Chatelier shift)?',
    expertReasoning:
      'Running cold yields high equilibrium conversion but near-zero reaction rate. Turning on the iron catalyst lets you operate at a moderate 410–450°C, while 200–250 atm plus NH₃ condensation pushes net output ≥ 54% without crippling compressor costs.',
  };
}

export const haberProcessPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'chemistry-haber-process',
  subject: 'chemistry',
  name: 'Haber-Bosch Equilibrium & Rate Optimizer',
  defaultParams: {
    temperatureC: 450,
    pressureAtm: 200,
    catalystOn: true,
    removeAmmonia: true,
  },
  computeMetrics: (params) => {
    const m = computeHaberMetrics(toHaberParams(params));
    return { ...m };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const eq = Number(metrics.equilibriumYieldPct ?? 0);
    const rate = Number(metrics.reactionRatePct ?? 0);
    const net = Number(metrics.netOutputPct ?? 0);
    const cost = Number(metrics.energyCostIndex ?? 0);

    return [
      {
        id: 'eq-yield',
        label: 'Equilibrium Yield',
        value: eq.toFixed(1),
        unit: '%',
        status: 'neutral',
      },
      {
        id: 'rxn-rate',
        label: 'Kinetic Rate',
        value: rate.toFixed(1),
        unit: '%',
        status: rate >= 50 ? 'nominal' : 'warning',
        statusLabel: rate >= 50 ? 'Active' : 'Stalled',
      },
      {
        id: 'net-nh3',
        label: 'Net NH₃ Output',
        value: net.toFixed(1),
        unit: '%',
        status: net >= 54 ? 'nominal' : net >= 35 ? 'warning' : 'critical',
        statusLabel: net >= 54 ? 'Target Met' : 'Low Output',
      },
      {
        id: 'energy-cost',
        label: 'Energy Cost Index',
        value: cost.toFixed(1),
        unit: 'u',
        status: cost <= 56 ? 'nominal' : 'critical',
        statusLabel: cost <= 56 ? 'Within Cap' : 'Over Budget',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateHaberChallenge(params, metrics),
  Component: HaberProcessView,
  ControlsComponent: HaberControls,
};
