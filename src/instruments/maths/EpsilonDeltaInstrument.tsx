import React, { useMemo } from 'react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import {
  LIMIT_FUNCTIONS,
  evaluateEpsilonDelta,
  type EpsilonDeltaParams,
  type LimitFuncId,
} from './epsilonDeltaMath';

function toEdParams(p: ParamMap): EpsilonDeltaParams {
  const raw = String(p.funcId ?? 'quadratic');
  const funcId: LimitFuncId = raw in LIMIT_FUNCTIONS ? (raw as LimitFuncId) : 'quadratic';
  return {
    funcId,
    epsilon: Number(p.epsilon ?? 0.8),
    delta: Number(p.delta ?? 0.28),
  };
}

export const EpsilonDeltaView: React.FC<InstrumentViewProps> = ({ params }) => {
  const ed = toEdParams(params);
  const m = useMemo(() => evaluateEpsilonDelta(ed), [ed]);
  const spec = m.spec;

  const w = 520;
  const h = 264;
  const padL = 46;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const sx = (x: number) => padL + ((x - spec.xMin) / (spec.xMax - spec.xMin)) * plotW;
  const sy = (y: number) => padT + plotH - ((y - spec.yMin) / (spec.yMax - spec.yMin)) * plotH;

  const clampY = (y: number) => Math.max(padT, Math.min(padT + plotH, sy(y)));

  // Build curve polyline (breaking at removable discontinuity visually if needed)
  const curveParts: string[] = [];
  let current = '';
  for (let i = 0; i <= 140; i++) {
    const x = spec.xMin + (i / 140) * (spec.xMax - spec.xMin);
    if (!spec.isDefinedAtA && Math.abs(x - spec.a) < 0.015) {
      if (current) {
        curveParts.push(current);
        current = '';
      }
      continue;
    }
    const y = spec.eval(x);
    if (!Number.isFinite(y) || y < spec.yMin - 0.5 || y > spec.yMax + 0.5) {
      if (current) {
        curveParts.push(current);
        current = '';
      }
      continue;
    }
    current += `${current ? 'L' : 'M'} ${sx(x).toFixed(1)} ${clampY(y).toFixed(1)} `;
  }
  if (current) curveParts.push(current);

  const epsTop = clampY(spec.limitL + ed.epsilon);
  const epsBot = clampY(spec.limitL - ed.epsilon);
  const delLeft = Math.max(padL, sx(spec.a - ed.delta));
  const delRight = Math.min(w - padR, sx(spec.a + ed.delta));

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Epsilon-delta formal limit proof visualizer"
        >
          {/* Horizontal ε target band around L */}
          <rect
            x={padL}
            y={epsTop}
            width={plotW}
            height={Math.max(2, epsBot - epsTop)}
            fill={m.proofHolds ? 'rgba(16,185,129,0.14)' : 'rgba(56,189,248,0.12)'}
          />
          <line x1={padL} y1={epsTop} x2={w - padR} y2={epsTop} stroke="#10b981" strokeDasharray="4 4" strokeWidth="1" opacity="0.7" />
          <line x1={padL} y1={epsBot} x2={w - padR} y2={epsBot} stroke="#10b981" strokeDasharray="4 4" strokeWidth="1" opacity="0.7" />

          {/* Vertical δ neighborhood window around a */}
          <rect
            x={delLeft}
            y={padT}
            width={Math.max(2, delRight - delLeft)}
            height={plotH}
            fill="rgba(245,158,11,0.14)"
          />
          <line x1={delLeft} y1={padT} x2={delLeft} y2={padT + plotH} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.8" />
          <line x1={delRight} y1={padT} x2={delRight} y2={padT + plotH} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.8" />

          {/* Intersection box highlight */}
          <rect
            x={delLeft}
            y={epsTop}
            width={Math.max(2, delRight - delLeft)}
            height={Math.max(2, epsBot - epsTop)}
            fill="none"
            stroke={m.proofHolds ? '#10b981' : '#f43f5e'}
            strokeWidth="1.5"
          />

          {/* Main curve */}
          {curveParts.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#e2e8f0" strokeWidth="2.2" />
          ))}

          {/* Escaping samples rendered clearly in crimson */}
          {m.samples
            .filter((pt) => pt.escapes && pt.y >= spec.yMin && pt.y <= spec.yMax)
            .filter((_, i) => i % 2 === 0)
            .map((pt, i) => (
              <circle
                key={i}
                cx={sx(pt.x)}
                cy={sy(pt.y)}
                r="2.6"
                fill="#f43f5e"
                opacity="0.9"
              />
            ))}

          {/* Limit point (a, L): filled if continuous, open ring if removable hole */}
          <circle
            cx={sx(spec.a)}
            cy={sy(spec.limitL)}
            r="5"
            fill={spec.isDefinedAtA ? '#38bdf8' : '#020617'}
            stroke="#38bdf8"
            strokeWidth="2.2"
          />

          {/* Labels */}
          <text x={padL + 4} y={epsTop - 4} className="fill-emerald-300 font-mono text-[8.5px]">
            L + ε = {(spec.limitL + ed.epsilon).toFixed(2)}
          </text>
          <text x={padL + 4} y={epsBot + 10} className="fill-emerald-300 font-mono text-[8.5px]">
            L − ε = {(spec.limitL - ed.epsilon).toFixed(2)}
          </text>
          <text x={sx(spec.a)} y={h - 12} textAnchor="middle" className="fill-amber-300 font-mono text-[9px]">
            a = {spec.a.toFixed(1)} (± δ {ed.delta.toFixed(3)})
          </text>
          <text x={w - padR - 4} y={padT + 14} textAnchor="end" className={m.proofHolds ? 'fill-emerald-400 font-mono text-[9.5px] font-semibold' : 'fill-rose-400 font-mono text-[9.5px] font-semibold'}>
            {m.proofHolds ? 'PROOF HOLDS (0 ESCAPES)' : `${m.escapingCount} / 200 POINTS ESCAPE`}
          </text>
          <text x={padL + 6} y={padT + 14} className="fill-slate-300 font-mono text-[9.5px]">
            {spec.formula}
          </text>
        </svg>
      </div>

      {/* Quantifier status */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
        <span className="text-slate-600 dark:text-slate-400">
          0 &lt; |x − {spec.a}| &lt; {ed.delta.toFixed(3)} ⇒ |f(x) − {spec.limitL}| &lt; {ed.epsilon.toFixed(2)}
        </span>
        <span className={m.proofHolds ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
          {m.proofHolds
            ? `PASS · max deviation ${m.maxDeviation.toFixed(3)} < ${ed.epsilon.toFixed(2)}`
            : `FAIL · needs δ ≤ ${m.safeMaxDelta.toFixed(3)}`}
        </span>
      </div>
    </div>
  );
};

