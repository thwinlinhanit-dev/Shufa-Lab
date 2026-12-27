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
import { computeEfficientFrontier, type FrontierParams } from './frontierMath';

function toFrontierParams(p: ParamMap): FrontierParams {
  return {
    stockPct: Number(p.stockPct ?? 50),
    bondPct: Number(p.bondPct ?? 50),
    stockBondCorr: Number(p.stockBondCorr ?? -0.2),
  };
}

export const EfficientFrontierView: React.FC<InstrumentViewProps> = ({ params }) => {
  const fp = toFrontierParams(params);
  const m = useMemo(() => computeEfficientFrontier(fp), [fp]);

  const w = 520;
  const h = 248;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vx = (vol: number) => padL + ((vol - 3) / 16) * plotW;
  const ry = (ret: number) => padT + plotH - ((ret - 4) / 7) * plotH;

  const curvePath = m.frontierCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${vx(pt.vol).toFixed(1)} ${ry(pt.ret).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Markowitz Risk-Return Efficient Frontier scatter and curve">
          {[5, 6, 7, 8, 9, 10].map((r) => (
            <g key={r}>
              <line x1={padL} y1={ry(r)} x2={w - padR} y2={ry(r)} stroke="#1e293b" strokeWidth="1" />
              <text x={padL - 6} y={ry(r) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">{r}%</text>
            </g>
          ))}
          {[4, 8, 12, 16, 18].map((v) => (
            <text key={v} x={vx(v)} y={h - 12} textAnchor="middle" className="fill-slate-400 font-mono text-[8.5px]">{v}% σ</text>
          ))}

          {/* 2-Asset Stock/Bond Frontier curve */}
          <path d={curvePath} fill="none" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.8" />

          {/* Individual single-asset anchors */}
          <circle cx={vx(6.0)} cy={ry(5.2)} r="4" fill="#10b981" />
          <text x={vx(6.0) + 6} y={ry(5.2) + 3} className="fill-emerald-300 font-mono text-[8.5px]">Bonds (6% σ)</text>

          <circle cx={vx(11.5)} cy={ry(7.4)} r="4" fill="#f59e0b" />
          <text x={vx(11.5) + 6} y={ry(7.4) + 3} className="fill-amber-300 font-mono text-[8.5px]">Gold (ρ = −0.18)</text>

          <circle cx={vx(17.5)} cy={ry(10.0)} r="4" fill="#f43f5e" />
          <text x={vx(17.5) - 6} y={ry(10.0) - 6} textAnchor="end" className="fill-rose-300 font-mono text-[8.5px]">Stocks (17.5% σ)</text>

          {/* 2-Asset GMV marker */}
          <circle cx={vx(m.gmvPoint.vol)} cy={ry(m.gmvPoint.ret)} r="3.5" fill="#cbd5e1" />

          {/* Current 3-Asset Portfolio Dot */}
          <circle cx={vx(m.volatilityPct)} cy={ry(m.expectedReturnPct)} r="6.5" fill="#38bdf8" stroke="#020617" strokeWidth="1.8" />
          <text x={vx(m.volatilityPct) + 9} y={ry(m.expectedReturnPct) - 5} className="fill-sky-300 font-mono text-[9px] font-semibold">
            Portfolio (Sharpe {m.sharpeRatio.toFixed(2)})
          </text>
        </svg>
      </div>

      {/* Allocation Bar */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono space-y-1.5">
        <div className="flex justify-between">
          <span>Mix: {Math.round(m.wStock * 100)}% Stocks · {Math.round(m.wBond * 100)}% Bonds · {Math.round(m.wGold * 100)}% Gold</span>
          <span className={m.sharpeRatio >= 0.58 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
            Sharpe {m.sharpeRatio.toFixed(2)}
          </span>
        </div>
        <div className="h-2.5 rounded overflow-hidden flex bg-slate-200 dark:bg-[#1a2234]">
          <div className="bg-rose-500 h-full" style={{ width: `${m.wStock * 100}%` }} />
          <div className="bg-emerald-500 h-full" style={{ width: `${m.wBond * 100}%` }} />
          <div className="bg-amber-500 h-full" style={{ width: `${m.wGold * 100}%` }} />
        </div>
      </div>
    </div>
  );
};

export const EfficientFrontierControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const fp = toFrontierParams(params);
  const remGold = Math.max(0, 100 - fp.stockPct - fp.bondPct);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ef-s" className="font-medium">Stocks Weight</label><span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{fp.stockPct}%</span></div>
        <input id="ef-s" type="range" min={0} max={100} step={5} value={fp.stockPct} onChange={(e) => onChangeParams({ stockPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ef-b" className="font-medium">Bonds Weight (Gold = {remGold}%)</label><span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{fp.bondPct}%</span></div>
        <input id="ef-b" type="range" min={0} max={100 - fp.stockPct} step={5} value={Math.min(fp.bondPct, 100 - fp.stockPct)} onChange={(e) => onChangeParams({ bondPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ef-rho" className="font-medium">Stock–Bond Correlation (ρ)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{fp.stockBondCorr.toFixed(2)}</span></div>
        <input id="ef-rho" type="range" min={-0.6} max={0.85} step={0.05} value={fp.stockBondCorr} onChange={(e) => onChangeParams({ stockBondCorr: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ stockPct: 30, bondPct: 70, stockBondCorr: -0.35 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Neg. Corr Hedge</button>
        <button type="button" onClick={() => onChangeParams({ stockPct: 35, bondPct: 35, stockBondCorr: 0.6 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Inflation Regime (+0.6)</button>
      </div>
    </div>
  );
};

export function evaluateFrontierChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const fp = toFrontierParams(params);
  const vol = Number(metrics.volatilityPct ?? 99);
  const sharpe = Number(metrics.sharpeRatio ?? 0);

  const regimeOk = fp.stockBondCorr >= 0.55;
  const volOk = vol <= 8.5;
  const sharpeOk = sharpe >= 0.59;
  const passed = regimeOk && volOk && sharpeOk;

  const misses: string[] = [];
  if (!regimeOk) misses.push(`Keep Stock–Bond correlation ≥ +0.55 (inflationary crisis regime; currently ${fp.stockBondCorr.toFixed(2)}).`);
  if (!volOk) misses.push(`Portfolio volatility is ${vol.toFixed(2)}% (must stay ≤ 8.50%).`);
  if (!sharpeOk) misses.push(`Sharpe ratio is ${sharpe.toFixed(2)} (must reach ≥ 0.59 by adding negatively correlated Gold!).`);

  return {
    passed,
    summary: passed
      ? `Three-asset diversification unlocked! Under high Stock–Bond correlation (${fp.stockBondCorr.toFixed(2)}), blending Gold pushed volatility down to ${vol.toFixed(2)}% and lifted Sharpe to ${sharpe.toFixed(2)}.`
      : 'Portfolio still suffers excess volatility or relies on Stock–Bond negative correlation instead of Gold diversification.',
    misses,
    reflectionPrompt: 'How can adding a volatile asset like Gold (11.5% σ) REDUCE the total risk of a 30/70 Stock/Bond portfolio?',
    expertReasoning:
      'Portfolio variance includes cross-covariance terms 2 w₁ w₂ σ₁ σ₂ ρ₁₂. When Gold carries ρ = −0.18 against equities, its swings cancel out equity drawdowns rather than stacking—pulling portfolio σ inside the efficient curve above any 2-asset mix.',
  };
}

export const efficientFrontierPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'finance-efficient-frontier',
  subject: 'finance',
  name: 'Markowitz Efficient Frontier & Correlation Lab',
  defaultParams: { stockPct: 50, bondPct: 50, stockBondCorr: -0.2 },
  computeMetrics: (params) => {
    const m = computeEfficientFrontier(toFrontierParams(params));
    return {
      expectedReturnPct: m.expectedReturnPct,
      volatilityPct: m.volatilityPct,
      sharpeRatio: m.sharpeRatio,
      minVarVolatilityPct: m.minVarVolatilityPct,
      wGoldPct: m.wGold * 100,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'sharpe', label: 'Sharpe Ratio', value: Number(metrics.sharpeRatio ?? 0).toFixed(2), status: Number(metrics.sharpeRatio ?? 0) >= 0.59 ? 'nominal' : 'neutral' },
    { id: 'ret', label: 'Expected Return', value: Number(metrics.expectedReturnPct ?? 0).toFixed(2), unit: '%', status: 'neutral' },
    { id: 'vol', label: 'Portfolio Risk (σ)', value: Number(metrics.volatilityPct ?? 0).toFixed(2), unit: '%', status: Number(metrics.volatilityPct ?? 99) <= 8.5 ? 'nominal' : 'warning' },
    { id: 'gold', label: 'Gold Weight', value: `${Math.round(Number(metrics.wGoldPct ?? 0))}`, unit: '%', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateFrontierChallenge(params, metrics),
  Component: EfficientFrontierView,
  ControlsComponent: EfficientFrontierControls,
};
