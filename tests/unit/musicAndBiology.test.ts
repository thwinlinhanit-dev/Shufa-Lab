import { describe, expect, it } from 'vitest';
import {
  computeAllFifthErrors,
  computeMusicMetrics,
  EQUAL_FIFTH_SHIFT_CENTS,
  MEANTONE_SHIFT_CENTS,
  PYTHAGOREAN_COMMA_CENTS,
} from '../../src/instruments/music/tuningMath';
import { evaluateWolfFifthChallenge } from '../../src/instruments/music/WolfFifthInstrument';
import { computeHeartMetrics } from '../../src/instruments/biology/heartModel';
import { evaluateHeartChallenge } from '../../src/instruments/biology/HeartCutawayInstrument';

describe('Music — Pythagorean Comma & Wolf Fifth', () => {
  it('computes 3^12 / 2^19 Pythagorean comma ≈ 23.46 cents', () => {
    expect(PYTHAGOREAN_COMMA_CENTS).toBeCloseTo(23.46, 2);
  });

  it('gives Pythagorean C–G = 0¢ and G#4–D#5 Wolf ≈ −23.46¢', () => {
    const m = computeMusicMetrics('pythagorean', 0);
    expect(m.cgErrorCents).toBeCloseTo(0, 4);
    expect(m.wolfErrorCents).toBeCloseTo(-23.46, 2);
    expect(m.wolfBeatHz).toBeGreaterThan(14);
  });

  it('distributes comma evenly in 12-TET Equal Temperament (−1.955¢ everywhere)', () => {
    const fifths = computeAllFifthErrors('equal', EQUAL_FIFTH_SHIFT_CENTS);
    for (const f of fifths) {
      expect(Math.abs(f.errorCents)).toBeCloseTo(1.955, 2);
    }
    const m = computeMusicMetrics('equal', EQUAL_FIFTH_SHIFT_CENTS);
    const res = evaluateWolfFifthChallenge({ tuningSystem: 'equal', commaShiftCents: EQUAL_FIFTH_SHIFT_CENTS }, m);
    expect(res.passed).toBe(true);
  });

  it('yields pure 5:4 C–E third in Quarter-Comma Meantone (−5.377¢)', () => {
    const m = computeMusicMetrics('custom', MEANTONE_SHIFT_CENTS);
    expect(m.cMajorThirdErrorCents).toBeCloseTo(0, 1);
  });
});

describe('Biology — Heart Ventricles Model', () => {
  it('raises pulmonary capillary pressure into edema risk when RV wall thickens', () => {
    const normal = computeHeartMetrics({
      rvWallMm: 4,
      lvWallMm: 11,
      systemicBpMmHg: 120,
      heartRateBpm: 72,
      viewMode: 'cutaway',
      beating: true,
    });
    const thickRv = computeHeartMetrics({
      rvWallMm: 8.5,
      lvWallMm: 11,
      systemicBpMmHg: 120,
      heartRateBpm: 72,
      viewMode: 'cutaway',
      beating: true,
    });

    expect(normal.pulmPressureMmHg).toBeLessThanOrEqual(24);
    expect(thickRv.pulmPressureMmHg).toBeGreaterThan(35);
    expect(thickRv.lungEdemaRisk).toBeGreaterThan(40);
  });

  it('passes Solve It challenge when RV=4mm, LV=13mm at 140 mmHg systemic load', () => {
    const p = {
      rvWallMm: 4,
      lvWallMm: 13,
      systemicBpMmHg: 140,
      heartRateBpm: 72,
      viewMode: 'cutaway' as const,
      beating: true,
    };
    const m = computeHeartMetrics(p);
    const res = evaluateHeartChallenge(p, { ...m });
    expect(res.passed).toBe(true);
  });
});
