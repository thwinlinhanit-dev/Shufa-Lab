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
import { simulateQuorumCluster, type QuorumParams } from './quorumMath';

function toQuorumParams(p: ParamMap): QuorumParams {
  return {
    clusterSizeN: Number(p.clusterSizeN ?? 5),
    writeQuorumW: Number(p.writeQuorumW ?? 3),
    readQuorumR: Number(p.readQuorumR ?? 3),
    crashedNodes: Number(p.crashedNodes ?? 0),
    partitionedNodes: Number(p.partitionedNodes ?? 0),
  };
}

export const QuorumConsensusView: React.FC<InstrumentViewProps> = ({ params }) => {
  const qp = toQuorumParams(params);
  const m = useMemo(() => simulateQuorumCluster(qp), [qp]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 206" className="w-full h-auto select-none" role="img" aria-label="Distributed cluster nodes, network partition boundary, and read-write quorum overlap bars">
          {/* Top: Cluster Topology */}
          <text x="20" y="20" className="fill-slate-300 font-mono text-[9.5px]">
            Cluster Topology (N = {qp.clusterSizeN} nodes · {m.reachableHealthy} reachable)
          </text>
          <text x="500" y="20" textAnchor="end" className={m.regimeLabel === 'Linearizable Quorum' ? 'fill-emerald-400 font-mono text-[9.5px] font-semibold' : 'fill-rose-400 font-mono text-[9.5px] font-semibold'}>
            {m.regimeLabel}
          </text>

          {m.nodes.map((node, idx) => {
            const spacing = 460 / m.nodes.length;
            const cx = 36 + spacing * 0.5 + idx * spacing;
            const cy = 66;
            const color =
              node.state === 'healthy-majority'
                ? '#10b981'
                : node.state === 'partitioned'
                ? '#f59e0b'
                : '#f43f5e';
            return (
              <g key={node.id}>
                <circle cx={cx} cy={cy} r="20" fill={`${color}26`} stroke={color} strokeWidth="2" strokeDasharray={node.state === 'partitioned' ? '4 2' : undefined} />
                <text x={cx} y={cy - 1} textAnchor="middle" className="fill-slate-100 font-mono text-[10px] font-bold">
                  N{node.id}
                </text>
                <text x={cx} y={cy + 11} textAnchor="middle" className="fill-slate-300 font-mono text-[7.5px]">
                  {node.state === 'healthy-majority' ? 'ONLINE' : node.state === 'partitioned' ? 'SPLIT' : 'DOWN'}
                </text>
              </g>
            );
          })}

          {/* Bottom: Read + Write Pigeonhole Overlap Diagram */}
          <line x1="20" y1="108" x2="500" y2="108" stroke="#1e293b" strokeWidth="1" />
          <text x="20" y="126" className="fill-slate-300 font-mono text-[9.5px]">
            Pigeonhole Intersection: W ({qp.writeQuorumW}) + R ({qp.readQuorumR}) {qp.writeQuorumW + qp.readQuorumR > qp.clusterSizeN ? '>' : '≤'} N ({qp.clusterSizeN})
          </text>

          {/* Write bar aligned left, Read bar aligned right */}
          <rect x="30" y="140" width="460" height="34" rx="4" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
          <rect x="30" y="142" width={(qp.writeQuorumW / qp.clusterSizeN) * 460} height="14" rx="2" fill="#38bdf8" opacity="0.85" />
          <rect x={30 + ((qp.clusterSizeN - qp.readQuorumR) / qp.clusterSizeN) * 460} y="158" width={(qp.readQuorumR / qp.clusterSizeN) * 460} height="14" rx="2" fill="#10b981" opacity="0.85" />

          <text x="36" y="152" className="fill-slate-950 font-mono text-[8.5px] font-bold">
            Write Quorum W = {qp.writeQuorumW}
          </text>
          <text x="484" y="168" textAnchor="end" className="fill-slate-950 font-mono text-[8.5px] font-bold">
            Read Quorum R = {qp.readQuorumR}
          </text>
          <text x="260" y="194" textAnchor="middle" className={m.overlapGuaranteed ? 'fill-emerald-400 font-mono text-[9px]' : 'fill-rose-400 font-mono text-[9px]'}>
            {m.overlapGuaranteed
              ? `Guaranteed ≥ ${m.minOverlapCount} up-to-date node(s) in every R ∩ W`
              : `No guaranteed overlap (${m.minOverlapCount}) — Stale reads possible!`}
          </text>
        </svg>
      </div>
    </div>
  );
};

