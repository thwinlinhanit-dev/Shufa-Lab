export interface ActionPotentialParams {
  stimulusCurrentUa: number; // Pulse 1 amplitude in µA/cm² (0..25)
  secondPulseDelayMs: number; // Delay from Pulse 1 start to Pulse 2 start (2.0..15.0 ms)
  naChannelBlockPct: number; // Lidocaine/TTX Na+ channel blockade (0..85%)
}

export interface HhSample {
  tMs: number;
  vmMv: number;
  gNaMs: number;
  gKMs: number;
  iStim: number;
}

export interface ActionPotentialMetrics {
  samples: HhSample[];
  peak1Mv: number;
  peak2Mv: number;
  minHyperpolMv: number;
  firedPrimary: boolean;
  firedSecond: boolean;
  refractoryBlocked: boolean;
}

function safeExpm1Ratio(num: number, scale: number, div: number): number {
  const x = num / div;
  if (Math.abs(x) < 1e-4) {
    return scale * div * (1 - x / 2);
  }
  return (scale * num) / (Math.exp(x) - 1);
}

export function simulateHodgkinHuxley(params: ActionPotentialParams): ActionPotentialMetrics {
  const stim1 = Math.max(0, Math.min(30, params.stimulusCurrentUa));
  const delayMs = Math.max(2, Math.min(16, params.secondPulseDelayMs));
  const naBlock = Math.max(0, Math.min(90, params.naChannelBlockPct)) / 100;

  const gNaBar = 120 * (1 - naBlock);
  const gKBar = 36;
  const gL = 0.3;
  const uNa = 115;
  const uK = -12;
  const uL = 10.613;
  const cm = 1.0;

  // Initial steady-state at u = 0 (Vm = -65 mV)
  let u = 0;
  let m = 0.05293;
  let h = 0.59612;
  let n = 0.31768;

  const dt = 0.025; // ms
  const totalMs = 22.0;
  const steps = Math.round(totalMs / dt);
  const t1Start = 2.0;
  const t2Start = t1Start + delayMs;
  const pulseDur = 1.0;

  const samples: HhSample[] = [];
  let peak1Mv = -65;
  let peak2Mv = -65;
  let minHyperpolMv = -65;

  for (let step = 0; step <= steps; step++) {
    const t = step * dt;
    let iStim = 0;
    if (t >= t1Start && t <= t1Start + pulseDur) iStim += stim1;
    // Probe second pulse at 18 µA/cm² to reveal absolute vs relative refractory period
    if (t >= t2Start && t <= t2Start + pulseDur) iStim += 18;

    const alphaN = safeExpm1Ratio(10 - u, 0.01, 10);
    const betaN = 0.125 * Math.exp(-u / 80);
    const alphaM = safeExpm1Ratio(25 - u, 0.1, 10);
    const betaM = 4 * Math.exp(-u / 18);
    const alphaH = 0.07 * Math.exp(-u / 20);
    const betaH = 1 / (Math.exp((30 - u) / 10) + 1);

    const gNa = gNaBar * m * m * m * h;
    const gK = gKBar * n * n * n * n;
    const iIon = gNa * (u - uNa) + gK * (u - uK) + gL * (u - uL);

    const vm = u - 65;
    if (step % 4 === 0) {
      samples.push({ tMs: t, vmMv: vm, gNaMs: gNa, gKMs: gK, iStim });
    }

    if (t >= t1Start && t < t2Start - 0.1 && vm > peak1Mv) peak1Mv = vm;
    if (t >= t2Start && vm > peak2Mv) peak2Mv = vm;
    if (vm < minHyperpolMv) minHyperpolMv = vm;

    // Physiological Q10 temperature factor (~13.5 °C) so full recovery fits cleanly in 22 ms window
    const phi = 1.8;

    // Advance ODEs
    u += dt * ((iStim - iIon) / cm);
    m += dt * phi * (alphaM * (1 - m) - betaM * m);
    h += dt * phi * (alphaH * (1 - h) - betaH * h);
    n += dt * phi * (alphaN * (1 - n) - betaN * n);
  }

  const firedPrimary = peak1Mv >= 5;
  const firedSecond = peak2Mv >= 5;

  return {
    samples,
    peak1Mv,
    peak2Mv,
    minHyperpolMv,
    firedPrimary,
    firedSecond,
    refractoryBlocked: firedPrimary && !firedSecond,
  };
}
