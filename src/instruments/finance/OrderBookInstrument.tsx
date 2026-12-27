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
  simulateOrderBook,
  type OrderBookParams,
  type OrderSide,
} from './orderBookMath';

function toOrderBookParams(p: ParamMap): OrderBookParams {
  return {
    side: (p.side === 'sell' ? 'sell' : 'buy') as OrderSide,
    orderShares: Number(p.orderShares ?? 1800),
    depthDensity: Number(p.depthDensity ?? 1.0),
    spreadBps: Number(p.spreadBps ?? 12),
    slices: Math.max(1, Math.min(8, Math.round(Number(p.slices ?? 1)))),
  };
}

export const OrderBookView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const ob = toOrderBookParams(params);
  const sim = useMemo(() => simulateOrderBook(ob), [ob]);

  const w = 520;
  const h = 250;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const minP = sim.bids[sim.bids.length - 1].price;
  const maxP = sim.asks[sim.asks.length - 1].price;
  const maxCum = Math.max(
    sim.bids[sim.bids.length - 1].cumulativeSize,
    sim.asks[sim.asks.length - 1].cumulativeSize
  );

  const px = (price: number) => padL + ((price - minP) / Math.max(0.01, maxP - minP)) * plotW;
  const cy = (cum: number) => padT + plotH - (cum / Math.max(1, maxCum)) * plotH;

  // Build cumulative staircase paths
  const bidSteps: string[] = [`M ${px(sim.bestBid).toFixed(1)} ${(padT + plotH).toFixed(1)}`];
  for (const b of sim.bids) {
    bidSteps.push(`L ${px(b.price).toFixed(1)} ${cy(b.cumulativeSize).toFixed(1)}`);
  }
  const bidClose = `${bidSteps.join(' ')} L ${px(minP).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const askSteps: string[] = [`M ${px(sim.bestAsk).toFixed(1)} ${(padT + plotH).toFixed(1)}`];
  for (const a of sim.asks) {
    askSteps.push(`L ${px(a.price).toFixed(1)} ${cy(a.cumulativeSize).toFixed(1)}`);
  }
  const askClose = `${askSteps.join(' ')} L ${px(maxP).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  // Per-slice swept highlight markers
  const sliceQty = ob.orderShares / ob.slices;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Cumulative Limit Order Book depth · Mid price ${sim.midPrice.toFixed(2)}
        </div>
        <div className="inline-flex rounded-md border border-slate-200 dark:border-[#232c40] overflow-hidden text-xs">
          <button
            type="button"
            onClick={() => onChangeParams({ side: 'buy' })}
            className={`px-3 py-1 font-medium transition-colors ${
              ob.side === 'buy'
                ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'
            }`}
          >
            Market Buy
          </button>
          <button
            type="button"
            onClick={() => onChangeParams({ side: 'sell' })}
            className={`px-3 py-1 font-medium border-l border-slate-200 dark:border-[#232c40] transition-colors ${
              ob.side === 'sell'
                ? 'bg-rose-600 text-white dark:bg-rose-500 dark:text-slate-950'
                : 'bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'
            }`}
          >
            Market Sell
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Limit order book cumulative depth chart showing bids, asks, and swept slippage"
        >
          {/* Y-axis grid */}
          {[0, 0.5, 1].map((frac) => {
            const y = padT + plotH - frac * plotH;
            return (
              <g key={frac}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1e293b" strokeWidth="1" />
                <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
                  {Math.round(frac * maxCum)}
                </text>
              </g>
            );
          })}

          {/* Bid & Ask shaded depth */}
          <path d={bidClose} fill="rgba(16,185,129,0.22)" />
          <path d={bidSteps.join(' ')} fill="none" stroke="#10b981" strokeWidth="2.2" />

          <path d={askClose} fill="rgba(244,63,94,0.22)" />
          <path d={askSteps.join(' ')} fill="none" stroke="#f43f5e" strokeWidth="2.2" />

          {/* Swept liquidity bars (showing how far each slice digs into the book) */}
          {(ob.side === 'buy' ? sim.asks : sim.bids).map((lvl, idx) =>
            lvl.filledSize > 0 ? (
              <circle
                key={`${ob.side}-${idx}`}
                cx={px(lvl.price)}
                cy={cy(lvl.cumulativeSize)}
                r="3.2"
                fill="#f59e0b"
                stroke="#020617"
                strokeWidth="1"
              />
            ) : null
          )}

          {/* Mid-price line */}
          <line
            x1={px(sim.midPrice)}
            y1={padT}
            x2={px(sim.midPrice)}
            y2={padT + plotH}
            stroke="#94a3b8"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {/* Average fill price marker */}
          <line
            x1={px(Math.max(minP, Math.min(maxP, sim.avgFillPrice)))}
            y1={padT}
            x2={px(Math.max(minP, Math.min(maxP, sim.avgFillPrice)))}
            y2={padT + plotH}
            stroke="#38bdf8"
            strokeWidth="1.8"
          />
          <text
            x={px(Math.max(minP, Math.min(maxP, sim.avgFillPrice))) + (ob.side === 'buy' ? 5 : -5)}
            y={padT + 14}
            textAnchor={ob.side === 'buy' ? 'start' : 'end'}
            className="fill-sky-300 font-mono text-[8.5px]"
          >
            VWAP ${sim.avgFillPrice.toFixed(2)}
          </text>

          {/* Slice depth line */}
          {sliceQty <= maxCum && (
            <line
              x1={padL}
              y1={cy(sliceQty)}
              x2={w - padR}
              y2={cy(sliceQty)}
              stroke="#f59e0b"
              strokeDasharray="3 3"
              strokeWidth="1"
              opacity="0.65"
            />
          )}

          {/* Price labels */}
          <text x={padL} y={h - 12} textAnchor="start" className="fill-emerald-400 font-mono text-[9px]">
            ${minP.toFixed(2)}
          </text>
          <text x={px(sim.midPrice)} y={h - 12} textAnchor="middle" className="fill-slate-300 font-mono text-[9px]">
            Mid ${sim.midPrice.toFixed(2)}
          </text>
          <text x={w - padR} y={h - 12} textAnchor="end" className="fill-rose-400 font-mono text-[9px]">
            ${maxP.toFixed(2)}
          </text>
        </svg>
      </div>

      {/* Execution Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono">
        <div>
          <div className="text-slate-500 dark:text-slate-400 text-[11px]">Slice Size</div>
          <div className="text-slate-900 dark:text-slate-100 font-semibold mt-0.5">
            {ob.slices} × {Math.round(sliceQty)} sh
          </div>
        </div>
        <div>
          <div className="text-slate-500 dark:text-slate-400 text-[11px]">Levels Swept / Fill</div>
          <div className="text-slate-900 dark:text-slate-100 font-semibold mt-0.5">
            {sim.levelsSwept} / 10 levels
          </div>
        </div>
        <div>
          <div className="text-slate-500 dark:text-slate-400 text-[11px]">Hidden Slippage Cost</div>
          <div className={sim.slippagePct <= 0.35 ? 'text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5' : 'text-rose-600 dark:text-rose-400 font-semibold mt-0.5'}>
            ${sim.dollarImpact.toFixed(0)} ({sim.slippageBps.toFixed(1)} bps)
          </div>
        </div>
      </div>
    </div>
  );
};

export const OrderBookControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const ob = toOrderBookParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ob-size" className="font-medium">Target Order Size</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {ob.orderShares} shares
          </span>
        </div>
        <input
          id="ob-size"
          type="range"
          min={200}
          max={3600}
          step={100}
          value={ob.orderShares}
          onChange={(e) => onChangeParams({ orderShares: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ob-slices" className="font-medium">TWAP Slices (Split Execution)</label>
          <span className="font-mono font-semibold">{ob.slices}×</span>
        </div>
        <input
          id="ob-slices"
          type="range"
          min={1}
          max={8}
          step={1}
          value={ob.slices}
          onChange={(e) => onChangeParams({ slices: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ob-depth" className="font-medium">Liquidity Depth Density</label>
          <span className="font-mono font-semibold">{ob.depthDensity.toFixed(2)}×</span>
        </div>
        <input
          id="ob-depth"
          type="range"
          min={0.3}
          max={2.4}
          step={0.1}
          value={ob.depthDensity}
          onChange={(e) => onChangeParams({ depthDensity: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ob-spread" className="font-medium">Bid-Ask Spread</label>
          <span className="font-mono font-semibold">{ob.spreadBps.toFixed(0)} bps</span>
        </div>
        <input
          id="ob-spread"
          type="range"
          min={4}
          max={60}
          step={2}
          value={ob.spreadBps}
          onChange={(e) => onChangeParams({ spreadBps: Number(e.target.value) })}
          className="w-full"
        />
      </div>
    </div>
  );
};

export function evaluateOrderBookChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const ob = toOrderBookParams(params);
  const slippagePct = Number(metrics.slippagePct ?? 99);
  const unfilled = Number(metrics.unfilledShares ?? 999);

  const sizeOk = ob.orderShares >= 1800 && unfilled === 0;
  const slipOk = slippagePct <= 0.35;
  const spreadOk = ob.spreadBps <= 16;
  const passed = sizeOk && slipOk && spreadOk;

  const misses: string[] = [];
  if (!sizeOk) misses.push(`Keep full target order ≥ 1,800 shares filled (currently ${ob.orderShares} sh, ${unfilled} unfilled).`);
  if (!slipOk) misses.push(`Execution slippage is ${slippagePct.toFixed(2)}% (must be ≤ 0.35% / 35 bps).`);
  if (!spreadOk) misses.push(`Quoted spread is ${ob.spreadBps} bps (keep ≤ 16 bps).`);

  return {
    passed,
    summary: passed
      ? `Clean institutional fill! Executing ${ob.orderShares} shares across ${ob.slices} slices achieved ${slippagePct.toFixed(2)}% slippage (${(slippagePct * 100).toFixed(1)} bps) with zero unfilled shares.`
      : 'Order swept too deeply into the book—either split into more TWAP slices or ensure sufficient liquidity.',
    misses,
    reflectionPrompt:
      'Why do institutional desks almost never drop a large block trade as a single market order?',
    expertReasoning:
      'Because liquidity is finite at each price level, a single large market order sweeps multiple resting limit tiers and shifts permanent price against itself. Splitting via TWAP/VWAP slices lets fresh limit makers replenish the top of book—trading timing risk against immediate price impact.',
  };
}

export const orderBookPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'finance-order-book',
  subject: 'finance',
  name: 'Limit Order Book & Slippage Simulator',
  defaultParams: {
    side: 'buy',
    orderShares: 1800,
    depthDensity: 1.0,
    spreadBps: 12,
    slices: 1,
  },
  computeMetrics: (params) => {
    const m = simulateOrderBook(toOrderBookParams(params));
    return {
      avgFillPrice: m.avgFillPrice,
      slippagePct: m.slippagePct,
      slippageBps: m.slippageBps,
      dollarImpact: m.dollarImpact,
      levelsSwept: m.levelsSwept,
      filledShares: m.filledShares,
      unfilledShares: m.unfilledShares,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const avg = Number(metrics.avgFillPrice ?? 100);
    const bps = Number(metrics.slippageBps ?? 0);
    const impact = Number(metrics.dollarImpact ?? 0);
    const levels = Number(metrics.levelsSwept ?? 1);

    return [
      {
        id: 'vwap',
        label: 'Avg Fill (VWAP)',
        value: `$${avg.toFixed(2)}`,
        status: 'neutral',
      },
      {
        id: 'slippage',
        label: 'Price Slippage',
        value: bps.toFixed(1),
        unit: 'bps',
        status: bps <= 35 ? 'nominal' : bps <= 60 ? 'warning' : 'critical',
        statusLabel: bps <= 35 ? 'Contained' : 'High impact',
      },
      {
        id: 'impact',
        label: 'Market Impact Cost',
        value: `$${impact.toFixed(0)}`,
        status: 'neutral',
      },
      {
        id: 'levels',
        label: 'Book Tiers Swept',
        value: String(levels),
        unit: '/ 10',
        status: levels <= 4 ? 'nominal' : 'warning',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateOrderBookChallenge(params, metrics),
  Component: OrderBookView,
  ControlsComponent: OrderBookControls,
};
