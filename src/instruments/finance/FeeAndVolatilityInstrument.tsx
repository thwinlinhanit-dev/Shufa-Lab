import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import { computeFinanceMetrics, type FinanceParams } from './financeMath';

function toFinanceParams(p: ParamMap): FinanceParams {
  return {
    initialPrincipal: Number(p.initialPrincipal ?? 100000),
    annualReturnPct: Number(p.annualReturnPct ?? 7.0),
    annualFeePct: Number(p.annualFeePct ?? 1.5),
    volatilityPct: Number(p.volatilityPct ?? 18),
    years: Number(p.years ?? 30),
    stockAllocPct: Number(p.stockAllocPct ?? 80),
    withdrawalPct: Number(p.withdrawalPct ?? 0),
    earlyCrash: Boolean(p.earlyCrash ?? false),
    drawdownTestPct: Number(p.drawdownTestPct ?? 50),
  };
}

function formatMoney(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${Math.round(v / 1000)}k`;
  return `$${Math.round(v)}`;
}

export const FeeAndVolatilityView: React.FC<InstrumentViewProps> = ({ params }) => {
  const fp = toFinanceParams(params);
  const [chartTab, setChartTab] = useState<'waterfall' | 'montecarlo'>('waterfall');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const computed = useMemo(() => computeFinanceMetrics(fp), [fp]);

  useEffect(() => {
    if (fp.withdrawalPct > 0 || fp.earlyCrash) {
      setChartTab('montecarlo');
    }
  }, [fp.withdrawalPct, fp.earlyCrash]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
    }

    const w = canvas.width;
    const h = canvas.height;
    const padL = 58 * dpr;
    const padR = 20 * dpr;
    const padT = 20 * dpr;
    const padB = 30 * dpr;
    const plotW = Math.max(10, w - padL - padR);
    const plotH = Math.max(10, h - padT - padB);

    ctx.clearRect(0, 0, w, h);

    const years = Math.round(fp.years);

    if (chartTab === 'waterfall') {
      const { gross, net } = computed.compound;
      const maxY = Math.max(...gross, fp.initialPrincipal * 1.2);

      // Grid lines
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1 * dpr;
      ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#94a3b8';

      for (let i = 0; i <= 4; i++) {
        const yVal = (maxY * i) / 4;
        const yPx = padT + plotH - (yVal / maxY) * plotH;
        ctx.beginPath();
        ctx.moveTo(padL, yPx);
        ctx.lineTo(padL + plotW, yPx);
        ctx.stroke();
        ctx.fillText(formatMoney(yVal), 6 * dpr, yPx + 3 * dpr);
      }

      const toX = (yr: number) => padL + (yr / years) * plotW;
      const toY = (val: number) => padT + plotH - (val / maxY) * plotH;

      // Fee lost shaded wedge
      ctx.beginPath();
      gross.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      for (let idx = net.length - 1; idx >= 0; idx--) {
        ctx.lineTo(toX(idx), toY(net[idx]));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fill();

      // Gross line
      ctx.beginPath();
      gross.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5 * dpr;
      ctx.stroke();

      // Net line
      ctx.beginPath();
      net.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5 * dpr;
      ctx.stroke();

      // X axis labels
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Yr 0', padL, h - 8 * dpr);
      ctx.fillText(`Yr ${years}`, padL + plotW - 34 * dpr, h - 8 * dpr);
    } else {
      const { p10, p50, p90, samplePaths } = computed.mc;
      const maxY = Math.max(...p90, fp.initialPrincipal * 1.4);

      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1 * dpr;
      ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#94a3b8';

      for (let i = 0; i <= 4; i++) {
        const yVal = (maxY * i) / 4;
        const yPx = padT + plotH - (yVal / maxY) * plotH;
        ctx.beginPath();
        ctx.moveTo(padL, yPx);
        ctx.lineTo(padL + plotW, yPx);
        ctx.stroke();
        ctx.fillText(formatMoney(yVal), 6 * dpr, yPx + 3 * dpr);
      }

      const toX = (yr: number) => padL + (yr / years) * plotW;
      const toY = (val: number) => padT + plotH - Math.min(1, val / maxY) * plotH;

      // Sample paths
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1 * dpr;
      for (const path of samplePaths) {
        ctx.beginPath();
        path.forEach((v, idx) => {
          if (idx === 0) ctx.moveTo(toX(idx), toY(v));
          else ctx.lineTo(toX(idx), toY(v));
        });
        ctx.stroke();
      }

      // 10th-90th percentile band
      ctx.beginPath();
      p90.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      for (let idx = p10.length - 1; idx >= 0; idx--) {
        ctx.lineTo(toX(idx), toY(p10[idx]));
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fill();

      // P10 line
      ctx.beginPath();
      p10.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      // P50 median line
      ctx.beginPath();
      p50.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5 * dpr;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Yr 0', padL, h - 8 * dpr);
      ctx.fillText(`Yr ${years}`, padL + plotW - 34 * dpr, h - 8 * dpr);
    }
  }, [chartTab, computed, fp.initialPrincipal, fp.years]);

  const recovery = computed.metrics.recoveryNeededPct;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-[#0d111a] p-1">
          <button
            type="button"
            onClick={() => setChartTab('waterfall')}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              chartTab === 'waterfall'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Fee Drag Waterfall
          </button>
          <button
            type="button"
            onClick={() => setChartTab('montecarlo')}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              chartTab === 'montecarlo'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Monte Carlo Fan (500 paths)
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          {chartTab === 'waterfall' ? (
            <>
              <span className="text-sky-600 dark:text-sky-400">
                Gross: {formatMoney(computed.metrics.grossFinalWealth)}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                Net: {formatMoney(computed.metrics.netFinalWealth)}
              </span>
              <span className="text-rose-600 dark:text-rose-400">
                Lost to Fee: {computed.metrics.feeDragPct.toFixed(1)}%
              </span>
            </>
          ) : (
            <>
              <span className="text-sky-600 dark:text-sky-400">
                Median (P50): {formatMoney(computed.mc.medianEndingWealth)}
              </span>
              <span className={computed.mc.ruinProbabilityPct > 10 ? 'text-rose-500' : 'text-emerald-500'}>
                Ruin Prob: {computed.mc.ruinProbabilityPct.toFixed(1)}%
              </span>
            </>
          )}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-64 rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950"
      />

      {/* Asymmetric Drawdown Recovery Bar */}
      <div className="rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-50 dark:bg-[#0d111a] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-200">
            Asymmetric Drawdown Recovery: A <span className="font-mono text-rose-600 dark:text-rose-400">−{fp.drawdownTestPct.toFixed(0)}%</span> loss requires{' '}
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              +{recovery.toFixed(1)}%
            </span>{' '}
            gain to break even.
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-3 rounded bg-slate-200 dark:bg-[#1a2234] overflow-hidden flex justify-end">
            <div
              className="h-full bg-rose-500"
              style={{ width: `${Math.min(100, fp.drawdownTestPct)}%` }}
            />
          </div>
          <div className="h-3 rounded bg-slate-200 dark:bg-[#1a2234] overflow-hidden">
            <div
              className="h-full bg-emerald-500"
              style={{ width: `${Math.min(100, (recovery / 300) * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const FeeAndVolatilityControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const fp = toFinanceParams(params);

  return (
    <div className="space-y-3.5">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="fin-fee" className="font-medium">Annual Expense Fee</label>
          <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
            {fp.annualFeePct.toFixed(2)}%
          </span>
        </div>
        <input
          id="fin-fee"
          type="range"
          min={0.03}
          max={2.5}
          step={0.01}
          value={fp.annualFeePct}
          onChange={(e) => onChangeParams({ annualFeePct: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="fin-years" className="font-medium">Horizon</label>
          <span className="font-mono font-semibold">{fp.years.toFixed(0)} yrs</span>
        </div>
        <input
          id="fin-years"
          type="range"
          min={5}
          max={40}
          step={1}
          value={fp.years}
          onChange={(e) => onChangeParams({ years: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="fin-stock" className="font-medium">Equity Allocation (vs Bonds)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {fp.stockAllocPct.toFixed(0)}% / {(100 - fp.stockAllocPct).toFixed(0)}%
          </span>
        </div>
        <input
          id="fin-stock"
          type="range"
          min={0}
          max={100}
          step={5}
          value={fp.stockAllocPct}
          onChange={(e) => onChangeParams({ stockAllocPct: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="fin-vol" className="font-medium">Equity Volatility (σ)</label>
          <span className="font-mono font-semibold">{fp.volatilityPct.toFixed(0)}%</span>
        </div>
        <input
          id="fin-vol"
          type="range"
          min={5}
          max={35}
          step={1}
          value={fp.volatilityPct}
          onChange={(e) => onChangeParams({ volatilityPct: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="fin-withdraw" className="font-medium">Annual Withdrawal Rate</label>
          <span className="font-mono font-semibold">{fp.withdrawalPct.toFixed(1)}%</span>
        </div>
        <input
          id="fin-withdraw"
          type="range"
          min={0}
          max={8}
          step={0.2}
          value={fp.withdrawalPct}
          onChange={(e) => onChangeParams({ withdrawalPct: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="fin-dd" className="font-medium">Drawdown Recovery Probe</label>
          <span className="font-mono font-semibold">−{fp.drawdownTestPct.toFixed(0)}%</span>
        </div>
        <input
          id="fin-dd"
          type="range"
          min={5}
          max={80}
          step={5}
          value={fp.drawdownTestPct}
          onChange={(e) => onChangeParams({ drawdownTestPct: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-[#1c2436] flex items-center justify-between">
        <span className="text-xs font-medium">Early Sequence Crash (−34% Yr 1)</span>
        <button
          type="button"
          onClick={() => onChangeParams({ earlyCrash: !fp.earlyCrash })}
          className={`rounded-md border px-3 py-1 text-xs font-medium ${
            fp.earlyCrash
              ? 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              : 'border-slate-200 dark:border-[#232c40] text-slate-500'
          }`}
        >
          {fp.earlyCrash ? 'Active' : 'Off'}
        </button>
      </div>
    </div>
  );
};

export function evaluateFinanceChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const fp = toFinanceParams(params);
  const ruin = Number(metrics.ruinProbabilityPct ?? 100);
  const median = Number(metrics.medianEndingWealth ?? 0);
  const targetWealth = fp.initialPrincipal * 0.9; // Preserve >= 90% of starting principal after 25y withdrawals + early crash

  const crashOk = fp.earlyCrash;
  const withdrawOk = fp.withdrawalPct >= 3.5;
  const ruinOk = ruin <= 10;
  const medianOk = median >= targetWealth;
  const passed = crashOk && withdrawOk && ruinOk && medianOk;

  const misses: string[] = [];
  if (!crashOk) misses.push('Keep Early Sequence Crash active to stress-test the retiree portfolio.');
  if (!withdrawOk) misses.push('Keep Annual Withdrawal Rate at ≥ 3.5% for retirement income.');
  if (!ruinOk) misses.push(`Ruin probability is ${ruin.toFixed(1)}% (must be ≤ 10.0%).`);
  if (!medianOk) misses.push(`Median ending wealth is ${formatMoney(median)} (must reach ≥ ${formatMoney(targetWealth)}).`);

  return {
    passed,
    summary: passed
      ? `Balanced ${fp.stockAllocPct}% equities / ${100 - fp.stockAllocPct}% bonds at ${fp.annualFeePct.toFixed(2)}% fee: Ruin ${ruin.toFixed(1)}%, Median ${formatMoney(median)}.`
      : 'Portfolio either fails under early sequence-of-returns stress or loses too much to fees and volatility drag.',
    misses,
    reflectionPrompt:
      'Why does adding low-volatility bonds and cutting annual fees from 1.5% to <0.2% protect a retiree even more than chasing higher expected returns?',
    expertReasoning:
      'Sequence-of-returns risk punishes forced withdrawals during a Year-1 crash because sold shares cannot recover. Lowering fees and moderating equity allocation (typically 55%–70% equities with ≤0.25% fee) shrinks Year-1 drawdown while keeping geometric compounding intact.',
  };
}

export const financeLabPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'finance-fee-volatility',
  subject: 'finance',
  name: 'Fee Drag, Volatility & Monte Carlo Simulator',
  defaultParams: {
    initialPrincipal: 100000,
    annualReturnPct: 7.0,
    annualFeePct: 1.5,
    volatilityPct: 18,
    years: 30,
    stockAllocPct: 100,
    withdrawalPct: 0,
    earlyCrash: false,
    drawdownTestPct: 50,
  },
  computeMetrics: (params) => {
    const { metrics } = computeFinanceMetrics(toFinanceParams(params));
    return { ...metrics };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const feeDrag = Number(metrics.feeDragPct ?? 0);
    const geom = Number(metrics.geomReturnPct ?? 0);
    const ruin = Number(metrics.ruinProbabilityPct ?? 0);
    const recovery = Number(metrics.recoveryNeededPct ?? 0);

    return [
      {
        id: 'fee-drag',
        label: 'Wealth Lost to Fees',
        value: feeDrag.toFixed(1),
        unit: '%',
        status: feeDrag < 10 ? 'nominal' : feeDrag < 22 ? 'warning' : 'critical',
        statusLabel: feeDrag < 10 ? 'Low Drag' : feeDrag < 22 ? 'Moderate' : 'Severe Drag',
      },
      {
        id: 'geom-return',
        label: 'Geometric Net CAGR',
        value: geom.toFixed(2),
        unit: '%',
        status: 'neutral',
      },
      {
        id: 'dd-recovery',
        label: 'Break-Even Gain Needed',
        value: `+${recovery.toFixed(0)}`,
        unit: '%',
        status: 'neutral',
      },
      {
        id: 'mc-ruin',
        label: 'MC Ruin Probability',
        value: ruin.toFixed(1),
        unit: '%',
        status: ruin <= 10 ? 'nominal' : ruin <= 25 ? 'warning' : 'critical',
        statusLabel: ruin <= 10 ? 'Resilient' : 'Fragile',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateFinanceChallenge(params, metrics),
  Component: FeeAndVolatilityView,
  ControlsComponent: FeeAndVolatilityControls,
};
