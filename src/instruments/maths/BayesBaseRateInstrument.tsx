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
import { computeBayesScreening, type BayesParams } from './bayesMath';

function toBayesParams(p: ParamMap): BayesParams {
  return {
    prevalencePct: Number(p.prevalencePct ?? 1.0),
    sensitivityPct: Number(p.sensitivityPct ?? 95),
    specificityPct: Number(p.specificityPct ?? 95),
    repeatTest: Boolean(p.repeatTest ?? false),
  };
}

export const BayesBaseRateView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const bp = toBayesParams(params);
  const m = useMemo(() => computeBayesScreening(bp), [bp]);

  const tpBar = Math.max(2, (m.tpPer1000 / Math.max(1, m.totalPosPer1000)) * 440);
  const fpBar = Math.max(2, 440 - tpBar);

  return (
    <div className="space-y-4">
      {/* Probability Tree / Cohort Breakdown */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-slate-300">
            Out of <strong>1,000</strong> people screened ({bp.repeatTest ? '2 independent tests +' : '1 test +'}):
          </span>
          <button
            type="button"
            onClick={() => onChangeParams({ repeatTest: !bp.repeatTest })}
            className={`px-3 py-1 rounded-md border text-[11px] font-medium transition-colors ${
              bp.repeatTest
                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-500'
            }`}
          >
            {bp.repeatTest ? '2nd Confirmatory Test: ON' : 'Add 2nd Confirmatory Test'}
          </button>
        </div>

        {/* Visual split of ALL positive results */}
        <svg viewBox="0 0 480 120" className="w-full h-auto select-none" role="img" aria-label="Natural frequency breakdown comparing true positives versus false positives">
          <text x="20" y="20" className="fill-slate-400 font-mono text-[9.5px]">
            ALL POSITIVE ALARMS = {m.totalPosPer1000.toFixed(1)} people
          </text>
          {/* Bar */}
          <rect x="20" y="32" width={tpBar} height="44" rx="4" fill="#10b981" />
          <rect x={20 + tpBar} y="32" width={fpBar} height="44" rx="4" fill="#f43f5e" />

          <text x={20 + tpBar / 2} y="58" textAnchor="middle" className="fill-slate-950 font-mono text-[10px] font-bold">
            {m.posteriorPct >= 14 ? `${m.posteriorPct.toFixed(1)}% TRUE` : ''}
          </text>
          <text x={20 + tpBar + fpBar / 2} y="58" textAnchor="middle" className="fill-white font-mono text-[10px] font-bold">
            {m.falseDiscoveryPct >= 14 ? `${m.falseDiscoveryPct.toFixed(1)}% FALSE` : ''}
          </text>

          <text x="20" y="96" className="fill-emerald-300 font-mono text-[9px]">
            ■ True Positives: {m.tpPer1000.toFixed(2)}
          </text>
          <text x="200" y="96" className="fill-rose-300 font-mono text-[9px]">
            ■ False Alarms: {m.fpPer1000.toFixed(2)}
          </text>
          <text x="460" y="96" textAnchor="end" className="fill-slate-400 font-mono text-[9px]">
            LR+ = {m.likelihoodRatioPos.toFixed(1)}×
          </text>
          <text x="20" y="112" className="fill-slate-500 font-mono text-[8.5px]">
            True Negatives: {m.tnPer1000.toFixed(1)} · Missed Cases (False Negatives): {m.fnPer1000.toFixed(2)}
          </text>
        </svg>
      </div>

      {/* Exact Bayes equation */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono flex flex-wrap justify-between gap-2">
        <span>
          P(D | {bp.repeatTest ? '++' : '+'}) = <strong>{m.posteriorPct.toFixed(1)}%</strong>
          {bp.repeatTest && (
            <span className="text-slate-500 ml-2">(up from {m.singleTestPosteriorPct.toFixed(1)}% single test)</span>
          )}
        </span>
        <span className={m.posteriorPct >= 75 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
          {m.posteriorPct >= 75 ? 'High Diagnostic Confidence' : 'Base-Rate False Alarm Dominance'}
        </span>
      </div>
    </div>
  );
};

export const BayesBaseRateControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const bp = toBayesParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="by-prev" className="font-medium">Base Rate / Prevalence</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{bp.prevalencePct.toFixed(1)}%</span></div>
        <input id="by-prev" type="range" min={0.2} max={25} step={0.2} value={bp.prevalencePct} onChange={(e) => onChangeParams({ prevalencePct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="by-sens" className="font-medium">Sensitivity P(+ | D)</label><span className="font-mono font-semibold">{bp.sensitivityPct.toFixed(1)}%</span></div>
        <input id="by-sens" type="range" min={60} max={99.5} step={0.5} value={bp.sensitivityPct} onChange={(e) => onChangeParams({ sensitivityPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="by-spec" className="font-medium">Specificity P(− | ~D)</label><span className="font-mono font-semibold">{bp.specificityPct.toFixed(1)}%</span></div>
        <input id="by-spec" type="range" min={60} max={99.5} step={0.5} value={bp.specificityPct} onChange={(e) => onChangeParams({ specificityPct: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateBayesChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const bp = toBayesParams(params);
  const ppv = Number(metrics.posteriorPct ?? 0);
  const prevOk = bp.prevalencePct <= 1.0;
  const specOk = bp.specificityPct <= 95.5; // prove you can solve it even with an imperfect 95% test via confirmation!
  const ppvOk = ppv >= 75;
  const passed = prevOk && specOk && ppvOk;

  const misses: string[] = [];
  if (!prevOk) misses.push(`Keep rare-disease prevalence ≤ 1.0% (currently ${bp.prevalencePct.toFixed(1)}%).`);
  if (!specOk) misses.push(`Keep single-test specificity realistic at ≤ 95.5% (currently ${bp.specificityPct.toFixed(1)}%).`);
  if (!ppvOk) misses.push(`Positive predictive value is ${ppv.toFixed(1)}% (needs ≥ 75%—enable a 2nd independent confirmatory test!).`);

  return {
    passed,
    summary: passed
      ? `Base-rate trap defeated! Chaining a second independent test squares the 19× likelihood ratio to 361×, lifting PPV from ${Number(metrics.singleTestPosteriorPct).toFixed(1)}% to ${ppv.toFixed(1)}%!`
      : 'Single positive test still suffers massive false-alarm dilution on a rare 1% condition.',
    misses,
    reflectionPrompt: 'Why does a 95% accurate test give mostly wrong positive alarms when screening a 1% rare disease?',
    expertReasoning:
      'There are 99 healthy people for every 1 sick person. A 5% false-positive rate generates ~50 false alarms among 990 healthy people—swamping the 9.5 true positives found among 10 sick people. Confirming with a second independent test cuts false positives from 5% to 0.25%!',
  };
}

export const bayesBaseRatePlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'maths-bayes-base-rate',
  subject: 'maths',
  name: 'Bayes Theorem & Base-Rate Screening Lab',
  defaultParams: { prevalencePct: 1.0, sensitivityPct: 95, specificityPct: 95, repeatTest: false },
  computeMetrics: (params) => {
    const m = computeBayesScreening(toBayesParams(params));
    return {
      posteriorPct: m.posteriorPct,
      singleTestPosteriorPct: m.singleTestPosteriorPct,
      falseDiscoveryPct: m.falseDiscoveryPct,
      likelihoodRatioPos: m.likelihoodRatioPos,
      tpPer1000: m.tpPer1000,
      fpPer1000: m.fpPer1000,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'ppv', label: 'Posterior P(D|+)', value: Number(metrics.posteriorPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.posteriorPct ?? 0) >= 75 ? 'nominal' : 'critical' },
    { id: 'fdr', label: 'False Alarm Share', value: Number(metrics.falseDiscoveryPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.falseDiscoveryPct ?? 0) <= 25 ? 'nominal' : 'warning' },
    { id: 'lr', label: 'Likelihood Ratio+', value: Number(metrics.likelihoodRatioPos ?? 1).toFixed(1), unit: '×', status: 'neutral' },
    { id: 'tp-fp', label: 'True / False Pos', value: `${Number(metrics.tpPer1000 ?? 0).toFixed(1)}/${Number(metrics.fpPer1000 ?? 0).toFixed(1)}`, status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateBayesChallenge(params, metrics),
  Component: BayesBaseRateView,
  ControlsComponent: BayesBaseRateControls,
};
