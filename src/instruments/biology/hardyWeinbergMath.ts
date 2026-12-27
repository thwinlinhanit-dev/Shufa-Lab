export interface PopGenParams {
  wAA: number; // relative fitness AA (0.5..1.05)
  wAa: number; // relative fitness Aa (0.5..1.20)
  waa: number; // relative fitness aa (0.05..1.05)
  popSizeN: number; // effective population size N (20..2000)
  initQ: number; // initial recessive allele frequency q0 (0.05..0.95)
}

export interface PopGenPoint {
  gen: number;
  detQ: number;
  driftQ: number;
  hetFreq: number;
}

export interface PopGenMetrics {
  trajectory: PopGenPoint[];
  detFinalQ: number;
  driftFinalQ: number;
  isBalancingSelection: boolean;
  theoreticalEqQ: number | null;
  driftFixedOrLost: boolean;
  regimeLabel: 'Balancing Polymorphism' | 'Directional Loss' | 'Drift Fixation/Loss';
}

const GENERATIONS = 60;

// Deterministic PRNG (Mulberry32) so tests and charts remain reproducible per parameter tuple
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleBinomial(trials: number, p: number, rng: () => number): number {
  if (p <= 0) return 0;
  if (p >= 1) return trials;
  // Exact Bernoulli sum for N <= 400; normal approximation above 400 (2N > 800)
  if (trials <= 800) {
    let k = 0;
    for (let i = 0; i < trials; i++) {
      if (rng() < p) k++;
    }
    return k;
  }
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const mean = trials * p;
  const sd = Math.sqrt(trials * p * (1 - p));
  return Math.max(0, Math.min(trials, Math.round(mean + z * sd)));
}

function stepSelection(q: number, wAA: number, wAa: number, waa: number): number {
  const p = 1 - q;
  const wBar = p * p * wAA + 2 * p * q * wAa + q * q * waa;
  if (wBar <= 1e-9) return q;
  return (p * q * wAa + q * q * waa) / wBar;
}

export function simulatePopulationGenetics(params: PopGenParams): PopGenMetrics {
  const wAA = Math.max(0.2, Math.min(1.2, params.wAA));
  const wAa = Math.max(0.2, Math.min(1.3, params.wAa));
  const waa = Math.max(0.02, Math.min(1.2, params.waa));
  const N = Math.max(15, Math.min(2500, Math.round(params.popSizeN)));
  const q0 = Math.max(0.02, Math.min(0.98, params.initQ));

  const isBalancingSelection = wAa > wAA && wAa > waa;
  let theoreticalEqQ: number | null = null;
  if (isBalancingSelection) {
    const s1 = wAa - wAA;
    const s2 = wAa - waa;
    theoreticalEqQ = s1 / (s1 + s2);
  }

  const seed =
    Math.round(wAA * 100) * 131 +
    Math.round(wAa * 100) * 257 +
    Math.round(waa * 100) * 521 +
    N * 17 +
    Math.round(q0 * 100) * 73;
  const rng = mulberry32(seed);

  let detQ = q0;
  let driftQ = q0;
  const trajectory: PopGenPoint[] = [
    { gen: 0, detQ, driftQ, hetFreq: 2 * detQ * (1 - detQ) },
  ];

  for (let g = 1; g <= GENERATIONS; g++) {
    detQ = stepSelection(detQ, wAA, wAa, waa);
    const postSelDriftQ = stepSelection(driftQ, wAA, wAa, waa);
    const alleleCopies = 2 * N;
    driftQ = sampleBinomial(alleleCopies, postSelDriftQ, rng) / alleleCopies;

    trajectory.push({
      gen: g,
      detQ,
      driftQ,
      hetFreq: 2 * driftQ * (1 - driftQ),
    });
  }

  const driftFixedOrLost = driftQ <= 0.01 || driftQ >= 0.99;
  const regimeLabel: PopGenMetrics['regimeLabel'] = driftFixedOrLost
    ? 'Drift Fixation/Loss'
    : isBalancingSelection
    ? 'Balancing Polymorphism'
    : 'Directional Loss';

  return {
    trajectory,
    detFinalQ: detQ,
    driftFinalQ: driftQ,
    isBalancingSelection,
    theoreticalEqQ,
    driftFixedOrLost,
    regimeLabel,
  };
}
