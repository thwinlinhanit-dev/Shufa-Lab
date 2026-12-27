export interface BayesParams {
  prevalencePct: number; // base rate P(D) % (0.2..25)
  sensitivityPct: number; // P(+|D) % (60..99.5)
  specificityPct: number; // P(-|~D) % (60..99.5)
  repeatTest: boolean; // second independent confirmatory test
}

export interface BayesMetrics {
  posteriorPct: number; // P(D|+) or P(D|++)
  singleTestPosteriorPct: number;
  falseDiscoveryPct: number;
  likelihoodRatioPos: number;
  tpPer1000: number;
  fnPer1000: number;
  fpPer1000: number;
  tnPer1000: number;
  totalPosPer1000: number;
}

export function computeBayesScreening(params: BayesParams): BayesMetrics {
  const prev = Math.max(0.001, Math.min(0.5, params.prevalencePct / 100));
  const sens = Math.max(0.1, Math.min(0.999, params.sensitivityPct / 100));
  const spec = Math.max(0.1, Math.min(0.999, params.specificityPct / 100));
  const fpr = 1 - spec;

  const tpSingle = prev * sens;
  const fnSingle = prev * (1 - sens);
  const fpSingle = (1 - prev) * fpr;
  const tnSingle = (1 - prev) * spec;

  const singlePost = tpSingle / (tpSingle + fpSingle);

  const tp = params.repeatTest ? prev * sens * sens : tpSingle;
  const fp = params.repeatTest ? (1 - prev) * fpr * fpr : fpSingle;
  const posterior = tp / (tp + fp);
  const lrPos = sens / Math.max(0.0005, fpr);

  return {
    posteriorPct: posterior * 100,
    singleTestPosteriorPct: singlePost * 100,
    falseDiscoveryPct: (1 - posterior) * 100,
    likelihoodRatioPos: lrPos,
    tpPer1000: tp * 1000,
    fnPer1000: (params.repeatTest ? prev * (1 - sens * sens) : fnSingle) * 1000,
    fpPer1000: fp * 1000,
    tnPer1000: (params.repeatTest ? (1 - prev) * (1 - fpr * fpr) : tnSingle) * 1000,
    totalPosPer1000: (tp + fp) * 1000,
  };
}
