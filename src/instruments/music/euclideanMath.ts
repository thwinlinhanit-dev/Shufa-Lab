export interface EuclideanParams {
  pulsesK: number; // hits (1..16)
  stepsN: number; // total steps (4..16)
  rotation: number; // phase shift
  bpm: number; // tempo (70..170)
}

export interface EuclideanMetrics {
  pattern: boolean[];
  rotatedPattern: boolean[];
  interOnsetIntervals: number[];
  isCoprime: boolean;
  isAsymmetric: boolean;
  evennessSpread: number; // maxIOI - minIOI (0 or 1 for Euclidean)
  presetName: string;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Generates exact maximally even Euclidean rhythm E(k, n) via Bresenham accumulator.
 * Matches Bjorklund's algorithm output up to circular rotation.
 */
export function generateEuclidean(pulsesK: number, stepsN: number): boolean[] {
  const n = Math.max(1, Math.round(stepsN));
  const k = Math.max(0, Math.min(n, Math.round(pulsesK)));
  if (k === 0) return Array(n).fill(false);
  if (k === n) return Array(n).fill(true);

  const out: boolean[] = [];
  for (let i = 0; i < n; i++) {
    out.push((i * k) % n < k);
  }
  return out;
}

function identifyPreset(k: number, n: number): string {
  const key = `${k},${n}`;
  const map: Record<string, string> = {
    '3,8': 'Cuban Tresillo',
    '5,8': 'Cinquillo Clave',
    '5,12': 'South African / Bossa',
    '7,12': 'West African Bell',
    '4,12': 'Even 3-Beat Grid',
    '5,16': 'Bossa Nova (16)',
    '7,16': 'Samba / Afro-Cuban',
    '3,4': 'Waltz / Polyrhythm',
    '4,8': 'Four-on-the-Floor',
  };
  return map[key] ?? `Euclidean E(${k}, ${n})`;
}

export function computeEuclideanMetrics(params: EuclideanParams): EuclideanMetrics {
  const n = Math.max(4, Math.min(16, Math.round(params.stepsN)));
  const k = Math.max(1, Math.min(n, Math.round(params.pulsesK)));
  const rot = ((Math.round(params.rotation) % n) + n) % n;

  const pattern = generateEuclidean(k, n);
  const rotatedPattern = pattern.map((_, i) => pattern[(i - rot + n) % n]);

  const hits: number[] = [];
  rotatedPattern.forEach((on, idx) => {
    if (on) hits.push(idx);
  });

  const iois: number[] = [];
  if (hits.length === 1) {
    iois.push(n);
  } else {
    for (let i = 0; i < hits.length; i++) {
      const next = hits[(i + 1) % hits.length];
      iois.push((next - hits[i] + n) % n || n);
    }
  }

  const minIoi = Math.min(...iois);
  const maxIoi = Math.max(...iois);

  return {
    pattern,
    rotatedPattern,
    interOnsetIntervals: iois,
    isCoprime: gcd(k, n) === 1,
    isAsymmetric: maxIoi - minIoi === 1,
    evennessSpread: maxIoi - minIoi,
    presetName: identifyPreset(k, n),
  };
}
