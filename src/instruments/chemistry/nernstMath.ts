export type CellMode = 'daniell' | 'concentration';

export interface NernstParams {
  cellMode: CellMode;
  anodeLogM: number; // log10([Anode ion M]) (-3.5..0.3)
  cathodeLogM: number; // log10([Cathode ion M]) (-3.5..0.3)
  temperatureK: number; // 273..350 K
}

export interface NernstMetrics {
  eStandardV: number;
  electronsN: number;
  anodeM: number;
  cathodeM: number;
  reactionQ: number;
  logQ: number;
  voltageV: number;
  deltaGKJ: number;
  slopeMvPerDecade: number;
  isSpontaneous: boolean;
  sweepCurve: Array<{ logQ: number; voltageV: number }>;
}

const R_JOULES = 8.31446;
const FARADAY = 96485.3;

export function computeNernstCell(params: NernstParams): NernstMetrics {
  const e0 = params.cellMode === 'daniell' ? 1.1 : 0.0;
  const n = 2;
  const T = Math.max(260, Math.min(373, params.temperatureK));
  const anodeLog = Math.max(-4, Math.min(0.5, params.anodeLogM));
  const cathodeLog = Math.max(-4, Math.min(0.5, params.cathodeLogM));

  const anodeM = Math.pow(10, anodeLog);
  const cathodeM = Math.pow(10, cathodeLog);
  const logQ = anodeLog - cathodeLog;
  const reactionQ = Math.pow(10, logQ);

  const slopeMvPerDecade = ((R_JOULES * T * Math.LN10) / (n * FARADAY)) * 1000;
  const voltageV = e0 - (slopeMvPerDecade / 1000) * logQ;
  const deltaGKJ = (-n * FARADAY * voltageV) / 1000;

  const sweepCurve: NernstMetrics['sweepCurve'] = [];
  for (let lq = -4; lq <= 4; lq += 0.25) {
    sweepCurve.push({
      logQ: lq,
      voltageV: e0 - (slopeMvPerDecade / 1000) * lq,
    });
  }

  return {
    eStandardV: e0,
    electronsN: n,
    anodeM,
    cathodeM,
    reactionQ,
    logQ,
    voltageV,
    deltaGKJ,
    slopeMvPerDecade,
    isSpontaneous: voltageV > 0.001,
    sweepCurve,
  };
}
