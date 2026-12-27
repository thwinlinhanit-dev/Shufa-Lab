import { describe, expect, it } from 'vitest';
import { computeCarnotCycle } from '../../src/instruments/physics/carnotMath';
import { carnotEnginePlugin } from '../../src/instruments/physics/CarnotEngineInstrument';
import { computeArrhenius } from '../../src/instruments/chemistry/arrheniusMath';
import { arrheniusPlugin } from '../../src/instruments/chemistry/ArrheniusInstrument';
import { simulateHodgkinHuxley } from '../../src/instruments/biology/actionPotentialMath';
import { actionPotentialPlugin } from '../../src/instruments/biology/ActionPotentialInstrument';
import { simulateCentralLimit } from '../../src/instruments/maths/cltMath';
import { cltPlugin } from '../../src/instruments/maths/CltInstrument';
import { simulateQuorumCluster } from '../../src/instruments/cs/quorumMath';
import { quorumConsensusPlugin } from '../../src/instruments/cs/QuorumConsensusInstrument';
import { simulateKellyCriterion } from '../../src/instruments/finance/kellyMath';
import { kellyCriterionPlugin } from '../../src/instruments/finance/KellyCriterionInstrument';
import { computeNyquistAliasing } from '../../src/instruments/music/nyquistMath';
import { nyquistAliasingPlugin } from '../../src/instruments/music/NyquistAliasingInstrument';
import { computeContrastAudit } from '../../src/instruments/art/contrastMath';
import { wcagContrastPlugin } from '../../src/instruments/art/ContrastAuditInstrument';

