export type TuningSystem = 'equal' | 'pythagorean' | 'just' | 'custom';

export const PYTHAGOREAN_COMMA_RATIO = Math.pow(3, 12) / Math.pow(2, 19); // 531441 / 524288
export const PYTHAGOREAN_COMMA_CENTS = 1200 * Math.log2(PYTHAGOREAN_COMMA_RATIO); // ~23.46001 cents
export const PURE_FIFTH_CENTS = 1200 * Math.log2(1.5); // ~701.95500 cents
export const EQUAL_FIFTH_SHIFT_CENTS = -PYTHAGOREAN_COMMA_CENTS / 12; // ~-1.95500 cents
export const QUARTER_COMMA_MEANTONE_SHIFT_CENTS = -PYTHAGOREAN_COMMA_CENTS / 4.363; // ~-5.377 cents (1/4 syntonic comma = -5.3765 cents)
export const SYNTONIC_COMMA_CENTS = 1200 * Math.log2(81 / 80); // ~21.50629 cents
export const MEANTONE_SHIFT_CENTS = -SYNTONIC_COMMA_CENTS / 4; // ~-5.37657 cents

export const NOTE_NAMES_SHARP = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const;

// Circle of fifths order starting at Eb (index 3) up to G# (index 8):
// Eb -> Bb -> F -> C -> G -> D -> A -> E -> B -> F# -> C# -> G# -> (Wolf back to Eb/D#)
export const FIFTHS_CHAIN_INDICES = [3, 10, 5, 0, 7, 2, 9, 4, 11, 6, 1, 8] as const;
export const FIFTHS_CIRCLE_LABELS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#', 'F'] as const;

export interface PianoKeyDef {
  midi: number;
  noteName: string;
  pitchClass: number;
  isBlack: boolean;
  keyHint?: string;
}

export const PIANO_KEYS_C4_G5: readonly PianoKeyDef[] = [
  { midi: 60, noteName: 'C4', pitchClass: 0, isBlack: false, keyHint: 'A' },
  { midi: 61, noteName: 'C#4', pitchClass: 1, isBlack: true, keyHint: 'W' },
  { midi: 62, noteName: 'D4', pitchClass: 2, isBlack: false, keyHint: 'S' },
  { midi: 63, noteName: 'D#4', pitchClass: 3, isBlack: true, keyHint: 'E' },
  { midi: 64, noteName: 'E4', pitchClass: 4, isBlack: false, keyHint: 'D' },
  { midi: 65, noteName: 'F4', pitchClass: 5, isBlack: false, keyHint: 'F' },
  { midi: 66, noteName: 'F#4', pitchClass: 6, isBlack: true, keyHint: 'T' },
  { midi: 67, noteName: 'G4', pitchClass: 7, isBlack: false, keyHint: 'G' },
  { midi: 68, noteName: 'G#4', pitchClass: 8, isBlack: true, keyHint: 'Y' },
  { midi: 69, noteName: 'A4', pitchClass: 9, isBlack: false, keyHint: 'H' },
  { midi: 70, noteName: 'A#4', pitchClass: 10, isBlack: true, keyHint: 'U' },
  { midi: 71, noteName: 'B4', pitchClass: 11, isBlack: false, keyHint: 'J' },
  { midi: 72, noteName: 'C5', pitchClass: 0, isBlack: false, keyHint: 'K' },
  { midi: 73, noteName: 'C#5', pitchClass: 1, isBlack: true, keyHint: 'O' },
  { midi: 74, noteName: 'D5', pitchClass: 2, isBlack: false, keyHint: 'L' },
  { midi: 75, noteName: 'D#5', pitchClass: 3, isBlack: true, keyHint: 'P' },
  { midi: 76, noteName: 'E5', pitchClass: 4, isBlack: false, keyHint: ';' },
  { midi: 77, noteName: 'F5', pitchClass: 5, isBlack: false },
  { midi: 78, noteName: 'F#5', pitchClass: 6, isBlack: true },
  { midi: 79, noteName: 'G5', pitchClass: 7, isBlack: false },
];

const JUST_RATIOS_FROM_C: readonly number[] = [
  1 / 1,   // C
  16 / 15, // C#
  9 / 8,   // D
  6 / 5,   // D#
  5 / 4,   // E
  4 / 3,   // F
  45 / 32, // F#
  3 / 2,   // G
  8 / 5,   // G#
  5 / 3,   // A
  9 / 5,   // A#
  15 / 8,  // B
];

/**
 * Returns cents relative to C4 for each of the 12 pitch classes (0=C .. 11=B)
 * anchored with A4=440 Hz reference via C4 = 440 * 2^(-9/12).
 */
