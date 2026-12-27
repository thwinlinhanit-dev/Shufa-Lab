import { describe, expect, it } from 'vitest';
import { computeRcFilter } from '../../src/instruments/physics/rcFilterMath';
import { rcFilterPlugin } from '../../src/instruments/physics/RcFilterInstrument';
import { computeNernstCell } from '../../src/instruments/chemistry/nernstMath';
import { nernstCellPlugin } from '../../src/instruments/chemistry/NernstCellInstrument';
import { simulatePopulationGenetics } from '../../src/instruments/biology/hardyWeinbergMath';
import { hardyWeinbergPlugin } from '../../src/instruments/biology/HardyWeinbergInstrument';
import { simulateMarkovPageRank } from '../../src/instruments/maths/markovMath';
import { markovPageRankPlugin } from '../../src/instruments/maths/MarkovPageRankInstrument';
import { simulateCpuCache } from '../../src/instruments/cs/cacheMath';
import { cacheLocalityPlugin } from '../../src/instruments/cs/CacheLocalityInstrument';
import { computeEfficientFrontier } from '../../src/instruments/finance/frontierMath';
import { efficientFrontierPlugin } from '../../src/instruments/finance/EfficientFrontierInstrument';
import { computeJustIntonation } from '../../src/instruments/music/justIntonationMath';
import { justIntonationPlugin } from '../../src/instruments/music/JustIntonationInstrument';
import { simulateDithering } from '../../src/instruments/art/ditheringMath';
import { halftoneDitheringPlugin } from '../../src/instruments/art/DitheringInstrument';

