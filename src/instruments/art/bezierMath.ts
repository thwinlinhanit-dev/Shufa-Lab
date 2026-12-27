export interface BezierParams {
  x1: number; // 0..1
  y1: number; // -0.4..1.4
  x2: number; // 0..1
  y2: number; // -0.4..1.4
}

export interface BezierPoint {
  x: number;
  y: number;
  velocity: number; // dy/dx approximation
}

export interface BezierMetrics {
  samples: BezierPoint[];
  initialVelocity: number;
  finalVelocity: number;
  maxVelocity: number;
  maxY: number;
  minY: number;
  hasOvershoot: boolean;
  hasAnticipation: boolean;
  cssString: string;
}

function cubicCoord(p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

function cubicDeriv(p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * p1 + 6 * u * t * (p2 - p1) + 3 * t * t * (1 - p2);
}

/** Solves cubic-bezier(x1,y1,x2,y2) for y at progress x in [0,1] via monotonic bisection */
export function sampleCubicBezierY(params: BezierParams, xTarget: number): number {
  const x = Math.max(0, Math.min(1, xTarget));
  if (x === 0) return 0;
  if (x === 1) return 1;

  let lo = 0;
  let hi = 1;
  let mid = 0.5;
  for (let i = 0; i < 36; i++) {
    mid = 0.5 * (lo + hi);
    const xm = cubicCoord(params.x1, params.x2, mid);
    if (xm < x) lo = mid;
    else hi = mid;
  }
  return cubicCoord(params.y1, params.y2, mid);
}

export function computeBezierMetrics(params: BezierParams): BezierMetrics {
  const x1 = Math.max(0, Math.min(1, params.x1));
  const x2 = Math.max(0, Math.min(1, params.x2));
  const y1 = Math.max(-0.4, Math.min(1.4, params.y1));
  const y2 = Math.max(-0.4, Math.min(1.4, params.y2));
  const clean = { x1, y1, x2, y2 };

  const count = 64;
  const samples: BezierPoint[] = [];
  let maxY = -Infinity;
  let minY = Infinity;
  let maxVelocity = 0;

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = cubicCoord(x1, x2, t);
    const y = cubicCoord(y1, y2, t);
    const dx = cubicDeriv(x1, x2, t);
    const dy = cubicDeriv(y1, y2, t);
    const vel = Math.abs(dx) > 0.002 ? dy / dx : Math.sign(dy || 1) * 8;
    const clampedVel = Math.max(-8, Math.min(8, vel));
    if (y > maxY) maxY = y;
    if (y < minY) minY = y;
    if (Math.abs(clampedVel) > maxVelocity) maxVelocity = Math.abs(clampedVel);
    samples.push({ x, y, velocity: clampedVel });
  }

  const initialVelocity = x1 > 0.005 ? y1 / x1 : y1 > 0 ? 8 : 0;
  const finalVelocity = 1 - x2 > 0.005 ? (1 - y2) / (1 - x2) : 1 - y2 > 0 ? 8 : 0;

  return {
    samples,
    initialVelocity,
    finalVelocity,
    maxVelocity,
    maxY,
    minY,
    hasOvershoot: maxY > 1.005,
    hasAnticipation: minY < -0.005,
    cssString: `cubic-bezier(${x1.toFixed(2)}, ${y1.toFixed(2)}, ${x2.toFixed(2)}, ${y2.toFixed(2)})`,
  };
}