export function getPitchClassCentsFromC(
  system: TuningSystem,
  customShiftCents = 0
): number[] {
  if (system === 'equal') {
    return Array.from({ length: 12 }, (_, pc) => pc * 100);
  }

  if (system === 'just') {
    return JUST_RATIOS_FROM_C.map((ratio) => 1200 * Math.log2(ratio));
  }

  // Pythagorean or Custom comma-splitting along the 11 fifths from Eb (pc 3) to G# (pc 8)
  // Step along chain: C is at index 3 in FIFTHS_CHAIN_INDICES.
  const shift = system === 'pythagorean' ? 0 : customShiftCents;
  const fifthStepCents = PURE_FIFTH_CENTS + shift;

  const cents = new Array<number>(12).fill(0);
  const cIndexInChain = FIFTHS_CHAIN_INDICES.indexOf(0); // 3

  for (let chainIdx = 0; chainIdx < 12; chainIdx++) {
    const pc = FIFTHS_CHAIN_INDICES[chainIdx];
    const stepsFromC = chainIdx - cIndexInChain;
    const rawCents = stepsFromC * fifthStepCents;
    // Wrap into [0, 1200)
    const wrapped = ((rawCents % 1200) + 1200) % 1200;
    cents[pc] = wrapped;
  }

  return cents;
}

export function getMidiFrequencyHz(
  midi: number,
  system: TuningSystem,
  customShiftCents = 0
): number {
  const c4Hz = 440 * Math.pow(2, -9 / 12); // ~261.625565 Hz
  const pitchClass = ((midi % 12) + 12) % 12;
  const octaveOffset = Math.floor(midi / 12) - 5; // MIDI 60 -> octave 0 (C4)
  const centsFromC = getPitchClassCentsFromC(system, customShiftCents)[pitchClass];
  return c4Hz * Math.pow(2, octaveOffset + centsFromC / 1200);
}

export interface FifthErrorInfo {
  rootName: string;
  fifthName: string;
  rootPc: number;
  fifthPc: number;
  errorCents: number; // deviation from pure 3:2 fifth (701.955 cents)
  isWolf: boolean;
}

export function computeAllFifthErrors(
  system: TuningSystem,
  customShiftCents = 0
): FifthErrorInfo[] {
  const cents = getPitchClassCentsFromC(system, customShiftCents);
  const results: FifthErrorInfo[] = [];

  for (let i = 0; i < 12; i++) {
    const rootPc = FIFTHS_CHAIN_INDICES[i];
    const fifthPc = (rootPc + 7) % 12;
    let intervalCents = cents[fifthPc] - cents[rootPc];
    if (intervalCents <= 0) intervalCents += 1200;
    const errorCents = intervalCents - PURE_FIFTH_CENTS;
    results.push({
      rootName: NOTE_NAMES_SHARP[rootPc],
      fifthName: NOTE_NAMES_SHARP[fifthPc],
      rootPc,
      fifthPc,
      errorCents,
      isWolf: Math.abs(errorCents) > 6,
    });
  }

  return results;
}

export function computeMusicMetrics(
  system: TuningSystem,
  customShiftCents: number
) {
  const fifths = computeAllFifthErrors(system, customShiftCents);
  let worstFifth = fifths[0];
  for (const f of fifths) {
    if (Math.abs(f.errorCents) > Math.abs(worstFifth.errorCents)) {
      worstFifth = f;
    }
  }

  // C-E major third deviation from pure 5:4 (386.3137 cents)
  const cents = getPitchClassCentsFromC(system, customShiftCents);
  const pureThirdCents = 1200 * Math.log2(5 / 4);
  const cMajorThirdErrorCents = cents[4] - cents[0] - pureThirdCents;

  // Beat frequency of G#4-D#5 fifth (3rd harmonic of G#4 vs 2nd harmonic of D#5)
  const fGsharp4 = getMidiFrequencyHz(68, system, customShiftCents);
  const fDsharp5 = getMidiFrequencyHz(75, system, customShiftCents);
  const wolfBeatHz = Math.abs(2 * fDsharp5 - 3 * fGsharp4);

  const cgFifth = fifths.find((f) => f.rootPc === 0)!;
  const gsharpDsharpFifth = fifths.find((f) => f.rootPc === 8)!;

  return {
    worstFifthLabel: `${worstFifth.rootName}-${worstFifth.fifthName}`,
    worstFifthErrorCents: Math.abs(worstFifth.errorCents),
    cgErrorCents: cgFifth.errorCents,
    wolfErrorCents: gsharpDsharpFifth.errorCents,
    cMajorThirdErrorCents,
    wolfBeatHz,
  };
}