describe('Wave 4 Labs — All 8 New Instruments & Math Engines', () => {
  it('1. Physics Carnot Engine: ηC = 1 - TC/TH, entropy creation on irreversibility, pass/fail challenge', () => {
    const rev = computeCarnotCycle({ hotTempK: 600, coldTempK: 300, heatInputKJ: 400, irreversibilityPct: 0 });
    expect(rev.carnotEfficiencyPct).toBeCloseTo(50, 4);
    expect(rev.actualEfficiencyPct).toBeCloseTo(50, 4);
    expect(rev.entropyGeneratedJK).toBeCloseTo(0, 4);
    expect(rev.workOutputKJ).toBeCloseTo(200, 4);

    const passParams = { hotTempK: 900, coldTempK: 295, heatInputKJ: 440, irreversibilityPct: 12 };
    const pass = carnotEnginePlugin.evaluateChallenge!('physics/carnot-heat-engine', passParams, carnotEnginePlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { hotTempK: 700, coldTempK: 320, heatInputKJ: 250, irreversibilityPct: 38 };
    const fail = carnotEnginePlugin.evaluateChallenge!('physics/carnot-heat-engine', failParams, carnotEnginePlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('2. Chemistry Arrhenius Kinetics: catalyst drops Ea by 28 kJ/mol leaving ΔH invariant and boosts rate >100×', () => {
    const uncat = computeArrhenius({ tempK: 340, activationEnergyKJ: 75, catalyzed: false });
    const cat = computeArrhenius({ tempK: 340, activationEnergyKJ: 75, catalyzed: true });
    expect(cat.effectiveEaKJ).toBe(47);
    expect(cat.deltaH_KJ).toBe(uncat.deltaH_KJ);
    expect(cat.rateMultiplier).toBeGreaterThan(uncat.rateMultiplier * 1000);

    const passParams = { tempK: 340, activationEnergyKJ: 75, catalyzed: true };
    const pass = arrheniusPlugin.evaluateChallenge!('chemistry/arrhenius-catalysis', passParams, arrheniusPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { tempK: 420, activationEnergyKJ: 75, catalyzed: false };
    const fail = arrheniusPlugin.evaluateChallenge!('chemistry/arrhenius-catalysis', failParams, arrheniusPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('3. Biology Hodgkin-Huxley Action Potential: all-or-nothing spike, absolute refractory wall, and double firing', () => {
    const sub = simulateHodgkinHuxley({ stimulusCurrentUa: 4, secondPulseDelayMs: 11, naChannelBlockPct: 0 });
    expect(sub.firedPrimary).toBe(false);

    const refr = simulateHodgkinHuxley({ stimulusCurrentUa: 14, secondPulseDelayMs: 3.5, naChannelBlockPct: 0 });
    expect(refr.firedPrimary).toBe(true);
    expect(refr.firedSecond).toBe(false);
    expect(refr.refractoryBlocked).toBe(true);

    const passParams = { stimulusCurrentUa: 14, secondPulseDelayMs: 11, naChannelBlockPct: 0 };
    const pass = actionPotentialPlugin.evaluateChallenge!('biology/hodgkin-huxley-action-potential', passParams, actionPotentialPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { stimulusCurrentUa: 5, secondPulseDelayMs: 3.5, naChannelBlockPct: 55 };
    const fail = actionPotentialPlugin.evaluateChallenge!('biology/hodgkin-huxley-action-potential', failParams, actionPotentialPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('4. Maths Central Limit Theorem: Exponential converges to bell curve as 1/√n while Cauchy violates CLT', () => {
    const exp1 = simulateCentralLimit({ parentDist: 'exponential', sampleSizeN: 1 });
    const exp30 = simulateCentralLimit({ parentDist: 'exponential', sampleSizeN: 30 });
    expect(exp30.sampleMeanSd).toBeLessThan(exp1.sampleMeanSd);
    expect(exp30.gaussianFitPct).toBeGreaterThanOrEqual(91);

    const cauchy30 = simulateCentralLimit({ parentDist: 'cauchy', sampleSizeN: 30 });
    expect(cauchy30.cltHolds).toBe(false);
    expect(cauchy30.theoreticalSd).toBeNull();

    const passParams = { parentDist: 'exponential', sampleSizeN: 30 };
    const pass = cltPlugin.evaluateChallenge!('maths/central-limit-theorem', passParams, cltPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { parentDist: 'exponential', sampleSizeN: 2 };
    const fail = cltPlugin.evaluateChallenge!('maths/central-limit-theorem', failParams, cltPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('5. CS Raft Quorum Consensus: W + R > N and W > N/2 enforce linearizability without split-brain', () => {
    const split = simulateQuorumCluster({ clusterSizeN: 5, writeQuorumW: 2, readQuorumR: 4, crashedNodes: 0, partitionedNodes: 1 });
    expect(split.splitBrainRisk).toBe(true);
    expect(split.regimeLabel).toBe('Split-Brain Risk');

    const passParams = { clusterSizeN: 5, writeQuorumW: 3, readQuorumR: 3, crashedNodes: 1, partitionedNodes: 1 };
    const pass = quorumConsensusPlugin.evaluateChallenge!('cs/raft-quorum-consensus', passParams, quorumConsensusPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { clusterSizeN: 5, writeQuorumW: 5, readQuorumR: 1, crashedNodes: 1, partitionedNodes: 1 };
    const fail = quorumConsensusPlugin.evaluateChallenge!('cs/raft-quorum-consensus', failParams, quorumConsensusPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('6. Finance Kelly Criterion: f* = 17.5% maximizes log growth, f = 45% causes negative ruin, Half-Kelly stays safe', () => {
    const full = simulateKellyCriterion({ winProbPct: 55, oddsB: 1.2, betFractionPct: 17.5 });
    expect(full.fullKellyPct).toBeCloseTo(17.5, 2);
    expect(full.logGrowthPerBetPct).toBeGreaterThan(1.7);

    const ruin = simulateKellyCriterion({ winProbPct: 55, oddsB: 1.2, betFractionPct: 45 });
    expect(ruin.logGrowthPerBetPct).toBeLessThan(0);
    expect(ruin.isOverbettingRuin).toBe(true);

    const passParams = { winProbPct: 55, oddsB: 1.2, betFractionPct: 9.0 };
    const pass = kellyCriterionPlugin.evaluateChallenge!('finance/kelly-criterion-ruin', passParams, kellyCriterionPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { winProbPct: 55, oddsB: 1.2, betFractionPct: 45 };
    const fail = kellyCriterionPlugin.evaluateChallenge!('finance/kelly-criterion-ruin', failParams, kellyCriterionPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('7. Music Nyquist Sampling: 1800 Hz sampled at 2200 Hz folds to 400 Hz alias; fs >= 4400 Hz clears margin', () => {
    const aliased = computeNyquistAliasing({ signalFreqHz: 1800, sampleRateHz: 2200, antiAliasFilter: false });
    expect(aliased.isAliased).toBe(true);
    expect(aliased.aliasFreqHz).toBeCloseTo(400, 4);

    const passParams = { signalFreqHz: 1800, sampleRateHz: 4800, antiAliasFilter: false };
    const pass = nyquistAliasingPlugin.evaluateChallenge!('music/nyquist-aliasing-sampling', passParams, nyquistAliasingPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { signalFreqHz: 1800, sampleRateHz: 2200, antiAliasFilter: false };
    const fail = nyquistAliasingPlugin.evaluateChallenge!('music/nyquist-aliasing-sampling', failParams, nyquistAliasingPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });

  it('8. Art WCAG & APCA Contrast: vivid yellow on slate fails while deep charcoal on slate hits AAA + APCA >= 75', () => {
    const bad = computeContrastAudit({ bgLightnessPct: 86, fgLightnessPct: 55, fgSaturationPct: 85, fgHueDeg: 48, fontSizePx: 15 });
    expect(bad.contrastRatio).toBeLessThan(3);
    expect(bad.wcagGrade).toBe('Fail');

    const passParams = { bgLightnessPct: 84, fgLightnessPct: 10, fgSaturationPct: 15, fgHueDeg: 220, fontSizePx: 15 };
    const pass = wcagContrastPlugin.evaluateChallenge!('art/wcag-apca-contrast', passParams, wcagContrastPlugin.computeMetrics(passParams));
    expect(pass.passed).toBe(true);

    const failParams = { bgLightnessPct: 86, fgLightnessPct: 55, fgSaturationPct: 85, fgHueDeg: 48, fontSizePx: 15 };
    const fail = wcagContrastPlugin.evaluateChallenge!('art/wcag-apca-contrast', failParams, wcagContrastPlugin.computeMetrics(failParams));
    expect(fail.passed).toBe(false);
  });
});