export const EpsilonDeltaControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const ed = toEdParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-xs font-medium">Target Function</div>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(LIMIT_FUNCTIONS) as LimitFuncId[]).map((key) => {
            const spec = LIMIT_FUNCTIONS[key];
            const active = ed.funcId === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeParams({ funcId: key })}
                className={`text-left px-3 py-1.5 rounded-md border text-xs transition-colors flex justify-between items-center ${
                  active
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-medium'
                    : 'border-slate-200 dark:border-[#232c40] hover:bg-slate-50 dark:hover:bg-[#1a2234]'
                }`}
              >
                <span>{spec.label}</span>
                <span className="font-mono text-[10px] opacity-75">{spec.formula}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ed-eps" className="font-medium">Adversary Tolerance (ε)</label>
          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
            ±{ed.epsilon.toFixed(2)}
          </span>
        </div>
        <input
          id="ed-eps"
          type="range"
          min={0.1}
          max={1.4}
          step={0.05}
          value={ed.epsilon}
          onChange={(e) => onChangeParams({ epsilon: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ed-del" className="font-medium">Your Window Radius (δ)</label>
          <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
            ±{ed.delta.toFixed(3)}
          </span>
        </div>
        <input
          id="ed-del"
          type="range"
          min={0.01}
          max={0.6}
          step={0.005}
          value={ed.delta}
          onChange={(e) => onChangeParams({ delta: Number(e.target.value) })}
          className="w-full"
        />
      </div>
    </div>
  );
};

export function evaluateEpsilonDeltaChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const ed = toEdParams(params);
  const escapes = Number(metrics.escapingCount ?? 99);
  const safeMax = Number(metrics.safeMaxDelta ?? 0);

  const fnOk = ed.funcId === 'cubic';
  const epsOk = ed.epsilon <= 0.25;
  const delMinOk = ed.delta >= 0.015;
  const proofOk = escapes === 0;
  const passed = fnOk && epsOk && delMinOk && proofOk;

  const misses: string[] = [];
  if (!fnOk) misses.push('Switch to the Steep Cubic function (x³ − x + 1).');
  if (!epsOk) misses.push(`Keep adversary tolerance ε ≤ 0.25 (currently ${ed.epsilon.toFixed(2)}).`);
  if (!delMinOk) misses.push(`Choose a non-trivial δ ≥ 0.015 (currently ${ed.delta.toFixed(3)}).`);
  if (!proofOk) misses.push(`${escapes} sample points escaped the ε-band (max safe δ ≈ ${safeMax.toFixed(3)}).`);

  return {
    passed,
    summary: passed
      ? `Rigorous bound found! On x³ − x + 1 at a = 1.5, δ = ${ed.delta.toFixed(3)} guarantees every punctured-neighborhood point lands inside 2.875 ± ${ed.epsilon.toFixed(2)}.`
      : 'Points still escape outside the green ε-band or the required cubic setup is incomplete.',
    misses,
    reflectionPrompt:
      'Why does the ε–δ definition specify 0 < |x − a| < δ instead of |x − a| < δ?',
    expertReasoning:
      'Excluding x = a lets limits describe behavior strictly approaching a point—so removable discontinuities like (x² − 4)/(x − 2) still have an exact limit of 4 even when f(2) is undefined. That punctured neighborhood separates continuity from existence of a limit.',
  };
}

