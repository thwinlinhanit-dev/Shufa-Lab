export interface HaberParams {
  temperatureC: number;    // 200 .. 650 °C
  pressureAtm: number;     // 50 .. 400 atm
  catalystOn: boolean;
  removeAmmonia: boolean;
}

export interface HaberMetrics {
  equilibriumYieldPct: number;
  reactionRatePct: number;
  netOutputPct: number;
  energyCostIndex: number;
  optimalTempC: number;
}

const R_GAS = 8.31446; // J / (mol * K)

/**
 * N2(g) + 3 H2(g) <=> 2 NH3(g), dH = -92.4 kJ/mol, dS = -198.8 J/(mol*K)
 * Computes equilibrium conversion fraction using van 't Hoff + pressure scaling (Le Chatelier)
 * and reaction speed using Arrhenius kinetics with catalyst lowering Ea.
 */
export function computeHaberMetrics(p: HaberParams): HaberMetrics {
  const tempK = p.temperatureC + 273.15;
  const dH = -92400; // J/mol
  const dS = -198.8; // J/(mol*K)

  const lnKp = (-dH / (R_GAS * tempK)) + (dS / R_GAS);
  const kp = Math.exp(lnKp);

  // Dimensionless equilibrium driving factor calibrated to Haber-Bosch 200 atm data (~35% single-pass at 450°C)
  const pressureFactor = Math.pow(p.pressureAtm / 200, 1.35);
  const scaledKp = kp * 2800 * pressureFactor;
  const rawEq = scaledKp / (1 + scaledKp);
  const removalBoost = p.removeAmmonia ? 0.42 * (1 - rawEq) : 0;
  const equilibriumYieldPct = Math.max(2, Math.min(98, (rawEq + removalBoost) * 100));

  // Arrhenius forward rate: uncatalyzed Ea ~ 155 kJ/mol, Iron catalyst Ea ~ 68 kJ/mol
  const ea = p.catalystOn ? 68000 : 155000;
  const refTempK = 723.15; // 450°C reference
  const rawRate = Math.exp((-ea / R_GAS) * (1 / tempK - 1 / refTempK));
  const catalystMultiplier = p.catalystOn ? 1.0 : 0.08;
  const pressureRateBoost = 0.7 + 0.3 * (p.pressureAtm / 200);
  const effectiveRate = rawRate * catalystMultiplier * pressureRateBoost;
  const rateFraction = Math.min(1, effectiveRate / (0.18 + effectiveRate));
  const reactionRatePct = Math.max(0.5, Math.min(100, rateFraction * 100));

  // Single-pass / reactor net ammonia output combines thermodynamic ceiling & kinetic approach
  const netOutputPct = (equilibriumYieldPct * reactionRatePct) / 100;

  // Compressor & furnace energy cost (0..100 scale)
  const energyCostIndex =
    (p.pressureAtm / 400) * 52 +
    Math.max(0, (p.temperatureC - 200) / 450) * 38 +
    (p.removeAmmonia ? 6 : 0);

  return {
    equilibriumYieldPct,
    reactionRatePct,
    netOutputPct,
    energyCostIndex,
    optimalTempC: p.catalystOn ? 445 : 610,
  };
}
