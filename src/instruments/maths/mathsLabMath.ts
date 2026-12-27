import { evaluateSafeExpression, numericalDerivative, riemannIntegral } from '../../core/math/safeParser';

export const GOLDEN_ANGLE_DEG = 360 * (1 - 1 / ((1 + Math.sqrt(5)) / 2)); // ~137.507764°

export interface SeedPoint {
  n: number;
  x: number;
  y: number;
}

export function generatePhyllotaxisSeeds(count: number, angleDeg: number): SeedPoint[] {
  const radPerSeed = (angleDeg * Math.PI) / 180;
  const seeds: SeedPoint[] = [];
  for (let n = 1; n <= count; n++) {
    const r = Math.sqrt(n / count);
    const theta = n * radPerSeed;
    seeds.push({
      n,
      x: r * Math.cos(theta),
      y: r * Math.sin(theta),
    });
  }
  return seeds;
}

/**
 * Computes packing uniformity (0..100%) from nearest-neighbor spacing consistency
 * across interior Vogel spiral seeds. Rational approximations create gaps/spokes and drop score.
 */
export function computePackingUniformityPct(angleDeg: number, count = 160): number {
  const seeds = generatePhyllotaxisSeeds(count, angleDeg);
  const minDists: number[] = [];

  for (let i = 15; i < count - 15; i++) {
    let best = Infinity;
    const a = seeds[i];
    for (let j = 0; j < count; j++) {
      if (i === j) continue;
      const b = seeds[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < best) best = d;
    }
    minDists.push(best);
  }

  const mean = minDists.reduce((acc, v) => acc + v, 0) / minDists.length;
  if (mean <= 0) return 0;
  const variance =
    minDists.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / minDists.length;
  const cv = Math.sqrt(variance) / mean; // coefficient of variation

  // At Golden Angle cv ~ 0.04 -> ~96%; at 137.0° or 120° cv > 0.35 -> <60%
  return Math.max(5, Math.min(99, (1 - cv * 1.45) * 100));
}

export interface GraphSample {
  x: number;
  y: number;
}

export function evaluateGraphCurve(
  expression: string,
  xMin: number,
  xMax: number,
  samples = 160
): { points: GraphSample[]; error: string | null } {
  try {
    const points: GraphSample[] = [];
    for (let i = 0; i <= samples; i++) {
      const x = xMin + (i / samples) * (xMax - xMin);
      const y = evaluateSafeExpression(expression, { x });
      points.push({ x, y });
    }
    return { points, error: null };
  } catch (err) {
    return {
      points: [],
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}

export function computeCalculusAtPoint(
  expression: string,
  x0: number,
  intA: number,
  intB: number
): { fx: number; dfx: number; integral: number; error: string | null } {
  try {
    const fx = evaluateSafeExpression(expression, { x: x0 });
    const dfx = numericalDerivative(expression, x0);
    const integral = riemannIntegral(expression, intA, intB, 160);
    return { fx, dfx, integral, error: null };
  } catch (err) {
    return {
      fx: 0,
      dfx: 0,
      integral: 0,
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}