export const epsilonDeltaPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'maths-epsilon-delta',
  subject: 'maths',
  name: 'Epsilon-Delta Limit Proof Lab',
  defaultParams: {
    funcId: 'quadratic',
    epsilon: 0.8,
    delta: 0.28,
  },
  computeMetrics: (params) => {
    const m = evaluateEpsilonDelta(toEdParams(params));
    return {
      escapingCount: m.escapingCount,
      maxDeviation: m.maxDeviation,
      safeMaxDelta: m.safeMaxDelta,
      proofHolds: m.proofHolds,
      localSlope: m.localSlope,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const holds = Boolean(metrics.proofHolds ?? false);
    const escapes = Number(metrics.escapingCount ?? 0);
    const maxDev = Number(metrics.maxDeviation ?? 0);
    const safeDelta = Number(metrics.safeMaxDelta ?? 0);

    return [
      {
        id: 'status',
        label: 'Proof Verifier',
        value: holds ? 'PASS' : 'FAIL',
        status: holds ? 'nominal' : 'critical',
        statusLabel: holds ? '0 escapes' : `${escapes} escaped`,
      },
      {
        id: 'max-dev',
        label: 'Max |f(x) − L|',
        value: maxDev.toFixed(3),
        status: holds ? 'nominal' : 'warning',
      },
      {
        id: 'safe-delta',
        label: 'Max Safe δ',
        value: safeDelta.toFixed(3),
        status: 'neutral',
      },
      {
        id: 'slope',
        label: 'Local Slope f′(a)',
        value: Number(metrics.localSlope ?? 0).toFixed(2),
        status: 'neutral',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateEpsilonDeltaChallenge(params, metrics),
  Component: EpsilonDeltaView,
  ControlsComponent: EpsilonDeltaControls,
};
