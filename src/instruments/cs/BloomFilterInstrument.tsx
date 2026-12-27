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
import { computeBloomFilter, type BloomParams } from './bloomFilterMath';

function toBloomParams(p: ParamMap): BloomParams {
  return {
    bitCountM: Number(p.bitCountM ?? 128),
    hashCountK: Number(p.hashCountK ?? 4),
    insertedN: Number(p.insertedN ?? 20),
  };
}

export const BloomFilterView: React.FC<InstrumentViewProps> = ({ params }) => {
  const bp = toBloomParams(params);
  const m = useMemo(() => computeBloomFilter(bp), [bp]);

  const cols = 16;
  const rows = Math.ceil(bp.bitCountM / cols);

  return (
    <div className="space-y-4">
      {/* Live bit array grid */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3 space-y-2">
        <div className="flex justify-between text-[11px] font-mono text-slate-400">
          <span>Bit Vector ({bp.bitCountM} bits · {m.setBitsCount} set to 1)</span>
          <span className={m.fillPct > 72 ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
            Fill {m.fillPct.toFixed(0)}% (ideal ~50%)
          </span>
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {m.bits.map((on, i) => (
            <div
              key={i}
              className={`h-3.5 rounded-[2px] border text-[7px] font-mono flex items-center justify-center ${
                on
                  ? 'bg-sky-500/85 border-sky-400 text-slate-950 font-bold'
                  : 'bg-[#0f172a] border-[#1e293b] text-slate-600'
              }`}
              style={{ opacity: rows > 12 ? 0.92 : 1 }}
            >
              {rows <= 10 ? (on ? '1' : '0') : ''}
            </div>
          ))}
        </div>
      </div>

      {/* False positive rate vs k hash functions curve */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 128" className="w-full h-auto select-none" role="img" aria-label="Bloom filter false positive probability versus hash count k">
          {[0, 25, 50, 75, 100].map((pct) => {
            const y = 16 + (1 - pct / 100) * 84;
            return (
              <g key={pct}>
                <line x1="40" y1={y} x2="500" y2={y} stroke="#1e293b" strokeWidth="1" />
                <text x="34" y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8px]">{pct}%</text>
              </g>
            );
          })}
          {m.fpCurve.map((pt, i) => {
            const x = 40 + ((pt.k - 1) / 11) * 460;
            const y = 16 + (1 - Math.min(100, pt.fpPct) / 100) * 84;
            const next = m.fpCurve[i + 1];
            return (
              <g key={pt.k}>
                {next && (
                  <line
                    x1={x}
                    y1={y}
                    x2={40 + ((next.k - 1) / 11) * 460}
                    y2={16 + (1 - Math.min(100, next.fpPct) / 100) * 84}
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={pt.k === bp.hashCountK ? 5.5 : 3}
                  fill={pt.k === bp.hashCountK ? '#38bdf8' : '#f59e0b'}
                  stroke="#020617"
                  strokeWidth="1.2"
                />
                <text x={x} y="116" textAnchor="middle" className="fill-slate-400 font-mono text-[8px]">k={pt.k}</text>
              </g>
            );
          })}
          <text x="500" y="13" textAnchor="end" className="fill-emerald-300 font-mono text-[8.5px]">
            Optimal k* ≈ {m.optimalK.toFixed(1)} · Empirical FP: {m.sampleFalsePositives}/100
          </text>
        </svg>
      </div>
    </div>
  );
};

export const BloomFilterControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const bp = toBloomParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="bf-k" className="font-medium">Hash Functions (k)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{bp.hashCountK}</span></div>
        <input id="bf-k" type="range" min={1} max={10} step={1} value={bp.hashCountK} onChange={(e) => onChangeParams({ hashCountK: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="bf-m" className="font-medium">Memory Size (m bits)</label><span className="font-mono font-semibold">{bp.bitCountM} bits</span></div>
        <input id="bf-m" type="range" min={32} max={256} step={16} value={bp.bitCountM} onChange={(e) => onChangeParams({ bitCountM: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="bf-n" className="font-medium">Inserted Items (n)</label><span className="font-mono font-semibold">{bp.insertedN} keys</span></div>
        <input id="bf-n" type="range" min={5} max={50} step={1} value={bp.insertedN} onChange={(e) => onChangeParams({ insertedN: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateBloomChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const bp = toBloomParams(params);
  const fp = Number(metrics.falsePositivePct ?? 99);
  const memOk = bp.bitCountM <= 160 && bp.insertedN >= 20;
  const fpOk = fp <= 5.5;
  const kOk = bp.hashCountK <= 7;
  const passed = memOk && fpOk && kOk;

  const misses: string[] = [];
  if (!memOk) misses.push(`Stay within memory budget m ≤ 160 bits with n ≥ 20 keys (currently m=${bp.bitCountM}, n=${bp.insertedN}).`);
  if (!fpOk) misses.push(`False-positive rate is ${fp.toFixed(1)}% (must be ≤ 5.5%).`);
  if (!kOk) misses.push(`Keep hash count k ≤ 7 to avoid excess CPU hashing overhead.`);

  return {
    passed,
    summary: passed
      ? `Optimal Bloom filter! With ${bp.bitCountM} bits and k = ${bp.hashCountK} hashes (~${Number(metrics.bitsPerItem).toFixed(1)} bits/key), false positives drop to ${fp.toFixed(2)}%—with zero false negatives.`
      : 'Filter either overflows memory, uses too many/too few hashes, or leaks excessive false positives.',
    misses,
    reflectionPrompt: 'Why does adding MORE hash functions eventually make a Bloom filter WORSE instead of more accurate?',
    expertReasoning:
      'Every extra hash flips another bit per inserted item. Once array fill climbs past 50%, collisions dominate faster than extra hash diversity helps—saturating the bit vector toward all 1s where every query falsely matches.',
  };
}

export const bloomFilterPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'cs-bloom-filter',
  subject: 'cs',
  name: 'Bloom Filter & Probabilistic Hashing Lab',
  defaultParams: { bitCountM: 128, hashCountK: 4, insertedN: 20 },
  computeMetrics: (params) => {
    const m = computeBloomFilter(toBloomParams(params));
    return {
      falsePositivePct: m.falsePositivePct,
      fillPct: m.fillPct,
      optimalK: m.optimalK,
      bitsPerItem: m.bitsPerItem,
      sampleFalsePositives: m.sampleFalsePositives,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'fp', label: 'False Positive Rate', value: Number(metrics.falsePositivePct ?? 0).toFixed(2), unit: '%', status: Number(metrics.falsePositivePct ?? 99) <= 5.5 ? 'nominal' : 'warning' },
    { id: 'fill', label: 'Bit Saturation', value: Number(metrics.fillPct ?? 0).toFixed(0), unit: '%', status: Number(metrics.fillPct ?? 0) > 72 ? 'critical' : 'nominal' },
    { id: 'opt-k', label: 'Optimal k*', value: Number(metrics.optimalK ?? 1).toFixed(1), status: 'neutral' },
    { id: 'bpi', label: 'Bits per Key', value: Number(metrics.bitsPerItem ?? 0).toFixed(1), unit: 'bits', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateBloomChallenge(params, metrics),
  Component: BloomFilterView,
  ControlsComponent: BloomFilterControls,
};
