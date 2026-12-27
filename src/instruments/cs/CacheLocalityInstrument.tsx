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
import { simulateCpuCache, type CacheParams } from './cacheMath';

function toCacheParams(p: ParamMap): CacheParams {
  return {
    strideElements: Number(p.strideElements ?? 1),
    blockBytes: Number(p.blockBytes ?? 64),
    associativity: Number(p.associativity ?? 2),
    threadPaddingBytes: Number(p.threadPaddingBytes ?? 64),
  };
}

export const CacheLocalityView: React.FC<InstrumentViewProps> = ({ params }) => {
  const cp = toCacheParams(params);
  const m = useMemo(() => simulateCpuCache(cp), [cp]);

  const floatsPerLine = cp.blockBytes / 4;

  return (
    <div className="space-y-4">
      {/* 64-access Hit/Miss Trace Grid */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3 space-y-2">
        <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>64 Memory Reads (Stride = {cp.strideElements} floats · {cp.blockBytes}B cache line = {floatsPerLine} floats)</span>
          <span className={m.hitRatePct >= 88 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
            {m.hitRatePct.toFixed(1)}% L1 Hits
          </span>
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
          {m.accesses.map((a) => (
            <div
              key={a.index}
              title={`#${a.index} addr=${a.byteAddr}B: ${a.hit ? 'L1 HIT' : a.conflict ? 'CONFLICT MISS' : 'COLD MISS'}`}
              className={`h-5 rounded-[2px] border flex items-center justify-center font-mono text-[8px] font-bold ${
                a.hit
                  ? 'bg-emerald-500/80 border-emerald-400 text-slate-950'
                  : a.conflict
                  ? 'bg-amber-500/80 border-amber-400 text-slate-950'
                  : 'bg-rose-500/80 border-rose-400 text-white'
              }`}
            >
              {a.hit ? 'H' : a.conflict ? 'C' : 'M'}
            </div>
          ))}
        </div>
        <div className="flex gap-4 text-[10px] font-mono text-slate-400 pt-1">
          <span className="text-emerald-400">H = L1 Hit (4 cyc)</span>
          <span className="text-rose-400">M = Cold Miss ({m.compulsoryMisses})</span>
          <span className="text-amber-400">C = Conflict Miss ({m.conflictMisses})</span>
        </div>
      </div>

      {/* Multi-core False Sharing Cache-Line Inspector */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono space-y-2">
        <div className="flex flex-wrap justify-between gap-2">
          <span className="text-slate-600 dark:text-slate-400">
            Two-Core Counter Layout (Line = {cp.blockBytes}B · Gap = {cp.threadPaddingBytes}B)
          </span>
          <span className={m.hasFalseSharing ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
            {m.hasFalseSharing ? 'FALSE SHARING PING-PONG (+42 cyc)' : 'ISOLATED CACHE LINES (0 invalidations)'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 rounded bg-sky-500/20 border border-sky-500/50 text-sky-700 dark:text-sky-300">Core 0 @0B</span>
          <span className="flex-1 text-center text-[10px] text-slate-500 border-b border-dashed border-slate-400 dark:border-slate-700">
            +{cp.threadPaddingBytes}B pad
          </span>
          <span className={`px-2 py-1 rounded border ${m.hasFalseSharing ? 'bg-rose-500/20 border-rose-500/60 text-rose-700 dark:text-rose-300' : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'}`}>
            Core 1 @{4 + cp.threadPaddingBytes}B
          </span>
        </div>
      </div>
    </div>
  );
};

export const CacheLocalityControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const cp = toCacheParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="cs-stride" className="font-medium">Memory Stride (Elements)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{cp.strideElements} floats</span></div>
        <input id="cs-stride" type="range" min={1} max={16} step={1} value={cp.strideElements} onChange={(e) => onChangeParams({ strideElements: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-1">
        <div className="text-xs font-medium">Cache Line Size &amp; Associativity</div>
        <div className="grid grid-cols-3 gap-1.5">
          {[16, 32, 64].map((b) => (
            <button key={b} type="button" onClick={() => onChangeParams({ blockBytes: b })} className={`py-1 rounded border text-[11px] font-mono ${cp.blockBytes === b ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-semibold' : 'border-slate-200 dark:border-[#232c40]'}`}>{b}B line</button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {[1, 2, 4].map((a) => (
            <button key={a} type="button" onClick={() => onChangeParams({ associativity: a })} className={`py-1 rounded border text-[11px] font-mono ${cp.associativity === a ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-semibold' : 'border-slate-200 dark:border-[#232c40]'}`}>{a === 1 ? '1-way' : `${a}-way`}</button>
          ))}
        </div>
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="cs-pad" className="font-medium">Thread Counter Padding</label><span className="font-mono font-semibold">{cp.threadPaddingBytes} bytes</span></div>
        <input id="cs-pad" type="range" min={0} max={64} step={4} value={cp.threadPaddingBytes} onChange={(e) => onChangeParams({ threadPaddingBytes: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateCacheChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const hitRate = Number(metrics.hitRatePct ?? 0);
  const cyc = Number(metrics.avgCyclesPerAccess ?? 999);
  const falseShare = Boolean(metrics.hasFalseSharing ?? true);

  const hitOk = hitRate >= 90;
  const latOk = cyc <= 14;
  const fsOk = !falseShare;
  const passed = hitOk && latOk && fsOk;

  const misses: string[] = [];
  if (!hitOk) misses.push(`Hit rate is ${hitRate.toFixed(1)}% (target ≥ 90% via contiguous stride-1 access & spatial prefetch).`);
  if (!fsOk) misses.push('False sharing is active—pad multi-core counters onto separate cache lines!');
  if (!latOk) misses.push(`Effective latency is ${cyc.toFixed(1)} cycles/access (must be ≤ 14.0 cycles).`);

  return {
    passed,
    summary: passed
      ? `Hardware-sympathetic layout! Hit rate reached ${hitRate.toFixed(1)}% with zero coherence invalidations, slashing access latency to ${cyc.toFixed(1)} cycles.`
      : 'Cache misses or multi-core false sharing invalidations still stall the CPU pipeline.',
    misses,
    reflectionPrompt: 'Why can scanning 10 million numbers in sequential order run 10× faster than jumping stride-16 through the exact same numbers?',
    expertReasoning:
      'CPU caches fetch whole 64-byte cache lines (16 floats) per RAM miss. Sequential stride-1 reads amortize 1 RAM trip across 16 values (~11 cycles average), whereas stride-16 throws away 15 of the 16 fetched floats on every line (~120 cycles average).',
  };
}

export const cacheLocalityPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'cs-cache-locality',
  subject: 'cs',
  name: 'CPU Cache Lines & Spatial Locality Lab',
  defaultParams: { strideElements: 1, blockBytes: 64, associativity: 2, threadPaddingBytes: 64 },
  computeMetrics: (params) => {
    const m = simulateCpuCache(toCacheParams(params));
    return {
      hitRatePct: m.hitRatePct,
      avgCyclesPerAccess: m.avgCyclesPerAccess,
      conflictMisses: m.conflictMisses,
      compulsoryMisses: m.compulsoryMisses,
      hasFalseSharing: m.hasFalseSharing,
      speedupVsWorst: m.speedupVsWorst,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'hit', label: 'L1 Hit Rate', value: Number(metrics.hitRatePct ?? 0).toFixed(1), unit: '%', status: Number(metrics.hitRatePct ?? 0) >= 90 ? 'nominal' : 'critical' },
    { id: 'cyc', label: 'Avg Access Cost', value: Number(metrics.avgCyclesPerAccess ?? 0).toFixed(1), unit: 'cyc', status: Number(metrics.avgCyclesPerAccess ?? 99) <= 14 ? 'nominal' : 'warning' },
    { id: 'conf', label: 'Conflict Misses', value: String(Math.round(Number(metrics.conflictMisses ?? 0))), status: Number(metrics.conflictMisses ?? 0) > 4 ? 'warning' : 'neutral' },
    { id: 'fs', label: 'False Sharing', value: Boolean(metrics.hasFalseSharing) ? 'Active' : 'Clean', status: Boolean(metrics.hasFalseSharing) ? 'critical' : 'nominal' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateCacheChallenge(params, metrics),
  Component: CacheLocalityView,
  ControlsComponent: CacheLocalityControls,
};
