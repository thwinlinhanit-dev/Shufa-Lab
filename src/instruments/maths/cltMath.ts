export type ParentDistribution = 'uniform' | 'exponential' | 'cauchy';

export interface CltParams {
  parentDist: ParentDistribution;
  sampleSizeN: number; // 1..36
}

export interface CltBin {
  center: number;
  empiricalPct: number;
  gaussianPct: number;
}

export interface CltMetrics {
  bins: CltBin[];
  sampleMeanAvg: number;
  sampleMeanSd: number;
  theoreticalSd: number | null;
  gaussianFitPct: number;
  outlierPct: number;
  cltHolds: boolean;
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

function normPdf(x: number, mu: number, sd: number): number {
  const z = (x - mu) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

export function simulateCentralLimit(params: CltParams): CltMetrics {
  const n = Math.max(1, Math.min(36, Math.round(params.sampleSizeN)));
  const dist = params.parentDist;
  const trials = 1200;

  // Seed depends deterministically on dist + n
  const seed = (dist === 'uniform' ? 101 : dist === 'exponential' ? 202 : 303) * 997 + n * 31;
  const rng = mulberry32(seed);

  const means: number[] = [];
  let sumM = 0;
  let outliers = 0;

  for (let t = 0; t < trials; t++) {
    let acc = 0;
    for (let k = 0; k < n; k++) {
      const u = Math.max(1e-6, Math.min(1 - 1e-6, rng()));
      if (dist === 'uniform') {
        acc += u * 2 - 1; // [-1, 1], mean=0, var=1/3
      } else if (dist === 'exponential') {
        acc += -Math.log(1 - u) - 1; // shifted Exp(1), mean=0, var=1
      } else {
        acc += Math.tan(Math.PI * (u - 0.5)) * 0.35; // heavy-tailed Cauchy!
      }
    }
    const mean = acc / n;
    means.push(mean);
    sumM += mean;
    if (Math.abs(mean) > 2.4) outliers++;
  }

  const sampleMeanAvg = sumM / trials;
  let varAcc = 0;
  for (const v of means) {
    const d = v - sampleMeanAvg;
    varAcc += d * d;
  }
  const sampleMeanSd = Math.sqrt(varAcc / trials);

  const theoreticalSd =
    dist === 'uniform'
      ? 1 / Math.sqrt(3 * n)
      : dist === 'exponential'
      ? 1 / Math.sqrt(n)
      : null; // Undefined variance for Cauchy!

  // Histogram over [-2.4, +2.4] in 24 bins (width = 0.20)
  const binCount = 24;
  const minX = -2.4;
  const width = 0.2;
  const counts = new Array<number>(binCount).fill(0);
  let inRange = 0;
  for (const v of means) {
    const idx = Math.floor((v - minX) / width);
    if (idx >= 0 && idx < binCount) {
      counts[idx]++;
      inRange++;
    }
  }

  const refSd = theoreticalSd ?? 0.35;
  let tvd = 0;
  const bins: CltBin[] = [];
  for (let i = 0; i < binCount; i++) {
    const center = minX + (i + 0.5) * width;
    const emp = (counts[i] / Math.max(1, trials)) * 100;
    const gauss = normPdf(center, 0, refSd) * width * 100;
    tvd += 0.5 * Math.abs(emp - gauss);
    bins.push({ center, empiricalPct: emp, gaussianPct: gauss });
  }
  // Account for out-of-range tails inside TVD
  tvd += 0.5 * (((trials - inRange) / trials) * 100);
  const gaussianFitPct = Math.max(0, Math.min(100, 100 - tvd));

  return {
    bins,
    sampleMeanAvg,
    sampleMeanSd,
    theoreticalSd,
    gaussianFitPct,
    outlierPct: (outliers / trials) * 100,
    cltHolds: dist !== 'cauchy',
  };
}
