export interface OpticsParams {
  n1: number;          // 1.00 .. 2.42
  n2: number;          // 1.00 .. 2.42
  incidentDeg: number; // 0 .. 89
}

export interface OpticsMetrics {
  incidentDeg: number;
  refractedDeg: number | null;
  criticalAngleDeg: number | null;
  brewsterDeg: number;
  isTir: boolean;
  rsPct: number;
  rpPct: number;
  rAvgPct: number;
  transmittedPct: number;
}

export function computeFresnelOptics(p: OpticsParams): OpticsMetrics {
  const n1 = Math.max(1.0, p.n1);
  const n2 = Math.max(1.0, p.n2);
  const thetaI = (Math.max(0, Math.min(89.5, p.incidentDeg)) * Math.PI) / 180;

  const sinI = Math.sin(thetaI);
  const cosI = Math.cos(thetaI);
  const sinT = (n1 / n2) * sinI;

  const criticalAngleDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
  const brewsterDeg = (Math.atan(n2 / n1) * 180) / Math.PI;

  if (sinT >= 1.0) {
    return {
      incidentDeg: p.incidentDeg,
      refractedDeg: null,
      criticalAngleDeg,
      brewsterDeg,
      isTir: true,
      rsPct: 100,
      rpPct: 100,
      rAvgPct: 100,
      transmittedPct: 0,
    };
  }

  const thetaT = Math.asin(sinT);
  const cosT = Math.cos(thetaT);

  const rs = (n1 * cosI - n2 * cosT) / (n1 * cosI + n2 * cosT);
  const rp = (n1 * cosT - n2 * cosI) / (n1 * cosT + n2 * cosI);

  const rsPct = rs * rs * 100;
  const rpPct = rp * rp * 100;
  const rAvgPct = (rsPct + rpPct) / 2;

  return {
    incidentDeg: p.incidentDeg,
    refractedDeg: (thetaT * 180) / Math.PI,
    criticalAngleDeg,
    brewsterDeg,
    isTir: false,
    rsPct,
    rpPct,
    rAvgPct,
    transmittedPct: 100 - rAvgPct,
  };
}
