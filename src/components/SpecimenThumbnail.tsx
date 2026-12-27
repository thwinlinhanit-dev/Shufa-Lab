import React from 'react';
import type { Subject } from '../core/types';

interface SpecimenThumbnailProps {
  subject: Subject;
  lessonId?: string;
  className?: string;
}

const GOLDEN_DOTS = Array.from({ length: 68 }, (_, i) => {
  const n = i + 1;
  const r = Math.sqrt(n / 68) * 40;
  const theta = (n * 137.507764 * Math.PI) / 180;
  return {
    n,
    x: 160 + r * Math.cos(theta),
    y: 52 + r * Math.sin(theta),
    size: 1.5 + (n / 68) * 1.4,
    opacity: 0.4 + (n / 68) * 0.58,
  };
});

export const SpecimenThumbnail: React.FC<SpecimenThumbnailProps> = ({
  subject,
  lessonId,
  className = '',
}) => {
  const customArtwork =
    lessonId === 'biology/lotka-volterra' ||
    lessonId === 'biology/enzyme-kinetics' ||
    lessonId === 'chemistry/acid-base-titration' ||
    lessonId === 'chemistry/ideal-vs-real-gas' ||
    lessonId === 'physics/standing-waves-harmonics' ||
    lessonId === 'physics/damped-oscillator' ||
    lessonId === 'finance/order-book-liquidity' ||
    lessonId === 'finance/options-payoff-greeks' ||
    lessonId === 'cs/tcp-congestion-control' ||
    lessonId === 'cs/bloom-filter-hashing' ||
    lessonId === 'maths/epsilon-delta-limits' ||
    lessonId === 'maths/bayes-base-rate' ||
    lessonId === 'music/overtone-series-timbre' ||
    lessonId === 'music/polyrhythm-euclidean' ||
    lessonId === 'art/perspective-vanishing-points' ||
    lessonId === 'art/bezier-easing-motion' ||
    lessonId === 'physics/rc-filter-bode' ||
    lessonId === 'chemistry/nernst-electrochemistry' ||
    lessonId === 'biology/hardy-weinberg-selection' ||
    lessonId === 'maths/markov-pagerank' ||
    lessonId === 'cs/cache-locality-hierarchy' ||
    lessonId === 'finance/capm-efficient-frontier' ||
    lessonId === 'music/just-intonation-chords' ||
    lessonId === 'art/halftone-dithering' ||
    lessonId === 'physics/carnot-heat-engine' ||
    lessonId === 'chemistry/arrhenius-catalysis' ||
    lessonId === 'biology/hodgkin-huxley-action-potential' ||
    lessonId === 'maths/central-limit-theorem' ||
    lessonId === 'cs/raft-quorum-consensus' ||
    lessonId === 'finance/kelly-criterion-ruin' ||
    lessonId === 'music/nyquist-aliasing-sampling' ||
    lessonId === 'art/wcag-apca-contrast';

  return (
    <div
      className={`relative h-[108px] w-full overflow-hidden border-b border-slate-200/80 dark:border-[#1e2635] bg-[#f4f6fa] dark:bg-[#0b0f16] ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 108"
        className="w-full h-full select-none"
        preserveAspectRatio="xMidYMid slice"
      >
        {lessonId === 'biology/lotka-volterra' && (
          <g>
            <line x1="28" y1="88" x2="294" y2="88" className="stroke-slate-300/60 dark:stroke-slate-700/60" strokeWidth="1" />
            <rect x="28" y="80" width="266" height="8" fill="rgba(244,63,94,0.16)" />
            <path
              d="M 28 60 Q 62 12, 98 54 T 168 62 T 236 52 T 294 58"
              fill="none"
              stroke="#10b981"
              strokeWidth="2.1"
            />
            <path
              d="M 28 72 Q 74 26, 114 64 T 186 70 T 254 62 T 294 68"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="1.9"
            />
            <text x="290" y="18" textAnchor="end" className="fill-rose-500 font-mono text-[7.5px]">
              Hopf limit cycle
            </text>
          </g>
        )}

        {lessonId === 'chemistry/acid-base-titration' && (
          <g>
            <rect x="28" y="28" width="264" height="16" fill="rgba(236,72,153,0.18)" />
            <rect x="52" y="14" width="90" height="78" fill="rgba(56,189,248,0.08)" />
            <line x1="160" y1="14" x2="160" y2="92" stroke="#10b981" strokeDasharray="3 3" strokeWidth="1" />
            <path
              d="M 28 78 C 82 68, 134 62, 152 54 C 158 50, 160 36, 168 28 C 194 20, 240 18, 292 16"
              fill="none"
              stroke="#e2e8f0"
              className="stroke-slate-700 dark:stroke-slate-200"
              strokeWidth="2.2"
            />
            <circle cx="96" cy="64" r="3" fill="#38bdf8" />
            <circle cx="160" cy="40" r="3.6" fill="#10b981" />
            <text x="166" y="42" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">
              pH 8.72
            </text>
          </g>
        )}

        {lessonId === 'physics/standing-waves-harmonics' && (
          <g>
            <line x1="28" y1="54" x2="292" y2="54" className="stroke-slate-300/60 dark:stroke-slate-700/60" strokeDasharray="3 3" strokeWidth="1" />
            <path
              d={Array.from({ length: 61 }, (_, i) => {
                const u = i / 60;
                const x = 28 + u * 264;
                const y = 54 - Math.sin(3 * Math.PI * u) * 32;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.2"
            />
            <path
              d={Array.from({ length: 61 }, (_, i) => {
                const u = i / 60;
                const x = 28 + u * 264;
                const y = 54 + Math.sin(3 * Math.PI * u) * 32;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              opacity="0.45"
            />
            {[0, 1, 2, 3].map((k) => (
              <circle key={k} cx={28 + (k / 3) * 264} cy="54" r="3.2" fill="#10b981" />
            ))}
            <text x="290" y="18" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">
              n = 3 · 4× T/octave
            </text>
          </g>
        )}

        {lessonId === 'finance/order-book-liquidity' && (
          <g>
            <path d="M 152 88 L 128 74 L 100 58 L 68 38 L 32 18 L 32 88 Z" fill="rgba(16,185,129,0.22)" />
            <path d="M 152 88 L 128 74 L 100 58 L 68 38 L 32 18" fill="none" stroke="#10b981" strokeWidth="2.2" />
            <path d="M 168 88 L 194 74 L 222 56 L 254 36 L 288 18 L 288 88 Z" fill="rgba(244,63,94,0.22)" />
            <path d="M 168 88 L 194 74 L 222 56 L 254 36 L 288 18" fill="none" stroke="#f43f5e" strokeWidth="2.2" />
            <line x1="160" y1="14" x2="160" y2="88" className="stroke-slate-400/70" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="214" y1="14" x2="214" y2="88" stroke="#38bdf8" strokeWidth="1.6" />
            <circle cx="222" cy="56" r="3" fill="#f59e0b" />
            <text x="218" y="22" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">VWAP</text>
          </g>
        )}

        {lessonId === 'cs/tcp-congestion-control' && (
          <g>
            <line x1="28" y1="62" x2="292" y2="62" stroke="#10b981" strokeDasharray="3 3" strokeWidth="1" opacity="0.7" />
            <path
              d="M 28 84 L 44 82 L 54 74 L 62 42 L 88 26 L 88 56 L 138 24 L 138 56 L 188 22 L 188 54 L 238 20 L 238 52 L 292 26"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.1"
            />
            {[88, 138, 188, 238].map((x, idx) => (
              <circle key={x} cx={x} cy={26 - idx * 2} r="3" fill="#f43f5e" />
            ))}
            <text x="290" y="92" textAnchor="end" className="fill-amber-600 dark:fill-amber-400 font-mono text-[7.5px]">
              AIMD sawtooth · BDP
            </text>
          </g>
        )}

        {lessonId === 'maths/epsilon-delta-limits' && (
          <g>
            <rect x="28" y="34" width="264" height="36" fill="rgba(16,185,129,0.14)" />
            <rect x="128" y="12" width="64" height="84" fill="rgba(245,158,11,0.14)" />
            <rect x="128" y="34" width="64" height="36" fill="none" stroke="#10b981" strokeWidth="1.4" />
            <path d="M 38 92 Q 160 66, 282 14" fill="none" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="2.1" />
            <circle cx="160" cy="52" r="4" fill="var(--panel-bg)" stroke="#38bdf8" strokeWidth="2" />
            <text x="34" y="30" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">L ± ε</text>
            <text x="160" y="98" textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 font-mono text-[7.5px]">a ± δ</text>
          </g>
        )}

        {lessonId === 'music/overtone-series-timbre' && (
          <g>
            {[1, 0.55, 0.38, 0.28, 0.2, 0.14].map((a, i) => (
              <rect
                key={i}
                x={38 + i * 42}
                y={88 - a * 62}
                width="28"
                height={a * 62}
                rx="2"
                fill={i % 2 === 0 ? '#38bdf8' : '#10b981'}
                opacity="0.85"
              />
            ))}
            <text x="292" y="20" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">H1–H6 Fourier</text>
          </g>
        )}

        {lessonId === 'music/polyrhythm-euclidean' && (
          <g transform="translate(160,54)">
            <circle r="36" fill="none" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
            <polygon points="0,-36 31,18 -31,18" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" strokeWidth="1.6" />
            {[0, 3, 6].map((idx) => {
              const a = (idx / 8) * Math.PI * 2 - Math.PI / 2;
              return <circle key={idx} cx={Math.cos(a) * 36} cy={Math.sin(a) * 36} r="4" fill="#10b981" />;
            })}
            <text y="3" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[7.5px]">E(3,8)</text>
          </g>
        )}

        {lessonId === 'art/perspective-vanishing-points' && (
          <g>
            <line x1="0" y1="54" x2="320" y2="54" className="stroke-slate-400/50" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="40" y1="54" x2="160" y2="26" stroke="#38bdf8" strokeWidth="1" opacity="0.5" />
            <line x1="40" y1="54" x2="160" y2="86" stroke="#38bdf8" strokeWidth="1" opacity="0.5" />
            <line x1="280" y1="54" x2="160" y2="26" stroke="#f59e0b" strokeWidth="1" opacity="0.5" />
            <line x1="280" y1="54" x2="160" y2="86" stroke="#f59e0b" strokeWidth="1" opacity="0.5" />
            <polygon points="160,26 206,42 206,72 160,86 114,72 114,42" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" strokeWidth="1.8" />
            <line x1="160" y1="26" x2="160" y2="86" stroke="#e2e8f0" className="stroke-slate-700 dark:stroke-slate-200" strokeWidth="1.8" />
            <circle cx="40" cy="54" r="3" fill="#38bdf8" />
            <circle cx="280" cy="54" r="3" fill="#f59e0b" />
          </g>
        )}

        {lessonId === 'art/bezier-easing-motion' && (
          <g>
            <rect x="108" y="16" width="104" height="76" fill="none" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1" />
            <line x1="108" y1="92" x2="132" y2="16" stroke="#f59e0b" strokeWidth="1.2" opacity="0.7" />
            <line x1="212" y1="16" x2="152" y2="16" stroke="#10b981" strokeWidth="1.2" opacity="0.7" />
            <path d="M 108 92 C 132 16, 152 16, 212 16" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
            <circle cx="132" cy="16" r="3.5" fill="#f59e0b" />
            <circle cx="152" cy="16" r="3.5" fill="#10b981" />
          </g>
        )}

        {lessonId === 'biology/enzyme-kinetics' && (
          <g>
            <line x1="34" y1="22" x2="288" y2="22" stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.6" />
            <path d="M 34 90 Q 70 28, 288 26" fill="none" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="1.6" />
            <path d="M 34 90 Q 120 34, 288 28" fill="none" stroke="#10b981" strokeWidth="2.3" />
            <path d="M 34 90 Q 110 56, 288 54" fill="none" stroke="#f43f5e" strokeWidth="2" />
            <text x="286" y="16" textAnchor="end" className="fill-amber-500 font-mono text-[7.5px]">Vmax</text>
          </g>
        )}

        {lessonId === 'chemistry/ideal-vs-real-gas' && (
          <g>
            <path d="M 48 16 Q 92 72, 288 84" fill="none" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="1.6" />
            <path d="M 56 16 Q 82 88, 128 70 Q 178 62, 288 86" fill="none" stroke="#38bdf8" strokeWidth="2.3" />
            <text x="286" y="20" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">Van der Waals Z</text>
          </g>
        )}

        {lessonId === 'physics/damped-oscillator' && (
          <g>
            <line x1="28" y1="54" x2="292" y2="54" className="stroke-slate-400/50" strokeDasharray="3 3" strokeWidth="1" />
            <path d="M 28 18 Q 52 96, 84 42 Q 114 34, 144 60 Q 186 52, 292 54" fill="none" stroke="#38bdf8" strokeWidth="2.2" />
            <path d="M 28 18 Q 100 50, 292 54" fill="none" stroke="#10b981" strokeWidth="1.8" strokeDasharray="3 2" />
          </g>
        )}

        {lessonId === 'finance/options-payoff-greeks' && (
          <g>
            <line x1="28" y1="68" x2="292" y2="68" className="stroke-slate-400/50" strokeDasharray="3 3" strokeWidth="1" />
            <path d="M 28 84 L 160 84 L 264 16" fill="none" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="1.7" />
            <path d="M 28 82 Q 160 76, 264 18" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
            <circle cx="160" cy="70" r="3.2" fill="#10b981" />
          </g>
        )}

        {lessonId === 'cs/bloom-filter-hashing' && (
          <g>
            {Array.from({ length: 32 }, (_, i) => {
              const col = i % 16;
              const row = Math.floor(i / 16);
              const on = (i * 7 + row * 3) % 5 < 2;
              return (
                <rect
                  key={i}
                  x={32 + col * 16}
                  y={36 + row * 20}
                  width="12"
                  height="14"
                  rx="2"
                  fill={on ? '#38bdf8' : 'rgba(51,65,85,0.4)'}
                />
              );
            })}
            <text x="288" y="24" textAnchor="end" className="fill-amber-500 font-mono text-[7.5px]">p ≈ (1−e^−kn/m)^k</text>
          </g>
        )}

        {lessonId === 'maths/bayes-base-rate' && (
          <g>
            <rect x="34" y="34" width="44" height="38" rx="3" fill="#10b981" />
            <rect x="82" y="34" width="204" height="38" rx="3" fill="#f43f5e" />
            <text x="56" y="56" textAnchor="middle" className="fill-slate-950 font-mono text-[8px] font-bold">16%</text>
            <text x="184" y="56" textAnchor="middle" className="fill-white font-mono text-[8px] font-bold">84% FALSE ALARM</text>
            <text x="286" y="24" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 font-mono text-[7.5px]">1% Base Rate</text>
          </g>
        )}

        {lessonId === 'physics/rc-filter-bode' && (
          <g>
            <line x1="28" y1="28" x2="292" y2="28" className="stroke-slate-300/60 dark:stroke-slate-700/60" strokeDasharray="3 3" strokeWidth="1" />
            <path d="M 28 28 L 154 28 L 292 86" fill="none" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.2" />
            <path d="M 28 28 C 110 28, 136 32, 154 38 C 176 46, 224 64, 292 88" fill="none" stroke="#38bdf8" strokeWidth="2.3" />
            <circle cx="154" cy="38" r="3.5" fill="#10b981" />
            <text x="288" y="20" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">
              fc · −20 dB/dec
            </text>
          </g>
        )}

        {lessonId === 'chemistry/nernst-electrochemistry' && (
          <g>
            <rect x="64" y="26" width="54" height="58" rx="3" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="1.5" />
            <rect x="202" y="26" width="54" height="58" rx="3" fill="rgba(16,185,129,0.16)" stroke="#10b981" strokeWidth="1.5" />
            <path d="M 106 40 L 106 20 L 214 20 L 214 40" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
            <line x1="84" y1="18" x2="84" y2="74" stroke="#64748b" strokeWidth="5" />
            <line x1="236" y1="18" x2="236" y2="74" stroke="#d97706" strokeWidth="5" />
            <text x="160" y="64" textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 font-mono text-[8px] font-bold">
              E° − (RT/nF) ln Q
            </text>
          </g>
        )}

        {lessonId === 'biology/hardy-weinberg-selection' && (
          <g>
            <line x1="28" y1="86" x2="292" y2="86" className="stroke-slate-300/60 dark:stroke-slate-700/60" strokeWidth="1" />
            <line x1="28" y1="54" x2="292" y2="54" stroke="#10b981" strokeDasharray="3 3" strokeWidth="1.2" opacity="0.7" />
            <path d="M 28 30 Q 120 48, 292 54" fill="none" stroke="#10b981" strokeWidth="2.2" />
            <path d="M 28 30 L 68 42 L 110 38 L 154 58 L 198 48 L 246 60 L 292 52" fill="none" stroke="#f59e0b" strokeWidth="1.8" />
            <text x="288" y="20" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">
              p² + 2pq + q² = 1
            </text>
          </g>
        )}

        {lessonId === 'maths/markov-pagerank' && (
          <g>
            <line x1="74" y1="30" x2="174" y2="30" stroke="#64748b" strokeWidth="1.4" />
            <line x1="74" y1="30" x2="74" y2="78" stroke="#64748b" strokeWidth="1.4" />
            <line x1="74" y1="78" x2="174" y2="78" stroke="#64748b" strokeWidth="1.4" />
            <circle cx="74" cy="30" r="10" fill="rgba(16,185,129,0.28)" stroke="#10b981" strokeWidth="2" />
            <circle cx="174" cy="30" r="8" fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth="1.6" />
            <circle cx="74" cy="78" r="8" fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth="1.6" />
            <circle cx="174" cy="78" r="13" fill="rgba(244,63,94,0.28)" stroke="#f43f5e" strokeWidth="2" />
            <text x="290" y="54" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[8px]">
              π = αPπ + (1−α)/N
            </text>
          </g>
        )}

        {lessonId === 'cs/cache-locality-hierarchy' && (
          <g>
            {Array.from({ length: 16 }, (_, i) => (
              <rect
                key={i}
                x={32 + i * 16}
                y="34"
                width="13"
                height="16"
                rx="2"
                fill={i === 0 ? '#f43f5e' : '#10b981'}
              />
            ))}
            {Array.from({ length: 16 }, (_, i) => (
              <rect
                key={`b-${i}`}
                x={32 + i * 16}
                y="56"
                width="13"
                height="16"
                rx="2"
                fill={i % 4 === 0 ? '#f43f5e' : '#f59e0b'}
                opacity="0.85"
              />
            ))}
            <text x="288" y="24" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">
              64B Cache Line · Stride-1
            </text>
          </g>
        )}

        {lessonId === 'finance/capm-efficient-frontier' && (
          <g>
            <path d="M 102 82 C 88 54, 152 24, 276 20" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
            <line x1="48" y1="84" x2="220" y2="18" stroke="#10b981" strokeDasharray="3 3" strokeWidth="1.5" />
            <circle cx="140" cy="48" r="4" fill="#10b981" />
            <circle cx="192" cy="46" r="3.5" fill="#f43f5e" />
            <text x="286" y="88" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">
              Markowitz CAL · Sharpe
            </text>
          </g>
        )}

        {lessonId === 'music/just-intonation-chords' && (
          <g>
            <line x1="28" y1="54" x2="292" y2="54" className="stroke-slate-300/60 dark:stroke-slate-700/60" strokeWidth="1" />
            <path
              d={Array.from({ length: 65 }, (_, i) => {
                const u = i / 64;
                const x = 28 + u * 264;
                const env = Math.abs(Math.cos(Math.PI * 2.5 * u));
                const y = 54 - env * 32;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
            />
            <line x1="28" y1="22" x2="292" y2="22" stroke="#10b981" strokeWidth="1.8" strokeDasharray="4 3" />
            <text x="288" y="92" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">
              4:5:6 Beatless vs 81:80
            </text>
          </g>
        )}

        {lessonId === 'art/halftone-dithering' && (
          <g>
            {Array.from({ length: 24 }, (_, idx) => {
              const col = idx % 8;
              const row = Math.floor(idx / 8);
              const white = (col + row * 2) % 3 === 0 || col > 4 + (row % 2);
              return (
                <rect
                  key={idx}
                  x={44 + col * 12}
                  y={26 + row * 18}
                  width="10"
                  height="15"
                  fill={white ? '#f8fafc' : '#0f172a'}
                  stroke="#334155"
                  strokeWidth="0.6"
                />
              );
            })}
            <defs>
              <radialGradient id="dither-ball" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#0f172a" />
              </radialGradient>
            </defs>
            <circle cx="228" cy="54" r="26" fill="url(#dither-ball)" stroke="#475569" strokeWidth="1" />
            <text x="288" y="94" textAnchor="end" className="fill-slate-500 dark:fill-slate-400 font-mono text-[7.5px]">
              1-bit Floyd-Steinberg
            </text>
          </g>
        )}

        {lessonId === 'physics/carnot-heat-engine' && (
          <g>
            <path d="M 60 22 Q 112 40, 168 48 L 210 82 Q 144 76, 86 68 Z" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="2.1" />
            <rect x="228" y="24" width="60" height="14" rx="2" fill="#f59e0b" />
            <rect x="228" y="46" width="38" height="14" rx="2" fill="#10b981" />
            <rect x="228" y="68" width="22" height="14" rx="2" fill="#38bdf8" opacity="0.8" />
            <text x="288" y="96" textAnchor="end" className="fill-amber-500 font-mono text-[7.5px]">ηC = 1 − TC/TH</text>
          </g>
        )}

        {lessonId === 'chemistry/arrhenius-catalysis' && (
          <g>
            <path d="M 32 76 Q 110 76, 152 16 Q 194 90, 288 90" fill="none" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.5" />
            <path d="M 32 76 Q 110 76, 152 44 Q 194 90, 288 90" fill="none" stroke="#10b981" strokeWidth="2.4" />
            <text x="286" y="22" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">Catalyst −ΔEa · ΔH const</text>
          </g>
        )}

        {lessonId === 'biology/hodgkin-huxley-action-potential' && (
          <g>
            <line x1="28" y1="68" x2="292" y2="68" stroke="#f59e0b" strokeDasharray="3 3" strokeWidth="1" opacity="0.6" />
            <path d="M 28 76 L 76 76 L 88 64 L 100 18 L 112 88 Q 130 92, 160 76 L 196 76 L 208 64 L 220 20 L 232 88 Q 252 90, 292 76" fill="none" stroke="#38bdf8" strokeWidth="2.2" />
            <text x="288" y="22" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">+38 mV · Na⁺ / K⁺ Gates</text>
          </g>
        )}

        {lessonId === 'maths/central-limit-theorem' && (
          <g>
            {Array.from({ length: 13 }, (_, i) => {
              const x = 44 + i * 18;
              const z = (i - 6) / 2.4;
              const h = Math.exp(-0.5 * z * z) * 62;
              return <rect key={i} x={x} y={88 - h} width="14" height={h} rx="1.5" fill="#38bdf8" opacity="0.72" />;
            })}
            <path d="M 40 88 Q 108 86, 159 22 Q 210 86, 280 88" fill="none" stroke="#10b981" strokeWidth="2" />
            <text x="288" y="20" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[7.5px]">SD ∝ 1/√n · Bell Limit</text>
          </g>
        )}

        {lessonId === 'cs/raft-quorum-consensus' && (
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle
                key={i}
                cx={68 + i * 46}
                cy="38"
                r="13"
                fill={i < 3 ? 'rgba(16,185,129,0.22)' : i === 3 ? 'rgba(245,158,11,0.22)' : 'rgba(244,63,94,0.22)'}
                stroke={i < 3 ? '#10b981' : i === 3 ? '#f59e0b' : '#f43f5e'}
                strokeWidth="1.8"
              />
            ))}
            <rect x="44" y="68" width="140" height="10" rx="2" fill="#38bdf8" opacity="0.85" />
            <rect x="136" y="82" width="140" height="10" rx="2" fill="#10b981" opacity="0.85" />
            <text x="288" y="62" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7.5px]">W + R &gt; N</text>
          </g>
        )}

        {lessonId === 'finance/kelly-criterion-ruin' && (
          <g>
            <line x1="34" y1="68" x2="286" y2="68" className="stroke-slate-400/50" strokeDasharray="3 3" strokeWidth="1" />
            <path d="M 34 68 Q 112 12, 184 68 T 286 96" fill="none" stroke="#38bdf8" strokeWidth="2.3" />
            <circle cx="110" cy="36" r="4" fill="#10b981" />
            <circle cx="228" cy="84" r="4" fill="#f43f5e" />
            <text x="110" y="24" textAnchor="middle" className="fill-emerald-500 font-mono text-[7.5px]">f* Peak</text>
            <text x="286" y="22" textAnchor="end" className="fill-rose-500 font-mono text-[7.5px]">Overbet Ruin</text>
          </g>
        )}

        {lessonId === 'music/nyquist-aliasing-sampling' && (
          <g>
            <path
              d={Array.from({ length: 61 }, (_, i) => {
                const u = i / 60;
                const x = 28 + u * 264;
                const y = 54 - Math.sin(u * Math.PI * 10) * 28;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeDasharray="3 2"
              strokeWidth="1.4"
              opacity="0.6"
            />
            <path
              d={Array.from({ length: 61 }, (_, i) => {
                const u = i / 60;
                const x = 28 + u * 264;
                const y = 54 - Math.sin(u * Math.PI * 2) * 28;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.2"
            />
            {[0, 0.167, 0.333, 0.5, 0.667, 0.833, 1].map((u) => (
              <circle key={u} cx={28 + u * 264} cy={54 - Math.sin(u * Math.PI * 2) * 28} r="3.2" fill="#fbbf24" />
            ))}
            <text x="288" y="18" textAnchor="end" className="fill-rose-500 font-mono text-[7.5px]">fs &lt; 2f Foldback</text>
          </g>
        )}

        {lessonId === 'art/wcag-apca-contrast' && (
          <g>
            <rect x="34" y="22" width="116" height="64" rx="4" fill="#d9e0ea" stroke="#94a3b8" strokeWidth="1" />
            <text x="92" y="54" textAnchor="middle" className="font-sans text-lg font-bold" fill="#18202c">Aa</text>
            <text x="92" y="72" textAnchor="middle" className="font-mono text-[7.5px]" fill="#18202c">12.4:1 AAA</text>
            <rect x="170" y="22" width="116" height="64" rx="4" fill="#111827" stroke="#334155" strokeWidth="1" />
            <text x="228" y="54" textAnchor="middle" className="font-sans text-lg font-bold" fill="#1d4ed8">Aa</text>
            <text x="228" y="72" textAnchor="middle" className="font-mono text-[7.5px]" fill="#60a5fa">2.3:1 FAIL</text>
          </g>
        )}

        {!customArtwork && subject === 'music' && (
          <g>
            {/* Subtle harmonic baseline */}
            <line x1="20" y1="54" x2="300" y2="54" className="stroke-slate-300/60 dark:stroke-slate-700/60" strokeWidth="1" />
            {/* Beating waveform */}
            <path
              d={Array.from({ length: 80 }, (_, i) => {
                const x = 18 + i * 3.5;
                const env = Math.sin((i / 79) * Math.PI * 2);
                const y = 54 + Math.sin(i * 0.65) * env * 28;
                return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              className="stroke-sky-500/80 dark:stroke-sky-400/85"
              strokeWidth="1.6"
            />
            {/* Circle of fifths node ring */}
            <g transform="translate(160, 54)">
              <circle r="34" fill="var(--panel-bg)" className="stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.2" />
              <path d="M 0 -34 A 34 34 0 0 1 17 -29.4" fill="none" stroke="#f43f5e" strokeWidth="4" strokeLinecap="round" />
              {Array.from({ length: 12 }, (_, idx) => {
                const a = ((idx * 30 - 90) * Math.PI) / 180;
                return (
                  <circle
                    key={idx}
                    cx={Math.cos(a) * 34}
                    cy={Math.sin(a) * 34}
                    r={idx === 0 || idx === 1 ? 3 : 1.8}
                    className={
                      idx === 0
                        ? 'fill-rose-500'
                        : idx === 1
                        ? 'fill-rose-500'
                        : 'fill-slate-400 dark:fill-slate-500'
                    }
                  />
                );
              })}
              <text y="3" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono text-[8px]">
                −23.5¢
              </text>
            </g>
          </g>
        )}

        {!customArtwork && subject === 'biology' && (
          <g>
            {/* Pulmonary lung arcs */}
            <path
              d="M 122 22 C 84 26, 72 62, 84 86 C 92 96, 118 92, 126 78"
              fill="none"
              className="stroke-sky-500/45 dark:stroke-sky-400/40"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <path
              d="M 198 22 C 236 26, 248 62, 236 86 C 228 96, 202 92, 194 78"
              fill="none"
              className="stroke-sky-500/45 dark:stroke-sky-400/40"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            {/* Coronal RV (thin) vs LV (thick) */}
            <path
              d="M 134 32 C 122 54, 130 82, 160 92 L 160 36 Z"
              fill="rgba(56,189,248,0.16)"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M 162 36 L 162 92 C 194 82, 200 54, 188 32 Z"
              fill="rgba(244,63,94,0.16)"
              stroke="#f43f5e"
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <text x="116" y="60" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[8px]">
              RV 4mm
            </text>
            <text x="208" y="60" textAnchor="start" className="fill-rose-600 dark:fill-rose-400 font-mono text-[8px]">
              LV 11mm
            </text>
          </g>
        )}

        {!customArtwork && subject === 'finance' && (
          <g>
            {/* Grid */}
            <line x1="36" y1="86" x2="288" y2="86" className="stroke-slate-300/70 dark:stroke-slate-700/70" strokeWidth="1" />
            <line x1="36" y1="54" x2="288" y2="54" className="stroke-slate-300/35 dark:stroke-slate-700/40" strokeWidth="1" strokeDasharray="3 3" />
            {/* Shaded fee drag wedge */}
            <path
              d="M 36 86 Q 170 76, 288 18 L 288 46 Q 170 80, 36 86 Z"
              fill="rgba(244,63,94,0.18)"
            />
            {/* Gross curve */}
            <path d="M 36 86 Q 170 76, 288 18" fill="none" stroke="#38bdf8" strokeWidth="2.2" />
            {/* Net curve */}
            <path d="M 36 86 Q 170 80, 288 46" fill="none" stroke="#10b981" strokeWidth="2.2" />
            <text x="284" y="14" textAnchor="end" className="fill-sky-600 dark:fill-sky-400 font-mono text-[8px]">
              Gross
            </text>
            <text x="284" y="60" textAnchor="end" className="fill-emerald-600 dark:fill-emerald-400 font-mono text-[8px]">
              −34.5% fee
            </text>
          </g>
        )}

        {!customArtwork && subject === 'cs' && (
          <g>
            {/* Left: NAND wiring motif */}
            <g transform="translate(26, 18)">
              <path d="M 10 18 L 42 28 M 10 54 L 42 44 M 72 36 L 96 18 M 72 36 L 96 54" fill="none" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.5" />
              <rect x="42" y="20" width="32" height="32" rx="4" fill="var(--panel-bg)" className="stroke-sky-500/80" strokeWidth="1.4" />
              <text x="58" y="39" textAnchor="middle" className="fill-sky-600 dark:fill-sky-400 font-mono text-[7px] font-semibold">
                NAND
              </text>
              <circle cx="10" cy="18" r="3" fill="#10b981" />
              <circle cx="10" cy="54" r="3" className="fill-slate-400 dark:fill-slate-600" />
            </g>
            {/* Right: Big-O bars */}
            <g transform="translate(174, 24)">
              {[
                { label: 'O(1)', w: 18, color: '#10b981', y: 0 },
                { label: 'O(lg n)', w: 40, color: '#38bdf8', y: 16 },
                { label: 'O(n)', w: 72, color: '#f59e0b', y: 32 },
                { label: 'O(n²)', w: 108, color: '#f43f5e', y: 48 },
              ].map((b) => (
                <g key={b.label}>
                  <rect x="0" y={b.y} width={b.w} height="7" rx="2" fill={b.color} opacity="0.88" />
                </g>
              ))}
            </g>
          </g>
        )}

        {!customArtwork && subject === 'art' && (
          <g>
            {/* Additive vs Subtractive Venn motifs */}
            <g transform="translate(96, 54)">
              <circle cx="-16" cy="0" r="24" fill="#3b82f6" opacity="0.55" />
              <circle cx="16" cy="0" r="24" fill="#eab308" opacity="0.55" />
              <ellipse cx="0" cy="0" rx="9" ry="18" fill="#10b981" opacity="0.8" />
            </g>
            {/* Luminance scale strip */}
            <g transform="translate(184, 34)">
              {['#0f172a', '#334155', '#64748b', '#94a3b8', '#e2e8f0'].map((hex, i) => (
                <rect
                  key={hex}
                  x={i * 19}
                  y={0}
                  width="16"
                  height="38"
                  rx="2"
                  fill={hex}
                  className="stroke-slate-300/60 dark:stroke-slate-700/60"
                  strokeWidth="0.8"
                />
              ))}
              <text x="46" y="51" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono text-[7px]">
                WCAG 4.5:1
              </text>
            </g>
          </g>
        )}

        {!customArtwork && subject === 'chemistry' && (
          <g>
            <line x1="36" y1="88" x2="286" y2="88" className="stroke-slate-300/70 dark:stroke-slate-700/70" strokeWidth="1" />
            {/* Yield decay */}
            <path d="M 36 22 C 110 24, 180 62, 286 82" fill="none" stroke="#38bdf8" strokeWidth="2" />
            {/* Rate climb */}
            <path d="M 36 84 C 130 82, 190 36, 286 20" fill="none" stroke="#f59e0b" strokeWidth="2" />
            {/* Net output peak */}
            <path d="M 36 86 C 110 82, 140 24, 172 34 C 212 46, 244 74, 286 82" fill="none" stroke="#10b981" strokeWidth="2.4" />
            <circle cx="168" cy="34" r="4" fill="#10b981" stroke="var(--panel-bg)" strokeWidth="1.5" />
            <line x1="168" y1="18" x2="168" y2="88" className="stroke-slate-400/50" strokeWidth="1" strokeDasharray="3 3" />
          </g>
        )}

        {!customArtwork && subject === 'physics' && (
          <g>
            <rect x="0" y="54" width="320" height="54" fill="rgba(16,185,129,0.08)" />
            <line x1="0" y1="54" x2="320" y2="54" className="stroke-slate-400/70 dark:stroke-slate-600/80" strokeWidth="1.2" />
            <line x1="160" y1="12" x2="160" y2="96" className="stroke-slate-400/40" strokeWidth="1" strokeDasharray="3 3" />
            {/* Incident ray */}
            <line x1="78" y1="12" x2="160" y2="54" stroke="#38bdf8" strokeWidth="2.4" />
            {/* Reflected ray */}
            <line x1="160" y1="54" x2="242" y2="12" stroke="#f59e0b" strokeWidth="1.8" opacity="0.7" />
            {/* Refracted ray */}
            <line x1="160" y1="54" x2="210" y2="98" stroke="#10b981" strokeWidth="2.4" />
            <text x="168" y="24" className="fill-amber-500 font-mono text-[8px]">θB</text>
          </g>
        )}

        {!customArtwork && subject === 'maths' && (
          <g>
            <circle cx="160" cy="52" r="43" fill="none" className="stroke-slate-300/40 dark:stroke-slate-700/50" strokeWidth="0.9" />
            {GOLDEN_DOTS.map((d) => (
              <circle
                key={d.n}
                cx={d.x}
                cy={d.y}
                r={d.size}
                fill={`hsl(${38 + (d.n / 68) * 165}, 82%, 58%)`}
                opacity={d.opacity}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};
