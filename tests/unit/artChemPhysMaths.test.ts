import { describe, expect, it } from 'vitest';
import {
  getWcagContrastRatio,
  hexToRgb,
  mixAdditiveRgb,
  mixSubtractivePigment,
  simulateColorVision,
} from '../../src/instruments/art/colorMath';
import { evaluateArtChallenge } from '../../src/instruments/art/ColorHierarchyInstrument';
import { computeHaberMetrics } from '../../src/instruments/chemistry/haberMath';
import { evaluateHaberChallenge } from '../../src/instruments/chemistry/HaberProcessInstrument';
import { computeFresnelOptics } from '../../src/instruments/physics/opticsMath';
import { evaluateOpticsChallenge } from '../../src/instruments/physics/SnellFresnelInstrument';
import {
  computePackingUniformityPct,
  GOLDEN_ANGLE_DEG,
} from '../../src/instruments/maths/mathsLabMath';
import { evaluateMathsChallenge } from '../../src/instruments/maths/MathsLabInstrument';

describe('Art & Design — WCAG Contrast & Color Mixing', () => {
  it('computes 21:1 contrast for black on white and separates additive vs pigment mixing', () => {
    const ratio = getWcagContrastRatio(hexToRgb('#000000'), hexToRgb('#ffffff'));
    expect(ratio).toBeCloseTo(21, 1);

    const add = mixAdditiveRgb(hexToRgb('#0000ff'), hexToRgb('#ffff00'));
    expect(add).toEqual({ r: 255, g: 255, b: 255 });

    const sub = mixSubtractivePigment(hexToRgb('#0000ff'), hexToRgb('#ffff00'));
    expect(sub.g).toBeGreaterThan(sub.r);
    expect(sub.g).toBeGreaterThan(sub.b);
  });

  it('passes Solve It challenge for accessible specimen palette across deuteranopia', () => {
    const bg = hexToRgb('#0f172a');
    const fg = hexToRgb('#f1f5f9');
    const textContrast = getWcagContrastRatio(bg, fg);
    const deutContrast = getWcagContrastRatio(
      simulateColorVision(bg, 'deuteranopia'),
      simulateColorVision(fg, 'deuteranopia')
    );
    const res = evaluateArtChallenge(
      { headlineScale: 2.4, allBold: false },
      { textContrast, deutContrast }
    );
    expect(res.passed).toBe(true);
  });
});

describe('Chemistry — Haber Process', () => {
  it('shows equilibrium yield drops with T while reaction rate rises with T and catalyst', () => {
    const cold = computeHaberMetrics({ temperatureC: 250, pressureAtm: 200, catalystOn: true, removeAmmonia: true });
    const hot = computeHaberMetrics({ temperatureC: 600, pressureAtm: 200, catalystOn: true, removeAmmonia: true });
    expect(cold.equilibriumYieldPct).toBeGreaterThan(hot.equilibriumYieldPct);
    expect(hot.reactionRatePct).toBeGreaterThan(cold.reactionRatePct);

    const optimal = computeHaberMetrics({ temperatureC: 430, pressureAtm: 200, catalystOn: true, removeAmmonia: true });
    const res = evaluateHaberChallenge({}, { ...optimal });
    expect(res.passed).toBe(true);
  });
});

describe('Physics — Snell Law, TIR & Fresnel', () => {
  it('triggers Total Internal Reflection above critical angle (41.81°) for n1=1.5 -> n2=1.0', () => {
    const below = computeFresnelOptics({ n1: 1.5, n2: 1.0, incidentDeg: 30 });
    const above = computeFresnelOptics({ n1: 1.5, n2: 1.0, incidentDeg: 45 });
    expect(below.isTir).toBe(false);
    expect(below.criticalAngleDeg).toBeCloseTo(41.81, 1);
    expect(above.isTir).toBe(true);
    expect(above.rsPct).toBe(100);
  });

  it('drops Rp to ~0% at Brewster angle (56.31°) for Air -> Glass', () => {
    const brew = computeFresnelOptics({ n1: 1.0, n2: 1.5, incidentDeg: 56.31 });
    expect(brew.rpPct).toBeCloseTo(0, 2);
    const res = evaluateOpticsChallenge(
      { n1: 1.0, n2: 1.5, incidentDeg: 56.31 },
      { ...brew, refractedDeg: brew.refractedDeg ?? -1, criticalAngleDeg: -1 }
    );
    expect(res.passed).toBe(true);
  });
});

describe('Maths — Golden Angle Phyllotaxis', () => {
  it('achieves higher packing uniformity at 137.508° than rational angles 120° or 137.0°', () => {
    const golden = computePackingUniformityPct(GOLDEN_ANGLE_DEG, 160);
    const offByHalf = computePackingUniformityPct(137.0, 160);
    const rational = computePackingUniformityPct(120, 160);
    expect(golden).toBeGreaterThan(85);
    expect(golden).toBeGreaterThan(offByHalf);
    expect(golden).toBeGreaterThan(rational);

    const res = evaluateMathsChallenge(
      { angleDeg: GOLDEN_ANGLE_DEG },
      { packingUniformityPct: golden }
    );
    expect(res.passed).toBe(true);
  });
});
