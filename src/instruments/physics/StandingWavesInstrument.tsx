import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  BREAKING_TENSION_N,
  computeStandingWave,
  type StandingWaveParams,
} from './standingWaveMath';

function toWaveParams(p: ParamMap): StandingWaveParams {
  return {
    lengthM: Number(p.lengthM ?? 0.65),
    tensionN: Number(p.tensionN ?? 90),
    linearDensityGPerM: Number(p.linearDensityGPerM ?? 0.5),
    harmonicN: Math.max(1, Math.min(8, Math.round(Number(p.harmonicN ?? 1)))),
  };
}

export const StandingWavesView: React.FC<InstrumentViewProps> = ({ params }) => {
  const wp = toWaveParams(params);
  const m = useMemo(() => computeStandingWave(wp), [wp]);
  const [phase, setPhase] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  // Subtle smooth visual oscillation loop (purely visual, respects reduced motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || m.isSnapped) return;

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Visually scaled angular frequency proportional to harmonic mode n
      const visualOmega = 3.2 + Math.sqrt(wp.harmonicN) * 1.9;
      setPhase((prev) => (prev + dt * visualOmega) % (Math.PI * 2));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [wp.harmonicN, m.isSnapped]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  const handlePluck = () => {
    if (m.isSnapped || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wp.harmonicN === 1 ? 'triangle' : 'sine';
    const clampedFreq = Math.max(60, Math.min(2600, m.harmonicHz));
    osc.frequency.setValueAtTime(clampedFreq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.3);
  };

  const w = 520;
  const h = 210;
  const padX = 36;
  const cy = 104;
  const spanW = w - padX * 2;
  const maxAmp = 54;
  const cosPhase = Math.cos(phase);

  const samples = 100;
  const upperEnv = Array.from({ length: samples + 1 }, (_, i) => {
    const u = i / samples;
    const x = padX + u * spanW;
    const y = cy - Math.abs(Math.sin(wp.harmonicN * Math.PI * u)) * maxAmp;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  const lowerEnv = Array.from({ length: samples + 1 }, (_, i) => {
    const u = i / samples;
    const x = padX + u * spanW;
    const y = cy + Math.abs(Math.sin(wp.harmonicN * Math.PI * u)) * maxAmp;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  const liveString = Array.from({ length: samples + 1 }, (_, i) => {
    const u = i / samples;
    const x = padX + u * spanW;
    const y = cy - Math.sin(wp.harmonicN * Math.PI * u) * maxAmp * cosPhase;
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');

  const nodes = Array.from({ length: wp.harmonicN + 1 }, (_, k) => padX + (k / wp.harmonicN) * spanW);
  const antinodes = Array.from({ length: wp.harmonicN }, (_, k) => padX + ((k + 0.5) / wp.harmonicN) * spanW);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Fixed-end normal mode n = {wp.harmonicN} · {m.nodesCount} nodes · {m.antinodesCount} antinodes
        </div>
        <button
          type="button"
          onClick={handlePluck}
          disabled={m.isSnapped}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-500 disabled:opacity-40 transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>Pluck String ({m.isSnapped ? 'Snapped' : `${m.harmonicHz.toFixed(1)} Hz`})</span>
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Oscillating string standing wave showing nodes and antinodes"
        >
          {/* Equilibrium axis */}
          <line x1={padX} y1={cy} x2={w - padX} y2={cy} stroke="#334155" strokeDasharray="4 4" strokeWidth="1" />

          {/* Fixed bridges */}
          <rect x={padX - 6} y={cy - 44} width="6" height="88" rx="1" fill="#475569" />
          <rect x={w - padX} y={cy - 44} width="6" height="88" rx="1" fill="#475569" />

          {m.isSnapped ? (
            <g>
              <path d={`M ${padX} ${cy} Q ${padX + 95} ${cy + 26}, ${w / 2 - 22} ${cy + 62}`} fill="none" stroke="#f43f5e" strokeWidth="2.5" />
              <path d={`M ${w - padX} ${cy} Q ${w - padX - 95} ${cy + 22}, ${w / 2 + 24} ${cy + 58}`} fill="none" stroke="#f43f5e" strokeWidth="2.5" />
              <text x={w / 2} y={cy - 18} textAnchor="middle" className="fill-rose-400 font-mono text-sm font-semibold">
                WIRE SNAPPED (T &gt; {BREAKING_TENSION_N} N)
              </text>
            </g>
          ) : (
            <g>
              {/* Envelope */}
              <path d={upperEnv} fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.32" strokeDasharray="3 3" />
              <path d={lowerEnv} fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.32" strokeDasharray="3 3" />

              {/* Antinode markers */}
              {antinodes.map((ax, idx) => (
                <line
                  key={`a-${idx}`}
                  x1={ax}
                  y1={cy - maxAmp - 4}
                  x2={ax}
                  y2={cy + maxAmp + 4}
                  stroke="#f59e0b"
                  strokeWidth="0.9"
                  opacity="0.28"
                />
              ))}

              {/* Live string curve */}
              <path d={liveString} fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />

              {/* Nodes */}
              {nodes.map((nx, idx) => (
                <circle key={`n-${idx}`} cx={nx} cy={cy} r="4" fill="#10b981" stroke="#020617" strokeWidth="1.5" />
              ))}
            </g>
          )}

          {/* Legend & Dimension */}
          <text x={padX} y={22} className="fill-slate-300 font-mono text-[9.5px]">
            L = {wp.lengthM.toFixed(2)} m · λₙ = {m.wavelengthM.toFixed(2)} m · v = {m.waveSpeedMs.toFixed(0)} m/s
          </text>
          <text x={w - padX} y={22} textAnchor="end" className="fill-emerald-300 font-mono text-[9.5px]">
            Note ≈ {m.noteLabel} ({m.harmonicHz.toFixed(1)} Hz)
          </text>
          <text x={w / 2} y={h - 14} textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
            Green dots = Nodes (zero motion) · Amber guides = Antinodes (max amplitude)
          </text>
        </svg>
      </div>

      {/* Tension Safety Meter */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-50 dark:bg-[#0b0f16] p-3 text-xs space-y-1.5">
        <div className="flex justify-between font-mono">
          <span className="text-slate-600 dark:text-slate-400">
            String Tension vs Steel Break Limit ({BREAKING_TENSION_N} N)
          </span>
          <span className={m.isSnapped ? 'text-rose-600 dark:text-rose-400 font-semibold' : m.tensionRatioPct > 80 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
            {wp.tensionN.toFixed(0)} N ({m.tensionRatioPct.toFixed(0)}%)
          </span>
        </div>
        <div className="h-2 rounded bg-slate-200 dark:bg-[#1a2234] overflow-hidden">
          <div
            className={`h-full transition-all ${m.isSnapped ? 'bg-rose-500' : m.tensionRatioPct > 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${Math.min(100, m.tensionRatioPct)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export const StandingWavesControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const wp = toWaveParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="sw-n" className="font-medium">Harmonic Mode (n)</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            n = {wp.harmonicN}
          </span>
        </div>
        <input
          id="sw-n"
          type="range"
          min={1}
          max={8}
          step={1}
          value={wp.harmonicN}
          onChange={(e) => onChangeParams({ harmonicN: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="sw-t" className="font-medium">String Tension (T)</label>
          <span className="font-mono font-semibold">{wp.tensionN.toFixed(0)} N</span>
        </div>
        <input
          id="sw-t"
          type="range"
          min={20}
          max={300}
          step={1}
          value={wp.tensionN}
          onChange={(e) => onChangeParams({ tensionN: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="sw-l" className="font-medium">String Length (L)</label>
          <span className="font-mono font-semibold">{wp.lengthM.toFixed(2)} m</span>
        </div>
        <input
          id="sw-l"
          type="range"
          min={0.3}
          max={1.0}
          step={0.01}
          value={wp.lengthM}
          onChange={(e) => onChangeParams({ lengthM: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="sw-mu" className="font-medium">Linear Density (μ)</label>
          <span className="font-mono font-semibold">{wp.linearDensityGPerM.toFixed(2)} g/m</span>
        </div>
        <input
          id="sw-mu"
          type="range"
          min={0.4}
          max={3.0}
          step={0.05}
          value={wp.linearDensityGPerM}
          onChange={(e) => onChangeParams({ linearDensityGPerM: Number(e.target.value) })}
          className="w-full"
        />
      </div>
    </div>
  );
};

export function evaluateStandingWaveChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const wp = toWaveParams(params);
  const f1 = Number(metrics.fundamentalHz ?? 0);
  const snapped = Boolean(metrics.isSnapped ?? false);

  const nOk = wp.harmonicN === 1;
  const freqOk = !snapped && Math.abs(f1 - 440) <= 3;
  const safeOk = wp.tensionN <= BREAKING_TENSION_N;
  const passed = nOk && freqOk && safeOk;

  const misses: string[] = [];
  if (!nOk) misses.push(`Set harmonic mode back to the fundamental (n = 1; currently n = ${wp.harmonicN}).`);
  if (!safeOk) misses.push(`Tension ${wp.tensionN.toFixed(0)} N exceeds the ${BREAKING_TENSION_N} N breaking limit.`);
  if (!freqOk) misses.push(`Fundamental frequency is ${f1.toFixed(1)} Hz (target Concert A4: 440 ± 3 Hz).`);

  return {
    passed,
    summary: passed
      ? `Concert A4 locked in safely! At L = ${wp.lengthM.toFixed(2)} m, μ = ${wp.linearDensityGPerM.toFixed(2)} g/m, and T = ${wp.tensionN.toFixed(0)} N, the fundamental rings at ${f1.toFixed(1)} Hz.`
      : 'Either the string snapped, the mode is not n = 1, or the fundamental misses 440 ± 3 Hz.',
    misses,
    reflectionPrompt:
      'Why do piano bass strings use thick copper windings instead of just stretching thin steel wire tighter?',
    expertReasoning:
      'Because pitch scales as √(T/μ), raising pitch one octave requires 4× the tension—while lowering pitch by loosening wire makes it floppy and inharmonic. Raising linear density μ via copper wrapping lowers bass pitch while keeping tension high and uniform across the cast-iron harp.',
  };
}

export const standingWavesPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'physics-standing-waves',
  subject: 'physics',
  name: 'Standing Waves & Harmonics Bench',
  defaultParams: {
    lengthM: 0.65,
    tensionN: 90,
    linearDensityGPerM: 0.5,
    harmonicN: 1,
  },
  computeMetrics: (params) => {
    const m = computeStandingWave(toWaveParams(params));
    return {
      waveSpeedMs: m.waveSpeedMs,
      fundamentalHz: m.fundamentalHz,
      harmonicHz: m.harmonicHz,
      wavelengthM: m.wavelengthM,
      nodesCount: m.nodesCount,
      antinodesCount: m.antinodesCount,
      isSnapped: m.isSnapped,
      noteLabel: m.noteLabel,
      tensionRatioPct: m.tensionRatioPct,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const snapped = Boolean(metrics.isSnapped ?? false);
    const freq = Number(metrics.harmonicHz ?? 0);
    const speed = Number(metrics.waveSpeedMs ?? 0);
    const lam = Number(metrics.wavelengthM ?? 0);
    const note = String(metrics.noteLabel ?? '—');

    return [
      {
        id: 'freq',
        label: 'Frequency (fₙ)',
        value: snapped ? 'SNAP' : freq.toFixed(1),
        unit: snapped ? undefined : 'Hz',
        status: snapped ? 'critical' : Math.abs(freq - 440) <= 3 ? 'nominal' : 'neutral',
        statusLabel: snapped ? 'Broken' : note,
      },
      {
        id: 'speed',
        label: 'Wave Speed (v)',
        value: speed.toFixed(0),
        unit: 'm/s',
        status: 'neutral',
      },
      {
        id: 'wavelength',
        label: 'Wavelength (λₙ)',
        value: lam.toFixed(2),
        unit: 'm',
        status: 'neutral',
      },
      {
        id: 'nodes',
        label: 'Nodes / Antinodes',
        value: `${Number(metrics.nodesCount ?? 2)} / ${Number(metrics.antinodesCount ?? 1)}`,
        status: 'neutral',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateStandingWaveChallenge(params, metrics),
  Component: StandingWavesView,
  ControlsComponent: StandingWavesControls,
};
