export interface JustIntonationParams {
  thirdCentsOffset: number; // cents offset relative to pure 5/4 (386.31¢): -25..+30
  fifthCentsOffset: number; // cents offset relative to pure 3/2 (701.96¢): -15..+15
}

export interface JustIntonationMetrics {
  rootHz: number;
  thirdHz: number;
  fifthHz: number;
  thirdCents: number;
  fifthCents: number;
  thirdBeatHz: number;
  fifthBeatHz: number;
  totalRoughnessHz: number;
  commaDrift4CyclesCents: number;
  tuningSystemLabel: string;
  envelopePoints: Array<{ tMs: number; amplitude: number }>;
  isPureTriad: boolean;
}

const PURE_THIRD_CENTS = 1200 * Math.log2(5 / 4); // 386.3137¢
const PURE_FIFTH_CENTS = 1200 * Math.log2(3 / 2); // 701.9550¢
const SYNTONIC_COMMA_CENTS = 1200 * Math.log2(81 / 80); // 21.5063¢

export function computeJustIntonation(params: JustIntonationParams): JustIntonationMetrics {
  const rootHz = 261.6256; // C4
  const thirdOff = Math.max(-25, Math.min(30, params.thirdCentsOffset));
  const fifthOff = Math.max(-15, Math.min(15, params.fifthCentsOffset));

  const thirdHz = rootHz * (5 / 4) * Math.pow(2, thirdOff / 1200);
  const fifthHz = rootHz * (3 / 2) * Math.pow(2, fifthOff / 1200);

  // Primary overtone coincidence beats:
  // Major third: 5th harmonic of root vs 4th harmonic of major third
  const thirdBeatHz = Math.abs(5 * rootHz - 4 * thirdHz);
  // Perfect fifth: 3rd harmonic of root vs 2nd harmonic of fifth
  const fifthBeatHz = Math.abs(3 * rootHz - 2 * fifthHz);
  const totalRoughnessHz = thirdBeatHz + fifthBeatHz;

  // Drift across 4 cycles of I -> IV -> ii -> V -> I if comma isn't tempered out.
  // Sum of P4 - m3 + P4 - P5 in cents = -SyntonicComma (81:80 = -21.506¢) + thirdOff - 4 * fifthOff.
  // Pure Just (0, 0) => -21.51¢/cycle (-86.03¢/4 cycles).
  // 12-TET (+13.69, -1.955) and Quarter-Comma Meantone (0, -5.38) both close at 0.00¢!
  const cycleDriftCents = -SYNTONIC_COMMA_CENTS + thirdOff - 4 * fifthOff;
  const commaDrift4CyclesCents = Math.max(-140, Math.min(140, cycleDriftCents * 4));

  let tuningSystemLabel = 'Custom Microtonal';
  if (Math.abs(thirdOff) <= 0.6 && Math.abs(fifthOff) <= 0.5) {
    tuningSystemLabel = 'Pure Just Intonation (4:5:6)';
  } else if (Math.abs(thirdOff - 13.69) <= 1.2 && Math.abs(fifthOff + 1.96) <= 1.0) {
    tuningSystemLabel = '12-TET Equal Temperament';
  } else if (Math.abs(thirdOff - SYNTONIC_COMMA_CENTS) <= 1.2 && Math.abs(fifthOff) <= 1.0) {
    tuningSystemLabel = 'Pythagorean (81:64 Third)';
  } else if (Math.abs(thirdOff) <= 1.2 && Math.abs(fifthOff + 5.38) <= 1.2) {
    tuningSystemLabel = 'Quarter-Comma Meantone';
  }

  // Generate 260ms beat interference waveform between 5*fRoot and 4*fThird
  const envelopePoints: Array<{ tMs: number; amplitude: number }> = [];
  const durationSec = 0.26;
  const samples = 130;
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * durationSec;
    // Normalized carrier + modulator beat amplitude
    const amp = Math.cos(Math.PI * thirdBeatHz * t);
    const carrier = Math.sin(2 * Math.PI * 55 * t);
    envelopePoints.push({
      tMs: Number((t * 1000).toFixed(1)),
      amplitude: amp * carrier,
    });
  }

  return {
    rootHz,
    thirdHz,
    fifthHz,
    thirdCents: PURE_THIRD_CENTS + thirdOff,
    fifthCents: PURE_FIFTH_CENTS + fifthOff,
    thirdBeatHz,
    fifthBeatHz,
    totalRoughnessHz,
    commaDrift4CyclesCents,
    tuningSystemLabel,
    envelopePoints,
    isPureTriad: thirdBeatHz <= 0.6 && fifthBeatHz <= 0.4,
  };
}
