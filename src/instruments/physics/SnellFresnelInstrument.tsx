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
import { computeFresnelOptics, type OpticsParams } from './opticsMath';

function toOpticsParams(p: ParamMap): OpticsParams {
  return {
    n1: Number(p.n1 ?? 1.5),
    n2: Number(p.n2 ?? 1.0),
    incidentDeg: Number(p.incidentDeg ?? 30),
  };
}

export const SnellFresnelView: React.FC<InstrumentViewProps> = ({ params }) => {
  const op = toOpticsParams(params);
  const m = useMemo(() => computeFresnelOptics(op), [op]);

  const cx = 260;
  const cy = 155;
  const rayLen = 135;

  const radI = (op.incidentDeg * Math.PI) / 180;
  const inX = cx - rayLen * Math.sin(radI);
  const inY = cy - rayLen * Math.cos(radI);

  const refX = cx + rayLen * Math.sin(radI);
  const refY = cy - rayLen * Math.cos(radI);

  const radT = m.refractedDeg !== null ? (m.refractedDeg * Math.PI) / 180 : null;
  const trX = radT !== null ? cx + rayLen * Math.sin(radT) : cx;
  const trY = radT !== null ? cy + rayLen * Math.cos(radT) : cy;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-3">
        <svg
          viewBox="0 0 520 310"
          className="w-full h-auto select-none"
          role="img"
          aria-label="Snell law and Fresnel reflection optical interface"
        >
          {/* Medium 1 (Top) */}
          <rect
            x="0"
            y="0"
            width="520"
            height={cy}
            fill={`rgba(56, 189, 248, ${0.04 + (op.n1 - 1) * 0.14})`}
          />
          {/* Medium 2 (Bottom) */}
          <rect
            x="0"
            y={cy}
            width="520"
            height={310 - cy}
            fill={`rgba(16, 185, 129, ${0.04 + (op.n2 - 1) * 0.14})`}
          />

          {/* Interface & Normal */}
          <line x1="0" y1={cy} x2="520" y2={cy} stroke="#94a3b8" strokeWidth="1.5" />
          <line x1={cx} y1="14" x2={cx} y2="296" stroke="#64748b" strokeDasharray="4 4" strokeWidth="1.2" />

          {/* Brewster marker */}
          {(() => {
            const bRad = (m.brewsterDeg * Math.PI) / 180;
            const bx = cx - 95 * Math.sin(bRad);
            const by = cy - 95 * Math.cos(bRad);
            return (
              <g opacity="0.65">
                <line x1={cx} y1={cy} x2={bx} y2={by} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1.2" />
                <text x={bx - 8} y={by - 4} textAnchor="end" className="fill-amber-400 font-mono text-[9px]">
                  θB {m.brewsterDeg.toFixed(1)}°
                </text>
              </g>
            );
          })()}

          {/* Incident Ray */}
          <line x1={inX} y1={inY} x2={cx} y2={cy} stroke="#38bdf8" strokeWidth="3.5" />

          {/* Reflected Ray (opacity scales with R_avg) */}
          <line
            x1={cx}
            y1={cy}
            x2={refX}
            y2={refY}
            stroke={m.isTir ? '#f43f5e' : '#f59e0b'}
            strokeWidth={1.5 + (m.rAvgPct / 100) * 3}
            opacity={Math.max(0.18, m.rAvgPct / 100)}
          />

          {/* Refracted / Transmitted Ray */}
          {!m.isTir && m.refractedDeg !== null && (
            <line
              x1={cx}
              y1={cy}
              x2={trX}
              y2={trY}
              stroke="#10b981"
              strokeWidth={1.5 + (m.transmittedPct / 100) * 2.5}
              opacity={Math.max(0.2, m.transmittedPct / 100)}
            />
          )}

          {/* Labels */}
          <text x="16" y="24" className="fill-sky-300 font-mono text-xs">
            Medium 1: n₁ = {op.n1.toFixed(2)}
          </text>
          <text x="16" y="294" className="fill-emerald-300 font-mono text-xs">
            Medium 2: n₂ = {op.n2.toFixed(2)}
          </text>
          <text x="504" y="24" textAnchor="end" className="fill-slate-300 font-mono text-xs">
            θᵢ = {op.incidentDeg.toFixed(1)}°
          </text>
          <text x="504" y="294" textAnchor="end" className="fill-slate-300 font-mono text-xs">
            {m.isTir ? 'TOTAL INTERNAL REFLECTION' : `θₜ = ${m.refractedDeg?.toFixed(1)}°`}
          </text>
        </svg>
      </div>

      {/* Fresnel Rs & Rp Reflectance Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-50 dark:bg-[#0d111a] p-3.5">
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-mono">
            <span>s-polarized Reflectance (Rs)</span>
            <span className="font-semibold text-sky-600 dark:text-sky-400">{m.rsPct.toFixed(2)}%</span>
          </div>
          <div className="h-2.5 rounded bg-slate-200 dark:bg-[#1a2234] overflow-hidden">
            <div className="h-full bg-sky-500 transition-all" style={{ width: `${m.rsPct}%` }} />
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-mono">
            <span>p-polarized Reflectance (Rp)</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">{m.rpPct.toFixed(2)}%</span>
          </div>
          <div className="h-2.5 rounded bg-slate-200 dark:bg-[#1a2234] overflow-hidden">
            <div className="h-full bg-amber-500 transition-all" style={{ width: `${m.rpPct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const SnellFresnelControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const op = toOpticsParams(params);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="opt-angle" className="font-medium">Incident Angle (θᵢ)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {op.incidentDeg.toFixed(1)}°
          </span>
        </div>
        <input
          id="opt-angle"
          type="range"
          min={0}
          max={88}
          step={0.1}
          value={op.incidentDeg}
          onChange={(e) => onChangeParams({ incidentDeg: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="opt-n1" className="font-medium">Medium 1 Index (n₁)</label>
          <span className="font-mono font-semibold">{op.n1.toFixed(2)}</span>
        </div>
        <input
          id="opt-n1"
          type="range"
          min={1.0}
          max={2.42}
          step={0.01}
          value={op.n1}
          onChange={(e) => onChangeParams({ n1: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="opt-n2" className="font-medium">Medium 2 Index (n₂)</label>
          <span className="font-mono font-semibold">{op.n2.toFixed(2)}</span>
        </div>
        <input
          id="opt-n2"
          type="range"
          min={1.0}
          max={2.42}
          step={0.01}
          value={op.n2}
          onChange={(e) => onChangeParams({ n2: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button
          type="button"
          onClick={() => onChangeParams({ n1: 1.0, n2: 1.5, incidentDeg: 56.3 })}
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Air → Glass (56.3° Brewster)
        </button>
        <button
          type="button"
          onClick={() => onChangeParams({ n1: 1.5, n2: 1.0, incidentDeg: 45 })}
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Glass → Air (45° TIR)
        </button>
      </div>
    </div>
  );
};

export function evaluateOpticsChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const op = toOpticsParams(params);
  const rp = Number(metrics.rpPct ?? 100);
  const isTir = Boolean(metrics.isTir ?? false);
  const refracted = metrics.refractedDeg !== null ? Number(metrics.refractedDeg) : null;

  const indexOk = Math.abs(op.n1 - 1.0) <= 0.05 && Math.abs(op.n2 - 1.5) <= 0.05;
  const rpOk = !isTir && rp <= 0.25;
  const angleOk = refracted !== null && refracted >= 32 && refracted <= 35;
  const passed = indexOk && rpOk && angleOk;

  const misses: string[] = [];
  if (!indexOk) misses.push('Keep Air (n₁ ≈ 1.00) into Crown Glass (n₂ ≈ 1.50).');
  if (!rpOk) misses.push(`p-polarized reflection Rp is ${rp.toFixed(2)}% (must be ≤ 0.25% near Brewster's angle).`);
  if (!angleOk) misses.push(`Refracted angle θₜ is ${refracted?.toFixed(1) ?? 'TIR'}° (detector sits at 32°–35°).`);

  return {
    passed,
    summary: passed
      ? `Zero-glare Brewster window achieved! At θᵢ = ${op.incidentDeg.toFixed(1)}°, Rp = ${rp.toFixed(3)}% and beam hits detector at θₜ = ${refracted?.toFixed(1)}°.`
      : 'Beam either loses too much p-polarized light to surface reflection or misses the 32°–35° detector.',
    misses,
    reflectionPrompt:
      'Why does p-polarized reflection drop to exactly zero when reflected and refracted rays meet at 90° (Brewster’s angle)?',
    expertReasoning:
      'At θB = arctan(n₂/n₁) = arctan(1.5) = 56.31°, oscillating dipoles in the glass align parallel to the reflected ray direction. Because transverse electromagnetic dipoles cannot radiate along their own oscillation axis, p-polarized reflection vanishes completely.',
  };
}

export const snellOpticsPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'physics-snell-fresnel',
  subject: 'physics',
  name: 'Snell Law, TIR & Fresnel Optics Bench',
  defaultParams: {
    n1: 1.5,
    n2: 1.0,
    incidentDeg: 30,
  },
  computeMetrics: (params) => {
    const m = computeFresnelOptics(toOpticsParams(params));
    return {
      incidentDeg: m.incidentDeg,
      refractedDeg: m.refractedDeg ?? -1,
      criticalAngleDeg: m.criticalAngleDeg ?? -1,
      brewsterDeg: m.brewsterDeg,
      isTir: m.isTir,
      rsPct: m.rsPct,
      rpPct: m.rpPct,
      rAvgPct: m.rAvgPct,
      transmittedPct: m.transmittedPct,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const isTir = Boolean(metrics.isTir ?? false);
    const refDeg = Number(metrics.refractedDeg ?? -1);
    const crit = Number(metrics.criticalAngleDeg ?? -1);
    const brew = Number(metrics.brewsterDeg ?? 0);
    const rp = Number(metrics.rpPct ?? 0);

    return [
      {
        id: 'refracted',
        label: 'Refracted Angle (θₜ)',
        value: isTir ? 'TIR' : `${refDeg.toFixed(1)}°`,
        status: isTir ? 'warning' : 'nominal',
        statusLabel: isTir ? '100% Reflected' : 'Transmitted',
      },
      {
        id: 'critical',
        label: 'Critical Angle (θc)',
        value: crit > 0 ? `${crit.toFixed(1)}°` : 'None',
        status: 'neutral',
      },
      {
        id: 'brewster',
        label: 'Brewster Angle (θB)',
        value: `${brew.toFixed(1)}°`,
        status: 'neutral',
      },
      {
        id: 'rp-loss',
        label: 'p-Pol Reflection (Rp)',
        value: rp.toFixed(2),
        unit: '%',
        status: rp <= 0.25 ? 'nominal' : rp <= 15 ? 'neutral' : 'warning',
        statusLabel: rp <= 0.25 ? 'Brewster Null' : undefined,
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateOpticsChallenge(params, metrics),
  Component: SnellFresnelView,
  ControlsComponent: SnellFresnelControls,
};
