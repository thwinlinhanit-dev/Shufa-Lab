export type LotkaViewMode = 'time' | 'phase';

export interface LotkaParams {
  carryingCapacity: number; // K: prey carrying capacity
  attackRate: number; // a: predator attack rate
  predatorMortality: number; // m: predator mortality rate
  viewMode: LotkaViewMode;
}

export interface LotkaPoint {
  t: number;
  prey: number;
  predator: number;
}

export interface LotkaMetrics {
  points: LotkaPoint[];
  eqPrey: number;
  eqPredator: number;
  hopfK: number;
  isUnstable: boolean;
  minPrey: number;
  maxPrey: number;
  minPredator: number;
  maxPredator: number;
  peakToTroughPrey: number;
  finalPrey: number;
  finalPredator: number;
  extinctionRisk: boolean;
  stabilityLabel: 'Stable Spiral' | 'Limit Cycle' | 'Crash Risk';
}

// Fixed ecological constants for Rosenzweig-MacArthur model
const PREY_GROWTH_R = 0.8;
const HANDLING_TIME_H = 0.5;
const CONVERSION_E = 0.5;
const INITIAL_PREY = 6.0;
const INITIAL_PREDATOR = 2.0;
const TIME_HORIZON = 100;
const DT = 0.1;

function derivatives(
  x: number,
  y: number,
  K: number,
  a: number,
  m: number
): [number, number] {
  const safeX = Math.max(0, x);
  const safeY = Math.max(0, y);
  const functionalResponse = (a * safeX) / (1 + a * HANDLING_TIME_H * safeX);
  const dx = PREY_GROWTH_R * safeX * (1 - safeX / K) - functionalResponse * safeY;
  const dy = CONVERSION_E * functionalResponse * safeY - m * safeY;
  return [dx, dy];
}

export function simulateRosenzweigMacArthur(params: LotkaParams): LotkaMetrics {
  const K = Math.max(5, Math.min(40, params.carryingCapacity));
  const a = Math.max(0.15, Math.min(0.8, params.attackRate));
  // Guard m so e - m*h remains strictly positive
  const m = Math.max(0.2, Math.min(0.75, params.predatorMortality));

  const denom = a * (CONVERSION_E - m * HANDLING_TIME_H);
  const eqPrey = denom > 0.001 ? m / denom : K;
  const eqPredator =
    eqPrey < K
      ? (PREY_GROWTH_R / a) * (1 - eqPrey / K) * (1 + a * HANDLING_TIME_H * eqPrey)
      : 0;
  // Hopf bifurcation occurs where predator vertical nullcline crosses the prey isocline peak:
  // K_hopf = 2 * x* + 1 / (a * h)
  const hopfK = 2 * eqPrey + 1 / (a * HANDLING_TIME_H);
  const isUnstable = K > hopfK && eqPrey < K;

  const steps = Math.round(TIME_HORIZON / DT);
  const points: LotkaPoint[] = [];

  let x = INITIAL_PREY;
  let y = INITIAL_PREDATOR;
  let minPrey = x;
  let maxPrey = x;
  let minPredator = y;
  let maxPredator = y;

  for (let i = 0; i <= steps; i++) {
    const t = i * DT;
    // Sample every 0.5 time units for clean SVG rendering (201 points)
    if (i % 5 === 0) {
      points.push({ t: Number(t.toFixed(1)), prey: x, predator: y });
    }
    if (x < minPrey) minPrey = x;
    if (x > maxPrey) maxPrey = x;
    if (y < minPredator) minPredator = y;
    if (y > maxPredator) maxPredator = y;

    if (i === steps) break;

    const [k1x, k1y] = derivatives(x, y, K, a, m);
    const [k2x, k2y] = derivatives(x + 0.5 * DT * k1x, y + 0.5 * DT * k1y, K, a, m);
    const [k3x, k3y] = derivatives(x + 0.5 * DT * k2x, y + 0.5 * DT * k2y, K, a, m);
    const [k4x, k4y] = derivatives(x + DT * k3x, y + DT * k3y, K, a, m);

    x = Math.max(0, x + (DT / 6) * (k1x + 2 * k2x + 2 * k3x + k4x));
    y = Math.max(0, y + (DT / 6) * (k1y + 2 * k2y + 2 * k3y + k4y));
  }

  // Evaluate survival floors across the second half (after initial transient)
  const latePoints = points.filter((p) => p.t >= 20);
  const lateMinPrey = latePoints.reduce((acc, p) => Math.min(acc, p.prey), Infinity);
  const lateMinPred = latePoints.reduce((acc, p) => Math.min(acc, p.predator), Infinity);
  const lateMaxPrey = latePoints.reduce((acc, p) => Math.max(acc, p.prey), 0);

  const extinctionRisk = lateMinPrey < 0.75 || lateMinPred < 0.5;
  const peakToTroughPrey = lateMinPrey > 0.01 ? lateMaxPrey / lateMinPrey : 999;

  const stabilityLabel: LotkaMetrics['stabilityLabel'] = extinctionRisk
    ? 'Crash Risk'
    : isUnstable
    ? 'Limit Cycle'
    : 'Stable Spiral';

  return {
    points,
    eqPrey,
    eqPredator,
    hopfK,
    isUnstable,
    minPrey: lateMinPrey,
    maxPrey,
    minPredator: lateMinPred,
    maxPredator,
    peakToTroughPrey,
    finalPrey: x,
    finalPredator: y,
    extinctionRisk,
    stabilityLabel,
  };
}
