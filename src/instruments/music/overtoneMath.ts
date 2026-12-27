export interface OvertoneParams {
  fundamentalHz: number;
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  h5: number;
  h6: number;
}

export interface OvertoneMetrics {
  amplitudes: number[];
  waveform: Array<{ phase: number; value: number }>;
  peakAbs: number;
  rms: number;
  spectralCentroidRatio: number; // weighted average harmonic number (1..6)
  evenEnergyPct: number;
  oddEnergyPct: number;
  isMissingFundamental: boolean;
  perceivedPitchHz: number;
  timbreLabel: string;
}

const SAMPLES = 128;

export function computeOvertoneSpectrum(params: OvertoneParams): OvertoneMetrics {
  const amps = [
    Math.max(0, Math.min(1, params.h1)),
    Math.max(0, Math.min(1, params.h2)),
    Math.max(0, Math.min(1, params.h3)),
    Math.max(0, Math.min(1, params.h4)),
    Math.max(0, Math.min(1, params.h5)),
    Math.max(0, Math.min(1, params.h6)),
  ];

  const waveform: Array<{ phase: number; value: number }> = [];
  let peakAbs = 0;
  let sumSq = 0;

  for (let i = 0; i <= SAMPLES; i++) {
    const phase = i / SAMPLES; // 0..1 cycles
    const theta = phase * Math.PI * 2;
    let v = 0;
    for (let k = 0; k < amps.length; k++) {
      v += amps[k] * Math.sin((k + 1) * theta);
    }
    waveform.push({ phase, value: v });
    if (Math.abs(v) > peakAbs) peakAbs = Math.abs(v);
    sumSq += v * v;
  }

  const rms = Math.sqrt(sumSq / (SAMPLES + 1));

  let totalAmp = 0;
  let weightedHarmonic = 0;
  let totalEnergy = 0;
  let evenEnergy = 0;
  let oddEnergy = 0;

  for (let k = 0; k < amps.length; k++) {
    const a = amps[k];
    const e = a * a;
    totalAmp += a;
    weightedHarmonic += (k + 1) * a;
    totalEnergy += e;
    if ((k + 1) % 2 === 0) evenEnergy += e;
    else oddEnergy += e;
  }

  const spectralCentroidRatio = totalAmp > 0.001 ? weightedHarmonic / totalAmp : 0;
  const evenEnergyPct = totalEnergy > 0.001 ? (evenEnergy / totalEnergy) * 100 : 0;
  const oddEnergyPct = totalEnergy > 0.001 ? (oddEnergy / totalEnergy) * 100 : 0;

  const isMissingFundamental =
    amps[0] <= 0.05 && amps[1] >= 0.35 && amps[2] >= 0.35 && amps[3] >= 0.2;

  // Perceived pitch stays anchored to GCD fundamental if consecutive upper harmonics exist
  const f0 = Math.max(110, Math.min(440, params.fundamentalHz));
  const perceivedPitchHz =
    totalAmp <= 0.001
      ? 0
      : amps[0] > 0.05 || isMissingFundamental
      ? f0
      : amps.findIndex((a) => a > 0.05) >= 0
      ? f0 * (amps.findIndex((a) => a > 0.05) + 1)
      : f0;

  const timbreLabel =
    totalAmp < 0.05
      ? 'Silent'
      : isMissingFundamental
      ? 'Phantom Fundamental'
      : evenEnergyPct < 5 && oddEnergyPct > 95
      ? 'Hollow / Woody (Odd)'
      : spectralCentroidRatio < 1.35
      ? 'Pure Sine'
      : spectralCentroidRatio < 2.4
      ? 'Warm / Round'
      : 'Bright / Reedy';

  return {
    amplitudes: amps,
    waveform,
    peakAbs,
    rms,
    spectralCentroidRatio,
    evenEnergyPct,
    oddEnergyPct,
    isMissingFundamental,
    perceivedPitchHz,
    timbreLabel,
  };
}
