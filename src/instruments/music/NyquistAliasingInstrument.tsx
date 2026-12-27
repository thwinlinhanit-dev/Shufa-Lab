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
import { computeNyquistAliasing, type NyquistParams } from './nyquistMath';

function toNyqParams(p: ParamMap): NyquistParams {
  return {
    signalFreqHz: Number(p.signalFreqHz ?? 1800),
    sampleRateHz: Number(p.sampleRateHz ?? 2200),
    antiAliasFilter: Boolean(p.antiAliasFilter ?? false),
  };
}

export const NyquistAliasingView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const np = toNyqParams(params);
  const m = useMemo(() => computeNyquistAliasing(np), [np]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  const auditionFreq = (freqHz: number, gainAmp: number) => {
    if (typeof window === 'undefined' || freqHz < 20) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18 * Math.max(0.05, gainAmp), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.9);
  };

  const w = 520;
  const h = 176;
  const cy = 92;
  const px = (tMs: number) => 28 + (tMs / 6.0) * (w - 56);
  const py = (y: number) => cy - y * 54;

  const truePath = m.trueWave
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.tMs).toFixed(1)} ${py(pt.y).toFixed(1)}`)
    .join(' ');
  const aliasPath = m.aliasWave
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.tMs).toFixed(1)} ${py(pt.y).toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChangeParams({ antiAliasFilter: !np.antiAliasFilter })}
          className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
            np.antiAliasFilter
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'
          }`}
        >
          {np.antiAliasFilter ? 'Analog Anti-Alias LPF: ON' : 'Analog Anti-Alias LPF: OFF'}
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => auditionFreq(np.signalFreqHz, 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-2.5 py-1.5 text-xs font-medium hover:border-sky-500 transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>True ({np.signalFreqHz} Hz)</span>
          </button>
          <button
            type="button"
            onClick={() => auditionFreq(m.aliasFreqHz, m.filteredAmplitude)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-2.5 py-1.5 text-xs font-medium hover:border-amber-500 transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Sampled ({m.aliasFreqHz.toFixed(0)} Hz)</span>
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="True analog sine wave vs discrete ADC sample points and reconstructed alias waveform">
          <line x1="28" y1={cy} x2={w - 28} y2={cy} stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
          <path d={truePath} fill="none" stroke="#38bdf8" strokeWidth="1.7" opacity="0.55" strokeDasharray="4 2" />
          <path d={aliasPath} fill="none" stroke={m.isAliased ? '#f43f5e' : '#10b981'} strokeWidth="2.3" />

          {m.sampleDots.map((dot, idx) => (
            <circle key={idx} cx={px(dot.tMs)} cy={py(dot.y)} r="3.4" fill="#fbbf24" stroke="#020617" strokeWidth="1" />
          ))}

          <text x="28" y="18" className="fill-slate-300 font-mono text-[9.5px]">
            True: {np.signalFreqHz} Hz (dashed blue) · ADC Samples @ {np.sampleRateHz} Hz (gold dots)
          </text>
          <text x={w - 28} y="18" textAnchor="end" className={m.isAliased ? 'fill-rose-400 font-mono text-[9.5px] font-semibold' : 'fill-emerald-400 font-mono text-[9.5px] font-semibold'}>
            {m.isAliased ? `ALIASED AS ${m.aliasFreqHz.toFixed(0)} Hz!` : `CLEAN CAPTURE (${m.aliasFreqHz.toFixed(0)} Hz)`}
          </text>
          <text x={w / 2} y="164" textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
            Nyquist Limit fs / 2 = {m.nyquistLimitHz.toFixed(0)} Hz · 6 ms window
          </text>
        </svg>
      </div>
    </div>
  );
};

