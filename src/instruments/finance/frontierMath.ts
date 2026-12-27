export interface FrontierParams {
  stockPct: number; // 0..100
  bondPct: number; // 0..100 (goldPct = max(0, 100 - stock - bond), normalized if sum > 100)
  stockBondCorr: number; // -0.6..+0.85
}

export interface FrontierMetrics {
  wStock: number;
  wBond: number;
  wGold: number;
  expectedReturnPct: number;
  volatilityPct: number;
  sharpeRatio: number;
  minVarVolatilityPct: number;
  frontierCurve: Array<{ vol: number; ret: number; wStock: number }>;
  gmvPoint: { vol: number; ret: number };
}

const RET_STOCK = 10.0;
const SIG_STOCK = 17.5;
const RET_BOND = 5.2;
const SIG_BOND = 6.0;
const RET_GOLD = 7.4;
const SIG_GOLD = 11.5;
const RISK_FREE = 2.0;

// Fixed structural correlations of Gold with Stocks & Bonds (crisis hedge asymmetry)
const CORR_STOCK_GOLD = -0.18;
const CORR_BOND_GOLD = 0.05;

function portfolioStats(ws: number, wb: number, wg: number, rhoSB: number) {
  const ret = ws * RET_STOCK + wb * RET_BOND + wg * RET_GOLD;
  const varP =
    ws * ws * SIG_STOCK * SIG_STOCK +
    wb * wb * SIG_BOND * SIG_BOND +
    wg * wg * SIG_GOLD * SIG_GOLD +
    2 * ws * wb * SIG_STOCK * SIG_BOND * rhoSB +
    2 * ws * wg * SIG_STOCK * SIG_GOLD * CORR_STOCK_GOLD +
    2 * wb * wg * SIG_BOND * SIG_GOLD * CORR_BOND_GOLD;
  const vol = Math.sqrt(Math.max(0.0001, varP));
  const sharpe = (ret - RISK_FREE) / vol;
  return { ret, vol, sharpe };
}

export function computeEfficientFrontier(params: FrontierParams): FrontierMetrics {
  const rawS = Math.max(0, Math.min(100, params.stockPct));
  const rawB = Math.max(0, Math.min(100, params.bondPct));
  const sumSB = rawS + rawB;
  const wStock = sumSB > 100 ? rawS / sumSB : rawS / 100;
  const wBond = sumSB > 100 ? rawB / sumSB : rawB / 100;
  const wGold = Math.max(0, 1 - wStock - wBond);

  const rhoSB = Math.max(-0.7, Math.min(0.92, params.stockBondCorr));
  const cur = portfolioStats(wStock, wBond, wGold, rhoSB);

  // Sweep 2-asset Stock/Bond frontier for clean visual hyperbola
  const frontierCurve: FrontierMetrics['frontierCurve'] = [];
  let gmv = { vol: 999, ret: 0 };
  for (let i = 0; i <= 40; i++) {
    const ws = i / 40;
    const wb = 1 - ws;
    const st = portfolioStats(ws, wb, 0, rhoSB);
    frontierCurve.push({ vol: st.vol, ret: st.ret, wStock: ws });
    if (st.vol < gmv.vol) gmv = { vol: st.vol, ret: st.ret };
  }

  return {
    wStock,
    wBond,
    wGold,
    expectedReturnPct: cur.ret,
    volatilityPct: cur.vol,
    sharpeRatio: cur.sharpe,
    minVarVolatilityPct: gmv.vol,
    frontierCurve,
    gmvPoint: gmv,
  };
}
