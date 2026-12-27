import { describe, expect, it } from 'vitest';
import {
  computeCompoundSeries,
  computeDrawdownRecoveryPct,
  computeFinanceMetrics,
  runSeededMonteCarlo,
} from '../../src/instruments/finance/financeMath';
import { evaluateFinanceChallenge } from '../../src/instruments/finance/FeeAndVolatilityInstrument';
import {
  computeBigOOperations,
  computeHalfAdderTruthTable,
  isNandOnlyHalfAdder,
} from '../../src/instruments/cs/csModel';
import { evaluateCsChallenge } from '../../src/instruments/cs/CsGatesAndBigOInstrument';

describe('Finance — Fee Drag, Drawdown Recovery & Seeded Monte Carlo', () => {
  it('shows 1.5% annual fee over 30 yrs @ 7% consumes ~34.5% of final wealth', () => {
    const { gross, net } = computeCompoundSeries(100000, 7.0, 1.5, 30);
    const gEnd = gross[30];
    const nEnd = net[30];
    const lostPct = ((gEnd - nEnd) / gEnd) * 100;
    expect(lostPct).toBeCloseTo(34.53, 1);
  });

  it('computes exact asymmetric drawdown recovery (50% loss -> +100% gain)', () => {
    expect(computeDrawdownRecoveryPct(50)).toBeCloseTo(100, 5);
    expect(computeDrawdownRecoveryPct(20)).toBeCloseTo(25, 5);
  });

  it('runs deterministic seeded Monte Carlo (500 paths) and passes balanced allocation', () => {
    const params = {
      initialPrincipal: 100000,
      annualReturnPct: 7.0,
      annualFeePct: 0.1,
      volatilityPct: 18,
      years: 25,
      stockAllocPct: 65,
      withdrawalPct: 3.5,
      earlyCrash: true,
      drawdownTestPct: 50,
    };
    const run1 = runSeededMonteCarlo(params, 500, 20260401);
    const run2 = runSeededMonteCarlo(params, 500, 20260401);
    expect(run1.medianEndingWealth).toBe(run2.medianEndingWealth);
    expect(run1.ruinProbabilityPct).toBe(run2.ruinProbabilityPct);

    const { metrics } = computeFinanceMetrics(params);
    const res = evaluateFinanceChallenge(params, { ...metrics });
    expect(res.passed).toBe(true);

    const reckless = { ...params, stockAllocPct: 100, annualFeePct: 1.5 };
    const recklessMetrics = computeFinanceMetrics(reckless).metrics;
    expect(evaluateFinanceChallenge(reckless, { ...recklessMetrics }).passed).toBe(false);
  });
});

describe('CS — NAND Half-Adder & Big-O Complexity', () => {
  it('verifies 5-NAND topology solves Half-Adder and rejects mixed gates', () => {
    const nandWiring = {
      g1: 'NAND' as const,
      g2: 'NAND' as const,
      g3: 'NAND' as const,
      g4: 'NAND' as const,
      g5: 'NAND' as const,
      mode: 'nand_topology' as const,
    };
    expect(isNandOnlyHalfAdder(nandWiring)).toBe(true);
    const rows = computeHalfAdderTruthTable(nandWiring);
    expect(rows.every((r) => r.correct)).toBe(true);

    const brokenChallenge = evaluateCsChallenge({
      g1: 'AND',
      g2: 'OR',
      g3: 'OR',
      g4: 'XOR',
      g5: 'AND',
      circuitMode: 'nand_topology',
    });
    expect(brokenChallenge.passed).toBe(false);
  });

  it('degrades Hash lookup from O(1) to O(n) when collisions are enabled', () => {
    const healthy = computeBigOOperations(100000, false);
    const broken = computeBigOOperations(100000, true);
    expect(healthy.hashOps).toBe(1);
    expect(broken.hashOps).toBe(100000);
    expect(healthy.binarySearchOps).toBe(17);
  });
});
