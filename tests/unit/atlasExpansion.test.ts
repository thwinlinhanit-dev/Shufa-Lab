import { describe, expect, it } from 'vitest';
import { computeOvertoneSpectrum } from '../../src/instruments/music/overtoneMath';
import { evaluateOvertoneChallenge, overtonePlugin } from '../../src/instruments/music/OvertoneInstrument';
import { computeEuclideanMetrics } from '../../src/instruments/music/euclideanMath';
import { evaluateEuclideanChallenge, euclideanRhythmPlugin } from '../../src/instruments/music/EuclideanRhythmInstrument';
import { computePerspectiveScene } from '../../src/instruments/art/perspectiveMath';
import { evaluatePerspectiveChallenge, perspectivePlugin } from '../../src/instruments/art/PerspectiveInstrument';
import { computeBezierMetrics, sampleCubicBezierY } from '../../src/instruments/art/bezierMath';
import { evaluateBezierChallenge, bezierEasingPlugin } from '../../src/instruments/art/BezierEasingInstrument';
import { computeEnzymeKinetics } from '../../src/instruments/biology/enzymeMath';
import { evaluateEnzymeChallenge, enzymeKineticsPlugin } from '../../src/instruments/biology/EnzymeKineticsInstrument';
import { computeRealGas } from '../../src/instruments/chemistry/gasLawMath';
import { evaluateRealGasChallenge, realGasPlugin } from '../../src/instruments/chemistry/RealGasInstrument';
import { computeDampedOscillator } from '../../src/instruments/physics/oscillatorMath';
import { evaluateOscillatorChallenge, dampedOscillatorPlugin } from '../../src/instruments/physics/DampedOscillatorInstrument';
import { computeOptionMetrics } from '../../src/instruments/finance/optionsMath';
import { evaluateOptionsChallenge, optionsPayoffPlugin } from '../../src/instruments/finance/OptionsPayoffInstrument';
import { computeBloomFilter } from '../../src/instruments/cs/bloomFilterMath';
import { evaluateBloomChallenge, bloomFilterPlugin } from '../../src/instruments/cs/BloomFilterInstrument';
import { computeBayesScreening } from '../../src/instruments/maths/bayesMath';
import { evaluateBayesChallenge, bayesBaseRatePlugin } from '../../src/instruments/maths/BayesBaseRateInstrument';

