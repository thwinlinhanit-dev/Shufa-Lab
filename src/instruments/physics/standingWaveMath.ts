export interface StandingWaveParams {
  lengthM: number; // L: string length (0.3..1.0 m)
  tensionN: number; // T: string tension (20..320 N)
  linearDensityGPerM: number; // mu in g/m (0.4..4.0 g/m)
  harmonicN: number; // mode n = 1..8
}

export interface StandingWaveMetrics {
  waveSpeedMs: number;
  fundamentalHz: number;
  harmonicHz: number;
  wavelengthM: number;
  nodesCount: number;
  antinodesCount: number;
  breakingTensionN: number;
  tensionRatioPct: number;
  isSnapped: boolean;
  noteLabel: string;
  centsFromA4: number;
  tensionForOctaveUpN: number;
}

export const BREAKING_TENSION_N = 240;

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function freqToNoteLabel(freqHz: number): string {
  if (!Number.isFinite(freqHz) || freqHz <= 0) return '—';
  const midi = Math.round(69 + 12 * Math.log2(freqHz / 440));
  const note = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${note}${octave}`;
}

export function computeStandingWave(params: StandingWaveParams): StandingWaveMetrics {
  const L = Math.max(0.25, Math.min(1.2, params.lengthM));
  const T = Math.max(10, Math.min(350, params.tensionN));
  const muKgPerM = Math.max(0.0002, Math.min(0.006, params.linearDensityGPerM / 1000));
  const n = Math.max(1, Math.min(8, Math.round(params.harmonicN)));

  const waveSpeedMs = Math.sqrt(T / muKgPerM);
  const fundamentalHz = waveSpeedMs / (2 * L);
  const harmonicHz = n * fundamentalHz;
  const wavelengthM = (2 * L) / n;
  const isSnapped = T > BREAKING_TENSION_N;
  const tensionRatioPct = (T / BREAKING_TENSION_N) * 100;
  const centsFromA4 = 1200 * Math.log2(harmonicHz / 440);

  return {
    waveSpeedMs,
    fundamentalHz,
    harmonicHz,
    wavelengthM,
    nodesCount: n + 1,
    antinodesCount: n,
    breakingTensionN: BREAKING_TENSION_N,
    tensionRatioPct,
    isSnapped,
    noteLabel: isSnapped ? 'SNAP' : freqToNoteLabel(harmonicHz),
    centsFromA4,
    tensionForOctaveUpN: T * 4,
  };
}
