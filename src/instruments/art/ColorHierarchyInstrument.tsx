import React from 'react';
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
  getWcagContrastRatio,
  hexToRgb,
  mixAdditiveRgb,
  mixSubtractivePigment,
  rgbToHex,
  simulateColorVision,
  type VisionMode,
} from './colorMath';

export const ArtStudioView: React.FC<InstrumentViewProps> = ({
  params,
  onChangeParams,
}) => {
  const mode = (params.studioTab as 'mixing' | 'hierarchy') || 'hierarchy';
  const visionMode = (params.visionMode as VisionMode) || 'normal';
  const bgHex = String(params.bgHex ?? '#0f172a');
  const fgHex = String(params.fgHex ?? '#475569');
  const accentHex = String(params.accentHex ?? '#b91c1c');
  const headlineScale = Number(params.headlineScale ?? 2.4);
  const allBold = Boolean(params.allBold ?? false);

  const mixC1Hex = String(params.mixColor1 ?? '#0000ff');
  const mixC2Hex = String(params.mixColor2 ?? '#ffff00');

  const bgVis = rgbToHex(simulateColorVision(hexToRgb(bgHex), visionMode));
  const fgVis = rgbToHex(simulateColorVision(hexToRgb(fgHex), visionMode));
  const accentVis = rgbToHex(simulateColorVision(hexToRgb(accentHex), visionMode));

  const addMix = mixAdditiveRgb(hexToRgb(mixC1Hex), hexToRgb(mixC2Hex));
  const subMix = mixSubtractivePigment(hexToRgb(mixC1Hex), hexToRgb(mixC2Hex));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-[#0d111a] p-1">
          <button
            type="button"
            onClick={() => onChangeParams({ studioTab: 'hierarchy' })}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              mode === 'hierarchy'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Poster Hierarchy &amp; Contrast
          </button>
          <button
            type="button"
            onClick={() => onChangeParams({ studioTab: 'mixing' })}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              mode === 'mixing'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Additive Light vs. Pigment
          </button>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-[#0d111a] p-1">
          {(['normal', 'grayscale', 'deuteranopia', 'protanopia'] as const).map((vm) => (
            <button
              key={vm}
              type="button"
              onClick={() => onChangeParams({ visionMode: vm })}
              className={`px-2.5 py-1 text-xs rounded-md capitalize ${
                visionMode === vm
                  ? 'bg-white dark:bg-[#1a2234] font-medium text-slate-900 dark:text-slate-50'
                  : 'text-slate-500'
              }`}
            >
              {vm === 'grayscale' ? 'Squint (Gray)' : vm}
            </button>
          ))}
        </div>
      </div>

      {mode === 'hierarchy' ? (
        <div
          className="rounded-xl border border-slate-300 dark:border-[#2b364f] p-6 sm:p-8 min-h-[260px] flex flex-col justify-between gap-6 transition-colors"
          style={{ backgroundColor: bgVis }}
        >
          <div className="space-y-3 max-w-xl">
            <div
              className={`font-mono text-xs tracking-wide ${allBold ? 'font-bold text-base' : 'font-normal'}`}
              style={{ color: accentVis }}
            >
              EXHIBITION SPECIMEN · ARCHIVE 04
            </div>
            <h2
              className="font-display font-bold leading-tight tracking-tight"
              style={{
                color: fgVis,
                fontSize: `${Math.round(14 * headlineScale)}px`,
              }}
            >
              Contrast Creates Attention Before Color Speaks
            </h2>
            <p
              className={allBold ? 'font-bold text-lg' : 'font-normal text-sm leading-relaxed'}
              style={{ color: fgVis, opacity: allBold ? 1 : 0.88 }}
            >
              When every paragraph fights at equal scale and weight, the viewer’s eye has nowhere to land.
              Squint in grayscale to reveal true luminance hierarchy.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span
              className="inline-block rounded-md px-4 py-2 text-xs font-semibold"
              style={{
                backgroundColor: accentVis,
                color:
                  getWcagContrastRatio(hexToRgb(accentHex), { r: 255, g: 255, b: 255 }) >= 4.5
                    ? '#ffffff'
                    : '#0f172a',
              }}
            >
              Primary Focal Action
            </span>
            <span
              className={allBold ? 'font-bold text-base' : 'text-xs'}
              style={{ color: fgVis }}
            >
              Secondary Metadata Link
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Additive Light Mixing */}
          <div className="rounded-xl border border-slate-200 dark:border-[#232c40] bg-slate-950 p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-200">
              Additive Light Mixing (Screens / Stage)
            </div>
            <svg viewBox="0 0 260 150" className="w-full h-40">
              <circle cx="95" cy="75" r="48" fill={mixC1Hex} opacity="0.85" />
              <circle cx="165" cy="75" r="48" fill={mixC2Hex} opacity="0.85" />
              <ellipse cx="130" cy="75" rx="22" ry="38" fill={rgbToHex(addMix)} />
            </svg>
            <div className="flex items-center justify-between text-xs font-mono text-slate-300">
              <span>{mixC1Hex.toUpperCase()} + {mixC2Hex.toUpperCase()}</span>
              <span>Result: {rgbToHex(addMix).toUpperCase()}</span>
            </div>
          </div>

          {/* Subtractive Pigment Mixing */}
          <div className="rounded-xl border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-slate-200 p-5 space-y-3">
            <div className="text-xs font-semibold text-slate-900">
              Subtractive Pigment Mixing (Paint / Ink)
            </div>
            <svg viewBox="0 0 260 150" className="w-full h-40">
              <circle cx="95" cy="75" r="48" fill={mixC1Hex} opacity="0.9" />
              <circle cx="165" cy="75" r="48" fill={mixC2Hex} opacity="0.9" />
              <ellipse cx="130" cy="75" rx="22" ry="38" fill={rgbToHex(subMix)} />
            </svg>
            <div className="flex items-center justify-between text-xs font-mono text-slate-800">
              <span>{mixC1Hex.toUpperCase()} × {mixC2Hex.toUpperCase()}</span>
              <span>Result: {rgbToHex(subMix).toUpperCase()}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ArtControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const bgHex = String(params.bgHex ?? '#0f172a');
  const fgHex = String(params.fgHex ?? '#475569');
  const accentHex = String(params.accentHex ?? '#b91c1c');
  const headlineScale = Number(params.headlineScale ?? 2.4);
  const allBold = Boolean(params.allBold ?? false);

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-3 gap-2">
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-slate-600 dark:text-slate-300">Background</span>
          <input
            type="color"
            value={bgHex}
            onChange={(e) => onChangeParams({ bgHex: e.target.value })}
            className="h-9 w-full rounded cursor-pointer border border-slate-200 dark:border-[#232c40]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-slate-600 dark:text-slate-300">Text</span>
          <input
            type="color"
            value={fgHex}
            onChange={(e) => onChangeParams({ fgHex: e.target.value })}
            className="h-9 w-full rounded cursor-pointer border border-slate-200 dark:border-[#232c40]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-slate-600 dark:text-slate-300">Accent</span>
          <input
            type="color"
            value={accentHex}
            onChange={(e) => onChangeParams({ accentHex: e.target.value })}
            className="h-9 w-full rounded cursor-pointer border border-slate-200 dark:border-[#232c40]"
          />
        </label>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="art-scale" className="font-medium">Headline / Body Scale</label>
          <span className="font-mono font-semibold">{headlineScale.toFixed(1)}×</span>
        </div>
        <input
          id="art-scale"
          type="range"
          min={1.0}
          max={3.4}
          step={0.1}
          value={headlineScale}
          onChange={(e) => onChangeParams({ headlineScale: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs font-medium">Make Everything Bold</span>
        <button
          type="button"
          onClick={() => onChangeParams({ allBold: !allBold })}
          className={`rounded-md border px-3 py-1 text-xs font-medium ${
            allBold
              ? 'border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-300'
              : 'border-slate-200 dark:border-[#232c40] text-slate-500'
          }`}
        >
          {allBold ? 'All Bold (Flat)' : 'Restrained'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button
          type="button"
          onClick={() =>
            onChangeParams({
              bgHex: '#0f172a',
              fgHex: '#f1f5f9',
              accentHex: '#38bdf8',
              headlineScale: 2.5,
              allBold: false,
            })
          }
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Accessible Specimen Palette
        </button>
        <button
          type="button"
          onClick={() =>
            onChangeParams({
              bgHex: '#0f172a',
              fgHex: '#334155',
              accentHex: '#b91c1c',
              headlineScale: 1.2,
              allBold: true,
            })
          }
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Low-Contrast Broken Poster
        </button>
      </div>
    </div>
  );
};

export function evaluateArtChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const textRatio = Number(metrics.textContrast ?? 1);
  const deutRatio = Number(metrics.deutContrast ?? 1);
  const scale = Number(params.headlineScale ?? 1);
  const allBold = Boolean(params.allBold ?? false);

  const textOk = textRatio >= 4.5;
  const deutOk = deutRatio >= 4.5;
  const hierarchyOk = scale >= 1.8 && !allBold;
  const passed = textOk && deutOk && hierarchyOk;

  const misses: string[] = [];
  if (!textOk) misses.push(`Text WCAG contrast is ${textRatio.toFixed(2)}:1 (must be ≥ 4.50:1).`);
  if (!deutOk) misses.push(`Deuteranopia (red-green colorblind) contrast is ${deutRatio.toFixed(2)}:1 (must be ≥ 4.50:1).`);
  if (allBold) misses.push('Turn off "Make Everything Bold" so typographic weight establishes a focal hierarchy.');
  if (scale < 1.8) misses.push(`Headline scale is ${scale.toFixed(1)}× (set ≥ 1.8× for clear focal dominance).`);

  return {
    passed,
    summary: passed
      ? `Poster achieves ${textRatio.toFixed(2)}:1 normal contrast and ${deutRatio.toFixed(2)}:1 deuteranopia contrast with ${scale.toFixed(1)}× focal hierarchy.`
      : 'Poster fails WCAG legibility or lacks clear visual hierarchy.',
    misses,
    reflectionPrompt:
      'Why does checking luminance contrast in grayscale catch accessibility failures that vibrant color pairings hide?',
    expertReasoning:
      'Human photoreceptors distinguish edges primarily by luminance (Y) rather than hue. Two saturated colors like red and dark slate can look distinct to trichromatic eyes yet collapse to identical gray values in deuteranopia or low-light squint tests.',
  };
}

export const artColorHierarchyPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'art-color-hierarchy',
  subject: 'art',
  name: 'Color Mixing & WCAG Hierarchy Studio',
  defaultParams: {
    studioTab: 'hierarchy',
    visionMode: 'normal',
    bgHex: '#0f172a',
    fgHex: '#475569',
    accentHex: '#b91c1c',
    headlineScale: 2.3,
    allBold: false,
    mixColor1: '#0000ff',
    mixColor2: '#ffff00',
  },
  computeMetrics: (params) => {
    const bg = hexToRgb(String(params.bgHex ?? '#0f172a'));
    const fg = hexToRgb(String(params.fgHex ?? '#475569'));
    const accent = hexToRgb(String(params.accentHex ?? '#b91c1c'));

    const textContrast = getWcagContrastRatio(bg, fg);
    const accentContrast = getWcagContrastRatio(bg, accent);
    const deutContrast = getWcagContrastRatio(
      simulateColorVision(bg, 'deuteranopia'),
      simulateColorVision(fg, 'deuteranopia')
    );

    return {
      textContrast,
      accentContrast,
      deutContrast,
    };
  },
  formatTelemetry: (params, metrics): TelemetryMetric[] => {
    const textC = Number(metrics.textContrast ?? 1);
    const deutC = Number(metrics.deutContrast ?? 1);
    const accentC = Number(metrics.accentContrast ?? 1);
    const scale = Number(params.headlineScale ?? 1);

    return [
      {
        id: 'wcag-text',
        label: 'Text Contrast (WCAG AA)',
        value: `${textC.toFixed(2)}:1`,
        status: textC >= 4.5 ? 'nominal' : textC >= 3 ? 'warning' : 'critical',
        statusLabel: textC >= 4.5 ? 'AA Pass' : 'Fail (<4.5)',
      },
      {
        id: 'deut-text',
        label: 'Deuteranopia Contrast',
        value: `${deutC.toFixed(2)}:1`,
        status: deutC >= 4.5 ? 'nominal' : 'critical',
        statusLabel: deutC >= 4.5 ? 'Safe' : 'Collapsed',
      },
      {
        id: 'accent-c',
        label: 'Accent vs Background',
        value: `${accentC.toFixed(2)}:1`,
        status: 'neutral',
      },
      {
        id: 'scale-ratio',
        label: 'Scale Hierarchy',
        value: `${scale.toFixed(1)}×`,
        status: scale >= 1.8 && !params.allBold ? 'nominal' : 'warning',
        statusLabel: params.allBold ? 'Flat Weight' : 'Clear',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateArtChallenge(params, metrics),
  Component: ArtStudioView,
  ControlsComponent: ArtControls,
};
