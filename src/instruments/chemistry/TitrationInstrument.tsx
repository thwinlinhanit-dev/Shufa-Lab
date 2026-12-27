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
  ACID_SPECS,
  INDICATORS,
  computeTitrationMetrics,
  type AcidType,
  type IndicatorId,
  type TitrationParams,
} from './titrationMath';

function toTitrationParams(p: ParamMap): TitrationParams {
  const acidRaw = String(p.acidType ?? 'weak');
  const acidType: AcidType =
    acidRaw === 'strong' || acidRaw === 'very-weak' ? acidRaw : 'weak';
  const indRaw = String(p.indicator ?? 'bromothymol-blue');
  const indicator: IndicatorId =
    indRaw in INDICATORS ? (indRaw as IndicatorId) : 'bromothymol-blue';
  return {
    acidType,
    baseVolumeMl: Number(p.baseVolumeMl ?? 12.5),
    indicator,
  };
}

export const TitrationView: React.FC<InstrumentViewProps> = ({ params }) => {
  const tp = toTitrationParams(params);
  const m = useMemo(() => computeTitrationMetrics(tp), [tp]);
  const ind = INDICATORS[tp.indicator];
  const acid = ACID_SPECS[tp.acidType];

  const w = 520;
  const h = 270;
  const padL = 44;
  const padR = 18;
  const padT = 16;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vx = (v: number) => padL + (v / 50) * plotW;
  const py = (ph: number) => padT + plotH - (ph / 14) * plotH;

  const pathD = m.curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${vx(pt.volumeMl).toFixed(1)} ${py(pt.ph).toFixed(1)}`)
    .join(' ');

  // Flask color interpolates across indicator transition window
  const frac = Math.max(0, Math.min(1, (m.currentPh - ind.lowPh) / (ind.highPh - ind.lowPh)));

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Acid-base titration pH curve with indicator transition band"
        >
          {/* Buffer region shading (for weak acids) */}
          {acid.pKa !== null && (
            <g>
              <rect
                x={vx(m.bufferLowMl)}
                y={padT}
                width={vx(m.bufferHighMl) - vx(m.bufferLowMl)}
                height={plotH}
                fill="rgba(56,189,248,0.06)"
              />
              <text
                x={vx(12.5)}
                y={padT + 13}
                textAnchor="middle"
                className="fill-sky-300/70 font-mono text-[8.5px]"
              >
                Buffer zone (pKa ± 1)
              </text>
            </g>
          )}

          {/* Selected Indicator transition band */}
          <rect
            x={padL}
            y={py(ind.highPh)}
            width={plotW}
            height={Math.max(2, py(ind.lowPh) - py(ind.highPh))}
            fill={ind.highColor}
            opacity="0.2"
          />
          <line
            x1={padL}
            y1={py(ind.lowPh)}
            x2={w - padR}
            y2={py(ind.lowPh)}
            stroke={ind.highColor}
            strokeDasharray="3 3"
            strokeWidth="0.9"
            opacity="0.55"
          />
          <line
            x1={padL}
            y1={py(ind.highPh)}
            x2={w - padR}
            y2={py(ind.highPh)}
            stroke={ind.highColor}
            strokeDasharray="3 3"
            strokeWidth="0.9"
            opacity="0.55"
          />
          <text
            x={w - padR - 4}
            y={py(ind.highPh) - 3}
            textAnchor="end"
            className="font-mono text-[8.5px]"
            fill={ind.highColor}
          >
            {ind.name} ({ind.lowPh.toFixed(1)}–{ind.highPh.toFixed(1)})
          </text>

          {/* Horizontal pH grid */}
          {[0, 2, 4, 7, 10, 12, 14].map((phVal) => (
            <g key={phVal}>
              <line
                x1={padL}
                y1={py(phVal)}
                x2={w - padR}
                y2={py(phVal)}
                stroke={phVal === 7 ? '#475569' : '#1e293b'}
                strokeWidth={phVal === 7 ? '1.1' : '0.8'}
                strokeDasharray={phVal === 7 ? '4 4' : undefined}
              />
              <text x={padL - 7} y={py(phVal) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[9px]">
                {phVal}
              </text>
            </g>
          ))}

          {/* Volume ticks */}
          {[0, 12.5, 25, 37.5, 50].map((v) => (
            <g key={v}>
              <line
                x1={vx(v)}
                y1={padT + plotH}
                x2={vx(v)}
                y2={padT + plotH + 4}
                stroke="#475569"
              />
              <text x={vx(v)} y={h - 14} textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
                {v} mL
              </text>
            </g>
          ))}

          {/* Equivalence vertical line */}
          <line
            x1={vx(m.equivalenceVolumeMl)}
            y1={padT}
            x2={vx(m.equivalenceVolumeMl)}
            y2={padT + plotH}
            stroke="#10b981"
            strokeDasharray="4 4"
            strokeWidth="1.2"
            opacity="0.7"
          />

          {/* Main titration curve */}
          <path d={pathD} fill="none" stroke="#e2e8f0" strokeWidth="2.4" />

          {/* Half-equivalence point marker */}
          {acid.pKa !== null && (
            <g>
              <circle cx={vx(12.5)} cy={py(m.halfEqPh)} r="4" fill="#38bdf8" stroke="#020617" strokeWidth="1.4" />
              <text x={vx(12.5)} y={py(m.halfEqPh) - 8} textAnchor="middle" className="fill-sky-300 font-mono text-[8.5px]">
                pKa {acid.pKa.toFixed(2)}
              </text>
            </g>
          )}

          {/* True equivalence point marker */}
          <g>
            <circle
              cx={vx(m.equivalenceVolumeMl)}
              cy={py(m.equivalencePh)}
              r="5"
              fill="#10b981"
              stroke="#020617"
              strokeWidth="1.5"
            />
            <text
              x={vx(m.equivalenceVolumeMl) - 8}
              y={py(m.equivalencePh) - 7}
              textAnchor="end"
              className="fill-emerald-300 font-mono text-[8.5px]"
            >
              Eq pH {m.equivalencePh.toFixed(2)}
            </text>
          </g>

          {/* Current buret reading cursor */}
          <g>
            <line
              x1={vx(tp.baseVolumeMl)}
              y1={py(m.currentPh)}
              x2={vx(tp.baseVolumeMl)}
              y2={padT + plotH}
              stroke="#f59e0b"
              strokeWidth="1.2"
              opacity="0.6"
            />
            <circle
              cx={vx(tp.baseVolumeMl)}
              cy={py(m.currentPh)}
              r="5.5"
              fill="#f59e0b"
              stroke="#020617"
              strokeWidth="1.5"
            />
          </g>

          <text x={14} y={padT + plotH / 2} transform={`rotate(-90 14 ${padT + plotH / 2})`} textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">
            Solution pH
          </text>
        </svg>
      </div>

      {/* Live Flask Color Swatch & Indicator Endpoint Error */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3.5 items-center text-xs">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 shrink-0"
            style={{
              background: `linear-gradient(135deg, ${ind.lowColor} ${Math.round((1 - frac) * 100)}%, ${ind.highColor} ${Math.round(frac * 100)}%)`,
            }}
            aria-label={`Indicator flask color at pH ${m.currentPh.toFixed(2)}`}
          />
          <div>
            <div className="font-medium text-slate-900 dark:text-slate-100">
              {ind.name} in {acid.formula}
            </div>
            <div className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
              {frac <= 0.05
                ? 'Acid color (pre-endpoint)'
                : frac >= 0.95
                ? 'Base color (past transition)'
                : `Transitioning (${Math.round(frac * 100)}% basic form)`}
            </div>
          </div>
        </div>
        <div className="text-right font-mono space-y-0.5">
          <div className="text-slate-500 dark:text-slate-400">Indicator vs Equivalence Error</div>
          <div className={m.indicatorAccurate ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
            {m.volumeErrorMl >= 0 ? '+' : ''}
            {m.volumeErrorMl.toFixed(2)} mL ({m.indicatorAccurate ? 'Accurate match' : 'Endpoint error'})
          </div>
        </div>
      </div>
    </div>
  );
};

export const TitrationControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const tp = toTitrationParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-xs font-medium">Analyte Acid (25 mL, 0.10 M)</div>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(ACID_SPECS) as AcidType[]).map((key) => {
            const spec = ACID_SPECS[key];
            const active = tp.acidType === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeParams({ acidType: key })}
                className={`text-left px-3 py-1.5 rounded-md border text-xs transition-colors flex justify-between items-center ${
                  active
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-medium'
                    : 'border-slate-200 dark:border-[#232c40] hover:bg-slate-50 dark:hover:bg-[#1a2234]'
                }`}
              >
                <span>{spec.label}</span>
                <span className="font-mono text-[10px] opacity-75">
                  {spec.pKa !== null ? `pKa ${spec.pKa}` : 'Strong'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="tit-vol" className="font-medium">0.10 M NaOH Added</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {tp.baseVolumeMl.toFixed(1)} mL
          </span>
        </div>
        <input
          id="tit-vol"
          type="range"
          min={0}
          max={50}
          step={0.5}
          value={tp.baseVolumeMl}
          onChange={(e) => onChangeParams({ baseVolumeMl: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-medium">Colorimetric Indicator</div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(INDICATORS) as IndicatorId[]).map((key) => {
            const info = INDICATORS[key];
            const active = tp.indicator === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChangeParams({ indicator: key })}
                className={`text-left px-2.5 py-1.5 rounded-md border text-[11px] transition-colors ${
                  active
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-medium'
                    : 'border-slate-200 dark:border-[#232c40] hover:bg-slate-50 dark:hover:bg-[#1a2234]'
                }`}
              >
                <div className="truncate">{info.name}</div>
                <div className="font-mono text-[9.5px] opacity-70">
                  pH {info.lowPh}–{info.highPh}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export function evaluateTitrationChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const tp = toTitrationParams(params);
  const indAccurate = Boolean(metrics.indicatorAccurate ?? false);
  const eqPh = Number(metrics.equivalencePh ?? 7);
  const volErr = Number(metrics.volumeErrorMl ?? 99);

  const acidOk = tp.acidType === 'weak';
  const volOk = Math.abs(tp.baseVolumeMl - 25.0) <= 0.5;
  const indOk = indAccurate;
  const passed = acidOk && volOk && indOk;

  const misses: string[] = [];
  if (!acidOk) misses.push('Keep the analyte set to Weak Acid (Acetic Acid, CH₃COOH).');
  if (!volOk) misses.push(`Current buret volume is ${tp.baseVolumeMl.toFixed(1)} mL (equivalence occurs at 25.0 mL).`);
  if (!indOk) {
    misses.push(
      `${INDICATORS[tp.indicator].name} turns too early/late (${volErr >= 0 ? '+' : ''}${volErr.toFixed(2)} mL error vs eq pH ${eqPh.toFixed(2)}).`
    );
  }

  return {
    passed,
    summary: passed
      ? `Spot-on endpoint! Phenolphthalein (8.2–10.0) overlaps the weak acid's alkaline equivalence point (pH ${eqPh.toFixed(2)}) at 25.0 mL with negligible error.`
      : 'Either the indicator misses the weak acid equivalence jump or the buret is not parked at 25.0 mL.',
    misses,
    reflectionPrompt:
      'Why is the equivalence point of acetic acid titrated with NaOH around pH 8.72 instead of neutral pH 7.00?',
    expertReasoning:
      'At stoichiometric equivalence, all CH₃COOH has been converted into its conjugate base acetate (CH₃COO⁻). Acetate partially hydrolyzes water to form OH⁻ ions (Kb = Kw/Ka ≈ 5.75×10⁻¹⁰), leaving the solution distinctly basic at pH 8.72—requiring Phenolphthalein rather than Bromothymol Blue.',
  };
}

