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
  computeBigOOperations,
  computeHalfAdderTruthTable,
  evaluateHalfAdderCircuit,
  isNandOnlyHalfAdder,
  type GateType,
  type HalfAdderWiring,
} from './csModel';

const GATE_OPTIONS: readonly GateType[] = ['NAND', 'AND', 'OR', 'XOR', 'NOR'];

function toWiring(p: ParamMap): HalfAdderWiring {
  return {
    g1: (p.g1 as GateType) || 'AND',
    g2: (p.g2 as GateType) || 'OR',
    g3: (p.g3 as GateType) || 'OR',
    g4: (p.g4 as GateType) || 'XOR',
    g5: (p.g5 as GateType) || 'AND',
    mode: (p.circuitMode as HalfAdderWiring['mode']) || 'nand_topology',
  };
}

export const CsInstrumentView: React.FC<InstrumentViewProps> = ({
  params,
  onChangeParams,
}) => {
  const viewTab = (params.activeTab as 'gates' | 'bigo') || 'gates';
  const inputA = Boolean(params.inputA ?? false);
  const inputB = Boolean(params.inputB ?? true);
  const nItems = Number(params.nItems ?? 1000);
  const brokenHash = Boolean(params.brokenHash ?? false);

  const wiring = toWiring(params);
  const evalNow = evaluateHalfAdderCircuit(wiring, inputA, inputB);
  const truthRows = computeHalfAdderTruthTable(wiring);
  const ops = computeBigOOperations(nItems, brokenHash);
  const maxLogOps = Math.log10(Math.max(10, ops.bubbleSortOps));

  const bigORows = [
    {
      label: brokenHash ? 'O(1) Hash Lookup (COLLISION DEGRADED!)' : 'O(1) Hash Table Lookup',
      ops: ops.hashOps,
      color: brokenHash ? 'bg-rose-500' : 'bg-emerald-500',
    },
    {
      label: 'O(log n) Binary Search',
      ops: ops.binarySearchOps,
      color: 'bg-sky-500',
    },
    {
      label: 'O(n) Linear Scan',
      ops: ops.linearScanOps,
      color: 'bg-amber-500',
    },
    {
      label: 'O(n²) Bubble Sort',
      ops: ops.bubbleSortOps,
      color: 'bg-rose-500',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-[#0d111a] p-1">
          <button
            type="button"
            onClick={() => onChangeParams({ activeTab: 'gates' })}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              viewTab === 'gates'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Logic-Gate Breadboard
          </button>
          <button
            type="button"
            onClick={() => onChangeParams({ activeTab: 'bigo' })}
            className={`px-3 py-1 text-xs font-medium rounded-md ${
              viewTab === 'bigo'
                ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Big-O Operation Race
          </button>
        </div>

        {viewTab === 'gates' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeParams({ inputA: !inputA })}
              className={`rounded-md border px-3 py-1 font-mono text-xs font-semibold ${
                inputA
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-[#2b364f] text-slate-500'
              }`}
            >
              Input A = {inputA ? 1 : 0}
            </button>
            <button
              type="button"
              onClick={() => onChangeParams({ inputB: !inputB })}
              className={`rounded-md border px-3 py-1 font-mono text-xs font-semibold ${
                inputB
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-[#2b364f] text-slate-500'
              }`}
            >
              Input B = {inputB ? 1 : 0}
            </button>
          </div>
        )}
      </div>

      {viewTab === 'gates' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive Breadboard SVG */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-3">
            <svg
              viewBox="0 0 540 280"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Half-adder logic gate breadboard"
            >
              {/* Wires */}
              <g fill="none" strokeWidth="2.5">
                <path d="M 55 75 L 135 120" stroke={inputA ? '#10b981' : '#475569'} />
                <path d="M 55 205 L 135 140" stroke={inputB ? '#10b981' : '#475569'} />
                <path d="M 55 75 L 250 65" stroke={inputA ? '#10b981' : '#475569'} />
                <path d="M 55 205 L 250 215" stroke={inputB ? '#10b981' : '#475569'} />
                {/* G1 output to G2, G3, G5 */}
                <path
                  d="M 195 130 L 250 85"
                  stroke={evalNow.intermediates[0] ? '#38bdf8' : '#475569'}
                />
                <path
                  d="M 195 130 L 250 195"
                  stroke={evalNow.intermediates[0] ? '#38bdf8' : '#475569'}
                />
                <path
                  d="M 195 130 L 365 215"
                  stroke={evalNow.intermediates[0] ? '#38bdf8' : '#475569'}
                />
                {/* G2, G3 to G4 (Sum) */}
                <path
                  d="M 310 75 L 365 95"
                  stroke={evalNow.intermediates[1] ? '#38bdf8' : '#475569'}
                />
                <path
                  d="M 310 205 L 365 115"
                  stroke={evalNow.intermediates[2] ? '#38bdf8' : '#475569'}
                />
                {/* Outputs */}
                <path d="M 425 105 L 485 105" stroke={evalNow.sum ? '#10b981' : '#475569'} />
                <path d="M 425 215 L 485 215" stroke={evalNow.carry ? '#10b981' : '#475569'} />
              </g>

              {/* Input Nodes */}
              <circle cx="45" cy="75" r="16" fill={inputA ? '#059669' : '#1e293b'} stroke="#94a3b8" />
              <text x="45" y="79" textAnchor="middle" className="fill-white font-mono text-xs font-bold">
                A:{inputA ? 1 : 0}
              </text>
              <circle cx="45" cy="205" r="16" fill={inputB ? '#059669' : '#1e293b'} stroke="#94a3b8" />
              <text x="45" y="209" textAnchor="middle" className="fill-white font-mono text-xs font-bold">
                B:{inputB ? 1 : 0}
              </text>

              {/* 5 Gate Chips */}
              {[
                { id: 'G1', x: 135, y: 110, gate: wiring.g1, out: evalNow.intermediates[0] },
                { id: 'G2', x: 250, y: 55, gate: wiring.g2, out: evalNow.intermediates[1] },
                { id: 'G3', x: 250, y: 185, gate: wiring.g3, out: evalNow.intermediates[2] },
                { id: 'G4', x: 365, y: 85, gate: wiring.g4, out: evalNow.sum },
                { id: 'G5', x: 365, y: 195, gate: wiring.g5, out: evalNow.carry },
              ].map((g) => (
                <g key={g.id}>
                  <rect
                    x={g.x}
                    y={g.y}
                    width="60"
                    height="40"
                    rx="6"
                    fill="#111827"
                    stroke={g.out ? '#38bdf8' : '#334155'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={g.x + 30}
                    y={g.y + 17}
                    textAnchor="middle"
                    className="fill-slate-400 font-mono text-[9px]"
                  >
                    {g.id}
                  </text>
                  <text
                    x={g.x + 30}
                    y={g.y + 31}
                    textAnchor="middle"
                    className="fill-slate-100 font-mono text-[11px] font-semibold"
                  >
                    {g.gate}
                  </text>
                </g>
              ))}

              {/* Output LEDs */}
              <rect x="480" y="88" width="52" height="34" rx="6" fill={evalNow.sum ? '#059669' : '#1e293b'} />
              <text x="506" y="109" textAnchor="middle" className="fill-white font-mono text-[11px] font-bold">
                S={evalNow.sum ? 1 : 0}
              </text>
              <rect x="480" y="198" width="52" height="34" rx="6" fill={evalNow.carry ? '#059669' : '#1e293b'} />
              <text x="506" y="219" textAnchor="middle" className="fill-white font-mono text-[11px] font-bold">
                C={evalNow.carry ? 1 : 0}
              </text>
            </svg>
          </div>

          {/* Live 4-Row Truth Table */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-[#232c40] overflow-hidden">
            <table className="w-full text-xs font-mono">
              <thead className="bg-slate-100 dark:bg-[#0d111a] text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-2.5 py-2 text-left">A</th>
                  <th className="px-2.5 py-2 text-left">B</th>
                  <th className="px-2.5 py-2 text-left">Sum</th>
                  <th className="px-2.5 py-2 text-left">Carry</th>
                  <th className="px-2.5 py-2 text-right">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1c2436]">
                {truthRows.map((row, idx) => {
                  const isCurrent = row.a === (inputA ? 1 : 0) && row.b === (inputB ? 1 : 0);
                  return (
                    <tr
                      key={idx}
                      className={isCurrent ? 'bg-sky-500/10 font-semibold' : ''}
                    >
                      <td className="px-2.5 py-2">{row.a}</td>
                      <td className="px-2.5 py-2">{row.b}</td>
                      <td className="px-2.5 py-2">
                        {row.sum} <span className="text-slate-400">({row.expectedSum})</span>
                      </td>
                      <td className="px-2.5 py-2">
                        {row.carry} <span className="text-slate-400">({row.expectedCarry})</span>
                      </td>
                      <td
                        className={`px-2.5 py-2 text-right ${
                          row.correct
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {row.correct ? '● OK' : '✖ Err'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-4">
          <div className="flex items-center justify-between text-xs text-slate-300 font-mono">
            <span>Input Size: n = {ops.n.toLocaleString()} items</span>
            <span>Log10 Operation Scale</span>
          </div>
          <div className="space-y-3">
            {bigORows.map((row) => {
              const pct = Math.max(4, (Math.log10(Math.max(1, row.ops)) / maxLogOps) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono text-slate-200">
                    <span>{row.label}</span>
                    <span>{row.ops.toLocaleString()} ops</span>
                  </div>
                  <div className="h-3 rounded bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${row.color} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const CsControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const wiring = toWiring(params);
  const nItems = Number(params.nItems ?? 1000);
  const brokenHash = Boolean(params.brokenHash ?? false);

  const gateSlots: { key: 'g1' | 'g2' | 'g3' | 'g4' | 'g5'; label: string }[] = [
    { key: 'g1', label: 'Gate G1 (A, B)' },
    { key: 'g2', label: 'Gate G2 (A, G1)' },
    { key: 'g3', label: 'Gate G3 (B, G1)' },
    { key: 'g4', label: 'Gate G4 -> Sum' },
    { key: 'g5', label: 'Gate G5 -> Carry' },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Breadboard Gate Slots
        </div>
        <div className="grid grid-cols-1 gap-2">
          {gateSlots.map((slot) => (
            <div key={slot.key} className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor={`slot-${slot.key}`} className="text-slate-600 dark:text-slate-300">
                {slot.label}
              </label>
              <select
                id={`slot-${slot.key}`}
                value={wiring[slot.key]}
                onChange={(e) =>
                  onChangeParams({
                    circuitMode: 'nand_topology',
                    [slot.key]: e.target.value,
                  })
                }
                className="rounded-md border border-slate-200 dark:border-[#232c40] bg-white dark:bg-[#141a28] px-2.5 py-1 font-mono text-xs"
              >
                {GATE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() =>
              onChangeParams({
                circuitMode: 'nand_topology',
                g1: 'NAND',
                g2: 'NAND',
                g3: 'NAND',
                g4: 'NAND',
                g5: 'NAND',
              })
            }
            className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Set All to NAND
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeParams({
                circuitMode: 'nand_topology',
                g1: 'AND',
                g2: 'OR',
                g3: 'OR',
                g4: 'XOR',
                g5: 'AND',
              })
            }
            className="rounded border border-slate-200 dark:border-[#232c40] px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
          >
            Reset Mixed Gates
          </button>
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <div className="flex justify-between text-xs">
          <label htmlFor="bigo-n" className="font-medium">Big-O Scale (n)</label>
          <span className="font-mono font-semibold">{nItems.toLocaleString()}</span>
        </div>
        <input
          id="bigo-n"
          type="range"
          min={10}
          max={100000}
          step={10}
          value={nItems}
          onChange={(e) => onChangeParams({ nItems: Number(e.target.value) })}
          className="w-full"
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-medium">Break Hash Function</span>
          <button
            type="button"
            onClick={() => onChangeParams({ activeTab: 'bigo', brokenHash: !brokenHash })}
            className={`rounded-md border px-3 py-1 text-xs font-medium ${
              brokenHash
                ? 'border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                : 'border-slate-200 dark:border-[#232c40] text-slate-500'
            }`}
          >
            {brokenHash ? 'Collisions Active' : 'Healthy Hash'}
          </button>
        </div>
      </div>
    </div>
  );
};

export function evaluateCsChallenge(params: ParamMap): ChallengeResult {
  const wiring = toWiring(params);
  const rows = computeHalfAdderTruthTable(wiring);
  const truthOk = rows.every((r) => r.correct);
  const nandOnly = isNandOnlyHalfAdder(wiring);

  const misses: string[] = [];
  if (!truthOk) {
    misses.push('Truth table does not yet match a Half-Adder (Sum = A XOR B, Carry = A AND B) across all 4 rows.');
  }
  const nonNand = (['g1', 'g2', 'g3', 'g4', 'g5'] as const).filter((k) => wiring[k] !== 'NAND');
  if (nonNand.length > 0) {
    misses.push(`Gates ${nonNand.map((k) => k.toUpperCase()).join(', ')} are not NAND. Use NAND gates only.`);
  }

  return {
    passed: nandOnly,
    summary: nandOnly
      ? 'All 5 gates are NAND and all 4 binary addition rows (0+0, 0+1, 1+0, 1+1) produce exact Sum & Carry outputs.'
      : 'Half-Adder must pass all 4 truth-table rows using NAND gates exclusively.',
    misses,
    reflectionPrompt:
      'Why is NAND called a universal gate, and why do real silicon fabs prefer building entire CPUs from NAND/NOR primitives?',
    expertReasoning:
      'NAND is functionally complete: tying inputs together yields NOT, inverting NAND yields AND, and 4 NANDs form XOR (G1=A NAND B, G2=A NAND G1, G3=B NAND G1, G4=G2 NAND G3). Inverting G1 with G5 produces Carry = A AND B.',
  };
}

export const csGatesBigOPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'cs-gates-and-complexity',
  subject: 'cs',
  name: 'Logic-Gate Breadboard & Big-O Race',
  defaultParams: {
    activeTab: 'gates',
    inputA: false,
    inputB: true,
    g1: 'AND',
    g2: 'OR',
    g3: 'OR',
    g4: 'XOR',
    g5: 'AND',
    circuitMode: 'nand_topology',
    nItems: 1000,
    brokenHash: false,
  },
  computeMetrics: (params) => {
    const wiring = toWiring(params);
    const rows = computeHalfAdderTruthTable(wiring);
    const passingRows = rows.filter((r) => r.correct).length;
    const ops = computeBigOOperations(Number(params.nItems ?? 1000), Boolean(params.brokenHash ?? false));
    const nandOnly = isNandOnlyHalfAdder(wiring);

    return {
      passingRows,
      nandOnly,
      hashOps: ops.hashOps,
      binarySearchOps: ops.binarySearchOps,
      bubbleSortOps: ops.bubbleSortOps,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const passing = Number(metrics.passingRows ?? 0);
    const nandOnly = Boolean(metrics.nandOnly ?? false);
    const hashOps = Number(metrics.hashOps ?? 1);
    const bubbleOps = Number(metrics.bubbleSortOps ?? 1);

    return [
      {
        id: 'truth-rows',
        label: 'Truth Table Match',
        value: `${passing} / 4`,
        status: passing === 4 ? 'nominal' : passing >= 2 ? 'warning' : 'critical',
        statusLabel: passing === 4 ? 'Exact' : 'Mismatch',
      },
      {
        id: 'nand-check',
        label: 'Universal Gate Mode',
        value: nandOnly ? '5 NAND' : 'Mixed',
        status: nandOnly ? 'nominal' : 'neutral',
        statusLabel: nandOnly ? 'Complete' : undefined,
      },
      {
        id: 'hash-ops',
        label: 'Hash Lookup Ops',
        value: hashOps.toLocaleString(),
        status: hashOps === 1 ? 'nominal' : 'critical',
        statusLabel: hashOps === 1 ? 'O(1)' : 'O(n) Collision',
      },
      {
        id: 'sort-ops',
        label: 'Bubble Sort Ops',
        value: bubbleOps.toLocaleString(),
        status: 'neutral',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params) => evaluateCsChallenge(params),
  Component: CsInstrumentView,
  ControlsComponent: CsControls,
};
