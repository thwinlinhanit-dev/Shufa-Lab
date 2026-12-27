export type AcidType = 'strong' | 'weak' | 'very-weak';
export type IndicatorId = 'methyl-orange' | 'bromothymol-blue' | 'phenolphthalein' | 'thymolphthalein';

export interface IndicatorInfo {
  id: IndicatorId;
  name: string;
  lowPh: number;
  highPh: number;
  lowColor: string;
  highColor: string;
}

export const INDICATORS: Record<IndicatorId, IndicatorInfo> = {
  'methyl-orange': {
    id: 'methyl-orange',
    name: 'Methyl Orange',
    lowPh: 3.1,
    highPh: 4.4,
    lowColor: '#ef4444',
    highColor: '#f59e0b',
  },
  'bromothymol-blue': {
    id: 'bromothymol-blue',
    name: 'Bromothymol Blue',
    lowPh: 6.0,
    highPh: 7.6,
    lowColor: '#eab308',
    highColor: '#3b82f6',
  },
  phenolphthalein: {
    id: 'phenolphthalein',
    name: 'Phenolphthalein',
    lowPh: 8.2,
    highPh: 10.0,
    lowColor: '#cbd5e1',
    highColor: '#ec4899',
  },
  thymolphthalein: {
    id: 'thymolphthalein',
    name: 'Thymolphthalein',
    lowPh: 9.3,
    highPh: 10.5,
    lowColor: '#e2e8f0',
    highColor: '#0284c7',
  },
};

export interface AcidSpec {
  id: AcidType;
  label: string;
  formula: string;
  pKa: number | null; // null for strong acid
}

export const ACID_SPECS: Record<AcidType, AcidSpec> = {
  strong: { id: 'strong', label: 'Strong Acid (HCl)', formula: 'HCl', pKa: null },
  weak: { id: 'weak', label: 'Weak Acid (Acetic)', formula: 'CH₃COOH', pKa: 4.76 },
  'very-weak': { id: 'very-weak', label: 'Very Weak (Hypochlorous)', formula: 'HClO', pKa: 7.53 },
};

export interface TitrationParams {
  acidType: AcidType;
  baseVolumeMl: number; // 0..50 mL of 0.10 M NaOH added to 25 mL of 0.10 M acid
  indicator: IndicatorId;
}

export interface TitrationPoint {
  volumeMl: number;
  ph: number;
}

export interface TitrationMetrics {
  currentPh: number;
  equivalenceVolumeMl: number;
  equivalencePh: number;
  halfEqPh: number;
  pKa: number | null;
  bufferLowMl: number;
  bufferHighMl: number;
  indicatorMidPh: number;
  indicatorEndpointMl: number;
  volumeErrorMl: number;
  indicatorAccurate: boolean;
  isAtEquivalence: boolean;
  curve: TitrationPoint[];
}

const KW = 1e-14;
const ACID_VOL_ML = 25.0;
const ACID_M = 0.1;
const BASE_M = 0.1;

export function solveTitrationPh(acidType: AcidType, baseVolumeMl: number): number {
  const vb = Math.max(0, Math.min(60, baseVolumeMl));
  const totalVol = ACID_VOL_ML + vb;
  const cA = (ACID_M * ACID_VOL_ML) / totalVol;
  const cB = (BASE_M * vb) / totalVol;
  const pKa = ACID_SPECS[acidType].pKa;
  const Ka = pKa !== null ? Math.pow(10, -pKa) : null;

  // Charge balance: [H+] + [Na+] - [OH-] - [A-] = 0 (strictly decreasing with pH)
  let lo = 0.0;
  let hi = 14.0;
  for (let i = 0; i < 64; i++) {
    const mid = 0.5 * (lo + hi);
    const H = Math.pow(10, -mid);
    const alpha = Ka === null ? 1.0 : Ka / (Ka + H);
    const balance = H + cB - KW / H - alpha * cA;
    if (balance > 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

export function findVolumeForPh(acidType: AcidType, targetPh: number): number {
  let lo = 0.0;
  let hi = 50.0;
  if (solveTitrationPh(acidType, lo) >= targetPh) return lo;
  if (solveTitrationPh(acidType, hi) <= targetPh) return hi;
  for (let i = 0; i < 48; i++) {
    const mid = 0.5 * (lo + hi);
    if (solveTitrationPh(acidType, mid) < targetPh) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

export function computeTitrationMetrics(params: TitrationParams): TitrationMetrics {
  const curve: TitrationPoint[] = [];
  for (let v = 0; v <= 50; v += 0.5) {
    curve.push({ volumeMl: v, ph: solveTitrationPh(params.acidType, v) });
  }

  const eqVol = (ACID_M * ACID_VOL_ML) / BASE_M; // 25.0 mL
  const eqPh = solveTitrationPh(params.acidType, eqVol);
  const halfEqPh = solveTitrationPh(params.acidType, eqVol * 0.5);
  const currentPh = solveTitrationPh(params.acidType, params.baseVolumeMl);

  const ind = INDICATORS[params.indicator];
  const indicatorMidPh = 0.5 * (ind.lowPh + ind.highPh);
  const indicatorEndpointMl = findVolumeForPh(params.acidType, indicatorMidPh);
  const volumeErrorMl = indicatorEndpointMl - eqVol;

  const indicatorAccurate =
    Math.abs(volumeErrorMl) <= 0.35 || (ind.lowPh <= eqPh && eqPh <= ind.highPh);
  const isAtEquivalence = Math.abs(params.baseVolumeMl - eqVol) <= 0.5;

  return {
    currentPh,
    equivalenceVolumeMl: eqVol,
    equivalencePh: eqPh,
    halfEqPh,
    pKa: ACID_SPECS[params.acidType].pKa,
    bufferLowMl: 2.3, // approx pKa - 1 (ratio 1:10)
    bufferHighMl: 22.7, // approx pKa + 1 (ratio 10:1)
    indicatorMidPh,
    indicatorEndpointMl,
    volumeErrorMl,
    indicatorAccurate,
    isAtEquivalence,
    curve,
  };
}
