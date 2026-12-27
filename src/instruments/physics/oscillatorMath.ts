export interface OscillatorParams {
  dampingC: number; // c: viscous damping coefficient (0.2..20 N·s/m)
  stiffnessK: number; // k: spring stiffness (4..36 N/m)
  massM: number; // m: mass (0.5..3.0 kg)
}

export interface OscillatorPoint {
  t: number;
  x: number;
  envelope: number;
}

export interface OscillatorMetrics {
  omega0: number;
  criticalC: number;
  zeta: number; // damping ratio c / (2*sqrt(k*m))
  regime: 'Underdamped' | 'Critically Damped' | 'Overdamped';
  overshootPct: number;
  settlingTimeS: number; // time after which |x(t)| stays <= 0.05
  points: OscillatorPoint[];
}

export function computeDampedOscillator(params: OscillatorParams): OscillatorMetrics {
  const m = Math.max(0.4, Math.min(4.0, params.massM));
  const k = Math.max(2, Math.min(50, params.stiffnessK));
  const c = Math.max(0.1, Math.min(30, params.dampingC));

  const omega0 = Math.sqrt(k / m);
  const criticalC = 2 * Math.sqrt(k * m);
  const zeta = c / criticalC;

  const evalX = (t: number): number => {
    if (Math.abs(zeta - 1) < 0.015) {
      return (1 + omega0 * t) * Math.exp(-omega0 * t);
    }
    if (zeta < 1) {
      const wd = omega0 * Math.sqrt(1 - zeta * zeta);
      return Math.exp(-zeta * omega0 * t) * (Math.cos(wd * t) + ((zeta * omega0) / wd) * Math.sin(wd * t));
    }
    // Overdamped
    const root = Math.sqrt(zeta * zeta - 1);
    const r1 = -omega0 * (zeta - root);
    const r2 = -omega0 * (zeta + root);
    const A = r2 / (r2 - r1);
    const B = -r1 / (r2 - r1);
    return A * Math.exp(r1 * t) + B * Math.exp(r2 * t);
  };

  const tMax = 6.0;
  const steps = 150;
  const points: OscillatorPoint[] = [];
  let minX = 1;
  let lastOutside = 0;

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tMax;
    const x = evalX(t);
    const envelope = Math.exp(-Math.min(zeta, 1) * omega0 * t);
    points.push({ t, x, envelope });
    if (x < minX) minX = x;
    if (Math.abs(x) > 0.05) lastOutside = t;
  }

  const overshootPct = minX < 0 ? Math.abs(minX) * 100 : 0;
  const regime: OscillatorMetrics['regime'] =
    zeta < 0.94 ? 'Underdamped' : zeta <= 1.06 ? 'Critically Damped' : 'Overdamped';

  return {
    omega0,
    criticalC,
    zeta,
    regime,
    overshootPct,
    settlingTimeS: lastOutside,
    points,
  };
}
