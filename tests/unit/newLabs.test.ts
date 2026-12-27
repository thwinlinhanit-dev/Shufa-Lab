import { describe, expect, it } from 'vitest';
import { simulateRosenzweigMacArthur } from '../../src/instruments/biology/lotkaVolterraMath';
import {
  evaluateLotkaVolterraChallenge,
  lotkaVolterraPlugin,
} from '../../src/instruments/biology/LotkaVolterraInstrument';
import {
  computeTitrationMetrics,
  solveTitrationPh,
} from '../../src/instruments/chemistry/titrationMath';
import {
  evaluateTitrationChallenge,
  titrationPlugin,
} from '../../src/instruments/chemistry/TitrationInstrument';
import { computeStandingWave } from '../../src/instruments/physics/standingWaveMath';
import {
  evaluateStandingWaveChallenge,
  standingWavesPlugin,
} from '../../src/instruments/physics/StandingWavesInstrument';
import { simulateOrderBook } from '../../src/instruments/finance/orderBookMath';
import {
  evaluateOrderBookChallenge,
  orderBookPlugin,
} from '../../src/instruments/finance/OrderBookInstrument';
import { simulateTcpReno } from '../../src/instruments/cs/tcpMath';
import {
  evaluateTcpChallenge,
  tcpCongestionPlugin,
} from '../../src/instruments/cs/TcpCongestionInstrument';
import { evaluateEpsilonDelta } from '../../src/instruments/maths/epsilonDeltaMath';
import {
  evaluateEpsilonDeltaChallenge,
  epsilonDeltaPlugin,
} from '../../src/instruments/maths/EpsilonDeltaInstrument';

describe('Rosenzweig-MacArthur predator-prey lab', () => {
  it('exhibits Paradox of Enrichment across the Hopf bifurcation', () => {
    const lowK = simulateRosenzweigMacArthur({
      carryingCapacity: 9.5,
      attackRate: 0.4,
      predatorMortality: 0.4,
      viewMode: 'time',
    });
    const highK = simulateRosenzweigMacArthur({
      carryingCapacity: 28,
      attackRate: 0.4,
      predatorMortality: 0.4,
      viewMode: 'time',
    });

    expect(lowK.isUnstable).toBe(false);
    expect(highK.isUnstable).toBe(true);
    expect(highK.minPrey).toBeLessThan(lowK.minPrey);
    expect(highK.peakToTroughPrey).toBeGreaterThan(lowK.peakToTroughPrey);
  });

  it('grades pass and fail challenge states accurately', () => {
    const goodParams = {
      carryingCapacity: 9.5,
      attackRate: 0.4,
      predatorMortality: 0.4,
      viewMode: 'time',
    };
    const badParams = {
      carryingCapacity: 28,
      attackRate: 0.4,
      predatorMortality: 0.4,
      viewMode: 'time',
    };

    expect(
      evaluateLotkaVolterraChallenge(goodParams, lotkaVolterraPlugin.computeMetrics(goodParams))
        .passed
    ).toBe(true);
    expect(
      evaluateLotkaVolterraChallenge(badParams, lotkaVolterraPlugin.computeMetrics(badParams))
        .passed
    ).toBe(false);
  });
});

describe('Acid-base titration lab', () => {
  it('computes exact strong and weak acid equivalence and half-equivalence pH', () => {
    const strongEq = solveTitrationPh('strong', 25.0);
    const weakHalf = solveTitrationPh('weak', 12.5);
    const weakEq = solveTitrationPh('weak', 25.0);

    expect(strongEq).toBeCloseTo(7.0, 2);
    expect(weakHalf).toBeCloseTo(4.76, 1);
    expect(weakEq).toBeCloseTo(8.72, 1);

    const wrongInd = computeTitrationMetrics({
      acidType: 'weak',
      baseVolumeMl: 25.0,
      indicator: 'methyl-orange',
    });
    const rightInd = computeTitrationMetrics({
      acidType: 'weak',
      baseVolumeMl: 25.0,
      indicator: 'phenolphthalein',
    });
    expect(wrongInd.indicatorAccurate).toBe(false);
    expect(Math.abs(wrongInd.volumeErrorMl)).toBeGreaterThan(15);
    expect(rightInd.indicatorAccurate).toBe(true);
  });

  it('grades pass and fail challenge states accurately', () => {
    const passParams = { acidType: 'weak', baseVolumeMl: 25.0, indicator: 'phenolphthalein' };
    const failParams = { acidType: 'weak', baseVolumeMl: 25.0, indicator: 'methyl-orange' };

    expect(
      evaluateTitrationChallenge(passParams, titrationPlugin.computeMetrics(passParams)).passed
    ).toBe(true);
    expect(
      evaluateTitrationChallenge(failParams, titrationPlugin.computeMetrics(failParams)).passed
    ).toBe(false);
  });
});

