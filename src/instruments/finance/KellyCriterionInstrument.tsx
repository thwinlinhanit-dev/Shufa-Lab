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
import { simulateKellyCriterion, type KellyParams } from './kellyMath';

function toKellyParams(p: ParamMap): KellyParams {
  return {
    winProbPct: Number(p.winProbPct ?? 55),
    oddsB: Number(p.oddsB ?? 1.2),
    betFractionPct: Number(p.betFractionPct ?? 17.5),
  };
}

export const KellyCriterionView: React.FC<InstrumentViewProps> = ({ params }) => {
  const kp = toKellyParams(params);
  const m = useMemo(() => simulateKellyCriterion(kp), [kp]);

  // Left: Log-Growth g(f) Curve (x: 34..260, y: 28..180)
  const gx = (fp: number) => 34 + (fp / 75) * 226;
  const zeroY = 122;
  const gy = (gPct: number) => Math.max(24, Math.min(182, zeroY - gPct * 14));

  const curveD = m.growthCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${gx(pt.fracPct).toFixed(1)} ${gy(pt.logGrowthPct).toFixed(1)}`)
    .join(' ');

  // Right: 5 Equity Paths over 60 rounds (log10 wealth axis: 0.05..20x)
  const rx = (round: number) => 294 + (round / 60) * 206;
  const ry = (w: number) => {
    const lw = Math.log10(Math.max(0.05, Math.min(25, w)));
    // lw spans -1.3 .. +1.4
    return 106 - (lw / 1.45) * 68;
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 208" className="w-full h-auto select-none" role="img" aria-label="Kelly log-growth curve and simulated 60-round equity trajectories">
          {/* Left: g(f) curve */}
          <line x1="34" y1={zeroY} x2="264" y2={zeroY} stroke="#475569" strokeDasharray="3 3" strokeWidth="1" />
          <path d={curveD} fill="none" stroke="#38bdf8" strokeWidth="2.2" />

          {/* Optimal Full Kelly marker */}
          {m.fullKellyPct > 0 && (
            <g>
              <line x1={gx(m.fullKellyPct)} y1="28" x2={gx(m.fullKellyPct)} y2="176" stroke="#10b981" strokeDasharray="2 2" strokeWidth="1" opacity="0.7" />
              <circle cx={gx(m.fullKellyPct)} cy={gy(m.maxLogGrowthPct)} r="3.5" fill="#10b981" />
              <text x={gx(m.fullKellyPct)} y="24" textAnchor="middle" className="fill-emerald-400 font-mono text-[8px]">f*={m.fullKellyPct.toFixed(1)}%</text>
            </g>
          )}

          {/* Current bet dot */}
          <circle cx={gx(kp.betFractionPct)} cy={gy(m.logGrowthPerBetPct)} r="5" fill={m.logGrowthPerBetPct > 0 ? '#f59e0b' : '#f43f5e'} stroke="#020617" strokeWidth="1.5" />
          <text x="34" y="18" className="fill-slate-300 font-mono text-[9.5px]">Geometric Growth g(f)</text>
          <text x="149" y="196" textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">Bet Size f (0% → 75%)</text>

          {/* Right: 60-round sample wealth paths */}
          <line x1="280" y1="18" x2="280" y2="192" stroke="#1e293b" strokeWidth="1" />
          <line x1="294" y1={ry(1)} x2="500" y2={ry(1)} stroke="#475569" strokeDasharray="3 3" strokeWidth="1" />
          <text x="294" y="18" className="fill-slate-300 font-mono text-[9.5px]">5 Wealth Paths (60 Rounds, Log)</text>
          {m.samplePaths.map((pts, idx) => {
            const d = pts.map((w, r) => `${r === 0 ? 'M' : 'L'} ${rx(r).toFixed(1)} ${ry(w).toFixed(1)}`).join(' ');
            const finalW = pts[pts.length - 1];
            return (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke={finalW >= 1 ? '#10b981' : '#f43f5e'}
                strokeWidth="1.6"
                opacity="0.82"
              />
            );
          })}
          <text x="500" y="196" textAnchor="end" className={m.halfDrawdownProbPct <= 32 ? 'fill-emerald-400 font-mono text-[8.5px]' : 'fill-rose-400 font-mono text-[8.5px]'}>
            ≥50% Drawdown Risk: {m.halfDrawdownProbPct.toFixed(1)}%
          </text>
        </svg>
      </div>
    </div>
  );
};

export const KellyCriterionControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const kp = toKellyParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="kl-f" className="font-medium">Bet Fraction (f of Bankroll)</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{kp.betFractionPct.toFixed(1)}%</span></div>
        <input id="kl-f" type="range" min={1} max={70} step={0.5} value={kp.betFractionPct} onChange={(e) => onChangeParams({ betFractionPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="kl-p" className="font-medium">Win Probability (p)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{kp.winProbPct}%</span></div>
        <input id="kl-p" type="range" min={40} max={75} step={1} value={kp.winProbPct} onChange={(e) => onChangeParams({ winProbPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="kl-b" className="font-medium">Net Payout Odds (b:1)</label><span className="font-mono font-semibold">{kp.oddsB.toFixed(1)}×</span></div>
        <input id="kl-b" type="range" min={0.8} max={3.0} step={0.1} value={kp.oddsB} onChange={(e) => onChangeParams({ oddsB: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateKellyChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const g = Number(metrics.logGrowthPerBetPct ?? -99);
  const dd = Number(metrics.halfDrawdownProbPct ?? 100);

  const growthOk = g >= 1.15;
  const riskOk = dd <= 32;
  const passed = growthOk && riskOk;

  const misses: string[] = [];
  if (!growthOk) misses.push(`Geometric growth is ${g.toFixed(2)}%/bet (needs ≥ +1.15%/bet without going negative).`);
  if (!riskOk) misses.push(`Chance of ≥50% drawdown is ${dd.toFixed(1)}% (pull Bet Fraction toward Half-Kelly to bring risk ≤ 32.0%).`);

  return {
    passed,
    summary: passed
      ? `Half-Kelly discipline mastered! Capturing +${g.toFixed(2)}%/bet geometric compounding while slashing ≥50% drawdown probability to ${dd.toFixed(1)}%.`
      : 'Either geometric growth is too slow/negative from overbetting or drawdown ruin risk exceeds 32%.',
    misses,
    reflectionPrompt: 'Why do institutional traders routinely bet Half-Kelly (0.5 f*) instead of Full Kelly (f*)?',
    expertReasoning:
      'Half-Kelly gives up only 25% of theoretical peak geometric growth (75% of max CAGR) while cutting portfolio variance by 75% and slashing severe drawdown probability—critical insurance because true edge p is never known with zero estimation error.',
  };
}

export const kellyCriterionPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'finance-kelly-criterion',
  subject: 'finance',
  name: 'Kelly Criterion & Geometric Ruin Lab',
  defaultParams: { winProbPct: 55, oddsB: 1.2, betFractionPct: 17.5 },
  computeMetrics: (params) => {
    const m = simulateKellyCriterion(toKellyParams(params));
    return {
      fullKellyPct: m.fullKellyPct,
      halfKellyPct: m.halfKellyPct,
      logGrowthPerBetPct: m.logGrowthPerBetPct,
      halfDrawdownProbPct: m.halfDrawdownProbPct,
      expectedValuePct: m.expectedValuePct,
      isOverbettingRuin: m.isOverbettingRuin,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'lg', label: 'Compound Growth/Bet', value: `${Number(metrics.logGrowthPerBetPct ?? 0) >= 0 ? '+' : ''}${Number(metrics.logGrowthPerBetPct ?? 0).toFixed(2)}`, unit: '%', status: Number(metrics.logGrowthPerBetPct ?? 0) >= 1.15 ? 'nominal' : Number(metrics.logGrowthPerBetPct ?? 0) < 0 ? 'critical' : 'warning' },
    { id: 'dd', label: '≥50% Drawdown Risk', value: Number(metrics.halfDrawdownProbPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.halfDrawdownProbPct ?? 100) <= 32 ? 'nominal' : 'critical' },
    { id: 'fk', label: 'Full / Half Kelly', value: `${Number(metrics.fullKellyPct ?? 0).toFixed(1)}% / ${Number(metrics.halfKellyPct ?? 0).toFixed(1)}%`, status: 'neutral' },
    { id: 'ev', label: 'Single-Bet EV', value: `+${Number(metrics.expectedValuePct ?? 0).toFixed(1)}`, unit: '%', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateKellyChallenge(params, metrics),
  Component: KellyCriterionView,
  ControlsComponent: KellyCriterionControls,
};
