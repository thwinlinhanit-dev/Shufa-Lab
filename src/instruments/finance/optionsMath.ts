export type OptionType = 'call' | 'put';

export interface OptionParams {
  optionType: OptionType;
  spotPrice: number; // S (70..130)
  strikePrice: number; // K (70..130)
  volatilityPct: number; // sigma % (10..80)
  daysToExpiry: number; // DTE (1..180)
}

export interface OptionMetrics {
  price: number;
  intrinsic: number;
  timeValue: number;
  delta: number;
  gamma: number;
  thetaPerDay: number;
  vegaPerPct: number;
  breakeven: number;
  curve: Array<{ s: number; livePnl: number; expiryPnl: number }>;
}

const RISK_FREE = 0.04;

/** Abramowitz & Stegun normal CDF approximation (error < 1.5e-7) */
function normCdf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * ax);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-ax * ax);
  return 0.5 * (1 + sign * erf);
}

function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export function blackScholes(
  type: OptionType,
  S: number,
  K: number,
  sigma: number,
  T: number
): { price: number; delta: number; gamma: number; thetaPerDay: number; vegaPerPct: number } {
  const safeT = Math.max(1 / 3650, T);
  const safeVol = Math.max(0.01, sigma);
  const sqrtT = Math.sqrt(safeT);
  const d1 = (Math.log(S / K) + (RISK_FREE + 0.5 * safeVol * safeVol) * safeT) / (safeVol * sqrtT);
  const d2 = d1 - safeVol * sqrtT;
  const discK = K * Math.exp(-RISK_FREE * safeT);

  const nd1 = normPdf(d1);
  const gamma = nd1 / (S * safeVol * sqrtT);
  const vegaPerPct = (S * nd1 * sqrtT) / 100;

  if (type === 'call') {
    const price = S * normCdf(d1) - discK * normCdf(d2);
    const delta = normCdf(d1);
    const thetaAnnual =
      -(S * nd1 * safeVol) / (2 * sqrtT) - RISK_FREE * discK * normCdf(d2);
    return { price, delta, gamma, thetaPerDay: thetaAnnual / 365, vegaPerPct };
  }

  const price = discK * normCdf(-d2) - S * normCdf(-d1);
  const delta = normCdf(d1) - 1;
  const thetaAnnual =
    -(S * nd1 * safeVol) / (2 * sqrtT) + RISK_FREE * discK * normCdf(-d2);
  return { price, delta, gamma, thetaPerDay: thetaAnnual / 365, vegaPerPct };
}

export function computeOptionMetrics(params: OptionParams): OptionMetrics {
  const S = Math.max(50, Math.min(160, params.spotPrice));
  const K = Math.max(50, Math.min(160, params.strikePrice));
  const sigma = Math.max(0.05, Math.min(1.2, params.volatilityPct / 100));
  const T = Math.max(1, Math.min(365, params.daysToExpiry)) / 365;

  const bs = blackScholes(params.optionType, S, K, sigma, T);
  const intrinsic =
    params.optionType === 'call' ? Math.max(0, S - K) : Math.max(0, K - S);
  const timeValue = Math.max(0, bs.price - intrinsic);
  const breakeven =
    params.optionType === 'call' ? K + bs.price : K - bs.price;

  // Baseline entry premium evaluated at current S, K, sigma, T so P&L = 0 at spot S
  const entryCost = bs.price;
  const curve: OptionMetrics['curve'] = [];
  for (let s = 65; s <= 135; s += 2) {
    const expVal =
      params.optionType === 'call' ? Math.max(0, s - K) : Math.max(0, K - s);
    const liveVal = blackScholes(params.optionType, s, K, sigma, T).price;
    curve.push({
      s,
      livePnl: liveVal - entryCost,
      expiryPnl: expVal - entryCost,
    });
  }

  return {
    price: bs.price,
    intrinsic,
    timeValue,
    delta: bs.delta,
    gamma: bs.gamma,
    thetaPerDay: bs.thetaPerDay,
    vegaPerPct: bs.vegaPerPct,
    breakeven,
    curve,
  };
}
