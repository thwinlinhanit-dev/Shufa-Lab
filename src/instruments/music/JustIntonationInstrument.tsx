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
import { computeJustIntonation, type JustIntonationParams } from './justIntonationMath';

function toJiParams(p: ParamMap): JustIntonationParams {
  return {
    thirdCentsOffset: Number(p.thirdCentsOffset ?? 0),
    fifthCentsOffset: Number(p.fifthCentsOffset ?? 0),
  };
}

export const JustIntonationView: React.FC<InstrumentViewProps> = ({ params }) => {
  const jp = toJiParams(params);
  const m = useMemo(() => computeJustIntonation(jp), [jp]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handlePlayTriad = () => {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.16, now + 0.04);
    master.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
    master.connect(ctx.destination);

    // Rich harmonic voices (1x + 2x + 3x/4x/5x) so overtone coincidence beating is vividly audible
    const voices: Array<{ freq: number; harmonics: Array<[number, number]> }> = [
      { freq: m.rootHz, harmonics: [[1, 0.5], [2, 0.2], [3, 0.14], [5, 0.12]] },
      { freq: m.thirdHz, harmonics: [[1, 0.45], [2, 0.16], [4, 0.14]] },
      { freq: m.fifthHz, harmonics: [[1, 0.45], [2, 0.16]] },
    ];

    voices.forEach((voice) => {
      voice.harmonics.forEach(([mult, weight]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(voice.freq * mult, now);
        g.gain.setValueAtTime(weight, now);
        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + 1.9);
      });
    });
  };

  // Beat interference wave path
  const w = 520;
  const h = 152;
  const cy = 78;
  const wavePath = m.envelopePoints
    .map((pt, i) => {
      const x = 28 + (pt.tMs / 260) * (w - 56);
      const y = cy - pt.amplitude * 44;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  // Envelope top curve
  const envTop = m.envelopePoints
    .map((pt, i) => {
      const x = 28 + (pt.tMs / 260) * (w - 56);
      const y = cy - Math.abs(Math.cos(Math.PI * m.thirdBeatHz * (pt.tMs / 1000))) * 44;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {m.tuningSystemLabel} · C4 = 261.6 Hz · E4 = {m.thirdHz.toFixed(2)} Hz · G4 = {m.fifthHz.toFixed(2)} Hz
        </div>
        <button
          type="button"
          onClick={handlePlayTriad}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-500 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>Audition Major Triad</span>
        </button>
      </div>

      {/* Beat Envelope Plot */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto select-none" role="img" aria-label="Overtone coincidence beat interference envelope over 260 milliseconds">
          <line x1="28" y1={cy} x2={w - 28} y2={cy} stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
          <path d={wavePath} fill="none" stroke={m.isPureTriad ? '#10b981' : '#38bdf8'} strokeWidth="1.5" opacity="0.72" />
          <path d={envTop} fill="none" stroke={m.isPureTriad ? '#34d399' : '#f59e0b'} strokeWidth="2.2" />
          <text x="28" y="19" className="fill-slate-300 font-mono text-[9.5px]">
            5× Root ({(5 * m.rootHz).toFixed(1)} Hz) vs 4× Third ({(4 * m.thirdHz).toFixed(1)} Hz) · 260 ms window
          </text>
          <text x={w - 28} y="19" textAnchor="end" className={m.thirdBeatHz <= 0.6 ? 'fill-emerald-400 font-mono text-[9.5px] font-semibold' : 'fill-amber-400 font-mono text-[9.5px] font-semibold'}>
            {m.thirdBeatHz <= 0.6 ? 'PHASE LOCKED (0.0 Hz beat)' : `${m.thirdBeatHz.toFixed(1)} Hz roughness`}
          </text>
          <text x={w / 2} y="142" textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
            0 ms ─────────────── 130 ms ─────────────── 260 ms
          </text>
        </svg>
      </div>

      {/* Cent & Syntonic Comma Drift Meter */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs space-y-2">
        <div className="flex flex-wrap justify-between gap-2 font-mono">
          <span className="text-slate-600 dark:text-slate-400">
            Major 3rd: <strong className="text-slate-900 dark:text-slate-100">{m.thirdCents.toFixed(2)}¢</strong> ({jp.thirdCentsOffset >= 0 ? '+' : ''}{jp.thirdCentsOffset.toFixed(2)}¢ from 5:4)
          </span>
          <span className={Math.abs(m.commaDrift4CyclesCents) > 25 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
            4× (I–IV–ii–V–I) Drift: {m.commaDrift4CyclesCents >= 0 ? '+' : ''}{m.commaDrift4CyclesCents.toFixed(1)}¢
          </span>
        </div>
        <div className="h-2.5 rounded bg-slate-200 dark:bg-[#1a2234] relative overflow-hidden">
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400 dark:bg-slate-600" />
          <div
            className={`absolute top-0 bottom-0 w-3 -ml-1.5 rounded-sm ${Math.abs(m.commaDrift4CyclesCents) > 25 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ left: `${50 + (m.commaDrift4CyclesCents / 140) * 45}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export const JustIntonationControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const jp = toJiParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ji-third" className="font-medium">Major Third Offset (from 5:4)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {jp.thirdCentsOffset >= 0 ? '+' : ''}{jp.thirdCentsOffset.toFixed(1)}¢
          </span>
        </div>
        <input id="ji-third" type="range" min={-25} max={30} step={0.5} value={jp.thirdCentsOffset} onChange={(e) => onChangeParams({ thirdCentsOffset: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="ji-fifth" className="font-medium">Perfect Fifth Offset (from 3:2)</label>
          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
            {jp.fifthCentsOffset >= 0 ? '+' : ''}{jp.fifthCentsOffset.toFixed(1)}¢
          </span>
        </div>
        <input id="ji-fifth" type="range" min={-15} max={15} step={0.5} value={jp.fifthCentsOffset} onChange={(e) => onChangeParams({ fifthCentsOffset: Number(e.target.value) })} className="w-full" />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ thirdCentsOffset: 0, fifthCentsOffset: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Pure Just (4:5:6)</button>
        <button type="button" onClick={() => onChangeParams({ thirdCentsOffset: 13.7, fifthCentsOffset: -2.0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">12-TET Piano</button>
        <button type="button" onClick={() => onChangeParams({ thirdCentsOffset: 21.5, fifthCentsOffset: 0 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Pythagorean (+21.5¢)</button>
      </div>
    </div>
  );
};

export function evaluateJustIntonationChallenge(_params: ParamMap, metrics: MetricMap): ChallengeResult {
  const b3 = Number(metrics.thirdBeatHz ?? 99);
  const b5 = Number(metrics.fifthBeatHz ?? 99);
  const thirdOk = b3 <= 0.6;
  const fifthOk = b5 <= 0.4;
  const passed = thirdOk && fifthOk;

  const misses: string[] = [];
  if (!thirdOk) misses.push(`Major third overtone beat is ${b3.toFixed(2)} Hz (bring ≤ 0.60 Hz near 0.0¢ Pure 5:4).`);
  if (!fifthOk) misses.push(`Perfect fifth overtone beat is ${b5.toFixed(2)} Hz (bring ≤ 0.40 Hz near 0.0¢ Pure 3:2).`);

  return {
    passed,
    summary: passed
      ? 'Glass-still Pure Just Triad locked! Harmonics 4×E and 5×C coincide at zero beat frequency, eliminating acoustic shimmer.'
      : 'Overtone beats are still modulating the triad.',
    misses,
    reflectionPrompt: 'If pure 4:5:6 triads eliminate all acoustic beating, why did Western keyboard music abandon Just Intonation in favor of 12-TET?',
    expertReasoning:
      'Pure ratios fail to close under modulation: stepping through a simple I → IV → ii → V → I cadence in pure intervals drifts downward by one Syntonic Comma (81:80 ≈ 21.5¢) per cycle. Spreading that comma across 12 equal semitones sacrifices pure thirds (~10.4 Hz shimmer) to allow seamless modulation in every key.',
  };
}

export const justIntonationPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'music-just-intonation',
  subject: 'music',
  name: 'Just Intonation, Beats & Syntonic Comma Lab',
  defaultParams: { thirdCentsOffset: 0, fifthCentsOffset: 0 },
  computeMetrics: (params) => {
    const m = computeJustIntonation(toJiParams(params));
    return {
      thirdCents: m.thirdCents,
      fifthCents: m.fifthCents,
      thirdBeatHz: m.thirdBeatHz,
      fifthBeatHz: m.fifthBeatHz,
      commaDrift4CyclesCents: m.commaDrift4CyclesCents,
      isPureTriad: m.isPureTriad,
      tuningSystemLabel: m.tuningSystemLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'b3', label: '3rd Overtone Beat', value: Number(metrics.thirdBeatHz ?? 0).toFixed(2), unit: 'Hz', status: Number(metrics.thirdBeatHz ?? 9) <= 0.6 ? 'nominal' : 'warning' },
    { id: 'b5', label: '5th Overtone Beat', value: Number(metrics.fifthBeatHz ?? 0).toFixed(2), unit: 'Hz', status: Number(metrics.fifthBeatHz ?? 9) <= 0.4 ? 'nominal' : 'warning' },
    { id: 'drift', label: '4-Cycle Pitch Drift', value: `${Number(metrics.commaDrift4CyclesCents ?? 0) >= 0 ? '+' : ''}${Number(metrics.commaDrift4CyclesCents ?? 0).toFixed(1)}`, unit: '¢', status: Math.abs(Number(metrics.commaDrift4CyclesCents ?? 0)) > 25 ? 'warning' : 'nominal' },
    { id: 'sys', label: 'Triad State', value: Boolean(metrics.isPureTriad) ? 'Pure 4:5:6' : 'Tempered', status: Boolean(metrics.isPureTriad) ? 'nominal' : 'neutral' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateJustIntonationChallenge(params, metrics),
  Component: JustIntonationView,
  ControlsComponent: JustIntonationControls,
};
