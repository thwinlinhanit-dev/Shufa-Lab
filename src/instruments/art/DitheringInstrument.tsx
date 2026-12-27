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
import { simulateDithering, type DitherAlgorithm, type DitheringParams } from './ditheringMath';

function toDitherParams(p: ParamMap): DitheringParams {
  const rawAlgo = String(p.algorithm ?? 'floyd-steinberg');
  const algorithm: DitherAlgorithm =
    rawAlgo === 'threshold' || rawAlgo === 'bayer' || rawAlgo === 'floyd-steinberg'
      ? rawAlgo
      : 'floyd-steinberg';
  return {
    algorithm,
    bitDepth: Number(p.bitDepth ?? 1),
  };
}

function grayHex(v: number): string {
  const c = Math.max(0, Math.min(255, Math.round(v * 255)));
  return `rgb(${c},${c},${c})`;
}

export const DitheringView: React.FC<InstrumentViewProps> = ({ params }) => {
  const dp = toDitherParams(params);
  const m = useMemo(() => simulateDithering(dp), [dp]);

  const cell = 8; // 28 * 8 = 224 px wide, 20 * 8 = 160 px tall
  const gw = m.width * cell;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 206" className="w-full h-auto select-none" role="img" aria-label="Side-by-side quantized pixel grid and simulated viewing-distance eye blur">
          {/* Left: Raw Quantized Ink Pixels */}
          <text x="18" y="18" className="fill-slate-300 font-mono text-[9.5px]">
            1. Raw Printed Pixels ({m.paletteSize} {m.paletteSize === 2 ? 'inks: 1-bit' : 'shades'})
          </text>
          <g transform="translate(18, 26)">
            {m.quantizedField.map((v, i) => {
              const x = (i % m.width) * cell;
              const y = Math.floor(i / m.width) * cell;
              return <rect key={i} x={x} y={y} width={cell} height={cell} fill={grayHex(v)} />;
            })}
            <rect x="0" y="0" width={gw} height={m.height * cell} fill="none" stroke="#334155" strokeWidth="1" />
          </g>

          {/* Right: Eye Low-Pass Viewing Distance Simulation */}
          <text x="278" y="18" className={m.perceivedTonalError <= 0.048 ? 'fill-emerald-400 font-mono text-[9.5px]' : 'fill-amber-400 font-mono text-[9.5px]'}>
            2. Human Eye Low-Pass (Viewing Distance)
          </text>
          <g transform="translate(278, 26)">
            {m.blurredQuantized.map((v, i) => {
              const x = (i % m.width) * cell;
              const y = Math.floor(i / m.width) * cell;
              return <rect key={i} x={x} y={y} width={cell} height={cell} fill={grayHex(v)} />;
            })}
            <rect x="0" y="0" width={gw} height={m.height * cell} fill="none" stroke="#334155" strokeWidth="1" />
          </g>

          <text x="18" y="198" className="fill-slate-400 font-mono text-[8.5px]">
            Top strip = linear 0%→100% ramp · Sphere = continuous radial illumination
          </text>
          <text x="502" y="198" textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
            Spatial Tonal Error: {(m.perceivedTonalError * 100).toFixed(2)}%
          </text>
        </svg>
      </div>
    </div>
  );
};

export const DitheringControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const dp = toDitherParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-xs font-medium">Quantization / Halftone Method</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            ['threshold', 'Threshold'],
            ['bayer', 'Ordered 4×4'],
            ['floyd-steinberg', 'Floyd-Steinberg'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeParams({ algorithm: id })}
              className={`py-1.5 px-2 rounded border text-[11px] font-medium transition-colors ${
                dp.algorithm === id
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-semibold'
                  : 'border-slate-200 dark:border-[#232c40]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="font-medium">Color Bit Depth</span>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {dp.bitDepth}-bit ({1 << dp.bitDepth} inks)
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onChangeParams({ bitDepth: b })}
              className={`py-1 rounded border text-[11px] font-mono ${
                dp.bitDepth === b
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 font-semibold'
                  : 'border-slate-200 dark:border-[#232c40]'
              }`}
            >
              {b}-bit ({1 << b})
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export function evaluateDitheringChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const dp = toDitherParams(params);
  const percErr = Number(metrics.perceivedTonalError ?? 1);
  const oneBitOk = dp.bitDepth === 1;
  const smoothOk = percErr <= 0.048 && dp.algorithm !== 'threshold';
  const passed = oneBitOk && smoothOk;

  const misses: string[] = [];
  if (!oneBitOk) misses.push(`Keep Color Bit Depth strictly at 1-bit (only 2 pure black/white inks), currently ${dp.bitDepth}-bit.`);
  if (!smoothOk) misses.push(`Perceived eye-filtered tonal error is ${(percErr * 100).toFixed(2)}% (needs ≤ 4.80% via Bayer or Floyd-Steinberg diffusion).`);

  return {
    passed,
    summary: passed
      ? `1-bit smooth tonal illusion achieved! Using only pure black and white pixels, ${dp.algorithm === 'floyd-steinberg' ? 'Floyd-Steinberg error diffusion' : 'Ordered Bayer halftoning'} cuts perceived eye error to ${(percErr * 100).toFixed(2)}%.`
      : 'Contour banding remains visible or more than 2 ink shades are being used.',
    misses,
    reflectionPrompt: 'How does Floyd-Steinberg error diffusion actually raise per-pixel error compared to plain thresholding yet look infinitely smoother to human vision?',
    expertReasoning:
      'Nearest-level rounding keeps per-pixel error small locally, but errors correlate across neighboring pixels—creating sharp, ugly contour steps the eye easily detects. Pushing rounding errors into neighbor pixels turns low-frequency banding into high-frequency blue-noise grain that the retina averages into seamless gray.',
  };
}

export const halftoneDitheringPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'art-halftone-dithering',
  subject: 'art',
  name: 'Halftoning & Error Diffusion Dithering Lab',
  defaultParams: { algorithm: 'floyd-steinberg', bitDepth: 1 },
  computeMetrics: (params) => {
    const m = simulateDithering(toDitherParams(params));
    return {
      pixelRmsError: m.pixelRmsError,
      perceivedTonalError: m.perceivedTonalError,
      paletteSize: m.paletteSize,
      bandingLabel: m.bandingLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'inks', label: 'Ink Palette', value: `${Math.round(Number(metrics.paletteSize ?? 2))} shades`, status: Number(metrics.paletteSize ?? 2) === 2 ? 'nominal' : 'neutral' },
    { id: 'pix-err', label: 'Pixel RMS Error', value: (Number(metrics.pixelRmsError ?? 0) * 100).toFixed(1), unit: '%', status: 'neutral' },
    { id: 'eye-err', label: 'Perceived Eye Error', value: (Number(metrics.perceivedTonalError ?? 0) * 100).toFixed(2), unit: '%', status: Number(metrics.perceivedTonalError ?? 1) <= 0.048 ? 'nominal' : 'critical' },
    { id: 'band', label: 'Tonal Quality', value: String(metrics.bandingLabel ?? '—'), status: Number(metrics.perceivedTonalError ?? 1) <= 0.048 ? 'nominal' : 'warning' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateDitheringChallenge(params, metrics),
  Component: DitheringView,
  ControlsComponent: DitheringControls,
};
