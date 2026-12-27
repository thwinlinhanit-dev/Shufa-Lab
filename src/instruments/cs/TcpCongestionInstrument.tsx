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
import { simulateTcpReno, type TcpParams } from './tcpMath';

function toTcpParams(p: ParamMap): TcpParams {
  return {
    bdpPackets: Number(p.bdpPackets ?? 24),
    bufferPackets: Number(p.bufferPackets ?? 24),
    initialSsthresh: Number(p.initialSsthresh ?? 24),
    baseRttMs: Number(p.baseRttMs ?? 30),
  };
}

export const TcpCongestionView: React.FC<InstrumentViewProps> = ({ params }) => {
  const tp = toTcpParams(params);
  const sim = useMemo(() => simulateTcpReno(tp), [tp]);

  const w = 520;
  const hTop = 148;
  const hBot = 112;
  const padL = 44;
  const padR = 16;
  const plotW = w - padL - padR;

  const maxCwnd = Math.max(
    tp.bdpPackets + tp.bufferPackets + 6,
    ...sim.ticks.map((t) => t.cwnd),
    40
  );
  const maxRtt = Math.max(tp.baseRttMs * 2.5, sim.peakRttMs * 1.1, 80);

  const tx = (rtt: number) => padL + (rtt / 159) * plotW;
  const cwndY = (val: number) => 16 + (hTop - 36) * (1 - val / maxCwnd);
  const rttY = (val: number) => 14 + (hBot - 34) * (1 - val / maxRtt);

  const cwndPath = sim.ticks
    .map((t, i) => `${i === 0 ? 'M' : 'L'} ${tx(t.rtt).toFixed(1)} ${cwndY(t.cwnd).toFixed(1)}`)
    .join(' ');
  const ssthreshPath = sim.ticks
    .map((t, i) => `${i === 0 ? 'M' : 'L'} ${tx(t.rtt).toFixed(1)} ${cwndY(t.ssthresh).toFixed(1)}`)
    .join(' ');
  const rttPath = sim.ticks
    .map((t, i) => `${i === 0 ? 'M' : 'L'} ${tx(t.rtt).toFixed(1)} ${rttY(t.latencyMs).toFixed(1)}`)
    .join(' ');
  const rttFill = `${rttPath} L ${tx(159).toFixed(1)} ${rttY(tp.baseRttMs).toFixed(1)} L ${tx(0).toFixed(1)} ${rttY(tp.baseRttMs).toFixed(1)} Z`;

  return (
    <div className="space-y-3">
      {/* Top chart: cwnd & ssthresh sawtooth */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3 space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
          <span>Congestion Window (cwnd) &amp; ssthresh (packets)</span>
          <span className="text-sky-300">Pipe + Buffer = {tp.bdpPackets + tp.bufferPackets} pkts</span>
        </div>
        <svg
          viewBox={`0 0 ${w} ${hTop}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="TCP congestion window sawtooth chart showing slow start, AIMD, and packet drops"
        >
          {/* Pipe capacity BDP band */}
          <line
            x1={padL}
            y1={cwndY(tp.bdpPackets)}
            x2={w - padR}
            y2={cwndY(tp.bdpPackets)}
            stroke="#10b981"
            strokeDasharray="4 4"
            strokeWidth="1"
            opacity="0.7"
          />
          <text x={w - padR - 4} y={cwndY(tp.bdpPackets) - 4} textAnchor="end" className="fill-emerald-400 font-mono text-[8.5px]">
            BDP ({tp.bdpPackets})
          </text>

          {/* Drop ceiling */}
          <line
            x1={padL}
            y1={cwndY(tp.bdpPackets + tp.bufferPackets)}
            x2={w - padR}
            y2={cwndY(tp.bdpPackets + tp.bufferPackets)}
            stroke="#f43f5e"
            strokeDasharray="3 3"
            strokeWidth="1"
            opacity="0.65"
          />
          <text x={padL + 4} y={Math.max(11, cwndY(tp.bdpPackets + tp.bufferPackets) - 3)} className="fill-rose-400 font-mono text-[8.5px]">
            Queue Overflow Drop
          </text>

          {/* ssthresh */}
          <path d={ssthreshPath} fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.85" />
          {/* cwnd */}
          <path d={cwndPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />

          {/* Loss dots */}
          {sim.ticks.map(
            (t) =>
              t.loss && (
                <circle key={t.rtt} cx={tx(t.rtt)} cy={cwndY(t.cwnd)} r="3.8" fill="#f43f5e" stroke="#020617" strokeWidth="1.2" />
              )
          )}

          <text x={padL - 6} y={cwndY(maxCwnd) + 4} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
            {Math.round(maxCwnd)}
          </text>
          <text x={padL - 6} y={cwndY(0) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
            0
          </text>
        </svg>
      </div>

      {/* Bottom chart: RTT latency & Bufferbloat */}
      <div className="rounded-lg border border-slate-200 dark:border-[#1e2635] bg-slate-950 p-3 space-y-1">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
          <span>Observed Round-Trip Latency (RTT ms) — Queueing Bloat</span>
          <span className={sim.bloatFactor >= 2.6 ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
            {sim.bloatFactor.toFixed(1)}× base RTT
          </span>
        </div>
        <svg
          viewBox={`0 0 ${w} ${hBot}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Round-trip latency chart highlighting router bufferbloat spikes"
        >
          {/* Base RTT baseline */}
          <line
            x1={padL}
            y1={rttY(tp.baseRttMs)}
            x2={w - padR}
            y2={rttY(tp.baseRttMs)}
            stroke="#475569"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          <path d={rttFill} fill={sim.bloatFactor >= 2.6 ? 'rgba(244,63,94,0.28)' : 'rgba(245,158,11,0.22)'} />
          <path d={rttPath} fill="none" stroke={sim.bloatFactor >= 2.6 ? '#f43f5e' : '#f59e0b'} strokeWidth="2" />

          <text x={padL - 6} y={rttY(maxRtt) + 4} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
            {Math.round(maxRtt)}ms
          </text>
          <text x={padL - 6} y={rttY(tp.baseRttMs) + 3} textAnchor="end" className="fill-slate-400 font-mono text-[8.5px]">
            {tp.baseRttMs}ms
          </text>
          {[0, 40, 80, 120, 159].map((tick) => (
            <text key={tick} x={tx(tick)} y={hBot - 4} textAnchor="middle" className="fill-slate-500 font-mono text-[8.5px]">
              RTT {tick}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
};

export const TcpCongestionControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const tp = toTcpParams(params);
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="tcp-buf" className="font-medium">Router Buffer Size</label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {tp.bufferPackets} packets
          </span>
        </div>
        <input
          id="tcp-buf"
          type="range"
          min={4}
          max={160}
          step={2}
          value={tp.bufferPackets}
          onChange={(e) => onChangeParams({ bufferPackets: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="tcp-ssthresh" className="font-medium">Initial ssthresh</label>
          <span className="font-mono font-semibold">{tp.initialSsthresh} pkts</span>
        </div>
        <input
          id="tcp-ssthresh"
          type="range"
          min={8}
          max={48}
          step={2}
          value={tp.initialSsthresh}
          onChange={(e) => onChangeParams({ initialSsthresh: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="tcp-bdp" className="font-medium">Link Capacity (BDP)</label>
          <span className="font-mono font-semibold">{tp.bdpPackets} pkts</span>
        </div>
        <input
          id="tcp-bdp"
          type="range"
          min={16}
          max={48}
          step={2}
          value={tp.bdpPackets}
          onChange={(e) => onChangeParams({ bdpPackets: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-[#1c2436]">
        <button
          type="button"
          onClick={() => onChangeParams({ bufferPackets: 20, initialSsthresh: 24, bdpPackets: 24 })}
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Right-Sized (~1× BDP)
        </button>
        <button
          type="button"
          onClick={() => onChangeParams({ bufferPackets: 150, initialSsthresh: 24, bdpPackets: 24 })}
          className="rounded border border-slate-200 dark:border-[#232c40] px-2.5 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-[#1a2234]"
        >
          Bloated Router (150 pkts)
        </button>
      </div>
    </div>
  );
};

export function evaluateTcpChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const tp = toTcpParams(params);
  const util = Number(metrics.utilizationPct ?? 0);
  const avgRtt = Number(metrics.avgRttMs ?? 999);
  const peakRtt = Number(metrics.peakRttMs ?? 999);

  const bdpOk = tp.bdpPackets >= 20;
  const utilOk = util >= 82;
  const latencyOk = avgRtt <= 52 && peakRtt <= 65;
  const passed = bdpOk && utilOk && latencyOk;

  const misses: string[] = [];
  if (!bdpOk) misses.push('Keep link BDP ≥ 20 packets.');
  if (!utilOk) misses.push(`Link utilization is ${util.toFixed(1)}% (target ≥ 82%).`);
  if (!latencyOk) {
    misses.push(`Latency is too high (avg ${avgRtt.toFixed(0)} ms, peak ${peakRtt.toFixed(0)} ms; targets ≤ 52 / ≤ 65 ms).`);
  }

  return {
    passed,
    summary: passed
      ? `Balanced router queue! At ${tp.bufferPackets} packets buffer, throughput hits ${util.toFixed(1)}% while average RTT stays snappy at ${avgRtt.toFixed(1)} ms (peak ${peakRtt.toFixed(0)} ms).`
      : 'Queue sizing still wastes throughput or creates excessive queueing latency.',
    misses,
    reflectionPrompt:
      'Why did adding massive memory buffers to consumer Wi-Fi routers make video calls laggy instead of faster?',
    expertReasoning:
      'Loss-based TCP Reno keeps accelerating cwnd until a packet drops. An oversized buffer absorbs thousands of extra packets silently, keeping the link 100% full while multiplying queueing delay by 5–10×—without transferring a single extra byte per second (Bufferbloat).',
  };
}

export const tcpCongestionPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'cs-tcp-aimd',
  subject: 'cs',
  name: 'TCP Reno AIMD & Bufferbloat Simulator',
  defaultParams: {
    bdpPackets: 24,
    bufferPackets: 24,
    initialSsthresh: 24,
    baseRttMs: 30,
  },
  computeMetrics: (params) => {
    const m = simulateTcpReno(toTcpParams(params));
    return {
      utilizationPct: m.utilizationPct,
      avgRttMs: m.avgRttMs,
      peakRttMs: m.peakRttMs,
      lossEvents: m.lossEvents,
      bloatFactor: m.bloatFactor,
      regimeLabel: m.regimeLabel,
    };
  },
  formatTelemetry: (_params, metrics): TelemetryMetric[] => {
    const util = Number(metrics.utilizationPct ?? 0);
    const avg = Number(metrics.avgRttMs ?? 30);
    const peak = Number(metrics.peakRttMs ?? 30);
    const regime = String(metrics.regimeLabel ?? 'Balanced');

    return [
      {
        id: 'regime',
        label: 'Queue Regime',
        value: regime,
        status: regime === 'Bufferbloat' ? 'critical' : regime === 'Under-buffered' ? 'warning' : 'nominal',
      },
      {
        id: 'util',
        label: 'Link Utilization',
        value: util.toFixed(1),
        unit: '%',
        status: util >= 82 ? 'nominal' : 'warning',
      },
      {
        id: 'avg-rtt',
        label: 'Avg RTT Latency',
        value: avg.toFixed(1),
        unit: 'ms',
        status: avg <= 52 ? 'nominal' : avg <= 85 ? 'warning' : 'critical',
      },
      {
        id: 'peak-rtt',
        label: 'Peak RTT',
        value: peak.toFixed(0),
        unit: 'ms',
        status: peak <= 65 ? 'nominal' : peak <= 105 ? 'warning' : 'critical',
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateTcpChallenge(params, metrics),
  Component: TcpCongestionView,
  ControlsComponent: TcpCongestionControls,
};
