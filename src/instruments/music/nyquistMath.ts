export interface NyquistParams {
  signalFreqHz: number; // 100..3200 Hz
  sampleRateHz: number; // 800..8000 Hz
  antiAliasFilter: boolean; // if true, steep low-pass attenuates signals >= 0.45 * fs
}

export interface NyquistMetrics {
  nyquistLimitHz: number;
  nyquistMarginHz: number;
  aliasFreqHz: number;
  isAliased: boolean;
  filteredAmplitude: number;
  foldsCount: number;
  trueWave: Array<{ tMs: number; y: number }>;
  aliasWave: Array<{ tMs: number; y: number }>;
  sampleDots: Array<{ tMs: number; y: number }>;
}

export function computeNyquistAliasing(params: NyquistParams): NyquistMetrics {
  const f = Math.max(80, Math.min(3500, params.signalFreqHz));
  const fs = Math.max(600, Math.min(10000, params.sampleRateHz));
  const nyquistLimitHz = fs / 2;
  const nyquistMarginHz = nyquistLimitHz - f;

  // Exact folding into [0, fs/2]
  const k = Math.round(f / fs);
  const aliasFreqHz = Math.abs(f - k * fs);
  const isAliased = f > nyquistLimitHz;
  const foldsCount = Math.floor(f / nyquistLimitHz);

  // 4th-order analog anti-aliasing Butterworth low-pass at fc = 0.45 * fs
  let filteredAmplitude = 1.0;
  if (params.antiAliasFilter) {
    const fc = 0.45 * fs;
    const ratio = f / fc;
    filteredAmplitude = 1 / Math.sqrt(1 + Math.pow(ratio, 8));
  }

  // Signed alias frequency for exact phase agreement at sample instants:
  // sin(2π f n/fs) = sin(2π (f - k*fs) n/fs) (invert sign if f - k*fs < 0)
  const signedAlias = f - k * fs;
  const windowMs = 6.0;
  const trueWave: NyquistMetrics['trueWave'] = [];
  const aliasWave: NyquistMetrics['aliasWave'] = [];
  const sampleDots: NyquistMetrics['sampleDots'] = [];

  for (let i = 0; i <= 140; i++) {
    const tMs = (i / 140) * windowMs;
    const tSec = tMs / 1000;
    trueWave.push({
      tMs,
      y: Math.sin(2 * Math.PI * f * tSec),
    });
    aliasWave.push({
      tMs,
      y: filteredAmplitude * Math.sin(2 * Math.PI * signedAlias * tSec),
    });
  }

  const totalSamples = Math.floor((windowMs / 1000) * fs);
  for (let n = 0; n <= totalSamples; n++) {
    const tSec = n / fs;
    sampleDots.push({
      tMs: tSec * 1000,
      y: filteredAmplitude * Math.sin(2 * Math.PI * f * tSec),
    });
  }

  return {
    nyquistLimitHz,
    nyquistMarginHz,
    aliasFreqHz,
    isAliased,
    filteredAmplitude,
    foldsCount,
    trueWave,
    aliasWave,
    sampleDots,
  };
}
