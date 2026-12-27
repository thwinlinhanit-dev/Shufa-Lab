import { easeInOutCubic, lerp } from '../math/interpolation';
import type { ParamMap } from '../types';

export interface TweenHandle {
  cancel: () => void;
}

export class ParamTweener {
  private rafId: number | null = null;

  public tween(
    from: ParamMap,
    to: ParamMap,
    durationMs: number,
    onUpdate: (current: ParamMap) => void,
    onComplete?: () => void
  ): TweenHandle {
    this.cancel();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const numericKeys: string[] = [];
    const immediatePatch: ParamMap = {};

    for (const key of Object.keys(to)) {
      const targetVal = to[key];
      const startVal = from[key];
      if (
        typeof targetVal === 'number' &&
        typeof startVal === 'number' &&
        targetVal !== startVal &&
        durationMs > 0 &&
        !prefersReducedMotion
      ) {
        numericKeys.push(key);
      } else {
        immediatePatch[key] = targetVal;
      }
    }

    if (Object.keys(immediatePatch).length > 0) {
      onUpdate(immediatePatch);
    }

    if (numericKeys.length === 0) {
      onComplete?.();
      return { cancel: () => {} };
    }

    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      const easedT = easeInOutCubic(rawT);

      const patch: ParamMap = {};
      for (const key of numericKeys) {
        const startVal = from[key] as number;
        const targetVal = to[key] as number;
        const interpolated = lerp(startVal, targetVal, easedT);
        // Preserve reasonable precision to avoid tiny float noise
        patch[key] = Math.round(interpolated * 10000) / 10000;
      }
      onUpdate(patch);

      if (rawT < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rafId = null;
        const finalPatch: ParamMap = {};
        for (const key of numericKeys) {
          finalPatch[key] = to[key];
        }
        onUpdate(finalPatch);
        onComplete?.();
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(step);
    } else {
      const finalPatch: ParamMap = {};
      for (const key of numericKeys) {
        finalPatch[key] = to[key];
      }
      onUpdate(finalPatch);
      onComplete?.();
    }

    return {
      cancel: () => this.cancel(),
    };
  }

  public cancel(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