describe('Wave 3 Labs — All 8 New Instruments & Math Engines', () => {
  it('1. Physics RC Filter: fc = 1/(2πRC), -3.01 dB at cutoff, and pass/fail challenge', () => {
    // 1kΩ & 1000nF (1µF) -> fc ≈ 159.15 Hz
    const m = computeRcFilter({ resistorKOhm: 1.0, capacitanceNf: 1000, probeFreqHz: 159.155 });
    expect(m.cutoffHz).toBeCloseTo(159.15, 1);
    expect(m.probeGainDb).toBeCloseTo(-3.01, 1);
    expect(m.probePhaseDeg).toBeCloseTo(-45, 0);
    expect(m.attenuationAt1kHzDb).toBeLessThan(-15.5);

    const passParams = { resistorKOhm: 1.0, capacitanceNf: 1000, probeFreqHz: 160 };
    const pass = rcFilterPlugin.evaluateChallenge!('physics/rc-filter-bode', passParams, rcFilterPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { resistorKOhm: 0.22, capacitanceNf: 470, probeFreqHz: 1000 };
    const fail = rcFilterPlugin.evaluateChallenge!('physics/rc-filter-bode', failParams, rcFilterPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('2. Chemistry Nernst Cell: concentration gradient generates positive voltage from E° = 0', () => {
    const conc = computeNernstCell({ cellMode: 'concentration', cathodeLogM: 0, anodeLogM: -3, temperatureK: 298.15 });
    expect(conc.eStandardV).toBe(0);
    expect(conc.voltageV).toBeGreaterThan(0.085); // ≈ +0.0888 V at 1000:1 ratio
    expect(conc.deltaGKJ).toBeLessThan(0);

    const deadConc = computeNernstCell({ cellMode: 'concentration', cathodeLogM: -1, anodeLogM: -1, temperatureK: 298.15 });
    expect(deadConc.voltageV).toBeCloseTo(0, 5);

    const passParams = { cellMode: 'concentration', cathodeLogM: 0, anodeLogM: -3, temperatureK: 298.15 };
    const pass = nernstCellPlugin.evaluateChallenge!('chemistry/nernst-electrochemistry', passParams, nernstCellPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { cellMode: 'daniell', cathodeLogM: 0, anodeLogM: -3, temperatureK: 298.15 };
    const fail = nernstCellPlugin.evaluateChallenge!('chemistry/nernst-electrochemistry', failParams, nernstCellPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('3. Biology Hardy-Weinberg: heterozygote advantage converges toward q* = s1/(s1+s2) and balances drift', () => {
    const m = simulatePopulationGenetics({ wAA: 0.85, wAa: 1.0, waa: 0.25, popSizeN: 600, initQ: 0.4 });
    expect(m.isBalancingSelection).toBe(true);
    // s1 = 0.15, s2 = 0.75 => q* = 0.15 / 0.90 = 0.1667
    expect(m.theoreticalEqQ).toBeCloseTo(1 / 6, 3);
    expect(m.detFinalQ).toBeGreaterThan(0.14);
    expect(m.detFinalQ).toBeLessThan(0.22);

    const passParams = { wAA: 0.85, wAa: 1.0, waa: 0.25, popSizeN: 600, initQ: 0.4 };
    const pass = hardyWeinbergPlugin.evaluateChallenge!('biology/hardy-weinberg-selection', passParams, hardyWeinbergPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { wAA: 1.0, wAa: 1.0, waa: 0.3, popSizeN: 150, initQ: 0.4 };
    const fail = hardyWeinbergPlugin.evaluateChallenge!('biology/hardy-weinberg-selection', failParams, hardyWeinbergPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('4. Maths Markov PageRank: α = 1.0 collapses into Spider Trap while α = 0.85 escapes cleanly', () => {
    const trapped = simulateMarkovPageRank({ dampingAlpha: 1.0, spiderTrap: true, steps: 25 });
    expect(trapped.trapCapturedPct).toBeGreaterThan(85);
    expect(trapped.rankAPct).toBeLessThan(10);

    const ergodic = simulateMarkovPageRank({ dampingAlpha: 0.85, spiderTrap: true, steps: 25 });
    expect(ergodic.rankAPct).toBeGreaterThanOrEqual(18);
    expect(ergodic.trapCapturedPct).toBeLessThanOrEqual(56);
    expect(ergodic.residualL1).toBeLessThanOrEqual(0.008);

    const passParams = { dampingAlpha: 0.85, spiderTrap: true, steps: 25 };
    const pass = markovPageRankPlugin.evaluateChallenge!('maths/markov-pagerank', passParams, markovPageRankPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { dampingAlpha: 1.0, spiderTrap: true, steps: 25 };
    const fail = markovPageRankPlugin.evaluateChallenge!('maths/markov-pagerank', failParams, markovPageRankPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('5. CS CPU Cache Locality: stride-1 achieves ≥90% L1 hits; stride-16 & 0B padding suffer thrash/false-sharing', () => {
    const fast = simulateCpuCache({ strideElements: 1, blockBytes: 64, associativity: 2, threadPaddingBytes: 64 });
    expect(fast.hitRatePct).toBeGreaterThanOrEqual(90);
    expect(fast.avgCyclesPerAccess).toBeLessThanOrEqual(14);
    expect(fast.hasFalseSharing).toBe(false);

    const thrash = simulateCpuCache({ strideElements: 16, blockBytes: 64, associativity: 1, threadPaddingBytes: 0 });
    expect(thrash.hitRatePct).toBeLessThan(20);
    expect(thrash.hasFalseSharing).toBe(true);

    const passParams = { strideElements: 1, blockBytes: 64, associativity: 2, threadPaddingBytes: 64 };
    const pass = cacheLocalityPlugin.evaluateChallenge!('cs/cache-locality-hierarchy', passParams, cacheLocalityPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { strideElements: 8, blockBytes: 64, associativity: 2, threadPaddingBytes: 0 };
    const fail = cacheLocalityPlugin.evaluateChallenge!('cs/cache-locality-hierarchy', failParams, cacheLocalityPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('6. Finance Efficient Frontier: uncorrelated Gold rescues Sharpe & lowers volatility under ρ_SB = +0.60', () => {
    const broken6040 = computeEfficientFrontier({ stockPct: 60, bondPct: 40, stockBondCorr: 0.6 });
    expect(broken6040.volatilityPct).toBeGreaterThan(11);
    expect(broken6040.sharpeRatio).toBeLessThan(0.55);

    const diversified = computeEfficientFrontier({ stockPct: 30, bondPct: 45, stockBondCorr: 0.6 });
    expect(diversified.wGold * 100).toBeCloseTo(25, 4);
    expect(diversified.volatilityPct).toBeLessThanOrEqual(8.5);
    expect(diversified.sharpeRatio).toBeGreaterThanOrEqual(0.59);

    const passParams = { stockPct: 30, bondPct: 45, stockBondCorr: 0.6 };
    const pass = efficientFrontierPlugin.evaluateChallenge!('finance/capm-efficient-frontier', passParams, efficientFrontierPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { stockPct: 60, bondPct: 40, stockBondCorr: 0.6 };
    const fail = efficientFrontierPlugin.evaluateChallenge!('finance/capm-efficient-frontier', failParams, efficientFrontierPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('7. Music Just Intonation: Pure 4:5:6 eliminates acoustic beats while 12-TET beats at ~10.4 Hz and closes comma', () => {
    const pure = computeJustIntonation({ thirdCentsOffset: 0, fifthCentsOffset: 0 });
    expect(pure.thirdBeatHz).toBeCloseTo(0, 4);
    expect(pure.fifthBeatHz).toBeCloseTo(0, 4);
    expect(pure.isPureTriad).toBe(true);
    expect(pure.commaDrift4CyclesCents).toBeCloseTo(-86.025, 1);

    const eqTemp = computeJustIntonation({ thirdCentsOffset: 13.686, fifthCentsOffset: -1.955 });
    expect(eqTemp.thirdBeatHz).toBeGreaterThan(9.5);
    expect(eqTemp.commaDrift4CyclesCents).toBeCloseTo(0, 1);
    expect(eqTemp.isPureTriad).toBe(false);

    const passParams = { thirdCentsOffset: 0, fifthCentsOffset: 0 };
    const pass = justIntonationPlugin.evaluateChallenge!('music/just-intonation-chords', passParams, justIntonationPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { thirdCentsOffset: 21.5, fifthCentsOffset: -6.0 };
    const fail = justIntonationPlugin.evaluateChallenge!('music/just-intonation-chords', failParams, justIntonationPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('8. Art Halftone Dithering: 1-bit Floyd-Steinberg beats 1-bit Threshold dramatically in eye-filtered error', () => {
    const harsh = simulateDithering({ algorithm: 'threshold', bitDepth: 1 });
    const diffused = simulateDithering({ algorithm: 'floyd-steinberg', bitDepth: 1 });
    expect(diffused.paletteSize).toBe(2);
    expect(harsh.perceivedTonalError).toBeGreaterThan(0.12);
    expect(diffused.perceivedTonalError).toBeLessThanOrEqual(0.048);

    const passParams = { algorithm: 'floyd-steinberg', bitDepth: 1 };
    const pass = halftoneDitheringPlugin.evaluateChallenge!('art/halftone-dithering', passParams, halftoneDitheringPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { algorithm: 'threshold', bitDepth: 1 };
    const fail = halftoneDitheringPlugin.evaluateChallenge!('art/halftone-dithering', failParams, halftoneDitheringPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });
});
