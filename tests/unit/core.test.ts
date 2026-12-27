import { describe, expect, it } from 'vitest';
import { validateLessonScript } from '../../src/core/schemas/lessonSchema.zod';
import { getAllLabs } from '../../src/core/registry/labsRegistry';
import {
  evaluateSafeExpression,
  MathParseError,
  numericalDerivative,
  riemannIntegral,
} from '../../src/core/math/safeParser';
import { ParamTweener } from '../../src/core/engine/ParamTweener';

describe('Core Schema & Registry', () => {
  it('validates all 40 registered labs (5 per subject across 8 subjects)', () => {
    const labs = getAllLabs();
    expect(labs.length).toBe(40);
    const counts = new Map<string, number>();
    for (const { lesson } of labs) {
      counts.set(lesson.subject, (counts.get(lesson.subject) ?? 0) + 1);
      expect(lesson.honestyNote.trim().length).toBeGreaterThanOrEqual(15);
      expect(lesson.beats.length).toBe(7);
    }
    expect(counts.size).toBe(8);
    for (const count of counts.values()) {
      expect(count).toBe(5);
    }
  });

  it('rejects a lesson missing honestyNote or containing duplicate beat IDs', () => {
    expect(() =>
      validateLessonScript({
        id: 'physics/bad-test',
        subject: 'physics',
        instrumentId: 'physics-snell-fresnel',
        title: 'Bad Lesson',
        mentalModels: ['trade-off'],
        references: [{ title: 'Ref' }],
        honestyNote: '',
        initialParams: {},
        beats: [
          { id: 'what', shortLabel: 'What', badge: '01', depths: ['spark'], narration: 'Long enough text here', prompt: 'Try it' },
          { id: 'what', shortLabel: 'What', badge: '01', depths: ['spark'], narration: 'Long enough text here', prompt: 'Try it' },
          { id: 'how', shortLabel: 'How', badge: '02', depths: ['spark'], narration: 'Long enough text here', prompt: 'Try it' },
        ],
      })
    ).toThrow();
  });
});

describe('Safe Recursive-Descent Math Parser', () => {
  it('evaluates arithmetic, powers, trig, constants, derivatives, and integrals', () => {
    expect(evaluateSafeExpression('2 + 3 * 4^2')).toBe(50);
    expect(evaluateSafeExpression('sin(pi / 2) + cos(0)')).toBeCloseTo(2, 10);
    expect(evaluateSafeExpression('x^2 + 3*x', { x: 4 })).toBe(28);
    expect(numericalDerivative('x^3', 2)).toBeCloseTo(12, 4);
    expect(riemannIntegral('x^2', 0, 3, 300)).toBeCloseTo(9, 2);
  });

  it('rejects arbitrary JS code or injection attempts', () => {
    expect(() => evaluateSafeExpression('process.exit(1)')).toThrow(MathParseError);
    expect(() => evaluateSafeExpression('window.alert(1)')).toThrow(MathParseError);
    expect(() => evaluateSafeExpression('(() => 42)()')).toThrow(MathParseError);
    expect(() => evaluateSafeExpression('eval("1+1")')).toThrow(MathParseError);
  });
});

describe('ParamTweener', () => {
  it('applies final numeric and boolean params synchronously when rAF is unavailable', () => {
    const tweener = new ParamTweener();
    const origRaf = globalThis.requestAnimationFrame;
    // Temporarily unset rAF to verify deterministic completion fallback
    // @ts-expect-error testing non-DOM fallback
    globalThis.requestAnimationFrame = undefined;

    let latest: Record<string, number | string | boolean> = {};
    let completed = false;
    tweener.tween(
      { a: 0, mode: 'a' },
      { a: 100, mode: 'b' },
      400,
      (patch) => {
        latest = { ...latest, ...patch };
      },
      () => {
        completed = true;
      }
    );

    globalThis.requestAnimationFrame = origRaf;
    expect(latest.a).toBe(100);
    expect(latest.mode).toBe('b');
    expect(completed).toBe(true);
  });
});
