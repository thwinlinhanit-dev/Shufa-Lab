export interface TcpParams {
  bdpPackets: number; // link Bandwidth-Delay Product capacity (16..48)
  bufferPackets: number; // router FIFO queue buffer size (4..160)
  initialSsthresh: number; // slow-start threshold (8..48)
  baseRttMs: number; // unloaded propagation RTT (15..60 ms)
}

export interface TcpTick {
  rtt: number;
  cwnd: number;
  ssthresh: number;
  queue: number;
  latencyMs: number;
  delivered: number;
  loss: boolean;
  phase: 'slow-start' | 'aimd' | 'loss';
}

export interface TcpMetrics {
  ticks: TcpTick[];
  utilizationPct: number;
  avgRttMs: number;
  peakRttMs: number;
  lossEvents: number;
  bufferRatioToBdp: number;
  bloatFactor: number;
  regimeLabel: 'Under-buffered' | 'Balanced' | 'Bufferbloat';
}

const TOTAL_TICKS = 160;

export function simulateTcpReno(params: TcpParams): TcpMetrics {
  const bdp = Math.max(10, Math.min(60, Math.round(params.bdpPackets)));
  const buf = Math.max(2, Math.min(180, Math.round(params.bufferPackets)));
  const baseRtt = Math.max(10, Math.min(80, params.baseRttMs));
  const msPerPacket = baseRtt / bdp;

  let cwnd = 1;
  let ssthresh = Math.max(4, Math.min(64, Math.round(params.initialSsthresh)));

  const ticks: TcpTick[] = [];
  let totalDelivered = 0;
  let totalLatency = 0;
  let peakRtt = baseRtt;
  let lossEvents = 0;

  for (let t = 0; t < TOTAL_TICKS; t++) {
    const inFlight = Math.round(cwnd);
    const delivered = Math.min(inFlight, bdp);
    const rawQueue = Math.max(0, inFlight - bdp);
    const loss = rawQueue > buf;
    const queue = Math.min(rawQueue, buf);
    const latencyMs = baseRtt + queue * msPerPacket;

    const phase: TcpTick['phase'] = loss
      ? 'loss'
      : cwnd < ssthresh
      ? 'slow-start'
      : 'aimd';

    ticks.push({
      rtt: t,
      cwnd,
      ssthresh,
      queue,
      latencyMs,
      delivered,
      loss,
      phase,
    });

    totalDelivered += delivered;
    totalLatency += latencyMs;
    if (latencyMs > peakRtt) peakRtt = latencyMs;

    if (loss) {
      lossEvents++;
      ssthresh = Math.max(2, Math.floor(cwnd / 2));
      cwnd = ssthresh;
    } else if (cwnd < ssthresh) {
      // RFC 5681 Slow Start: exponential doubling per RTT
      cwnd = Math.min(cwnd * 2, bdp + buf + 4);
    } else {
      // Congestion Avoidance: AIMD +1 MSS / RTT
      cwnd = cwnd + 1;
    }
  }

  const utilizationPct = (totalDelivered / (TOTAL_TICKS * bdp)) * 100;
  const avgRttMs = totalLatency / TOTAL_TICKS;
  const bloatFactor = peakRtt / baseRtt;
  const bufferRatioToBdp = buf / bdp;

  const regimeLabel: TcpMetrics['regimeLabel'] =
    bloatFactor >= 2.6
      ? 'Bufferbloat'
      : utilizationPct < 72
      ? 'Under-buffered'
      : 'Balanced';

  return {
    ticks,
    utilizationPct,
    avgRttMs,
    peakRttMs: peakRtt,
    lossEvents,
    bufferRatioToBdp,
    bloatFactor,
    regimeLabel,
  };
}
