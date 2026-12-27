export type InhibitionType = 'none' | 'competitive' | 'noncompetitive' | 'uncompetitive';
export type EnzymeViewMode = 'mm' | 'lb';

export interface EnzymeParams {
  inhibition: InhibitionType;
  inhibitorMm: number; // [I] (0..10 mM)
  substrateMm: number; // [S] (0.5..50 mM)
  viewMode: EnzymeViewMode;
}

export interface EnzymeMetrics {
  vmaxTrue: number;
  kmTrue: number;
  appVmax: number;
  appKm: number;
  velocity: number;
  baselineVelocity: number;
  pctOfVmax: number;
  recoveryPct: number;
  curveInhibited: Array<{ s: number; v: number }>;
  curveBaseline: Array<{ s: number; v: number }>;
}

const VMAX = 100; // μmol/min
const KM = 5.0; // mM
const KI = 2.0; // mM

export function computeEnzymeKinetics(params: EnzymeParams): EnzymeMetrics {
  const I = Math.max(0, Math.min(12, params.inhibitorMm));
  const S = Math.max(0.1, Math.min(60, params.substrateMm));

  let alpha = 1;
  let alphaPrime = 1;
  if (params.inhibition === 'competitive') {
    alpha = 1 + I / KI;
  } else if (params.inhibition === 'noncompetitive') {
    alpha = 1 + I / KI;
    alphaPrime = 1 + I / KI;
  } else if (params.inhibition === 'uncompetitive') {
    alphaPrime = 1 + I / KI;
  }

  const appVmax = VMAX / alphaPrime;
  const appKm = (KM * alpha) / alphaPrime;

  const evalV = (sub: number, vm: number, km: number) => (vm * sub) / (km + sub);

  const velocity = evalV(S, appVmax, appKm);
  const baselineVelocity = evalV(S, VMAX, KM);

  const curveInhibited: Array<{ s: number; v: number }> = [];
  const curveBaseline: Array<{ s: number; v: number }> = [];
  for (let i = 0; i <= 50; i++) {
    const sub = (i / 50) * 50;
    curveInhibited.push({ s: sub, v: evalV(sub, appVmax, appKm) });
    curveBaseline.push({ s: sub, v: evalV(sub, VMAX, KM) });
  }

  return {
    vmaxTrue: VMAX,
    kmTrue: KM,
    appVmax,
    appKm,
    velocity,
    baselineVelocity,
    pctOfVmax: (velocity / VMAX) * 100,
    recoveryPct: baselineVelocity > 0.01 ? (velocity / baselineVelocity) * 100 : 100,
    curveInhibited,
    curveBaseline,
  };
}
