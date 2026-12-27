export type LimitFuncId = 'quadratic' | 'hole' | 'cubic';

export interface LimitFuncSpec {
  id: LimitFuncId;
  label: string;
  formula: string;
  a: number;
  limitL: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  isDefinedAtA: boolean;
  eval: (x: number) => number;
}

export const LIMIT_FUNCTIONS: Record<LimitFuncId, LimitFuncSpec> = {
  quadratic: {
    id: 'quadratic',
    label: 'Smooth Quadratic',
    formula: 'f(x) = x²',
    a: 2.0,
    limitL: 4.0,
    xMin: 0.8,
    xMax: 3.2,
    yMin: 0.5,
    yMax: 10.0,
    isDefinedAtA: true,
    eval: (x) => x * x,
  },
  hole: {
    id: 'hole',
    label: 'Removable Hole',
    formula: 'f(x) = (x² − 4) / (x − 2)',
    a: 2.0,
    limitL: 4.0,
    xMin: 0.8,
    xMax: 3.2,
    yMin: 2.4,
    yMax: 5.6,
    isDefinedAtA: false,
    eval: (x) => (Math.abs(x - 2) < 1e-12 ? NaN : (x * x - 4) / (x - 2)),
  },
  cubic: {
    id: 'cubic',
    label: 'Steep Cubic',
    formula: 'f(x) = x³ − x + 1',
    a: 1.5,
    limitL: 2.875,
    xMin: 0.8,
    xMax: 2.2,
    yMin: 0.6,
    yMax: 7.4,
    isDefinedAtA: true,
    eval: (x) => x * x * x - x + 1,
  },
};

export interface EpsilonDeltaParams {
  funcId: LimitFuncId;
  epsilon: number; // target tolerance ε around L
  delta: number; // chosen neighborhood radius δ around a
}

export interface SamplePoint {
  x: number;
  y: number;
  escapes: boolean;
}

export interface EpsilonDeltaMetrics {
  spec: LimitFuncSpec;
  samples: SamplePoint[];
  escapingCount: number;
  maxDeviation: number;
  safeMaxDelta: number;
  proofHolds: boolean;
  localSlope: number;
}

const SAMPLE_COUNT = 200;

export function evaluateEpsilonDelta(params: EpsilonDeltaParams): EpsilonDeltaMetrics {
  const spec = LIMIT_FUNCTIONS[params.funcId];
  const eps = Math.max(0.05, Math.min(2.0, params.epsilon));
  const delta = Math.max(0.005, Math.min(1.0, params.delta));

  const samples: SamplePoint[] = [];
  let escapingCount = 0;
  let maxDeviation = 0;

  // Dense punctured neighborhood check: 0 < |x - a| < δ
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const side = i < SAMPLE_COUNT / 2 ? -1 : 1;
    const rank = (i % (SAMPLE_COUNT / 2)) + 1;
    const frac = rank / (SAMPLE_COUNT / 2);
    const x = spec.a + side * frac * delta;
    const y = spec.eval(x);
    if (!Number.isFinite(y)) continue;
    const dev = Math.abs(y - spec.limitL);
    const escapes = dev >= eps;
    if (escapes) escapingCount++;
    if (dev > maxDeviation) maxDeviation = dev;
    samples.push({ x, y, escapes });
  }

  // Numerical search for largest safe δ (for reference readout)
  let lo = 0.001;
  let hi = 1.0;
  for (let iter = 0; iter < 30; iter++) {
    const mid = 0.5 * (lo + hi);
    let ok = true;
    for (let k = 1; k <= 40; k++) {
      const d = (k / 40) * mid;
      const yL = spec.eval(spec.a - d);
      const yR = spec.eval(spec.a + d);
      if (
        !Number.isFinite(yL) ||
        !Number.isFinite(yR) ||
        Math.abs(yL - spec.limitL) >= eps ||
        Math.abs(yR - spec.limitL) >= eps
      ) {
        ok = false;
        break;
      }
    }
    if (ok) lo = mid;
    else hi = mid;
  }

  const hStep = 0.001;
  const localSlope =
    (spec.eval(spec.a + hStep) - spec.eval(spec.a - hStep)) / (2 * hStep);

  return {
    spec,
    samples,
    escapingCount,
    maxDeviation,
    safeMaxDelta: lo,
    proofHolds: escapingCount === 0,
    localSlope,
  };
}
