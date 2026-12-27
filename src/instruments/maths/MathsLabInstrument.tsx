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
  computeCalculusAtPoint,
  computePackingUniformityPct,
  evaluateGraphCurve,
  generatePhyllotaxisSeeds,
  GOLDEN_ANGLE_DEG,
} from './mathsLabMath';

const CONVERGENTS = ['1/2', '1/3', '2/5', '3/8', '5/13', '8/21', '13/34'];

export const MathsInstrumentView: React.FC<InstrumentViewProps> = ({
  params,
  onChangeParams,
}) => {
  const mode = (params.mathsTab as 'phyllotaxis' | 'grapher') || 'phyllotaxis';
  const angleDeg = Number(params.angleDeg ?? 137.0);
  const seedCount = Number(params.seedCount ?? 220);

  const expr = String(params.expression ?? 'sin(x) + 0.35 * x');
  const xProbe = Number(params.xProbe ?? 1.2);
  const intA = Number(params.intA ?? 0);
  const intB = Number(params.intB ?? 2.5);

  const seeds = useMemo(
    () => generatePhyllotaxisSeeds(seedCount, angleDeg),
    [seedCount, angleDeg]
  );

  const graphData = useMemo(() => evaluateGraphCurve(expr, -5, 5, 160), [expr]);
  const calc = useMemo(
    () => computeCalculusAtPoint(expr, xProbe, intA, intB),
    [expr, xProbe, intA, intB]
  );

  // Grapher SVG coordinates
  const w = 520;
  const h = 260;
  const toSvgX = (x: number) => ((x + 5) / 10) * w;
  const toSvgY = (y: number) => h / 2 - (y / 5) * (h / 2);

  const curvePath = useMemo(() => {
    if (graphData.error || graphData.points.length === 0) return '';
    return graphData.points
      .filter((pt) => Number.isFinite(pt.y))
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(pt.x).toFixed(1)} ${toSvgY(Math.max(-6, Math.min(6, pt.y))).toFixed(1)}`)
      .join(' ');
  }, [graphData]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-[#0d111a] p-1">
          <button
            type="button"
            onClick={() => onChangeParams({ mathsTab: 'phyllotaxis' })}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              mode === 'phyllotaxis'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Golden Angle Phyllotaxis
          </button>
          <button
            type="button"
            onClick={() => onChangeParams({ mathsTab: 'grapher' })}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              mode === 'grapher'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Safe Expression &amp; Calculus Grapher
          </button>
        </div>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {mode === 'phyllotaxis'
            ? `φ convergents: ${CONVERGENTS.join(', ')}`
            : 'Safe Recursive-Descent Parser (no eval)'}
        </span>
      </div>

      {mode === 'phyllotaxis' ? (
        <div className="rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-4 flex flex-col items-center">
          <svg
            viewBox="-1.12 -1.12 2.24 2.24"
            className="w-72 h-72 select-none"
            role="img"
            aria-label="Vogel phyllotaxis spiral seed packing"
          >
            <circle cx="0" cy="0" r="1.04" fill="none" stroke="rgba(148,163,184,0.2)" strokeWidth="0.01" />
            {seeds.map((s) => {
              const hue = 38 + (s.n / seedCount) * 165;
              return (
                <circle
                  key={s.n}
                  cx={s.x}
                  cy={s.y}
                  r={0.024 + (s.n / seedCount) * 0.012}
                  fill={`hsl(${hue}, 82%, 60%)`}
                />
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-3">
            {graphData.error ? (
              <div className="h-56 flex items-center justify-center text-xs font-mono text-rose-400">
                Parser Rejected Expression: {graphData.error}
              </div>
            ) : (
              <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none">
                {/* Axes */}
                <line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke="rgba(148,163,184,0.3)" strokeWidth="1" />
                <line x1={w / 2} y1="0" x2={w / 2} y2={h} stroke="rgba(148,163,184,0.3)" strokeWidth="1" />

                {/* Integral interval shading */}
                {(() => {
                  const lo = Math.min(intA, intB);
                  const hi = Math.max(intA, intB);
                  const pts = graphData.points.filter((p) => p.x >= lo && p.x <= hi && Number.isFinite(p.y));
                  if (pts.length < 2) return null;
                  const areaD =
                    `M ${toSvgX(pts[0].x)} ${h / 2} ` +
                    pts.map((p) => `L ${toSvgX(p.x).toFixed(1)} ${toSvgY(p.y).toFixed(1)}`).join(' ') +
                    ` L ${toSvgX(pts[pts.length - 1].x)} ${h / 2} Z`;
                  return <path d={areaD} fill="rgba(16, 185, 129, 0.22)" />;
                })()}

                {/* Function Curve */}
                <path d={curvePath} fill="none" stroke="#38bdf8" strokeWidth="2.5" />

                {/* Tangent Line at xProbe */}
                {!calc.error && Number.isFinite(calc.fx) && Number.isFinite(calc.dfx) && (
                  <>
                    <line
                      x1={toSvgX(xProbe - 1.6)}
                      y1={toSvgY(calc.fx - calc.dfx * 1.6)}
                      x2={toSvgX(xProbe + 1.6)}
                      y2={toSvgY(calc.fx + calc.dfx * 1.6)}
                      stroke="#f59e0b"
                      strokeWidth="2"
                      strokeDasharray="5 3"
                    />
                    <circle cx={toSvgX(xProbe)} cy={toSvgY(calc.fx)} r="5" fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
                  </>
                )}
              </svg>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const MathsControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const angleDeg = Number(params.angleDeg ?? 137.0);
  const seedCount = Number(params.seedCount ?? 220);
  const expr = String(params.expression ?? 'sin(x) + 0.35 * x');
  const xProbe = Number(params.xProbe ?? 1.2);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="math-angle" className="font-medium">Divergence Angle</label>
          <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
            {angleDeg.toFixed(3)}°
          </span>
        </div>
        <input
          id="math-angle"
          type="range"
          min={136.5}
          max={138.5}
          step={0.005}
          value={angleDeg}
          onChange={(e) => onChangeParams({ mathsTab: 'phyllotaxis', angleDeg: Number(e.target.value) })}
          className="w-full"
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {[120, 137.0, Number(GOLDEN_ANGLE_DEG.toFixed(3)), 138.0].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeParams({ mathsTab: 'phyllotaxis', angleDeg: preset })}
              className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 font-mono text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
            >
              {preset === Number(GOLDEN_ANGLE_DEG.toFixed(3)) ? `φ (${preset}°)` : `${preset}°`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="math-seeds" className="font-medium">Seed Count</label>
          <span className="font-mono font-semibold">{seedCount}</span>
        </div>
        <input
          id="math-seeds"
          type="range"
          min={80}
          max={360}
          step={10}
          value={seedCount}
          onChange={(e) => onChangeParams({ seedCount: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-[#1c2436] space-y-2">
        <label htmlFor="math-expr" className="block text-xs font-medium">
          Safe Expression f(x)
        </label>
        <input
          id="math-expr"
          type="text"
          value={expr}
          onChange={(e) => onChangeParams({ mathsTab: 'grapher', expression: e.target.value })}
          className="w-full rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0d111a] px-2.5 py-1.5 font-mono text-xs"
        />
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <label htmlFor="math-xprobe" className="font-medium">Tangent Probe x₀</label>
            <span className="font-mono">{xProbe.toFixed(2)}</span>
          </div>
          <input
            id="math-xprobe"
            type="range"
            min={-4}
            max={4}
            step={0.1}
            value={xProbe}
            onChange={(e) => onChangeParams({ mathsTab: 'grapher', xProbe: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
};

export function evaluateMathsChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const angleDeg = Number(params.angleDeg ?? 137);
  const uniformity = Number(metrics.packingUniformityPct ?? 0);
  const delta = Math.abs(angleDeg - GOLDEN_ANGLE_DEG);
  const passed = delta <= 0.08 && uniformity >= 85;

  const misses: string[] = [];
  if (delta > 0.08) {
    misses.push(`Angle ${angleDeg.toFixed(3)}° is ${delta.toFixed(3)}° away from the Golden Angle (~137.508°).`);
  }
  if (uniformity < 85) {
    misses.push(`Packing uniformity is ${uniformity.toFixed(1)}% (target ≥ 85.0%).`);
  }

  return {
    passed,
    summary: passed
      ? `Optimal Golden Angle packing at ${angleDeg.toFixed(3)}° with ${uniformity.toFixed(1)}% spatial uniformity.`
      : 'Seeds still align into radial spokes and waste space between rays.',
    misses,
    reflectionPrompt:
      'Why does the Golden Ratio φ = (1+√5)/2 resist rational approximation better than any other irrational number?',
    expertReasoning:
      'Every continued fraction convergent of φ has only 1s in its tail ([1; 1, 1, 1, ...]), making 1 - 1/φ = [0; 2, 1, 1, 1, ...] the slowest-converging irrational number in mathematics. As a result, new seeds never line up behind earlier ones into radial spokes.',
  };
}

export const mathsGoldenPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'maths-golden-grapher',
  subject: 'maths',
  name: 'Golden Angle Phyllotaxis & Safe Calculus Grapher',
  defaultParams: {
    mathsTab: 'phyllotaxis',
    angleDeg: 137.0,
    seedCount: 220,
    expression: 'sin(x) + 0.35 * x',
    xProbe: 1.2,
    intA: 0,
    intB: 2.5,
  },
  computeMetrics: (params) => {
    const angleDeg = Number(params.angleDeg ?? 137.0);
    const uniformity = computePackingUniformityPct(angleDeg, 160);
    const calc = computeCalculusAtPoint(
      String(params.expression ?? 'sin(x) + 0.35 * x'),
      Number(params.xProbe ?? 1.2),
      Number(params.intA ?? 0),
      Number(params.intB ?? 2.5)
    );
    return {
      packingUniformityPct: uniformity,
      goldenDeltaDeg: Math.abs(angleDeg - GOLDEN_ANGLE_DEG),
      fx: calc.fx,
      dfx: calc.dfx,
      integral: calc.integral,
    };
  },
  formatTelemetry: (params, metrics): TelemetryMetric[] => {
    const angle = Number(params.angleDeg ?? 137);
    const uniform = Number(metrics.packingUniformityPct ?? 0);
    const dfx = Number(metrics.dfx ?? 0);
    const integral = Number(metrics.integral ?? 0);

    return [
      {
        id: 'div-angle',
        label: 'Divergence Angle',
        value: `${angle.toFixed(3)}°`,
        status: Math.abs(angle - GOLDEN_ANGLE_DEG) <= 0.08 ? 'nominal' : 'warning',
        statusLabel: Math.abs(angle - GOLDEN_ANGLE_DEG) <= 0.08 ? 'Golden φ' : 'Spoked',
      },
      {
        id: 'uniformity',
        label: 'Packing Uniformity',
        value: uniform.toFixed(1),
        unit: '%',
        status: uniform >= 85 ? 'nominal' : uniform >= 70 ? 'warning' : 'critical',
        statusLabel: uniform >= 85 ? 'Optimal' : 'Wasted Space',
      },
      {
        id: 'deriv',
        label: "Slope f'(x₀)",
        value: dfx.toFixed(3),
        status: 'neutral',
      },
      {
        id: 'integral',
        label: 'Riemann ∫ f(x)dx',
        value: integral.toFixed(3),
        status: 'neutral',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateMathsChallenge(params, metrics),
  Component: MathsInstrumentView,
  ControlsComponent: MathsControls,
};