describe('Music expansion labs', () => {
  it('detects missing fundamental and preserves perceived pitch', () => {
    const m = computeOvertoneSpectrum({ fundamentalHz: 220, h1: 0, h2: 0.7, h3: 0.65, h4: 0.5, h5: 0.3, h6: 0.2 });
    expect(m.isMissingFundamental).toBe(true);
    expect(m.perceivedPitchHz).toBe(220);

    const passP = { fundamentalHz: 220, h1: 0, h2: 0.7, h3: 0.65, h4: 0.5, h5: 0.3, h6: 0.2 };
    const failP = { fundamentalHz: 220, h1: 1, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };
    expect(evaluateOvertoneChallenge(passP, overtonePlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateOvertoneChallenge(failP, overtonePlugin.computeMetrics(failP)).passed).toBe(false);
  });

  it('generates exact Cuban tresillo E(3,8) and checks coprime challenges', () => {
    const t = computeEuclideanMetrics({ pulsesK: 3, stepsN: 8, rotation: 0, bpm: 120 });
    expect(t.interOnsetIntervals).toEqual([3, 3, 2]);
    expect(t.isCoprime).toBe(true);

    const passP = { pulsesK: 7, stepsN: 12, rotation: 0, bpm: 120 };
    const failP = { pulsesK: 6, stepsN: 12, rotation: 0, bpm: 120 };
    expect(evaluateEuclideanChallenge(passP, euclideanRhythmPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateEuclideanChallenge(failP, euclideanRhythmPlugin.computeMetrics(failP)).passed).toBe(false);
  });
});

describe('Art & Design expansion labs', () => {
  it('flags wide-angle perspective distortion and passes natural 50mm 2-pt framing', () => {
    const wide = computePerspectiveScene({ fovDeg: 102, yawDeg: 32, eyeHeightM: 1.7 });
    const natural = computePerspectiveScene({ fovDeg: 50, yawDeg: 32, eyeHeightM: 1.7 });
    expect(wide.isDistorted).toBe(true);
    expect(natural.isDistorted).toBe(false);

    const passP = { fovDeg: 50, yawDeg: 32, eyeHeightM: 1.7 };
    const failP = { fovDeg: 102, yawDeg: 32, eyeHeightM: 1.7 };
    expect(evaluatePerspectiveChallenge(passP, perspectivePlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluatePerspectiveChallenge(failP, perspectivePlugin.computeMetrics(failP)).passed).toBe(false);
  });

  it('solves cubic Bezier endpoints and detects overshoot accurately', () => {
    const overshoot = computeBezierMetrics({ x1: 0.34, y1: 1.32, x2: 0.64, y2: 1.0 });
    expect(overshoot.hasOvershoot).toBe(true);
    expect(sampleCubicBezierY({ x1: 0.22, y1: 1, x2: 0.36, y2: 1 }, 0)).toBe(0);
    expect(sampleCubicBezierY({ x1: 0.22, y1: 1, x2: 0.36, y2: 1 }, 1)).toBe(1);

    const passP = { x1: 0.22, y1: 1.0, x2: 0.36, y2: 1.0 };
    const failP = { x1: 0, y1: 0, x2: 1, y2: 1 };
    expect(evaluateBezierChallenge(passP, bezierEasingPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateBezierChallenge(failP, bezierEasingPlugin.computeMetrics(failP)).passed).toBe(false);
  });
});

describe('Bio, Chem, Physics expansion labs', () => {
  it('shows competitive inhibition preserves Vmax while noncompetitive suppresses it', () => {
    const comp = computeEnzymeKinetics({ inhibition: 'competitive', inhibitorMm: 4, substrateMm: 50, viewMode: 'mm' });
    const nonc = computeEnzymeKinetics({ inhibition: 'noncompetitive', inhibitorMm: 4, substrateMm: 50, viewMode: 'mm' });
    expect(comp.appVmax).toBeCloseTo(100, 1);
    expect(nonc.appVmax).toBeLessThan(40);
    expect(comp.pctOfVmax).toBeGreaterThan(nonc.pctOfVmax * 2);

    const passP = { inhibition: 'competitive', inhibitorMm: 4, substrateMm: 45, viewMode: 'mm' };
    const failP = { inhibition: 'noncompetitive', inhibitorMm: 4, substrateMm: 50, viewMode: 'mm' };
    expect(evaluateEnzymeChallenge(passP, enzymeKineticsPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateEnzymeChallenge(failP, enzymeKineticsPlugin.computeMetrics(failP)).passed).toBe(false);
  });

  it('captures Van der Waals CO2 pressure drop at low T and Boyle balance at high T', () => {
    const cool = computeRealGas({ gasId: 'co2', temperatureK: 280, volumeL: 0.2 });
    expect(cool.compressibilityZ).toBeLessThan(0.8);

    const passP = { gasId: 'co2', temperatureK: 720, volumeL: 0.2 };
    const failP = { gasId: 'co2', temperatureK: 280, volumeL: 0.2 };
    expect(evaluateRealGasChallenge(passP, realGasPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateRealGasChallenge(failP, realGasPlugin.computeMetrics(failP)).passed).toBe(false);
  });

  it('identifies underdamped, critical, and overdamped regimes analytically', () => {
    const under = computeDampedOscillator({ dampingC: 1.6, stiffnessK: 16, massM: 1 });
    const crit = computeDampedOscillator({ dampingC: 8.0, stiffnessK: 16, massM: 1 });
    const over = computeDampedOscillator({ dampingC: 20, stiffnessK: 16, massM: 1 });
    expect(under.regime).toBe('Underdamped');
    expect(crit.regime).toBe('Critically Damped');
    expect(over.regime).toBe('Overdamped');

    const passP = { dampingC: 8.0, stiffnessK: 16, massM: 1 };
    const failP = { dampingC: 2.0, stiffnessK: 16, massM: 1 };
    expect(evaluateOscillatorChallenge(passP, dampedOscillatorPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateOscillatorChallenge(failP, dampedOscillatorPlugin.computeMetrics(failP)).passed).toBe(false);
  });
});

describe('Finance, CS, Maths expansion labs', () => {
  it('computes Black-Scholes Theta acceleration near expiry', () => {
    const shortDte = computeOptionMetrics({ optionType: 'call', spotPrice: 100, strikePrice: 100, volatilityPct: 28, daysToExpiry: 7 });
    const longDte = computeOptionMetrics({ optionType: 'call', spotPrice: 100, strikePrice: 100, volatilityPct: 28, daysToExpiry: 150 });
    expect(Math.abs(shortDte.thetaPerDay)).toBeGreaterThan(Math.abs(longDte.thetaPerDay) * 3);

    const passP = { optionType: 'call', spotPrice: 100, strikePrice: 100, volatilityPct: 28, daysToExpiry: 150 };
    const failP = { optionType: 'call', spotPrice: 100, strikePrice: 100, volatilityPct: 28, daysToExpiry: 7 };
    expect(evaluateOptionsChallenge(passP, optionsPayoffPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateOptionsChallenge(failP, optionsPayoffPlugin.computeMetrics(failP)).passed).toBe(false);
  });

  it('shows Bloom filter false positives rise when k exceeds optimal hash count', () => {
    const opt = computeBloomFilter({ bitCountM: 128, hashCountK: 4, insertedN: 20 });
    const over = computeBloomFilter({ bitCountM: 128, hashCountK: 10, insertedN: 20 });
    expect(opt.falsePositivePct).toBeLessThan(over.falsePositivePct);

    const passP = { bitCountM: 144, hashCountK: 5, insertedN: 20 };
    const failP = { bitCountM: 96, hashCountK: 9, insertedN: 20 };
    expect(evaluateBloomChallenge(passP, bloomFilterPlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateBloomChallenge(failP, bloomFilterPlugin.computeMetrics(failP)).passed).toBe(false);
  });

  it('demonstrates base-rate fallacy at 1% prevalence and recovery via 2nd test', () => {
    const single = computeBayesScreening({ prevalencePct: 1, sensitivityPct: 95, specificityPct: 95, repeatTest: false });
    const double = computeBayesScreening({ prevalencePct: 1, sensitivityPct: 95, specificityPct: 95, repeatTest: true });
    expect(single.posteriorPct).toBeCloseTo(16.1, 0);
    expect(double.posteriorPct).toBeGreaterThan(75);

    const passP = { prevalencePct: 1, sensitivityPct: 95, specificityPct: 95, repeatTest: true };
    const failP = { prevalencePct: 1, sensitivityPct: 95, specificityPct: 95, repeatTest: false };
    expect(evaluateBayesChallenge(passP, bayesBaseRatePlugin.computeMetrics(passP)).passed).toBe(true);
    expect(evaluateBayesChallenge(failP, bayesBaseRatePlugin.computeMetrics(failP)).passed).toBe(false);
  });
});
