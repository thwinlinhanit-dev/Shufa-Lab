export interface RcFilterParams {
  resistorKOhm: number; // R in kΩ (0.2..20)
  capacitanceNf: number; // C in nF (10..2000)
  probeFreqHz: number; // input test frequency in Hz (20..5000)
}

export interface BodePoint {
  freqHz: number;
  logFreq: number;
  gainLinear: number;
  gainDb: number;
  phaseDeg: number;
}

export interface RcFilterMetrics {
  cutoffHz: number;
  tauMs: number;
  probeGainLinear: number;
  probeGainDb: number;
  probePhaseDeg: number;
  attenuationAt1kHzDb: number;
  attenuationAt100HzDb: number;
  bodeCurve: BodePoint[];
  waveCycles: Array<{ t: number; input: number; output: number }>;
}

export function evalRcResponse(freqHz: number, cutoffHz: number) {
  const ratio = freqHz / cutoffHz;
  const gainLinear = 1 / Math.sqrt(1 + ratio * ratio);
  const gainDb = 20 * Math.log10(Math.max(1e-6, gainLinear));
  const phaseDeg = (-Math.atan(ratio) * 180) / Math.PI;
  return { gainLinear, gainDb, phaseDeg };
}

export function computeRcFilter(params: RcFilterParams): RcFilterMetrics {
  const R = Math.max(0.1, Math.min(50, params.resistorKOhm)) * 1000;
  const C = Math.max(5, Math.min(5000, params.capacitanceNf)) * 1e-9;
  const probeHz = Math.max(10, Math.min(10000, params.probeFreqHz));

  const tauSec = R * C;
  const tauMs = tauSec * 1000;
  const cutoffHz = 1 / (2 * Math.PI * tauSec);

  const probe = evalRcResponse(probeHz, cutoffHz);
  const at1k = evalRcResponse(1000, cutoffHz);
  const at100 = evalRcResponse(100, cutoffHz);

  // Bode plot from 10 Hz to 10,000 Hz (3 decades)
  const bodeCurve: BodePoint[] = [];
  for (let i = 0; i <= 60; i++) {
    const logF = 1 + (i / 60) * 3; // 10^1 .. 10^4
    const f = Math.pow(10, logF);
    const resp = evalRcResponse(f, cutoffHz);
    bodeCurve.push({
      freqHz: f,
      logFreq: logF,
      gainLinear: resp.gainLinear,
      gainDb: resp.gainDb,
      phaseDeg: resp.phaseDeg,
    });
  }

  // Time-domain sine response over 2 normalized periods of probeFreqHz
  const waveCycles: Array<{ t: number; input: number; output: number }> = [];
  const phaseRad = (probe.phaseDeg * Math.PI) / 180;
  for (let i = 0; i <= 80; i++) {
    const u = i / 80; // 0..1 spanning 2 full cycles
    const angle = u * Math.PI * 4;
    waveCycles.push({
      t: u,
      input: Math.sin(angle),
      output: probe.gainLinear * Math.sin(angle + phaseRad),
    });
  }

  return {
    cutoffHz,
    tauMs,
    probeGainLinear: probe.gainLinear,
    probeGainDb: probe.gainDb,
    probePhaseDeg: probe.phaseDeg,
    attenuationAt1kHzDb: at1k.gainDb,
    attenuationAt100HzDb: at100.gainDb,
    bodeCurve,
    waveCycles,
  };
}
