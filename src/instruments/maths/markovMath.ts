export interface MarkovParams {
  dampingAlpha: number; // teleportation damping α (0.50..1.00)
  spiderTrap: boolean; // if true, Node C traps incoming walkers into a self-loop
  steps: number; // power iteration steps shown (1..25)
}

export type NodeId = 'A' | 'B' | 'C' | 'D';
export const NODE_IDS: readonly NodeId[] = ['A', 'B', 'C', 'D'];

export interface MarkovMetrics {
  distribution: [number, number, number, number];
  stationaryApprox: [number, number, number, number];
  history: Array<{ step: number; ranks: [number, number, number, number]; residualL1: number }>;
  residualL1: number;
  trapCapturedPct: number;
  rankAPct: number;
  isCollapsedToTrap: boolean;
}

/**
 * 4-node directed graph adjacency (outgoing probabilities per column):
 * Normal:
 *   A -> B (0.5), D (0.5)
 *   B -> A (1.0)
 *   C -> A (0.5), B (0.5)
 *   D -> A (1/3), B (1/3), C (1/3)
 * With Spider Trap ON:
 *   C -> C (1.0) (absorbing self-loop sink!)
 */
function buildTransitionMatrix(spiderTrap: boolean): number[][] {
  // M[to][from]
  const M = [
    [0, 1.0, spiderTrap ? 0 : 0.5, 1 / 3], // to A
    [0.5, 0, spiderTrap ? 0 : 0.5, 1 / 3], // to B
    [0, 0, spiderTrap ? 1.0 : 0, 1 / 3], // to C
    [0.5, 0, 0, 0], // to D
  ];
  return M;
}

function stepMarkov(
  pi: [number, number, number, number],
  M: number[][],
  alpha: number
): [number, number, number, number] {
  const teleport = (1 - alpha) / 4;
  const next: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      sum += M[i][j] * pi[j];
    }
    next[i] = teleport + alpha * sum;
  }
  return next;
}

export function simulateMarkovPageRank(params: MarkovParams): MarkovMetrics {
  const alpha = Math.max(0.5, Math.min(1.0, params.dampingAlpha));
  const steps = Math.max(1, Math.min(25, Math.round(params.steps)));
  const M = buildTransitionMatrix(params.spiderTrap);

  // Run 80 iterations to get exact stationary reference π*
  let star: [number, number, number, number] = [0.25, 0.25, 0.25, 0.25];
  for (let t = 0; t < 80; t++) {
    star = stepMarkov(star, M, alpha);
  }

  let cur: [number, number, number, number] = [0.25, 0.25, 0.25, 0.25];
  const history: MarkovMetrics['history'] = [
    {
      step: 0,
      ranks: [...cur] as [number, number, number, number],
      residualL1: cur.reduce((acc, v, i) => acc + Math.abs(v - star[i]), 0),
    },
  ];

  for (let t = 1; t <= 25; t++) {
    cur = stepMarkov(cur, M, alpha);
    const residualL1 = cur.reduce((acc, v, i) => acc + Math.abs(v - star[i]), 0);
    history.push({
      step: t,
      ranks: [...cur] as [number, number, number, number],
      residualL1,
    });
  }

  const snap = history[steps];
  const trapCapturedPct = snap.ranks[2] * 100;
  const rankAPct = snap.ranks[0] * 100;

  return {
    distribution: snap.ranks,
    stationaryApprox: star,
    history,
    residualL1: snap.residualL1,
    trapCapturedPct,
    rankAPct,
    isCollapsedToTrap: trapCapturedPct >= 75,
  };
}
