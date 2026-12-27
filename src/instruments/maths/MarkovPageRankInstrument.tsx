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
import { NODE_IDS, simulateMarkovPageRank, type MarkovParams } from './markovMath';

function toMarkovParams(p: ParamMap): MarkovParams {
  return {
    dampingAlpha: Number(p.dampingAlpha ?? 0.85),
    spiderTrap: Boolean(p.spiderTrap ?? true),
    steps: Number(p.steps ?? 20),
  };
}

const NODE_POS: Record<number, { x: number; y: number }> = {
  0: { x: 85, y: 60 }, // A
  1: { x: 205, y: 60 }, // B
  2: { x: 205, y: 168 }, // C (trap)
  3: { x: 85, y: 168 }, // D
};

export const MarkovPageRankView: React.FC<InstrumentViewProps> = ({ params, onChangeParams }) => {
  const mp = toMarkovParams(params);
  const m = useMemo(() => simulateMarkovPageRank(mp), [mp]);

  // Directed edges list for SVG arrows
  const edges: Array<[number, number]> = mp.spiderTrap
    ? [[0, 1], [0, 3], [1, 0], [3, 0], [3, 1], [3, 2], [2, 2]]
    : [[0, 1], [0, 3], [1, 0], [3, 0], [3, 1], [3, 2], [2, 0], [2, 1]];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Step {mp.steps} of 25 · Teleport chance = {((1 - mp.dampingAlpha) * 100).toFixed(0)}%
        </div>
        <button
          type="button"
          onClick={() => onChangeParams({ spiderTrap: !mp.spiderTrap })}
          className={`px-3 py-1 rounded-md border text-xs font-medium transition-colors ${
            mp.spiderTrap
              ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#0f141c] text-slate-600 dark:text-slate-300'
          }`}
        >
          {mp.spiderTrap ? 'Node C Spider Trap: ON' : 'Node C Spider Trap: OFF'}
        </button>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3">
        <svg viewBox="0 0 520 226" className="w-full h-auto select-none" role="img" aria-label="4-node Markov graph and stationary probability bars">
          <defs>
            <marker id="mk-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
            </marker>
          </defs>

          {/* Left: Directed Graph */}
          {edges.map(([u, v], idx) => {
            if (u === v) {
              // Self-loop on Node C
              const p = NODE_POS[u];
              return (
                <path
                  key={idx}
                  d={`M ${p.x + 18} ${p.y - 10} C ${p.x + 48} ${p.y - 26}, ${p.x + 48} ${p.y + 26}, ${p.x + 20} ${p.y + 10}`}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="1.8"
                  markerEnd="url(#mk-arrow)"
                />
              );
            }
            const a = NODE_POS[u];
            const b = NODE_POS[v];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const rOff = 24;
            return (
              <line
                key={idx}
                x1={a.x + (dx / len) * rOff}
                y1={a.y + (dy / len) * rOff}
                x2={b.x - (dx / len) * (rOff + 3)}
                y2={b.y - (dy / len) * (rOff + 3)}
                stroke="#475569"
                strokeWidth="1.5"
                markerEnd="url(#mk-arrow)"
              />
            );
          })}

          {NODE_IDS.map((label, idx) => {
            const p = NODE_POS[idx];
            const share = m.distribution[idx];
            const r = 14 + share * 22;
            const isTrap = idx === 2 && mp.spiderTrap;
            return (
              <g key={label}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={isTrap ? 'rgba(244,63,94,0.28)' : 'rgba(56,189,248,0.25)'}
                  stroke={isTrap ? '#f43f5e' : '#38bdf8'}
                  strokeWidth="2"
                />
                <text x={p.x} y={p.y - 1} textAnchor="middle" className="fill-slate-100 font-mono text-xs font-bold">
                  {label}
                </text>
                <text x={p.x} y={p.y + 11} textAnchor="middle" className="fill-slate-300 font-mono text-[8.5px]">
                  {(share * 100).toFixed(1)}%
                </text>
              </g>
            );
          })}

          {/* Right: Stationary Rank Bars */}
          <line x1="274" y1="22" x2="274" y2="200" stroke="#1e293b" strokeWidth="1" />
          <text x="292" y="28" className="fill-slate-300 font-mono text-[9.5px]">Rank Share π({mp.steps})</text>
          {NODE_IDS.map((label, idx) => {
            const pct = m.distribution[idx] * 100;
            const y = 46 + idx * 38;
            const isTrap = idx === 2 && mp.spiderTrap;
            return (
              <g key={`bar-${label}`}>
                <text x="292" y={y + 13} className="fill-slate-300 font-mono text-[10px] font-semibold">Node {label}</text>
                <rect x="346" y={y + 2} width="150" height="14" rx="3" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
                <rect
                  x="346"
                  y={y + 2}
                  width={(pct / 100) * 150}
                  height="14"
                  rx="3"
                  fill={isTrap ? '#f43f5e' : idx === 0 ? '#10b981' : '#38bdf8'}
                />
                <text x="492" y={y + 13} textAnchor="end" className="fill-slate-200 font-mono text-[9px]">
                  {pct.toFixed(1)}%
                </text>
              </g>
            );
          })}
          <text x="292" y="206" className={m.residualL1 <= 0.005 ? 'fill-emerald-400 font-mono text-[8.5px]' : 'fill-amber-400 font-mono text-[8.5px]'}>
            L1 distance from stationary π*: {m.residualL1.toFixed(4)}
          </text>
        </svg>
      </div>
    </div>
  );
};

