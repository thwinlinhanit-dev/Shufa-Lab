import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VolumeX } from 'lucide-react';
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
  computeAllFifthErrors,
  computeMusicMetrics,
  EQUAL_FIFTH_SHIFT_CENTS,
  FIFTHS_CIRCLE_LABELS,
  getMidiFrequencyHz,
  MEANTONE_SHIFT_CENTS,
  NOTE_NAMES_SHARP,
  PIANO_KEYS_C4_G5,
  type TuningSystem,
} from './tuningMath';

interface ActiveVoice {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  osc3: OscillatorNode;
  gain: GainNode;
}

const KEYBOARD_TO_MIDI: Record<string, number> = {
  a: 60,
  w: 61,
  s: 62,
  e: 63,
  d: 64,
  f: 65,
  t: 66,
  g: 67,
  y: 68,
  h: 69,
  u: 70,
  j: 71,
  k: 72,
  o: 73,
  l: 74,
  p: 75,
  ';': 76,
};

export const WolfFifthInstrumentView: React.FC<InstrumentViewProps> = ({
  params,
  registerTrigger,
}) => {
  const system = (params.tuningSystem as TuningSystem) || 'pythagorean';
  const shiftCents = Number(params.commaShiftCents ?? 0);
  const scopeMode = (params.scopeMode as 'wave' | 'fft') || 'wave';

  const [activeMidis, setActiveMidis] = useState<number[]>([]);
  const [audioReady, setAudioReady] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const voicesRef = useRef<Map<number, ActiveVoice>>(new Map());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const ensureAudio = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.28;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2800;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;

      master.connect(filter);
      filter.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = master;
      analyserRef.current = analyser;
      setAudioReady(true);
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const stopNote = useCallback((midi: number) => {
    const voice = voicesRef.current.get(midi);
    const ctx = audioCtxRef.current;
    if (voice && ctx) {
      const now = ctx.currentTime;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      window.setTimeout(() => {
        try {
          voice.osc1.stop();
          voice.osc2.stop();
          voice.osc3.stop();
          voice.gain.disconnect();
        } catch {
          // Ignore already stopped
        }
      }, 95);
    }
    voicesRef.current.delete(midi);
    setActiveMidis((prev) => prev.filter((m) => m !== midi));
  }, []);

  const stopAllNotes = useCallback(() => {
    const current = Array.from(voicesRef.current.keys());
    current.forEach((m) => stopNote(m));
  }, [stopNote]);

  const startNote = useCallback(
    (midi: number) => {
      const ctx = ensureAudio();
      const master = masterGainRef.current;
      if (!ctx || !master) return;

      if (voicesRef.current.has(midi)) {
        stopNote(midi);
      }

      const freq = getMidiFrequencyHz(midi, system, shiftCents);
      const now = ctx.currentTime;

      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.45, now + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.24, now + 0.25);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 3, now);

      const g2 = ctx.createGain();
      g2.gain.value = 0.26;
      const g3 = ctx.createGain();
      g3.gain.value = 0.14;

      osc1.connect(noteGain);
      osc2.connect(g2);
      g2.connect(noteGain);
      osc3.connect(g3);
      g3.connect(noteGain);

      noteGain.connect(master);

      osc1.start(now);
      osc2.start(now);
      osc3.start(now);

      voicesRef.current.set(midi, { osc1, osc2, osc3, gain: noteGain });
      setActiveMidis((prev) => (prev.includes(midi) ? prev : [...prev, midi]));
    },
    [ensureAudio, stopNote, system, shiftCents]
  );

  // Update frequency live if user drags tuning slider while notes are held
  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    voicesRef.current.forEach((voice, midi) => {
      const freq = getMidiFrequencyHz(midi, system, shiftCents);
      voice.osc1.frequency.setTargetAtTime(freq, now, 0.02);
      voice.osc2.frequency.setTargetAtTime(freq * 2, now, 0.02);
      voice.osc3.frequency.setTargetAtTime(freq * 3, now, 0.02);
    });
  }, [system, shiftCents]);

  const playChord = useCallback(
    (midis: number[], durationMs = 1500) => {
      stopAllNotes();
      midis.forEach((m) => startNote(m));
      window.setTimeout(() => {
        midis.forEach((m) => stopNote(m));
      }, durationMs);
    },
    [startNote, stopAllNotes, stopNote]
  );

  useEffect(() => {
    registerTrigger('playCG', () => playChord([60, 67], 1500));
    registerTrigger('playCmajor', () => playChord([60, 64, 67], 1600));
    registerTrigger('playWolfFifth', () => playChord([68, 75], 1900));
    registerTrigger('playFsharpMajor', () => playChord([66, 70, 73], 1600));
    registerTrigger('stopAllSound', () => stopAllNotes());
  }, [registerTrigger, playChord, stopAllNotes]);

  // Keyboard support
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      const midi = KEYBOARD_TO_MIDI[e.key.toLowerCase()];
      if (midi !== undefined) {
        startNote(midi);
      }
    };
    const up = (e: KeyboardEvent) => {
      const midi = KEYBOARD_TO_MIDI[e.key.toLowerCase()];
      if (midi !== undefined) {
        stopNote(midi);
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [startNote, stopNote]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopAllNotes();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [stopAllNotes]);

  // HiDPI Oscilloscope / FFT Canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetW = Math.floor(rect.width * dpr);
        const targetH = Math.floor(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      // Grid lines
      ctx2d.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx2d.lineWidth = 1 * dpr;
      ctx2d.beginPath();
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();

      const analyser = analyserRef.current;
      if (analyser && activeMidis.length > 0) {
        if (scopeMode === 'wave') {
          const buffer = new Uint8Array(analyser.fftSize);
          analyser.getByteTimeDomainData(buffer);
          ctx2d.strokeStyle = '#38bdf8';
          ctx2d.lineWidth = 2 * dpr;
          ctx2d.beginPath();
          const sliceWidth = w / buffer.length;
          for (let i = 0; i < buffer.length; i++) {
            const v = buffer[i] / 128.0;
            const y = (v * h) / 2;
            if (i === 0) ctx2d.moveTo(0, y);
            else ctx2d.lineTo(i * sliceWidth, y);
          }
          ctx2d.stroke();
        } else {
          const freqBuf = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteFrequencyData(freqBuf);
          const barCount = 64;
          const barW = w / barCount;
          ctx2d.fillStyle = '#38bdf8';
          for (let i = 0; i < barCount; i++) {
            const val = freqBuf[i * 2] / 255;
            const barH = val * h * 0.9;
            ctx2d.fillRect(i * barW + 1, h - barH, Math.max(1, barW - 2), barH);
          }
        }
      } else {
        // Static synthetic beat preview wave when silent so instrument plate stays informative
        ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx2d.lineWidth = 1.5 * dpr;
        ctx2d.beginPath();
        for (let x = 0; x < w; x += 2) {
          const t = (x / w) * Math.PI * 8;
          const y = h / 2 + Math.sin(t) * Math.sin(t * 0.5) * (h * 0.22);
          if (x === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [activeMidis.length, scopeMode]);

  const fifthErrors = useMemo(() => computeAllFifthErrors(system, shiftCents), [system, shiftCents]);
  const activePitchClasses = useMemo(
    () => new Set(activeMidis.map((m) => ((m % 12) + 12) % 12)),
    [activeMidis]
  );

  const whiteKeys = useMemo(() => PIANO_KEYS_C4_G5.filter((k) => !k.isBlack), []);
  const blackKeys = useMemo(() => PIANO_KEYS_C4_G5.filter((k) => k.isBlack), []);

  // Position black keys relative to white key index
  const blackKeyWhiteOffset: Record<number, number> = {
    61: 0.72,
    63: 1.72,
    66: 3.72,
    68: 4.72,
    70: 5.72,
    73: 7.72,
    75: 8.72,
    78: 10.72,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => playChord([60, 64, 67], 1500)}
            className="rounded-md border border-slate-200 dark:border-[#2a354d] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Play C Major (C–E–G)
          </button>
          <button
            type="button"
            onClick={() => playChord([68, 75], 1900)}
            className="rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 px-3 py-1.5 text-xs font-medium hover:bg-rose-500/20"
          >
            Play Wolf Fifth (G#4–D#5)
          </button>
          <button
            type="button"
            onClick={() => playChord([66, 70, 73], 1500)}
            className="rounded-md border border-slate-200 dark:border-[#2a354d] px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Play F# Major
          </button>
        </div>

        <button
          type="button"
          onClick={stopAllNotes}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-[#2d3954] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1a2234]"
        >
          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Stop Sound</span>
        </button>
      </div>

      {/* Top Row: Circle of Fifths + Oscilloscope/FFT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* SVG Circle of Fifths */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <svg
            viewBox="0 0 260 260"
            className="w-56 h-56 select-none"
            role="img"
            aria-label="Circle of Fifths tuning error diagram"
          >
            <circle
              cx="130"
              cy="130"
              r="98"
              fill="none"
              stroke="currentColor"
              className="text-slate-200 dark:text-[#232c40]"
              strokeWidth="1.5"
            />
            {FIFTHS_CIRCLE_LABELS.map((label, idx) => {
              const angle = ((idx * 30 - 90) * Math.PI) / 180;
              const nextAngle = (((idx + 1) * 30 - 90) * Math.PI) / 180;
              const pc = NOTE_NAMES_SHARP.indexOf(label as (typeof NOTE_NAMES_SHARP)[number]);
              const errInfo = fifthErrors.find((f) => f.rootPc === pc);
              const isWolf = errInfo?.isWolf ?? false;
              const isActive = activePitchClasses.has(pc);

              const x1 = 130 + 98 * Math.cos(angle);
              const y1 = 130 + 98 * Math.sin(angle);
              const x2 = 130 + 98 * Math.cos(nextAngle);
              const y2 = 130 + 98 * Math.sin(nextAngle);

              const lx = 130 + 98 * Math.cos(angle);
              const ly = 130 + 98 * Math.sin(angle);

              return (
                <g key={label}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isWolf ? '#e11d48' : 'rgba(100,116,139,0.28)'}
                    strokeWidth={isWolf ? 4 : 1.5}
                  />
                  <circle
                    cx={lx}
                    cy={ly}
                    r={isActive ? 16 : 13}
                    className={
                      isActive
                        ? 'fill-sky-500 stroke-sky-300'
                        : isWolf
                        ? 'fill-rose-950/80 stroke-rose-500'
                        : 'fill-slate-100 dark:fill-[#161e2e] stroke-slate-300 dark:stroke-[#2b364f]'
                    }
                    strokeWidth="1.5"
                  />
                  <text
                    x={lx}
                    y={ly + 4}
                    textAnchor="middle"
                    className={`font-mono text-[10px] font-semibold ${
                      isActive
                        ? 'fill-white'
                        : isWolf
                        ? 'fill-rose-300'
                        : 'fill-slate-700 dark:fill-slate-200'
                    }`}
                  >
                    {label}
                  </text>
                </g>
              );
            })}
            <text
              x="130"
              y="124"
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
            >
              {system.toUpperCase()}
            </text>
            <text
              x="130"
              y="142"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-slate-100 font-mono text-xs font-semibold"
            >
              {shiftCents.toFixed(2)}¢ / 5th
            </text>
          </svg>
        </div>

        {/* Live Oscilloscope / FFT */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              {audioReady ? 'Web Audio Active' : 'Click or press keys (A–L) to synthesize'}
            </span>
            <span className="font-mono">
              {scopeMode === 'wave' ? 'Oscilloscope (Time)' : 'FFT Spectrum (Frequency)'}
            </span>
          </div>
          <canvas
            ref={canvasRef}
            className="w-full h-40 rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950"
          />
        </div>
      </div>

      {/* Interactive 20-Key Polyphonic Piano (C4-G5) */}
      <div className="space-y-2">
        <div className="relative h-40 w-full select-none rounded-lg border border-slate-300 dark:border-[#232c40] overflow-hidden bg-slate-900">
          {/* White keys */}
          <div className="grid grid-cols-12 h-full">
            {whiteKeys.map((key) => {
              const pressed = activeMidis.includes(key.midi);
              return (
                <button
                  key={key.midi}
                  type="button"
                  onMouseDown={() => startNote(key.midi)}
                  onMouseUp={() => stopNote(key.midi)}
                  onMouseLeave={() => {
                    if (pressed) stopNote(key.midi);
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    startNote(key.midi);
                  }}
                  onTouchEnd={() => stopNote(key.midi)}
                  aria-label={`Play ${key.noteName}`}
                  className={`relative border-r last:border-r-0 border-slate-300 dark:border-slate-700 flex flex-col justify-end items-center pb-2 transition-colors ${
                    pressed
                      ? 'bg-sky-200 dark:bg-sky-400 text-slate-950'
                      : 'bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="font-mono text-[10px] font-semibold">{key.noteName}</span>
                  {key.keyHint && (
                    <span className="font-mono text-[9px] text-slate-400">{key.keyHint}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Black keys */}
          {blackKeys.map((key) => {
            const pressed = activeMidis.includes(key.midi);
            const leftPct = (blackKeyWhiteOffset[key.midi] / whiteKeys.length) * 100;
            const widthPct = (0.58 / whiteKeys.length) * 100;
            return (
              <button
                key={key.midi}
                type="button"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  startNote(key.midi);
                }}
                onMouseUp={(e) => {
                  e.stopPropagation();
                  stopNote(key.midi);
                }}
                onMouseLeave={() => {
                  if (pressed) stopNote(key.midi);
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  startNote(key.midi);
                }}
                onTouchEnd={() => stopNote(key.midi)}
                aria-label={`Play ${key.noteName}`}
                style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                className={`absolute top-0 h-[62%] z-10 rounded-b-md border border-slate-950 flex flex-col justify-end items-center pb-1.5 transition-colors ${
                  pressed
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-200'
                }`}
              >
                <span className="font-mono text-[9px]">{key.noteName.replace('#', '♯')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const WolfFifthControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const system = (params.tuningSystem as TuningSystem) || 'pythagorean';
  const shiftCents = Number(params.commaShiftCents ?? 0);
  const scopeMode = (params.scopeMode as 'wave' | 'fft') || 'wave';

  const systems: { id: TuningSystem; label: string }[] = [
    { id: 'pythagorean', label: 'Pythagorean' },
    { id: 'equal', label: '12-TET Equal' },
    { id: 'just', label: 'Just (C)' },
    { id: 'custom', label: 'Custom Tuner' },
  ];

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Temperament Engine
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {systems.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                const nextShift =
                  s.id === 'equal'
                    ? Number(EQUAL_FIFTH_SHIFT_CENTS.toFixed(3))
                    : s.id === 'pythagorean'
                    ? 0
                    : shiftCents;
                onChangeParams({ tuningSystem: s.id, commaShiftCents: nextShift });
              }}
              className={`rounded-md border px-2.5 py-2 text-xs font-medium text-left transition-colors ${
                system === s.id
                  ? 'border-sky-600 dark:border-sky-400 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200'
                  : 'border-slate-200 dark:border-[#232c40] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1a2234]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="comma-shift-slider" className="font-medium text-slate-700 dark:text-slate-200">
            Fifth Tempering Shift
          </label>
          <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
            {shiftCents.toFixed(2)} cents
          </span>
        </div>
        <input
          id="comma-shift-slider"
          type="range"
          min={-5.5}
          max={0.5}
          step={0.01}
          value={shiftCents}
          onChange={(e) =>
            onChangeParams({
              tuningSystem: 'custom',
              commaShiftCents: Number(e.target.value),
            })
          }
          className="w-full"
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() =>
              onChangeParams({ tuningSystem: 'custom', commaShiftCents: Number(MEANTONE_SHIFT_CENTS.toFixed(3)) })
            }
            className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 font-mono text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Meantone (−5.38¢)
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeParams({ tuningSystem: 'custom', commaShiftCents: Number(EQUAL_FIFTH_SHIFT_CENTS.toFixed(3)) })
            }
            className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 font-mono text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Equal (−1.96¢)
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeParams({ tuningSystem: 'custom', commaShiftCents: 0 })
            }
            className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 font-mono text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Pure 3:2 (0.00¢)
          </button>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Visualizer Mode
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#232c40] p-1 bg-slate-100 dark:bg-[#0d111a]">
          <button
            type="button"
            onClick={() => onChangeParams({ scopeMode: 'wave' })}
            className={`px-3 py-1 text-xs rounded-md ${
              scopeMode === 'wave'
                ? 'bg-white dark:bg-[#1a2234] font-medium'
                : 'text-slate-500'
            }`}
          >
            Oscilloscope
          </button>
          <button
            type="button"
            onClick={() => onChangeParams({ scopeMode: 'fft' })}
            className={`px-3 py-1 text-xs rounded-md ${
              scopeMode === 'fft'
                ? 'bg-white dark:bg-[#1a2234] font-medium'
                : 'text-slate-500'
            }`}
          >
            FFT Spectrum
          </button>
        </div>
      </div>
    </div>
  );
};

export function evaluateWolfFifthChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const system = (params.tuningSystem as TuningSystem) || 'pythagorean';
  const worst = Number(metrics.worstFifthErrorCents ?? 99);
  const passed = worst <= 3.2 && system !== 'just';

  const misses: string[] = [];
  if (system === 'just') {
    misses.push('Just Intonation (C) optimizes C major but still leaves wild fifths in remote keys like D-A or F#-C#.');
  }
  if (worst > 3.2) {
    misses.push(`Worst fifth error is ${worst.toFixed(2)}¢ (target ≤ 3.20¢ across all 12 keys).`);
  }

  return {
    passed,
    summary: passed
      ? `Worst fifth error across all 12 keys is ${worst.toFixed(2)}¢ — well within the 3.20¢ limit, eliminating the Wolf Fifth.`
      : `Current worst fifth error is ${worst.toFixed(2)}¢. Distribute the 23.46¢ Pythagorean comma evenly across the circle of fifths.`,
    misses,
    reflectionPrompt:
      'Why does narrowing every fifth by ~1.96 cents remove the Wolf Fifth while making major thirds slightly sharper than pure 5:4?',
    expertReasoning:
      'Twelve pure 3:2 fifths overshoot 7 octaves by 23.46 cents (3^12 / 2^19). Splitting that closure error evenly across all 12 fifths (-1.955¢ per fifth) yields 12-Tone Equal Temperament—no key has a Wolf Fifth, though every fifth and third is a slight compromise.',
  };
}

export const wolfFifthPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'music-wolf-fifth',
  subject: 'music',
  name: 'Pythagorean Comma & Wolf Fifth Piano',
  defaultParams: {
    tuningSystem: 'pythagorean',
    commaShiftCents: 0,
    scopeMode: 'wave',
  },
  computeMetrics: (params) => {
    const system = (params.tuningSystem as TuningSystem) || 'pythagorean';
    const shift = Number(params.commaShiftCents ?? 0);
    return computeMusicMetrics(system, shift);
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const worstErr = Number(metrics.worstFifthErrorCents ?? 0);
    const wolfBeat = Number(metrics.wolfBeatHz ?? 0);
    const cgErr = Number(metrics.cgErrorCents ?? 0);
    const thirdErr = Number(metrics.cMajorThirdErrorCents ?? 0);

    return [
      {
        id: 'worst-fifth',
        label: `Worst Fifth (${String(metrics.worstFifthLabel ?? '')})`,
        value: worstErr.toFixed(2),
        unit: '¢',
        status: worstErr <= 3.2 ? 'nominal' : worstErr <= 8 ? 'warning' : 'critical',
        statusLabel: worstErr <= 3.2 ? 'Balanced' : worstErr <= 8 ? 'Drifting' : 'Wolf',
      },
      {
        id: 'wolf-beat',
        label: 'G#4–D#5 Beating',
        value: wolfBeat.toFixed(1),
        unit: 'Hz',
        status: wolfBeat < 3 ? 'nominal' : wolfBeat < 8 ? 'warning' : 'critical',
        statusLabel: wolfBeat < 3 ? 'Smooth' : 'Howling',
      },
      {
        id: 'cg-err',
        label: 'C–G Fifth Error',
        value: `${cgErr >= 0 ? '+' : ''}${cgErr.toFixed(2)}`,
        unit: '¢',
        status: 'neutral',
      },
      {
        id: 'third-err',
        label: 'C–E Third vs 5:4',
        value: `${thirdErr >= 0 ? '+' : ''}${thirdErr.toFixed(2)}`,
        unit: '¢',
        status: Math.abs(thirdErr) < 3 ? 'nominal' : 'warning',
        statusLabel: Math.abs(thirdErr) < 3 ? 'Pure' : 'Tempered',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateWolfFifthChallenge(params, metrics),
  Component: WolfFifthInstrumentView,
  ControlsComponent: WolfFifthControls,
};
