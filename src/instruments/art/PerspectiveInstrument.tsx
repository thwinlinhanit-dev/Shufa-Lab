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
import { computePerspectiveScene, type PerspectiveParams } from './perspectiveMath';

function toPerspParams(p: ParamMap): PerspectiveParams {
  return {
    fovDeg: Number(p.fovDeg ?? 52),
    yawDeg: Number(p.yawDeg ?? 32),
    eyeHeightM: Number(p.eyeHeightM ?? 1.7),
  };
}

const EDGES: Array<[number, number, 'x' | 'z' | 'v']> = [
  // Bottom
  [0, 1, 'x'], [3, 2, 'x'], [0, 3, 'z'], [1, 2, 'z'],
  // Top
  [4, 5, 'x'], [7, 6, 'x'], [4, 7, 'z'], [5, 6, 'z'],
  // Verticals
  [0, 4, 'v'], [1, 5, 'v'], [2, 6, 'v'], [3, 7, 'v'],
];

export const PerspectiveView: React.FC<InstrumentViewProps> = ({ params }) => {
  const pp = toPerspParams(params);
  const m = useMemo(() => computePerspectiveScene(pp), [pp]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg
          viewBox="0 0 520 260"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Linear perspective architectural cube with horizon line and vanishing points"
        >
          {/* Sky/ground subtle separation */}
          <rect x="0" y="0" width="520" height={m.horizonY} fill="rgba(56,189,248,0.04)" />
          <rect x="0" y={m.horizonY} width="520" height={260 - m.horizonY} fill="rgba(16,185,129,0.04)" />

          {/* Horizon line (eye level) */}
          <line x1="0" y1={m.horizonY} x2="520" y2={m.horizonY} stroke="#64748b" strokeDasharray="5 4" strokeWidth="1" />
          <text x="10" y={m.horizonY - 5} className="fill-slate-400 font-mono text-[8.5px]">
            Horizon / Eye Level ({pp.eyeHeightM.toFixed(1)} m)
          </text>

          {/* Converging orthogonal construction lines to vanishing points */}
          {m.vpLeft && m.vpLeft.x > -400 && m.vpLeft.x < 920 &&
            [0, 1, 4, 5].map((idx) => (
              <line
                key={`vl-${idx}`}
                x1={m.corners2D[idx].x}
                y1={m.corners2D[idx].y}
                x2={m.vpLeft!.x}
                y2={m.vpLeft!.y}
                stroke="#38bdf8"
                strokeWidth="0.8"
                opacity="0.3"
              />
            ))}

          {m.vpRight && m.vpRight.x > -400 && m.vpRight.x < 920 &&
            [0, 3, 4, 7].map((idx) => (
              <line
                key={`vr-${idx}`}
                x1={m.corners2D[idx].x}
                y1={m.corners2D[idx].y}
                x2={m.vpRight!.x}
                y2={m.vpRight!.y}
                stroke="#f59e0b"
                strokeWidth="0.8"
                opacity="0.3"
              />
            ))}

          {/* Shaded top roof face */}
          <polygon
            points={[4, 5, 6, 7].map((i) => `${m.corners2D[i].x.toFixed(1)},${m.corners2D[i].y.toFixed(1)}`).join(' ')}
            fill="rgba(56,189,248,0.14)"
          />

          {/* Shaded front-left wall */}
          <polygon
            points={[0, 3, 7, 4].map((i) => `${m.corners2D[i].x.toFixed(1)},${m.corners2D[i].y.toFixed(1)}`).join(' ')}
            fill="rgba(16,185,129,0.12)"
          />

          {/* Cube wireframe edges color-coded by parallel world axis */}
          {EDGES.map(([a, b, axis], i) => (
            <line
              key={i}
              x1={m.corners2D[a].x}
              y1={m.corners2D[a].y}
              x2={m.corners2D[b].x}
              y2={m.corners2D[b].y}
              stroke={axis === 'v' ? '#e2e8f0' : axis === 'z' ? '#38bdf8' : '#f59e0b'}
              strokeWidth={axis === 'v' ? '2.1' : '1.9'}
            />
          ))}

          {/* Visible vanishing points */}
          {m.vpLeft && m.vpLeft.x >= 8 && m.vpLeft.x <= 512 && (
            <g>
              <circle cx={m.vpLeft.x} cy={m.vpLeft.y} r="4.5" fill="#38bdf8" stroke="#020617" strokeWidth="1.5" />
              <text x={m.vpLeft.x} y={m.vpLeft.y + 14} textAnchor="middle" className="fill-sky-300 font-mono text-[8.5px]">VP1</text>
            </g>
          )}
          {m.vpRight && m.vpRight.x >= 8 && m.vpRight.x <= 512 && (
            <g>
              <circle cx={m.vpRight.x} cy={m.vpRight.y} r="4.5" fill="#f59e0b" stroke="#020617" strokeWidth="1.5" />
              <text x={m.vpRight.x} y={m.vpRight.y + 14} textAnchor="middle" className="fill-amber-300 font-mono text-[8.5px]">VP2</text>
            </g>
          )}

          <text x="510" y="18" textAnchor="end" className={m.isDistorted ? 'fill-rose-400 font-mono text-[9.5px] font-semibold' : 'fill-emerald-300 font-mono text-[9.5px]'}>
            {m.focalLengthMm.toFixed(0)}mm lens · FOV {pp.fovDeg.toFixed(0)}°
          </text>
        </svg>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs font-mono flex flex-wrap justify-between gap-2">
        <span className="text-slate-600 dark:text-slate-400">
          All blue edges converge to VP1 · All amber edges converge to VP2
        </span>
        <span className={m.isDistorted ? 'text-rose-600 dark:text-rose-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
          {m.isDistorted ? 'Wide-angle edge stretch!' : 'Natural architectural framing'}
        </span>
      </div>
    </div>
  );
};

export const PerspectiveControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const pp = toPerspParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="pv-fov" className="font-medium">Field of View (Dolly-Zoom)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{pp.fovDeg.toFixed(0)}°</span>
        </div>
        <input id="pv-fov" type="range" min={28} max={112} step={1} value={pp.fovDeg} onChange={(e) => onChangeParams({ fovDeg: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="pv-yaw" className="font-medium">Camera Yaw (1-Pt ↔ 2-Pt)</label>
          <span className="font-mono font-semibold">{pp.yawDeg.toFixed(0)}°</span>
        </div>
        <input id="pv-yaw" type="range" min={0} max={45} step={1} value={pp.yawDeg} onChange={(e) => onChangeParams({ yawDeg: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="pv-eye" className="font-medium">Eye Height (Horizon)</label>
          <span className="font-mono font-semibold">{pp.eyeHeightM.toFixed(1)} m</span>
        </div>
        <input id="pv-eye" type="range" min={0.6} max={4.2} step={0.1} value={pp.eyeHeightM} onChange={(e) => onChangeParams({ eyeHeightM: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ fovDeg: 52, yawDeg: 0, eyeHeightM: 1.7 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">1-Point</button>
        <button type="button" onClick={() => onChangeParams({ fovDeg: 50, yawDeg: 32, eyeHeightM: 1.7 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">50mm 2-Pt</button>
        <button type="button" onClick={() => onChangeParams({ fovDeg: 102, yawDeg: 32, eyeHeightM: 1.2 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">16mm Ultra-Wide</button>
      </div>
    </div>
  );
};

export function evaluatePerspectiveChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const pp = toPerspParams(params);
  const focal = Number(metrics.focalLengthMm ?? 0);
  const distorted = Boolean(metrics.isDistorted ?? false);

  const yawOk = pp.yawDeg >= 24 && pp.yawDeg <= 42;
  const fovOk = pp.fovDeg >= 40 && pp.fovDeg <= 62 && !distorted;
  const eyeOk = pp.eyeHeightM >= 1.4 && pp.eyeHeightM <= 2.1;
  const passed = yawOk && fovOk && eyeOk;

  const misses: string[] = [];
  if (!yawOk) misses.push(`Rotate yaw to 24°–42° for balanced 2-point depth (currently ${pp.yawDeg.toFixed(0)}°).`);
  if (!fovOk) misses.push(`Use a natural lens FOV of 40°–62° (currently ${pp.fovDeg.toFixed(0)}° / ${focal.toFixed(0)} mm).`);
  if (!eyeOk) misses.push(`Set human eye height between 1.4–2.1 m (currently ${pp.eyeHeightM.toFixed(1)} m).`);

  return {
    passed,
    summary: passed
      ? `Editorial architectural frame! At ${focal.toFixed(0)} mm (${pp.fovDeg.toFixed(0)}° FOV), ${pp.yawDeg.toFixed(0)}° yaw, and ${pp.eyeHeightM.toFixed(1)} m eye level, both walls read naturally without wide-angle stretch.`
      : 'Frame still feels overly flat (1-point), distorted by ultra-wide FOV, or shot from an unnatural eye height.',
    misses,
    reflectionPrompt: 'Why do portrait and architectural photographers prefer standing back with a 50 mm lens instead of shooting close with a 16 mm lens?',
    expertReasoning:
      'Perspective distortion depends solely on camera distance, not lens glass. Shooting close with a wide FOV pulls both vanishing points inside the frame and stretches front edges dramatically relative to back edges.',
  };
}

export const perspectivePlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'art-perspective-vp',
  subject: 'art',
  name: 'Linear Perspective & Lens FOV Studio',
  defaultParams: { fovDeg: 52, yawDeg: 32, eyeHeightM: 1.7 },
  computeMetrics: (params) => {
    const m = computePerspectiveScene(toPerspParams(params));
    return {
      focalLengthMm: m.focalLengthMm,
      edgeStretchRatio: m.edgeStretchRatio,
      perspectiveMode: m.perspectiveMode,
      isDistorted: m.isDistorted,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'mode', label: 'Perspective Mode', value: String(metrics.perspectiveMode ?? '—'), status: Boolean(metrics.isDistorted) ? 'warning' : 'nominal' },
    { id: 'focal', label: '35mm Equivalent', value: `${Math.round(Number(metrics.focalLengthMm ?? 50))}`, unit: 'mm', status: 'neutral' },
    { id: 'stretch', label: 'Edge Stretch', value: Number(metrics.edgeStretchRatio ?? 1).toFixed(2), unit: '×', status: Boolean(metrics.isDistorted) ? 'critical' : 'nominal' },
    { id: 'horizon', label: 'Eye Level', value: 'Horizon', status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluatePerspectiveChallenge(params, metrics),
  Component: PerspectiveView,
  ControlsComponent: PerspectiveControls,
};