export const MarkovPageRankControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const mp = toMarkovParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="mk-alpha" className="font-medium">Damping Factor (α)</label><span className="font-mono font-semibold text-sky-600 dark:text-sky-400">{mp.dampingAlpha.toFixed(2)}</span></div>
        <input id="mk-alpha" type="range" min={0.5} max={1.0} step={0.01} value={mp.dampingAlpha} onChange={(e) => onChangeParams({ dampingAlpha: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs"><label htmlFor="mk-steps" className="font-medium">Power Iteration Step (t)</label><span className="font-mono font-semibold">{mp.steps}</span></div>
        <input id="mk-steps" type="range" min={1} max={25} step={1} value={mp.steps} onChange={(e) => onChangeParams({ steps: Number(e.target.value) })} className="w-full" />
      </div>
      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button type="button" onClick={() => onChangeParams({ dampingAlpha: 1.0, spiderTrap: true, steps: 25 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">No Teleport (α=1.0 Trap)</button>
        <button type="button" onClick={() => onChangeParams({ dampingAlpha: 0.85, spiderTrap: true, steps: 25 })} className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]">Google PageRank (0.85)</button>
      </div>
    </div>
  );
};

export function evaluateMarkovChallenge(params: ParamMap, metrics: MetricMap): ChallengeResult {
  const mp = toMarkovParams(params);
  const rankA = Number(metrics.rankAPct ?? 0);
  const trap = Number(metrics.trapCapturedPct ?? 100);
  const res = Number(metrics.residualL1 ?? 1);

  const trapActive = mp.spiderTrap;
  const rankOk = rankA >= 18 && trap <= 56;
  const alphaOk = mp.dampingAlpha >= 0.72 && mp.dampingAlpha <= 0.88;
  const convOk = res <= 0.008;
  const passed = trapActive && rankOk && alphaOk && convOk;

  const misses: string[] = [];
  if (!trapActive) misses.push('Keep Node C Spider Trap ON to test trap resilience.');
  if (!alphaOk) misses.push(`Keep damping factor α inside 0.72–0.88 (currently ${mp.dampingAlpha.toFixed(2)}).`);
  if (!rankOk) misses.push(`Node A holds ${rankA.toFixed(1)}% (target ≥ 18%) and Trap C holds ${trap.toFixed(1)}% (keep ≤ 56%).`);
  if (!convOk) misses.push(`Increase iteration step t until residual L1 ≤ 0.008 (currently ${res.toFixed(4)}).`);

  return {
    passed,
    summary: passed
      ? `Ergodic PageRank restored! With α = ${mp.dampingAlpha.toFixed(2)}, teleportation escapes the C sink so Node A retains ${rankA.toFixed(1)}% rank and converges cleanly (L1 = ${res.toFixed(4)}).`
      : 'Random surfer is still trapped inside Node C, over-damped, or unconverged.',
    misses,
    reflectionPrompt: 'Why did Brin & Page introduce the random surfer teleportation probability (1 − α) = 15% into web ranking?',
    expertReasoning:
      'Pure web hyperlinks form a reducible Markov chain full of dead ends and spider traps that swallow 100% of random walkers at α = 1. Adding uniform teleportation guarantees irreducibility and aperiodicity—making the stationary eigenvector π* strictly unique and rapidly convergent.',
  };
}

export const markovPageRankPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'maths-markov-pagerank',
  subject: 'maths',
  name: 'Markov Chains & PageRank Eigenvector Lab',
  defaultParams: { dampingAlpha: 0.85, spiderTrap: true, steps: 20 },
  computeMetrics: (params) => {
    const m = simulateMarkovPageRank(toMarkovParams(params));
    return {
      rankAPct: m.rankAPct,
      trapCapturedPct: m.trapCapturedPct,
      residualL1: m.residualL1,
      isCollapsedToTrap: m.isCollapsedToTrap,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => [
    { id: 'rank-a', label: 'Node A Rank', value: Number(metrics.rankAPct ?? 0).toFixed(1), unit: '%', status: Number(metrics.rankAPct ?? 0) >= 18 ? 'nominal' : 'warning' },
    { id: 'trap-c', label: 'Node C (Trap)', value: Number(metrics.trapCapturedPct ?? 0).toFixed(1), unit: '%', status: Boolean(metrics.isCollapsedToTrap) ? 'critical' : 'neutral' },
    { id: 'res', label: 'L1 Convergence', value: Number(metrics.residualL1 ?? 0).toFixed(4), status: Number(metrics.residualL1 ?? 1) <= 0.008 ? 'nominal' : 'neutral' },
    { id: 'state', label: 'Chain State', value: Boolean(metrics.isCollapsedToTrap) ? 'Trapped' : 'Ergodic', status: Boolean(metrics.isCollapsedToTrap) ? 'critical' : 'nominal' },
  ],
  evaluateChallenge: (_lessonId, params, metrics) => evaluateMarkovChallenge(params, metrics),
  Component: MarkovPageRankView,
  ControlsComponent: MarkovPageRankControls,
};
