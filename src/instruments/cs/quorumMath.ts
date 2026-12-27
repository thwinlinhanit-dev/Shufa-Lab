export interface QuorumParams {
  clusterSizeN: number; // 3, 5, or 7 nodes
  writeQuorumW: number; // 1..N
  readQuorumR: number; // 1..N
  crashedNodes: number; // 0..3 offline nodes
  partitionedNodes: number; // 0..3 split away from leader
}

export interface NodeStatus {
  id: number;
  state: 'healthy-majority' | 'crashed' | 'partitioned';
}

export interface QuorumMetrics {
  majorityRequired: number;
  reachableHealthy: number;
  canWrite: boolean;
  canRead: boolean;
  overlapGuaranteed: boolean; // W + R > N
  minOverlapCount: number; // W + R - N
  splitBrainRisk: boolean; // partitioned side could also form write quorum if W <= floor(N/2)
  faultToleranceF: number; // max node failures tolerated for writes
  nodes: NodeStatus[];
  regimeLabel: 'Linearizable Quorum' | 'Stale Read Hazard' | 'Split-Brain Risk' | 'Quorum Unavailable';
}

export function simulateQuorumCluster(params: QuorumParams): QuorumMetrics {
  const N = [3, 5, 7].includes(params.clusterSizeN) ? params.clusterSizeN : 5;
  const W = Math.max(1, Math.min(N, Math.round(params.writeQuorumW)));
  const R = Math.max(1, Math.min(N, Math.round(params.readQuorumR)));
  const crashed = Math.max(0, Math.min(N, Math.round(params.crashedNodes)));
  const partitioned = Math.max(0, Math.min(N - crashed, Math.round(params.partitionedNodes)));

  const reachableHealthy = N - crashed - partitioned;
  const majorityRequired = Math.floor(N / 2) + 1;
  const minOverlapCount = W + R - N;
  const overlapGuaranteed = minOverlapCount >= 1;
  const splitBrainRisk = W <= Math.floor(N / 2);

  const canWrite = reachableHealthy >= W;
  const canRead = reachableHealthy >= R;
  const faultToleranceF = N - Math.max(W, R);

  const nodes: NodeStatus[] = [];
  for (let i = 0; i < N; i++) {
    if (i < crashed) nodes.push({ id: i + 1, state: 'crashed' });
    else if (i < crashed + partitioned) nodes.push({ id: i + 1, state: 'partitioned' });
    else nodes.push({ id: i + 1, state: 'healthy-majority' });
  }

  let regimeLabel: QuorumMetrics['regimeLabel'] = 'Linearizable Quorum';
  if (!canWrite || !canRead) regimeLabel = 'Quorum Unavailable';
  else if (splitBrainRisk) regimeLabel = 'Split-Brain Risk';
  else if (!overlapGuaranteed) regimeLabel = 'Stale Read Hazard';

  return {
    majorityRequired,
    reachableHealthy,
    canWrite,
    canRead,
    overlapGuaranteed,
    minOverlapCount,
    splitBrainRisk,
    faultToleranceF,
    nodes,
    regimeLabel,
  };
}