export const NyquistAliasingControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const np = toNyqParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ny-f" className="font-medium">Analog Signal Frequency (f)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{np.signalFreqHz} Hz</span></div>
        <input id="ny-f" type="range" min={100} max={3200} step={50} value={np.signalFreqHz} onChange={(e) => onChangeParams({ signalFreqHz: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-0.5">
        <div className="flex justify-between text-xs"><label htmlFor="ny-fs" className="font-medium">ADC Sample Rate (fs)</label><span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{np.sampleRateHz} Hz</span></div>
        <input id="ny-fs" type="range" min={800} max={8000} step={100} value={np.sampleRateHz} onChange={(e) => onChangeParams({ sampleRateHz: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ signalFreqHz: 1800, sampleRateHz: 2200, antiAliasFilter: false })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">400 Hz Ghost Alias</button>
        <button type="button" onClick={() => onChangeParams({ signalFreqHz: 1800, sampleRateHz: 4800, antiAliasFilter: false })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Clean Oversample (4.8k)</button>
      </div>
    </div>
  );
};

export function evaluateNyquistChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const np = toNyqParams(params);
  const isAliased = Boolean(metrics.isAliased ?? true);
  const margin = Number(metrics.nyquistMarginHz ?? -999);
  const amp = Number(metrics.filteredAmplitude ?? 1);

  const sigOk = np.signalFreqHz === 1800;
  const cleanOk = !isAliased && margin >= 400 && amp >= 0.85;
  const passed = sigOk && cleanOk;

  const misses: string[] = [];
  if (!sigOk) misses.push(`Keep Analog Signal Frequency at 1,800 Hz (currently ${np.signalFreqHz} Hz).`);
  if (isAliased) misses.push(`Signal aliases down to ${Number(metrics.aliasFreqHz ?? 0).toFixed(0)} Hz—raise Sample Rate (fs) past 2 × 1,800 = 3,600 Hz!`);
  if (!isAliased && margin < 400) misses.push(`Nyquist safety margin is only ${margin.toFixed(0)} Hz (raise fs ≥ 4,400 Hz for ≥ 400 Hz guard band).`);
  if (amp < 0.85) misses.push('Sample rate is too close to the anti-alias filter cutoff—give more oversampling headroom.');

  return {
    passed,
    summary: passed
      ? `Lossless Nyquist capture! At fs = ${np.sampleRateHz} Hz (Nyquist limit ${np.sampleRateHz / 2} Hz), the 1,800 Hz tone passes cleanly with ${margin.toFixed(0)} Hz guard margin.`
      : 'Sampling rate is too slow—alias foldback or filter rolloff is corrupting the 1,800 Hz signal.',
    misses,
    reflectionPrompt: 'Why do digital audio interfaces record at 44,100 Hz or 48,000 Hz when humans hear only up to 20,000 Hz?',
    expertReasoning:
      'Shannon-Nyquist proves fs > 40,000 Hz suffices mathematically for 20 kHz, but real analog anti-aliasing filters cannot drop brick-wall vertically at 20,000 Hz. The extra 2,050–4,000 Hz headroom creates a smooth transition band where real filters kill ultrasonic foldback without attenuating 20 kHz treble.',
  };
}

export const nyquistAliasingPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'music-nyquist-aliasing',
  subject: 'music',
  name: 'Nyquist Sampling & Aliasing Lab',
  defaultParams: { signalFreqHz: 1800, sampleRateHz: 2200, antiAliasFilter: false },
  computeMetrics: (params) => {
    const m = computeNyquistAliasing(toNyqParams(params));
    return {
      nyquistLimitHz: m.nyquistLimitHz,
      nyquistMarginHz: m.nyquistMarginHz,
      aliasFreqHz: m.aliasFreqHz,
      isAliased: m.isAliased,
      filteredAmplitude: m.filteredAmplitude,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'nyq', label: 'Nyquist Limit (fs/2)', value: String(Math.round(Number(metrics.nyquistLimitHz ?? 0))), unit: 'Hz', status: 'neutral' },
    { id: 'al', label: 'Reconstructed Freq', value: String(Math.round(Number(metrics.aliasFreqHz ?? 0))), unit: 'Hz', status: Boolean(metrics.isAliased) ? 'critical' : 'nominal' },
    { id: 'mar', label: 'Guard Margin', value: `${Number(metrics.nyquistMarginHz ?? 0) >= 0 ? '+' : ''}${Math.round(Number(metrics.nyquistMarginHz ?? 0))}`, unit: 'Hz', status: Number(metrics.nyquistMarginHz ?? -1) >= 400 ? 'nominal' : 'warning' },
    { id: 'st', label: 'Capture State', value: Boolean(metrics.isAliased) ? 'Aliased Fold' : 'Exact Sine', status: Boolean(metrics.isAliased) ? 'critical' : 'nominal' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateNyquistChallenge(params, metrics),
  Component: NyquistAliasingView,
  ControlsComponent: NyquistAliasingControls,
};
