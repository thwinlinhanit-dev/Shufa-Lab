export interface KellyParams {
  winProbPct: number; // 40..75 %
  oddsB: number; // net payout odds b:1 (0.8..3.0)
  betFractionPct: number; // fraction f of bankroll risked each round (1..75 %)
}

export interface KellyMetrics {
  fullKellyPct: number;
  halfKellyPct: number;
  expectedValuePct: number; // arithmetic edge per dollar bet
  logGrowthPerBetPct: number; // exact geometric growth g(f) in %
  maxLogGrowthPct: number;
  halfDrawdownProbPct: number; // % of simulated 60-round trajectories suffering >= 50% drawdown
  growthCurve: Array<{ fracPct: number; logGrowthPct: number }>;
  samplePaths: number[][]; // 5 representative 60-round equity curves (normalized start = 1.0)
  isOverbettingRuin: boolean;
}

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

function logGrowth(p: number, b: number, f: number): number {
  const winTerm = p * Math.log(Math.max(1e-6, 1 + b * f));
  const loseTerm = (1 - p) * Math.log(Math.max(1e-6, 1 - f));
  return winTerm + loseTerm;
}

export function simulateKellyCriterion(params: KellyParams): KellyMetrics {
  const p = Math.max(0.25, Math.min(0.85, params.winProbPct / 100));
  const q = 1 - p;
  const b = Math.max(0.5, Math.min(4.0, params.oddsB));
  const f = Math.max(0.01, Math.min(0.85, params.betFractionPct / 100));

  const rawKelly = (b * p - q) / b;
  const fullKellyPct = Math.max(0, rawKelly * 100);
  const halfKellyPct = fullKellyPct / 2;
  const expectedValuePct = (p * b - q) * 100;

  const logGrowthPerBetPct = logGrowth(p, b, f) * 100;
  const maxLogGrowthPct = fullKellyPct > 0 ? logGrowth(p, b, rawKelly) * 100 : 0;

  const growthCurve: KellyMetrics['growthCurve'] = [];
  for (let fp = 1; fp <= 75; fp += 2) {
    growthCurve.push({
      fracPct: fp,
      logGrowthPct: Math.max(-15, logGrowth(p, b, fp / 100) * 100),
    });
  }

  // Deterministic Monte Carlo across 240 paths x 60 rounds
  const seed = Math.round(p * 1000) * 31 + Math.round(b * 100) * 97 + Math.round(f * 100) * 13;
  const rng = mulberry32(seed);
  const samplePaths: number[][] = [];
  let ddCount = 0;
  const totalPaths = 240;

  for (let pathIdx = 0; pathIdx < totalPaths; pathIdx++) {
    let w = 1.0;
    let peak = 1.0;
    let maxDd = 0;
    const pts = pathIdx < 5 ? [1.0] : null;
    for (let r = 1; r <= 60; r++) {
      if (rng() < p) w *= 1 + b * f;
      else w *= 1 - f;
      if (w > peak) peak = w;
      const dd = 1 - w / peak;
      if (dd > maxDd) maxDd = dd;
      if (pts) pts.push(w);
    }
    if (maxDd >= 0.5) ddCount++;
    if (pts) samplePaths.push(pts);
  }

  return {
    fullKellyPct,
    halfKellyPct,
    expectedValuePct,
    logGrowthPerBetPct,
    maxLogGrowthPct,
    halfDrawdownProbPct: (ddCount / totalPaths) * 100,
    growthCurve,
    samplePaths,
    isOverbettingRuin: fullKellyPct > 0 && params.betFractionPct > fullKellyPct * 1.15 && logGrowthPerBetPct <= 0,
  };
}
