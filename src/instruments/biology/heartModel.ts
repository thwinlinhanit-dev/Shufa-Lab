export interface HeartParams {
  rvWallMm: number;      // 2.0 .. 12.0 (normal ~4 mm)
  lvWallMm: number;      // 6.0 .. 22.0 (normal ~11 mm)
  systemicBpMmHg: number; // 90 .. 190 (normal 120 mmHg)
  heartRateBpm: number;   // 45 .. 150
  viewMode: 'solid' | 'cutaway' | 'xray';
  beating: boolean;
}

export interface HeartMetrics {
  pulmPressureMmHg: number;
  lvRequiredWallMm: number;
  cavityVolumePct: number;
  stiffnessIndexPct: number;
  systemicPerfusionPct: number;
  lungEdemaRisk: number; // 0..100
  status: 'nominal' | 'warning' | 'critical';
  statusLabel: string;
}

/**
 * Schematic hemodynamic model demonstrating Laplace wall stress (sigma ~ P*r / (2*h))
 * and concentric hypertrophy stiffening/cavity loss. Illustrative & non-clinical.
 */
export function computeHeartMetrics(p: HeartParams): HeartMetrics {
  // Pulmonary pressure rises sharply if RV wall thickens unnecessarily against low-resistance lungs
  // Normal pulmonary systolic pressure ~22 mmHg when rvWallMm = 4
  const excessRv = Math.max(0, p.rvWallMm - 4.0);
  const weakRvPenalty = Math.max(0, 3.2 - p.rvWallMm) * 4;
  const pulmPressureMmHg = Math.max(
    14,
    22 + excessRv * 4.8 + Math.max(0, p.lvWallMm - 16) * 0.9 - weakRvPenalty * 0.3
  );

  // Required LV wall thickness scales with systemic BP (Laplace compensation)
  const lvRequiredWallMm = 11 * (p.systemicBpMmHg / 120);

  // Concentric hypertrophy: excessive LV thickening encroaches on ventricular cavity volume & increases diastolic stiffness
  const excessLv = Math.max(0, p.lvWallMm - 12.5);
  const cavityVolumePct = Math.max(48, Math.min(105, 100 - excessLv * 4.4));
  const stiffnessIndexPct = Math.max(12, Math.min(95, 18 + excessLv * 5.2 + Math.max(0, p.rvWallMm - 6) * 2.5));

  // Perfusion drops if LV is too thin for systemic BP OR if cavity/stiffness severely impairs filling
  const wallShortfall = Math.max(0, lvRequiredWallMm - p.lvWallMm);
  const wallOverload = Math.max(0, p.lvWallMm - (lvRequiredWallMm + 4.5));
  const rawPerfusion =
    100 -
    wallShortfall * 7.5 -
    wallOverload * 2.2 -
    Math.max(0, pulmPressureMmHg - 28) * 1.4 -
    weakRvPenalty * 2.5;
  const systemicPerfusionPct = Math.max(35, Math.min(100, rawPerfusion));

  const lungEdemaRisk = Math.max(0, Math.min(100, (pulmPressureMmHg - 24) * 5.5));

  let status: 'nominal' | 'warning' | 'critical' = 'nominal';
  let statusLabel = 'Balanced';
  if (pulmPressureMmHg > 32 || systemicPerfusionPct < 75 || stiffnessIndexPct > 55) {
    status = 'critical';
    statusLabel = 'Critical';
  } else if (pulmPressureMmHg > 25 || systemicPerfusionPct < 88 || stiffnessIndexPct > 38) {
    status = 'warning';
    statusLabel = 'Strained';
  }

  return {
    pulmPressureMmHg,
    lvRequiredWallMm,
    cavityVolumePct,
    stiffnessIndexPct,
    systemicPerfusionPct,
    lungEdemaRisk,
    status,
    statusLabel,
  };
}