export const QuorumConsensusControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const qp = toQuorumParams(params);
  return (
    <div className="space-y-3.5">
      <div className="space-y-1">
        <div className="text-xs font-medium">Cluster Size (N Nodes)</div>
        <div className="grid grid-cols-3 gap-1.5">
          {[3, 5, 7].map((n) => (
            <button key={n} type="button" onClick={() => onChangeParams({ clusterSizeN: n, writeQuorumW: Math.min(n, qp.writeQuorumW), readQuorumR: Math.min(n, qp.readQuorumR), crashedNodes: Math.min(n - 1, qp.crashedNodes), partitionedNodes: 0 })} className={`py-1 rounded border text-[11px] font-mono ${qp.clusterSizeN === n ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-semibold' : 'border-slate-200 dark:border-[#232c40]'}`}>{n} nodes</button>
          ))}
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="qr-w" className="font-medium">Write Quorum (W)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{qp.writeQuorumW} / {qp.clusterSizeN}</span></div>
        <input id="qr-w" type="range" min={1} max={qp.clusterSizeN} step={1} value={qp.writeQuorumW} onChange={(e) => onChangeParams({ writeQuorumW: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="qr-r" className="font-medium">Read Quorum (R)</label><span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{qp.readQuorumR} / {qp.clusterSizeN}</span></div>
        <input id="qr-r" type="range" min={1} max={qp.clusterSizeN} step={1} value={qp.readQuorumR} onChange={(e) => onChangeParams({ readQuorumR: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]"><label htmlFor="qr-cr" className="font-medium">Crashed</label><span className="font-mono text-rose-600 dark:text-rose-400">{qp.crashedNodes}</span></div>
          <input id="qr-cr" type="range" min={0} max={3} step={1} value={qp.crashedNodes} onChange={(e) => onChangeParams({ crashedNodes: Number(e.target.value) })} className="w-full" />
        </div>
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]"><label htmlFor="qr-pt" className="font-medium">Partitioned</label><span className="font-mono text-amber-600 dark:text-amber-400">{qp.partitionedNodes}</span></div>
          <input id="qr-pt" type="range" min={0} max={3} step={1} value={qp.partitionedNodes} onChange={(e) => onChangeParams({ partitionedNodes: Number(e.target.value) })} className="w-full" />
        </div>
      </div>
    </div>
  );
};

export function evaluateQuorumChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const qp = toQuorumParams(params);
  const canWrite = Boolean(metrics.canWrite ?? false);
  const canRead = Boolean(metrics.canRead ?? false);
  const overlap = Boolean(metrics.overlapGuaranteed ?? false);
  const splitBrain = Boolean(metrics.splitBrainRisk ?? true);

  const nOk = qp.clusterSizeN === 5;
  const faultOk = qp.crashedNodes >= 1 && qp.partitionedNodes >= 1;
  const safeOk = canWrite && canRead && overlap && !splitBrain;
  const passed = nOk && faultOk && safeOk;

  const misses: string[] = [];
  if (!nOk) misses.push(`Keep Cluster Size at N = 5 nodes (currently ${qp.clusterSizeN}).`);
  if (!faultOk) misses.push('Keep at least 1 Crashed and 1 Partitioned node active to test fault survival.');
  if (!canWrite || !canRead) misses.push(`Only ${Number(metrics.reachableHealthy ?? 0)} nodes reachable—lower W or R ≤ ${Number(metrics.reachableHealthy ?? 0)} so reads/writes still succeed!`);
  if (!overlap) misses.push(`W + R = ${qp.writeQuorumW + qp.readQuorumR} ≤ ${qp.clusterSizeN} (must exceed N so reads never miss latest write).`);
  if (splitBrain) misses.push(`W = ${qp.writeQuorumW} allows two disconnected sides to write simultaneously—raise W ≥ 3!`);

  return {
    passed,
    summary: passed
      ? `Linearizable Raft/Dynamo quorum holds! Even with 1 crashed and 1 partitioned node (3 alive), W=${qp.writeQuorumW}, R=${qp.readQuorumR} guarantees R+W > 5 with zero split-brain.`
      : 'Quorum either stalls on faults, allows split-brain writes, or risks stale reads.',
    misses,
    reflectionPrompt: 'Why do Raft, etcd, and ZooKeeper almost always deploy odd cluster sizes (3 or 5 nodes) rather than 4?',
    expertReasoning:
      'A 4-node cluster still needs 3 nodes for a strict majority (⌊4/2⌋ + 1 = 3), so it tolerates only 1 failure (4 − 3 = 1)—identical to a 3-node cluster! Adding a 5th node raises majority to 3, unlocking 2-node fault tolerance (5 − 3 = 2) for one extra replica.',
  };
}

export const quorumConsensusPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'cs-raft-quorum',
  subject: 'cs',
  name: 'Distributed Quorum & Split-Brain Lab',
  defaultParams: { clusterSizeN: 5, writeQuorumW: 3, readQuorumR: 3, crashedNodes: 0, partitionedNodes: 0 },
  computeMetrics: (params) => {
    const m = simulateQuorumCluster(toQuorumParams(params));
    return {
      reachableHealthy: m.reachableHealthy,
      minOverlapCount: m.minOverlapCount,
      canWrite: m.canWrite,
      canRead: m.canRead,
      overlapGuaranteed: m.overlapGuaranteed,
      splitBrainRisk: m.splitBrainRisk,
      regimeLabel: m.regimeLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'state', label: 'Cluster Safety', value: String(metrics.regimeLabel ?? '—'), status: String(metrics.regimeLabel) === 'Linearizable Quorum' ? 'nominal' : 'critical' },
    { id: 'rw', label: 'Read/Write Live', value: `${Boolean(metrics.canRead) ? 'R✓' : 'R✕'} · ${Boolean(metrics.canWrite) ? 'W✓' : 'W✕'}`, status: Boolean(metrics.canRead) && Boolean(metrics.canWrite) ? 'nominal' : 'critical' },
    { id: 'ov', label: 'W + R − N Overlap', value: `${Number(metrics.minOverlapCount ?? 0)}`, unit: 'nodes', status: Number(metrics.minOverlapCount ?? 0) >= 1 ? 'nominal' : 'warning' },
    { id: 'alive', label: 'Reachable Nodes', value: `${Number(metrics.reachableHealthy ?? 0)}`, status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateQuorumChallenge(params, metrics),
  Component: QuorumConsensusView,
  ControlsComponent: QuorumConsensusControls,
};
