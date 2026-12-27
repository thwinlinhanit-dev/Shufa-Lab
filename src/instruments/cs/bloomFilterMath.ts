export interface BloomParams {
  bitCountM: number; // m bits (32..256)
  hashCountK: number; // k hash functions (1..10)
  insertedN: number; // n inserted keys (5..60)
}

export interface BloomMetrics {
  bits: boolean[];
  setBitsCount: number;
  fillPct: number;
  theoreticalFillPct: number;
  falsePositivePct: number;
  optimalK: number;
  bitsPerItem: number;
  sampleFalsePositives: number;
  sampleTested: number;
  fpCurve: Array<{ k: number; fpPct: number }>;
}

/** Deterministic 32-bit FNV-1a hash */
function fnv1a(str: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function bloomIndices(item: string, k: number, m: number): number[] {
  const h1 = fnv1a(item, 0x12345);
  const h2 = fnv1a(item, 0x9e377) | 1;
  const out: number[] = [];
  for (let i = 0; i < k; i++) {
    out.push(((h1 + i * h2) >>> 0) % m);
  }
  return out;
}

export function theoreticalFpRate(m: number, k: number, n: number): number {
  const fill = 1 - Math.exp((-k * n) / m);
  return Math.pow(fill, k);
}

export function computeBloomFilter(params: BloomParams): BloomMetrics {
  const m = Math.max(16, Math.min(256, Math.round(params.bitCountM)));
  const k = Math.max(1, Math.min(12, Math.round(params.hashCountK)));
  const n = Math.max(1, Math.min(80, Math.round(params.insertedN)));

  const bits: boolean[] = Array(m).fill(false);
  for (let i = 0; i < n; i++) {
    const idxs = bloomIndices(`key-in-${i}`, k, m);
    for (const idx of idxs) bits[idx] = true;
  }

  let setBitsCount = 0;
  for (const b of bits) if (b) setBitsCount++;

  // Probe 100 unseen keys to measure real empirical false positives
  const sampleTested = 100;
  let sampleFalsePositives = 0;
  for (let i = 0; i < sampleTested; i++) {
    const idxs = bloomIndices(`probe-absent-${i}`, k, m);
    if (idxs.every((idx) => bits[idx])) sampleFalsePositives++;
  }

  const fillPct = (setBitsCount / m) * 100;
  const theoreticalFillPct = (1 - Math.exp((-k * n) / m)) * 100;
  const falsePositivePct = theoreticalFpRate(m, k, n) * 100;
  const optimalK = Math.max(1, (m / n) * Math.LN2);

  const fpCurve: Array<{ k: number; fpPct: number }> = [];
  for (let hk = 1; hk <= 12; hk++) {
    fpCurve.push({ k: hk, fpPct: theoreticalFpRate(m, hk, n) * 100 });
  }

  return {
    bits,
    setBitsCount,
    fillPct,
    theoreticalFillPct,
    falsePositivePct,
    optimalK,
    bitsPerItem: m / n,
    sampleFalsePositives,
    sampleTested,
    fpCurve,
  };
}
