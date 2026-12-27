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
import { computeOptionMetrics, type OptionParams, type OptionType } from './optionsMath';

function toOptParams(p: ParamMap): OptionParams {
  return {
    optionType: (p.optionType === 'put' ? 'put' : 'call') as OptionType,
    spotPrice: Number(p.spotPrice ?? 100),
    strikePrice: Number(p.strikePrice ?? 100),
    volatilityPct: Number(p.volatilityPct ?? 28),
    daysToExpiry: Number(p.daysToExpiry ?? 30),
  };
}

export const OptionsPayoffView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const op = toOptParams(params);
  const m = useMemo(() => computeOptionMetrics(op), [op]);

  const w = 520;
  const h = 248;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const yMin = -20;
  const yMax = 35;
  const sx = (s: number) => padL + ((s - 65) / 70) * plotW;
  const py = (pnl: number) => padT + plotH - ((Math.max(yMin, Math.min(yMax, pnl)) - yMin) / (yMax - yMin)) * plotH;

  const expPath = m.curve.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.s).toFixed(1)} ${py(pt.expiryPnl).toFixed(1)}`).join(' ');
  const livePath = m.curve.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.s).toFixed(1)} ${py(pt.livePnl).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Black-Scholes P&amp;L vs Expiry Hockey Stick · Breakeven ${m.breakeven.toFixed(2)}
        </div>
        <div className="inline-flex rounded-md border border-slate-200 dark:border-[#232c40] overflow-hidden text-xs">
          <button type="button" onClick={() => onChangeParams({ optionType: 'call' })} className={`px-3 py-1 font-medium ${op.optionType === 'call' ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950' : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'}`}>Long Call</button>
          <button type="button" onClick={() => onChangeParams({ optionType: 'put' })} className={`px-3 py-1 font-medium border-l border-slate-200 dark:border-[#232c40] ${op.optionType === 'put' ? 'bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950' : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'}`}>Long Put</button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Option Black-Scholes live value versus expiry payoff curve">
          {[-15, 0, 15, 30].map((val) => (
            <g key={val}>
              <line x1={padL} y1={py(val)} x2={w - padR} y2={py(val)} stroke={val === 0 ? '#64748b' : '#1e293b'} strokeDasharray={val === 0 ? '4 4' : undefined} strokeWidth="1" />
              <text x={padL - 6} y={py(val) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">{val >= 0 ? `+$${val}` : `−$${Math.abs(val)}`}</text>
            </g>
          ))}
          {[70, 85, 100, 115, 130].map((s) => (
            <text key={s} x={sx(s)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">${s}</text>
          ))}

          {/* Strike K line */}
          <line x1={sx(op.strikePrice)} y1={padT} x2={sx(op.strikePrice)} y2={padT + plotH} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.7" />
          {/* Expiry payoff */}
          <path d={expPath} fill="none" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth="1.8" />
          {/* Live Black-Scholes curve */}
          <path d={livePath} fill="none" stroke="#38bdf8" strokeWidth="2.6" />

          {/* Current Spot marker */}
          <circle cx={sx(op.spotPrice)} cy={py(0)} r="4.5" fill="#10b981" stroke="#020617" strokeWidth="1.5" />

          <text x={w - padR - 4} y={padT + 14} textAnchor="end" className="fill-sky-300 font-mono text-[9px]">
            Solid = Live ({op.daysToExpiry}d left) · Dashed = Expiry
          </text>
        </svg>
      </div>

      {/* Intrinsic vs Time Value decomposition */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono space-y-1.5">
        <div className="flex justify-between">
          <span>Premium: <strong>${m.price.toFixed(2)}</strong> = Intrinsic ${m.intrinsic.toFixed(2)} + Time Value ${m.timeValue.toFixed(2)}</span>
          <span className="text-rose-600 dark:text-rose-400 font-semibold">Θ {m.thetaPerDay.toFixed(3)}/day</span>
        </div>
        <div className="h-2.5 rounded overflow-hidden flex bg-slate-200 dark:bg-[#1a2234]">
          <div className="bg-emerald-500 h-full" style={{ width: `${m.price > 0.01 ? (m.intrinsic / m.price) * 100 : 0}%` }} />
          <div className="bg-sky-500 h-full" style={{ width: `${m.price > 0.01 ? (m.timeValue / m.price) * 100 : 0}%` }} />
        </div>
      </div>
    </div>
  );
};

export const OptionsPayoffControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const op = toOptParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="opt-k" className="font-medium">Strike Price (K)</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">${op.strikePrice}</span></div>
        <input id="opt-k" type="range" min={75} max={125} step={1} value={op.strikePrice} onChange={(e) => onChangeParams({ strikePrice: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="opt-dte" className="font-medium">Days to Expiry (DTE)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{op.daysToExpiry} d</span></div>
        <input id="opt-dte" type="range" min={1} max={180} step={1} value={op.daysToExpiry} onChange={(e) => onChangeParams({ daysToExpiry: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="opt-vol" className="font-medium">Implied Volatility (σ)</label><span className="font-mono font-semibold">{op.volatilityPct}%</span></div>
        <input id="opt-vol" type="range" min={10} max={80} step={1} value={op.volatilityPct} onChange={(e) => onChangeParams({ volatilityPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="opt-s" className="font-medium">Underlying Spot (S)</label><span className="font-mono font-semibold">${op.spotPrice}</span></div>
        <input id="opt-s" type="range" min={75} max={125} step={1} value={op.spotPrice} onChange={(e) => onChangeParams({ spotPrice: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateOptionsChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const op = toOptParams(params);
  const delta = Number(metrics.delta ?? 0);
  const theta = Number(metrics.thetaPerDay ?? -99);

  const callOk = op.optionType === 'call';
  const deltaOk = delta >= 0.5 && delta <= 0.65;
  const thetaOk = Math.abs(theta) <= 0.06;
  const passed = callOk && deltaOk && thetaOk;

  const misses: string[] = [];
  if (!callOk) misses.push('Switch to a Long Call position.');
  if (!deltaOk) misses.push(`Delta is ${delta.toFixed(2)} (target 0.50–0.65 for moderate directional exposure).`);
  if (!thetaOk) misses.push(`Daily time decay is $${theta.toFixed(3)}/day (must keep |Θ| ≤ $0.060/day by choosing longer maturity!).`);

  return {
    passed,
    summary: passed
      ? `Balanced exposure! At ${op.daysToExpiry} DTE, your call tracks spot at Δ = ${delta.toFixed(2)} while bleeding only $${Math.abs(theta).toFixed(3)}/day in Theta.`
      : 'Option still suffers steep short-dated Theta decay or misses the 0.50–0.65 Delta band.',
    misses,
    reflectionPrompt: 'Why does a 7-day option bleed time value dramatically faster per day than a 120-day option?',
    expertReasoning:
      'Time value scales approximately with √T. The derivative of √T is 1/(2√T), which blows up toward infinity as days-to-expiry T shrinks to zero—concentrating relentless Theta decay in the final weeks before expiration.',
  };
}

export const optionsPayoffPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'finance-options-greeks',
  subject: 'finance',
  name: 'Black-Scholes Options & Greeks Lab',
  defaultParams: { optionType: 'call', spotPrice: 100, strikePrice: 100, volatilityPct: 28, daysToExpiry: 30 },
  computeMetrics: (params) => {
    const m = computeOptionMetrics(toOptParams(params));
    return {
      price: m.price,
      delta: m.delta,
      gamma: m.gamma,
      thetaPerDay: m.thetaPerDay,
      vegaPerPct: m.vegaPerPct,
      breakeven: m.breakeven,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'price', label: 'Option Price', value: `$${Number(metrics.price ?? 0).toFixed(2)}`, status: 'neutral' },
    { id: 'delta', label: 'Delta (Δ)', value: Number(metrics.delta ?? 0).toFixed(2), status: 'neutral' },
    { id: 'theta', label: 'Theta (Θ / day)', value: Number(metrics.thetaPerDay ?? 0).toFixed(3), status: Math.abs(Number(metrics.thetaPerDay ?? 0)) <= 0.06 ? 'nominal' : 'warning' },
    { id: 'vega', label: 'Vega (ν / 1% σ)', value: `$${Number(metrics.vegaPerPct ?? 0).toFixed(2)}`, status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateOptionsChallenge(params, metrics),
  Component: OptionsPayoffView,
  ControlsComponent: OptionsPayoffControls,
};
