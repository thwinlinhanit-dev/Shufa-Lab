export interface ArrheniusParams {
  tempK: number; // 280..650 K
  activationEnergyKJ: number; // 30..110 kJ/mol uncatalyzed Ea
  catalyzed: boolean; // catalyst drops Ea by 28 kJ/mol via alternate pathway
}

export interface ArrheniusMetrics {
  effectiveEaKJ: number;
  boltzmannTailFraction: number; // exp(-Ea / (R*T))
  rateMultiplier: number; // normalized against uncatalyzed Ea=75 kJ/mol at 300 K
  deltaH_KJ: number; // constant reaction enthalpy (-42 kJ/mol, unchanged by catalyst!)
  distributionCurve: Array<{ energyKJ: number; density: number; aboveEa: boolean }>;
  isFastEnough: boolean;
}

const R_KJ = 0.00831446; // kJ/(mol·K)
const REF_TAIL = Math.exp(-75 / (R_KJ * 300)); // baseline at 300K, Ea=75

export function computeArrhenius(params: ArrheniusParams): ArrheniusMetrics {
  const T = Math.max(260, Math.min(700, params.tempK));
  const baseEa = Math.max(30, Math.min(115, params.activationEnergyKJ));
  const effectiveEaKJ = Math.max(12, params.catalyzed ? baseEa - 28 : baseEa);

  const boltzmannTailFraction = Math.exp(-effectiveEaKJ / (R_KJ * T));
  const rateMultiplier = boltzmannTailFraction / REF_TAIL;

  // 3D Maxwell-Boltzmann kinetic energy distribution: f(E) = 2 * sqrt(E/pi) * (RT)^(-3/2) * exp(-E/RT)
  const kT = R_KJ * T;
  const distributionCurve: ArrheniusMetrics['distributionCurve'] = [];
  for (let i = 0; i <= 75; i++) {
    const e = i * 1.6; // 0..120 kJ/mol
    const norm = e / kT;
    const density = 2 * Math.sqrt(Math.max(0, norm) / Math.PI) * Math.exp(-norm);
    distributionCurve.push({
      energyKJ: e,
      density,
      aboveEa: e >= effectiveEaKJ,
    });
  }

  return {
    effectiveEaKJ,
    boltzmannTailFraction,
    rateMultiplier,
    deltaH_KJ: -42,
    distributionCurve,
    isFastEnough: rateMultiplier >= 120,
  };
}
