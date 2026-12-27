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
import { computeContrastAudit, type ContrastParams } from './contrastMath';

function toConParams(p: ParamMap): ContrastParams {
  return {
    bgLightnessPct: Number(p.bgLightnessPct ?? 86),
    fgLightnessPct: Number(p.fgLightnessPct ?? 55),
    fgSaturationPct: Number(p.fgSaturationPct ?? 85),
    fgHueDeg: Number(p.fgHueDeg ?? 48),
    fontSizePx: Number(p.fontSizePx ?? 15),
  };
}

export const ContrastAuditView: React.FC<InstrumentViewProps> = ({ params }) => {
  const cp = toConParams(params);
  const m = useMemo(() => computeContrastAudit(cp), [cp]);

  // Spectral channel sensitivity weights: 0.2126 R, 0.7152 G, 0.0722 B
  return (
    <div className="space-y-4">
      {/* Live Specimen Typography Card */}
      <div
        className="rounded-lg border border-slate-200 dark:border-[#1e2635] p-6 transition-colors"
        style={{ backgroundColor: m.bgHex, color: m.fgHex }}
      >
        <div className="text-xs font-mono opacity-85 mb-2">
          Specimen Preview · {cp.fontSizePx} px · BG {m.bgHex.toUpperCase()} / FG {m.fgHex.toUpperCase()}
        </div>
        <p className="font-semibold leading-snug" style={{ fontSize: `${cp.fontSizePx}px` }}>
          Human vision weights green luminance (71.5%) nearly ten times higher than pure blue (7.2%).
        </p>
        <p className="text-xs mt-2 opacity-90">
          WCAG Grade: <strong>{m.wcagGrade}</strong> · Ratio {m.contrastRatio.toFixed(2)}:1 · APCA Lc {m.apcaLc.toFixed(0)}
        </p>
      </div>

      {/* Relative Luminance Comparison Bar */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 112" className="w-full h-auto select-none" role="img" aria-label="Linear relative luminance Y comparison between foreground ink and background surface">
          <text x="18" y="20" className="fill-slate-300 font-mono text-[9.5px]">
            Linear Relative Luminance Y (Gamma 2.4 Decoded)
          </text>

          <text x="18" y="48" className="fill-slate-400 font-mono text-[9px]">Surface Y = {m.bgLuminanceY.toFixed(3)}</text>
          <rect x="132" y="38" width="360" height="14" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
          <rect x="132" y="38" width={Math.max(4, m.bgLuminanceY * 360)} height="14" rx="3" fill="#38bdf8" />

          <text x="18" y="78" className="fill-slate-400 font-mono text-[9px]">Ink Text Y = {m.fgLuminanceY.toFixed(3)}</text>
          <rect x="132" y="68" width="360" height="14" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
          <rect x="132" y="68" width={Math.max(4, m.fgLuminanceY * 360)} height="14" rx="3" fill="#f59e0b" />

          <text x="18" y="102" className="fill-slate-500 font-mono text-[8.5px]">
            Y = 0.2126 R + 0.7152 G + 0.0722 B (note mid-lightness 50% sRGB maps to only Y ≈ 0.21 linear!)
          </text>
        </svg>
      </div>
    </div>
  );
};

export const ContrastAuditControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const cp = toConParams(params);
  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="wc-bg" className="font-medium">Surface Lightness</label><span className="font-mono font-semibold">{cp.bgLightnessPct}%</span></div>
        <input id="wc-bg" type="range" min={4} max={98} step={2} value={cp.bgLightnessPct} onChange={(e) => onChangeParams({ bgLightnessPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="wc-fg" className="font-medium">Text Lightness</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{cp.fgLightnessPct}%</span></div>
        <input id="wc-fg" type="range" min={2} max={98} step={2} value={cp.fgLightnessPct} onChange={(e) => onChangeParams({ fgLightnessPct: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]"><label htmlFor="wc-hue" className="font-medium">Ink Hue</label><span className="font-mono">{cp.fgHueDeg}°</span></div>
          <input id="wc-hue" type="range" min={0} max={350} step={10} value={cp.fgHueDeg} onChange={(e) => onChangeParams({ fgHueDeg: Number(e.target.value) })} className="w-full" />
        </div>
        <div className="space-y-0.5">
          <div className="flex justify-between text-[11px]"><label htmlFor="wc-sat" className="font-medium">Saturation</label><span className="font-mono">{cp.fgSaturationPct}%</span></div>
          <input id="wc-sat" type="range" min={0} max={95} step={5} value={cp.fgSaturationPct} onChange={(e) => onChangeParams({ fgSaturationPct: Number(e.target.value) })} className="w-full" />
        </div>
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="wc-sz" className="font-medium">Body Font Size</label><span className="font-mono font-semibold">{cp.fontSizePx} px</span></div>
        <input id="wc-sz" type="range" min={12} max={26} step={1} value={cp.fontSizePx} onChange={(e) => onChangeParams({ fontSizePx: Number(e.target.value) })} className="w-full" />
      </div>
    </div>
  );
};

export function evaluateContrastChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const cp = toConParams(params);
  const ratio = Number(metrics.contrastRatio ?? 1);
  const apca = Math.abs(Number(metrics.apcaLc ?? 0));

  const midBgOk = cp.bgLightnessPct >= 14 && cp.bgLightnessPct <= 86;
  const ratioOk = ratio >= 7.0;
  const apcaOk = apca >= 75;
  const passed = midBgOk && ratioOk && apcaOk;

  const misses: string[] = [];
  if (!midBgOk) misses.push(`Keep Surface Lightness between 14% and 86% (currently ${cp.bgLightnessPct}%—avoid extreme 0%/100% pure voids).`);
  if (!ratioOk) misses.push(`WCAG ratio is ${ratio.toFixed(2)}:1 (must reach ≥ 7.00:1 AAA readability).`);
  if (!apcaOk) misses.push(`Perceptual APCA |Lc| is ${apca.toFixed(0)} (needs ≥ 75 for crisp body text).`);

  return {
    passed,
    summary: passed
      ? `WCAG AAA readability locked! On a ${cp.bgLightnessPct}% tinted canvas, text reaches ${ratio.toFixed(2)}:1 ratio and APCA |Lc| ${apca.toFixed(0)}.`
      : 'Foreground-to-background luminance separation is still insufficient or exceeds the tinted surface range.',
    misses,
    reflectionPrompt: 'Why do vivid pure-blue text (#0000FF) on black AND vivid yellow text (#FFFF00) on white both fail accessibility contrast for opposite luminance reasons?',
    expertReasoning:
      'Human L/M cones give green 71.5% and red 21.3% of luminance weight, leaving pure blue at only 7.2%—so pure blue on black has near-zero luminance (ratio ~2.4:1). Meanwhile yellow mixes red + green (92.8% of total white luminance), making yellow almost indistinguishable from pure white!',
  };
}

export const wcagContrastPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'art-wcag-contrast',
  subject: 'art',
  name: 'WCAG Luminance & APCA Contrast Auditor',
  defaultParams: { bgLightnessPct: 86, fgLightnessPct: 55, fgSaturationPct: 85, fgHueDeg: 48, fontSizePx: 15 },
  computeMetrics: (params) => {
    const m = computeContrastAudit(toConParams(params));
    return {
      contrastRatio: m.contrastRatio,
      apcaLc: m.apcaLc,
      bgLuminanceY: m.bgLuminanceY,
      fgLuminanceY: m.fgLuminanceY,
      wcagGrade: m.wcagGrade,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'wcag', label: 'WCAG 2.1 Ratio', value: `${Number(metrics.contrastRatio ?? 1).toFixed(2)}:1`, status: Number(metrics.contrastRatio ?? 1) >= 7.0 ? 'nominal' : Number(metrics.contrastRatio ?? 1) >= 4.5 ? 'warning' : 'critical' },
    { id: 'apca', label: 'APCA Contrast (Lc)', value: Number(metrics.apcaLc ?? 0).toFixed(0), status: Math.abs(Number(metrics.apcaLc ?? 0)) >= 75 ? 'nominal' : 'warning' },
    { id: 'grd', label: 'Rating', value: String(metrics.wcagGrade ?? 'Fail'), status: String(metrics.wcagGrade) === 'AAA' ? 'nominal' : String(metrics.wcagGrade) === 'Fail' ? 'critical' : 'warning' },
    { id: 'lum', label: 'BG / FG Y', value: `${Number(metrics.bgLuminanceY ?? 0).toFixed(2)} / ${Number(metrics.fgLuminanceY ?? 0).toFixed(2)}`, status: 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateContrastChallenge(params, metrics),
  Component: ContrastAuditView,
  ControlsComponent: ContrastAuditControls,
};
