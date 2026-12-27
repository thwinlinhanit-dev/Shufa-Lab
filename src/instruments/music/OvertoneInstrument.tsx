import React, { useEffect, useMemo, useRef } from 'react';
import { Volume2 } from 'lucide-react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import { computeOvertoneSpectrum, type OvertoneParams } from './overtoneMath';

function toOvertoneParams(p: ParamMap): OvertoneParams {
  return {
    fundamentalHz: Number(p.fundamentalHz ?? 220),
    h1: Number(p.h1 ?? 1),
    h2: Number(p.h2 ?? 0.5),
    h3: Number(p.h3 ?? 0.33),
    h4: Number(p.h4 ?? 0.25),
    h5: Number(p.h5 ?? 0.2),
    h6: Number(p.h6 ?? 0.16),
  };
}

export const OvertoneView: React.FC<InstrumentViewProps> = ({ params }) => {
  const op = toOvertoneParams(params);
  const m = useMemo(() => computeOvertoneSpectrum(op), [op]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handlePlayTone = () => {
    if (typeof window === 'undefined' || m.rms < 0.01) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);

    const now = ctx.currentTime;
    const master = ctx.createGain();
    const norm = Math.max(0.8, m.peakAbs * 2.2);
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.28 / norm, now + 0.03);
    master.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);
    master.connect(ctx.destination);

    m.amplitudes.forEach((amp, idx) => {
      if (amp <= 0.005) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(op.fundamentalHz * (idx + 1), now);
      g.gain.setValueAtTime(amp, now);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 1.4);
    });
  };

  const w = 520;
  const h = 158;
  const cy = h / 2;
  const scaleY = Math.min(54, m.peakAbs > 0.01 ? 56 / Math.max(1.2, m.peakAbs) : 50);

  const wavePath = m.waveform
    .map((pt, i) => {
      const x = 24 + pt.phase * (w - 48);
      const y = cy - pt.value * scaleY;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          2 cycles summed waveform · Base f₀ = {op.fundamentalHz} Hz ({m.timbreLabel})
        </div>
        <button
          type="button"
          onClick={handlePlayTone}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>Audition Tone</span>
        </button>
      </div>

      {/* Waveform oscilloscope */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Additive Fourier summed waveform">
          <line x1="24" y1={cy} x2={w - 24} y2={cy} stroke="#334155" strokeDasharray="4 4" strokeWidth="1" />
          <path d={wavePath} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
          <text x="26" y="18" className="fill-slate-400 font-mono text-[9px]">
            Summed Wave (1 period = {(1000 / op.fundamentalHz).toFixed(2)} ms)
          </text>
          {m.isMissingFundamental && (
            <text x={w - 26} y="18" textAnchor="end" className="fill-amber-300 font-mono text-[9.5px] font-semibold">
              PHANTOM FUNDAMENTAL ACTIVE ({op.fundamentalHz} Hz heard!)
            </text>
          )}
        </svg>
      </div>

      {/* Spectrum bar chart */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 120" className="w-full h-auto select-none" role="img" aria-label="Harmonic amplitude spectrum H1 through H6">
          {m.amplitudes.map((amp, idx) => {
            const bx = 46 + idx * 74;
            const barH = amp * 76;
            const isOdd = (idx + 1) % 2 === 1;
            return (
              <g key={idx}>
                <rect x={bx} y={14} width="46" height="76" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
                <rect
                  x={bx}
                  y={90 - barH}
                  width="46"
                  height={barH}
                  rx="3"
                  fill={idx === 0 && amp <= 0.05 ? '#f43f5e' : isOdd ? '#38bdf8' : '#10b981'}
                  opacity={amp <= 0.02 ? 0.2 : 0.9}
                />
                <text x={bx + 23} y="106" textAnchor="middle" className="fill-slate-300 font-mono text-[9px]">
                  H{idx + 1} · {Math.round(op.fundamentalHz * (idx + 1))}Hz
                </text>
                <text x={bx + 23} y={Math.max(25, 86 - barH)} textAnchor="middle" className="fill-slate-100 font-mono text-[8.5px]">
                  {Math.round(amp * 100)}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const OvertoneControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const op = toOvertoneParams(params);
  const sliders: Array<{ key: keyof OvertoneParams; label: string }> = [
    { key: 'h1', label: 'H1 Fundamental (1×)' },
    { key: 'h2', label: 'H2 Octave (2×)' },
    { key: 'h3', label: 'H3 Twelfth (3×)' },
    { key: 'h4', label: 'H4 Double Octave (4×)' },
    { key: 'h5', label: 'H5 Major Third (5×)' },
    { key: 'h6', label: 'H6 Fifth (6×)' },
  ];

  return (
    <div className="space-y-3">
      {sliders.map((s) => (
        <div key={s.key} className="space-y-0.5">
          <div className="flex justify-between text-xs">
            <label htmlFor={`ov-${s.key}`} className="font-medium">{s.label}</label>
            <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
              {Math.round(op[s.key] * 100)}%
            </span>
          </div>
          <input
            id={`ov-${s.key}`}
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={op[s.key]}
            onChange={(e) => onChangeParams({ [s.key]: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      ))}

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ h1: 1, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">
          Sine
        </button>
        <button type="button" onClick={() => onChangeParams({ h1: 1, h2: 0, h3: 0.33, h4: 0, h5: 0.2, h6: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">
          Clarinet (Odd)
        </button>
        <button type="button" onClick={() => onChangeParams({ h1: 1, h2: 0.5, h3: 0.33, h4: 0.25, h5: 0.2, h6: 0.16 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">
          Sawtooth (1/k)
        </button>
        <button type="button" onClick={() => onChangeParams({ h1: 0, h2: 0.7, h3: 0.65, h4: 0.5, h5: 0.35, h6: 0.25 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">
          No Fundamental
        </button>
      </div>
    </div>
  );
};

export function evaluateOvertoneChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const op = toOvertoneParams(params);
  const missing = Boolean(metrics.isMissingFundamental ?? false);
  const centroid = Number(metrics.spectralCentroidRatio ?? 0);

  const h1Removed = op.h1 <= 0.05;
  const upperRich = op.h2 >= 0.45 && op.h3 >= 0.45 && op.h4 >= 0.35;
  const passed = missing && h1Removed && upperRich && centroid >= 2.8;

  const misses: string[] = [];
  if (!h1Removed) misses.push(`Mute H1 fundamental below 5% (currently ${Math.round(op.h1 * 100)}%).`);
  if (!upperRich) misses.push('Boost H2 ≥ 45%, H3 ≥ 45%, and H4 ≥ 35% so their beat pattern matches f₀.');
  if (centroid < 2.8) misses.push(`Spectral centroid is ${centroid.toFixed(2)}× (keep ≥ 2.80×).`);

  return {
    passed,
    summary: passed
      ? `Phantom fundamental constructed! Even with zero physical energy at 220 Hz, your brain reconstructs 220 Hz from the 440, 660, and 880 Hz spacing.`
      : 'Either physical H1 energy remains or the upper harmonics are too weak to create the missing fundamental.',
    misses,
    reflectionPrompt: 'Why can a tiny smartphone speaker play a recognizable bass guitar line when it physically cannot radiate 80 Hz?',
    expertReasoning:
      'Consecutive harmonics (160, 240, 320 Hz) share a greatest common divisor of 80 Hz. The cochlea and auditory cortex lock onto the repeating 12.5 ms envelope period and synthesize the perceived 80 Hz fundamental neurally—no fundamental air wave required.',
  };
}

export const overtonePlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'music-overtone-timbre',
  subject: 'music',
  name: 'Fourier Overtone & Timbre Synthesizer',
  defaultParams: { fundamentalHz: 220, h1: 1, h2: 0.5, h3: 0.33, h4: 0.25, h5: 0.2, h6: 0.16 },
  computeMetrics: (params) => {
    const m = computeOvertoneSpectrum(toOvertoneParams(params));
    return {
      rms: m.rms,
      spectralCentroidRatio: m.spectralCentroidRatio,
      evenEnergyPct: m.evenEnergyPct,
      oddEnergyPct: m.oddEnergyPct,
      isMissingFundamental: m.isMissingFundamental,
      perceivedPitchHz: m.perceivedPitchHz,
      timbreLabel: m.timbreLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'timbre', label: 'Timbre Class', value: String(metrics.timbreLabel ?? '—'), status: Boolean(metrics.isMissingFundamental) ? 'nominal' : 'neutral' },
    { id: 'centroid', label: 'Brightness (Centroid)', value: Number(metrics.spectralCentroidRatio ?? 0).toFixed(2), unit: '×f₀', status: 'neutral' },
    { id: 'even-odd', label: 'Odd / Even Energy', value: `${Math.round(Number(metrics.oddEnergyPct ?? 0))}/${Math.round(Number(metrics.evenEnergyPct ?? 0))}`, unit: '%', status: 'neutral' },
    { id: 'pitch', label: 'Perceived Pitch', value: String(Math.round(Number(metrics.perceivedPitchHz ?? 0))), unit: 'Hz', status: 'nominal' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateOvertoneChallenge(params, metrics),
  Component: OvertoneView,
  ControlsComponent: OvertoneControls,
};