describe('Standing waves & harmonics lab', () => {
  it('enforces 4x tension rule per octave and detects wire snap', () => {
    const base = computeStandingWave({
      lengthM: 0.65,
      tensionN: 40,
      linearDensityGPerM: 0.5,
      harmonicN: 1,
    });
    const fourX = computeStandingWave({
      lengthM: 0.65,
      tensionN: 160,
      linearDensityGPerM: 0.5,
      harmonicN: 1,
    });
    const snapped = computeStandingWave({
      lengthM: 0.65,
      tensionN: 260,
      linearDensityGPerM: 0.5,
      harmonicN: 1,
    });

    expect(fourX.fundamentalHz).toBeCloseTo(base.fundamentalHz * 2, 2);
    expect(base.isSnapped).toBe(false);
    expect(snapped.isSnapped).toBe(true);
  });

  it('grades Concert A4 safe tuning challenge accurately', () => {
    const passParams = { lengthM: 0.65, tensionN: 164, linearDensityGPerM: 0.5, harmonicN: 1 };
    const failParams = { lengthM: 0.65, tensionN: 260, linearDensityGPerM: 0.5, harmonicN: 1 };

    expect(
      evaluateStandingWaveChallenge(passParams, standingWavesPlugin.computeMetrics(passParams))
        .passed
    ).toBe(true);
    expect(
      evaluateStandingWaveChallenge(failParams, standingWavesPlugin.computeMetrics(failParams))
        .passed
    ).toBe(false);
  });
});

describe('Limit order book & slippage lab', () => {
  it('increases slippage monotonically with size and reduces it via TWAP slicing', () => {
    const small = simulateOrderBook({
      side: 'buy',
      orderShares: 300,
      depthDensity: 1.0,
      spreadBps: 12,
      slices: 1,
    });
    const largeSingle = simulateOrderBook({
      side: 'buy',
      orderShares: 2400,
      depthDensity: 1.0,
      spreadBps: 12,
      slices: 1,
    });
    const largeSliced = simulateOrderBook({
      side: 'buy',
      orderShares: 2400,
      depthDensity: 1.0,
      spreadBps: 12,
      slices: 6,
    });

    expect(largeSingle.slippageBps).toBeGreaterThan(small.slippageBps);
    expect(largeSliced.slippageBps).toBeLessThan(largeSingle.slippageBps);
  });

  it('grades pass and fail order execution challenge accurately', () => {
    const passParams = {
      side: 'buy',
      orderShares: 2000,
      depthDensity: 1.0,
      spreadBps: 12,
      slices: 6,
    };
    const failParams = {
      side: 'buy',
      orderShares: 2000,
      depthDensity: 0.5,
      spreadBps: 12,
      slices: 1,
    };

    expect(
      evaluateOrderBookChallenge(passParams, orderBookPlugin.computeMetrics(passParams)).passed
    ).toBe(true);
    expect(
      evaluateOrderBookChallenge(failParams, orderBookPlugin.computeMetrics(failParams)).passed
    ).toBe(false);
  });
});

describe('TCP Reno AIMD & bufferbloat lab', () => {
  it('reproduces dramatic RTT spike when router buffers are oversized', () => {
    const balanced = simulateTcpReno({
      bdpPackets: 24,
      bufferPackets: 20,
      initialSsthresh: 24,
      baseRttMs: 30,
    });
    const bloated = simulateTcpReno({
      bdpPackets: 24,
      bufferPackets: 150,
      initialSsthresh: 24,
      baseRttMs: 30,
    });

    expect(bloated.peakRttMs).toBeGreaterThan(balanced.peakRttMs * 2);
    expect(bloated.regimeLabel).toBe('Bufferbloat');
    expect(balanced.regimeLabel).toBe('Balanced');
  });

  it('grades pass and fail queue tuning challenge accurately', () => {
    const passParams = {
      bdpPackets: 24,
      bufferPackets: 20,
      initialSsthresh: 24,
      baseRttMs: 30,
    };
    const failParams = {
      bdpPackets: 24,
      bufferPackets: 150,
      initialSsthresh: 24,
      baseRttMs: 30,
    };

    expect(evaluateTcpChallenge(passParams, tcpCongestionPlugin.computeMetrics(passParams)).passed).toBe(
      true
    );
    expect(evaluateTcpChallenge(failParams, tcpCongestionPlugin.computeMetrics(failParams)).passed).toBe(
      false
    );
  });
});

describe('Epsilon-Delta limit proof lab', () => {
  it('verifies removable hole limit and catches escaping samples on steep cubic', () => {
    const holeOk = evaluateEpsilonDelta({ funcId: 'hole', epsilon: 0.4, delta: 0.3 });
    const cubicFail = evaluateEpsilonDelta({ funcId: 'cubic', epsilon: 0.25, delta: 0.12 });
    const cubicPass = evaluateEpsilonDelta({ funcId: 'cubic', epsilon: 0.25, delta: 0.03 });

    expect(holeOk.proofHolds).toBe(true);
    expect(holeOk.escapingCount).toBe(0);
    expect(cubicFail.proofHolds).toBe(false);
    expect(cubicFail.escapingCount).toBeGreaterThan(0);
    expect(cubicPass.proofHolds).toBe(true);
  });

  it('grades pass and fail proof challenge accurately', () => {
    const passParams = { funcId: 'cubic', epsilon: 0.25, delta: 0.03 };
    const failParams = { funcId: 'cubic', epsilon: 0.25, delta: 0.12 };

    expect(
      evaluateEpsilonDeltaChallenge(passParams, epsilonDeltaPlugin.computeMetrics(passParams))
        .passed
    ).toBe(true);
    expect(
      evaluateEpsilonDeltaChallenge(failParams, epsilonDeltaPlugin.computeMetrics(failParams))
        .passed
    ).toBe(false);
  });
});