export const titrationPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'chemistry-acid-base-titration',
  subject: 'chemistry',
  name: 'Acid-Base Titration & Buffer Bench',
  defaultParams: {
    acidType: 'weak',
    baseVolumeMl: 12.5,
    indicator: 'bromothymol-blue',
  },
  computeMetrics: (params) => {
    const m = computeTitrationMetrics(toTitrationParams(params));
    return {
      currentPh: m.currentPh,
      equivalenceVolumeMl: m.equivalenceVolumeMl,
      equivalencePh: m.equivalencePh,
      halfEqPh: m.halfEqPh,
      volumeErrorMl: m.volumeErrorMl,
      indicatorAccurate: m.indicatorAccurate,
      isAtEquivalence: m.isAtEquivalence,
    };
  },
  formatTelemetry: (params, metrics): TelemetryMetric[] => {
    const tp = toTitrationParams(params);
    const ph = Number(metrics.currentPh ?? 7);
    const eqPh = Number(metrics.equivalencePh ?? 7);
    const volErr = Number(metrics.volumeErrorMl ?? 0);
    const ok = Boolean(metrics.indicatorAccurate ?? false);

    return [
      {
        id: 'ph',
        label: 'Live pH',
        value: ph.toFixed(2),
        status: Math.abs(tp.baseVolumeMl - 25) <= 0.5 ? 'nominal' : 'neutral',
      },
      {
        id: 'eq-ph',
        label: 'Equivalence pH',
        value: eqPh.toFixed(2),
        status: eqPh > 7.5 ? 'warning' : 'neutral',
        statusLabel: eqPh > 7.5 ? 'Basic salt' : 'Neutral',
      },
      {
        id: 'vol',
        label: 'NaOH Added',
        value: tp.baseVolumeMl.toFixed(1),
        unit: 'mL',
        status: 'neutral',
      },
      {
        id: 'ind-err',
        label: 'Indicator Error',
        value: `${volErr >= 0 ? '+' : ''}${volErr.toFixed(2)}`,
        unit: 'mL',
        status: ok ? 'nominal' : 'critical',
        statusLabel: ok ? 'Matched' : 'Mismatch',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateTitrationChallenge(params, metrics),
  Component: TitrationView,
  ControlsComponent: TitrationControls,
};
