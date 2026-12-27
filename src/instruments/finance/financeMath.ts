export interface FinanceParams {
  initialPrincipal: number; // e.g., 100000 or 500000
  annualReturnPct: number;  // e.g., 7.0
  annualFeePct: number;     // 0.0 .. 3.0
  volatilityPct: number;    // 2 .. 35
  years: number;            // 5 .. 40
  stockAllocPct: number;    // 0 .. 100
  withdrawalPct: number;    // 0 .. 8
  earlyCrash: boolean;      // triggers -32% crash in year 1-2 for sequence-of-returns demo
  drawdownTestPct: number;  // 0 .. 80 for recovery bar
}

export interface MonteCarloResult {
  yearsAxis: number[];
  p10: number[];
  p50: number[];
  p90: number[];
  samplePaths: number[][];
  ruinProbabilityPct: number;
  medianEndingWealth: number;
}

export interface FinanceMetrics {
  grossFinalWealth: number;
  netFinalWealth: number;
  feeDragPct: number;
  feeLostDollars: number;
  geomReturnPct: number;
  recoveryNeededPct: number;
  ruinProbabilityPct: number;
  medianEndingWealth: number;
}

/** Deterministic Mulberry32 PRNG */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller standard normal sample using deterministic RNG */
function sampleNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function computeCompoundSeries(
  principal: number,
  annualReturnPct: number,
  annualFeePct: number,
  years: number
): { gross: number[]; net: number[] } {
  const r = annualReturnPct / 100;
  const netR = (annualReturnPct - annualFeePct) / 100;
  const gross: number[] = [principal];
  const net: number[] = [principal];
  for (let t = 1; t <= years; t++) {
    gross.push(principal * Math.pow(1 + r, t));
    net.push(principal * Math.pow(1 + netR, t));
  }
  return { gross, net };
}

export function computeDrawdownRecoveryPct(drawdownPct: number): number {
  const d = Math.max(0, Math.min(99.9, drawdownPct)) / 100;
  if (d === 0) return 0;
  return (1 / (1 - d) - 1) * 100;
}

export function runSeededMonteCarlo(
  p: FinanceParams,
  numPaths = 500,
  seed = 20260401
): MonteCarloResult {
  const rng = createSeededRng(seed);
  const years = Math.max(1, Math.round(p.years));
  const stockW = p.stockAllocPct / 100;
  const bondW = 1 - stockW;

  // Portfolio mean & volatility: Stocks (~annualReturnPct, volatilityPct), Bonds (~3.8%, 4.5%)
  const stockMean = p.annualReturnPct / 100;
  const bondMean = 0.038;
  const meanReturn = stockW * stockMean + bondW * bondMean - p.annualFeePct / 100;
  const portVol = Math.sqrt(
    Math.pow(stockW * (p.volatilityPct / 100), 2) +
    Math.pow(bondW * 0.045, 2)
  );

  const annualWithdrawal = p.initialPrincipal * (p.withdrawalPct / 100);
  const allPathsByYear: number[][] = Array.from({ length: years + 1 }, () => []);
  const samplePaths: number[][] = [];
  let ruinedCount = 0;

  for (let pathIdx = 0; pathIdx < numPaths; pathIdx++) {
    let wealth = p.initialPrincipal;
    const path: number[] = [wealth];
    allPathsByYear[0].push(wealth);
    let ruined = false;

    for (let yr = 1; yr <= years; yr++) {
      let yrReturn: number;
      if (p.earlyCrash && yr === 1) {
        // Year-1 shock proportional to stock allocation
        yrReturn = stockW * -0.32 + bondW * 0.03 - p.annualFeePct / 100;
      } else {
        const z = sampleNormal(rng);
        // Log-normal return step
        const drift = meanReturn - 0.5 * portVol * portVol;
        yrReturn = Math.exp(drift + portVol * z) - 1;
      }

      wealth = Math.max(0, wealth * (1 + yrReturn) - annualWithdrawal);
      if (wealth <= 0) {
        ruined = true;
      }
      path.push(wealth);
      allPathsByYear[yr].push(wealth);
    }

    if (ruined) ruinedCount++;
    if (pathIdx < 24) {
      samplePaths.push(path);
    }
  }

  const p10: number[] = [];
  const p50: number[] = [];
  const p90: number[] = [];
  const yearsAxis: number[] = [];

  for (let yr = 0; yr <= years; yr++) {
    yearsAxis.push(yr);
    const sorted = [...allPathsByYear[yr]].sort((a, b) => a - b);
    p10.push(sorted[Math.floor(0.1 * (sorted.length - 1))]);
    p50.push(sorted[Math.floor(0.5 * (sorted.length - 1))]);
    p90.push(sorted[Math.floor(0.9 * (sorted.length - 1))]);
  }

  return {
    yearsAxis,
    p10,
    p50,
    p90,
    samplePaths,
    ruinProbabilityPct: (ruinedCount / numPaths) * 100,
    medianEndingWealth: p50[p50.length - 1],
  };
}

export function computeFinanceMetrics(p: FinanceParams): {
  metrics: FinanceMetrics;
  compound: { gross: number[]; net: number[] };
  mc: MonteCarloResult;
} {
  const compound = computeCompoundSeries(
    p.initialPrincipal,
    p.annualReturnPct,
    p.annualFeePct,
    Math.round(p.years)
  );
  const grossFinalWealth = compound.gross[compound.gross.length - 1];
  const netFinalWealth = compound.net[compound.net.length - 1];
  const feeLostDollars = Math.max(0, grossFinalWealth - netFinalWealth);
  const feeDragPct = grossFinalWealth > 0 ? (feeLostDollars / grossFinalWealth) * 100 : 0;

  const sigma = (p.stockAllocPct / 100) * (p.volatilityPct / 100);
  const mu = ((p.stockAllocPct / 100) * p.annualReturnPct + (1 - p.stockAllocPct / 100) * 3.8 - p.annualFeePct) / 100;
  const geomReturnPct = (mu - 0.5 * sigma * sigma) * 100;
  const recoveryNeededPct = computeDrawdownRecoveryPct(p.drawdownTestPct);
  const mc = runSeededMonteCarlo(p, 500, 20260401);

  return {
    metrics: {
      grossFinalWealth,
      netFinalWealth,
      feeDragPct,
      feeLostDollars,
      geomReturnPct,
      recoveryNeededPct,
      ruinProbabilityPct: mc.ruinProbabilityPct,
      medianEndingWealth: mc.medianEndingWealth,
    },
    compound,
    mc,
  };
}
