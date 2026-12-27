export type GasId = 'he' | 'n2' | 'co2' | 'nh3';

export interface GasSpec {
  id: GasId;
  name: string;
  formula: string;
  a: number; // L^2 atm / mol^2 (attraction)
  b: number; // L / mol (excluded volume)
  criticalTK: number;
}

export const GAS_SPECS: Record<GasId, GasSpec> = {
  he: { id: 'he', name: 'Helium', formula: 'He', a: 0.0346, b: 0.0238, criticalTK: 5.2 },
  n2: { id: 'n2', name: 'Nitrogen', formula: 'N₂', a: 1.37, b: 0.0387, criticalTK: 126.2 },
  co2: { id: 'co2', name: 'Carbon Dioxide', formula: 'CO₂', a: 3.658, b: 0.0429, criticalTK: 304.2 },
  nh3: { id: 'nh3', name: 'Ammonia', formula: 'NH₃', a: 4.225, b: 0.0371, criticalTK: 405.5 },
};

export interface GasParams {
  gasId: GasId;
  temperatureK: number; // 240..700 K
  volumeL: number; // 0.08..2.0 L for n = 1 mol
}

export interface GasMetrics {
  spec: GasSpec;
  idealPAtm: number;
  realPAtm: number;
  compressibilityZ: number;
  deviationPct: number;
  dominantEffect: 'Near Ideal' | 'Attractions (Z < 1)' | 'Volume Exclusion (Z > 1)';
  isothermIdeal: Array<{ v: number; p: number }>;
  isothermReal: Array<{ v: number; p: number }>;
}

const R_GAS = 0.082057; // L·atm / (mol·K)

export function computeRealGas(params: GasParams): GasMetrics {
  const spec = GAS_SPECS[params.gasId];
  const T = Math.max(220, Math.min(800, params.temperatureK));
  const V = Math.max(spec.b + 0.03, Math.min(2.5, params.volumeL));

  const idealPAtm = (R_GAS * T) / V;
  const realPAtm = (R_GAS * T) / (V - spec.b) - spec.a / (V * V);
  const compressibilityZ = realPAtm / idealPAtm;
  const deviationPct = ((realPAtm - idealPAtm) / idealPAtm) * 100;

  const isothermIdeal: Array<{ v: number; p: number }> = [];
  const isothermReal: Array<{ v: number; p: number }> = [];
  for (let i = 0; i <= 60; i++) {
    const vol = 0.1 + (i / 60) * 1.4;
    if (vol <= spec.b + 0.02) continue;
    isothermIdeal.push({ v: vol, p: (R_GAS * T) / vol });
    isothermReal.push({ v: vol, p: (R_GAS * T) / (vol - spec.b) - spec.a / (vol * vol) });
  }

  const dominantEffect: GasMetrics['dominantEffect'] =
    Math.abs(compressibilityZ - 1) <= 0.06
      ? 'Near Ideal'
      : compressibilityZ < 1
      ? 'Attractions (Z < 1)'
      : 'Volume Exclusion (Z > 1)';

  return {
    spec,
    idealPAtm,
    realPAtm,
    compressibilityZ,
    deviationPct,
    dominantEffect,
    isothermIdeal,
    isothermReal,
  };
}
