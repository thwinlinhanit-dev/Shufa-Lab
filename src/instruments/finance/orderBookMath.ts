export type OrderSide = 'buy' | 'sell';

export interface OrderBookParams {
  side: OrderSide;
  orderShares: number; // total target order size (200..3600)
  depthDensity: number; // market maker liquidity multiplier (0.25..2.5)
  spreadBps: number; // quoted bid-ask spread in basis points (4..80)
  slices: number; // TWAP order slices (1..8)
}

export interface BookLevel {
  side: OrderSide;
  price: number;
  size: number;
  cumulativeSize: number;
  filledSize: number;
}

export interface OrderBookMetrics {
  midPrice: number;
  bestBid: number;
  bestAsk: number;
  bids: BookLevel[];
  asks: BookLevel[];
  filledShares: number;
  unfilledShares: number;
  avgFillPrice: number;
  worstFillPrice: number;
  slippagePct: number;
  slippageBps: number;
  dollarImpact: number;
  levelsSwept: number;
  effectiveSpreadBps: number;
}

const MID_PRICE = 100.0;
const LEVEL_COUNT = 10;
// Base shares per price tick away from inside market (thin at touch, deeper farther out)
const BASE_LEVEL_SIZES = [180, 220, 260, 310, 370, 440, 520, 620, 740, 900];
const TICK_STEP_BPS = 12; // 12 bps ($0.12) spacing per level

export function simulateOrderBook(params: OrderBookParams): OrderBookMetrics {
  const spreadBps = Math.max(2, Math.min(100, params.spreadBps));
  const depth = Math.max(0.2, Math.min(3.0, params.depthDensity));
  const orderShares = Math.max(50, Math.min(5000, Math.round(params.orderShares)));
  const slices = Math.max(1, Math.min(10, Math.round(params.slices)));

  const halfSpread = MID_PRICE * (spreadBps / 20000);
  const stepPrice = MID_PRICE * (TICK_STEP_BPS / 10000);
  const bestAsk = MID_PRICE + halfSpread;
  const bestBid = MID_PRICE - halfSpread;

  const asks: BookLevel[] = [];
  const bids: BookLevel[] = [];
  let cumAsk = 0;
  let cumBid = 0;

  for (let i = 0; i < LEVEL_COUNT; i++) {
    const size = Math.round(BASE_LEVEL_SIZES[i] * depth);
    cumAsk += size;
    asks.push({
      side: 'sell',
      price: Number((bestAsk + i * stepPrice).toFixed(3)),
      size,
      cumulativeSize: cumAsk,
      filledSize: 0,
    });
    cumBid += size;
    bids.push({
      side: 'buy',
      price: Number((bestBid - i * stepPrice).toFixed(3)),
      size,
      cumulativeSize: cumBid,
      filledSize: 0,
    });
  }

  // Execute order as `slices` TWAP chunks with partial replenishment and slight permanent impact drift
  const sliceSize = orderShares / slices;
  const book = params.side === 'buy' ? asks : bids;

  let totalFilled = 0;
  let totalNotional = 0;
  let worstPrice = params.side === 'buy' ? bestAsk : bestBid;
  let maxLevelsSwept = 0;
  let permanentDrift = 0;

  for (let s = 0; s < slices; s++) {
    let remaining = sliceSize;
    let sliceNotional = 0;
    let sliceFilled = 0;
    let sweptThisSlice = 0;

    for (let i = 0; i < book.length && remaining > 0.001; i++) {
      const lvl = book[i];
      const take = Math.min(remaining, lvl.size);
      if (take <= 0) continue;
      const driftedPrice =
        params.side === 'buy'
          ? lvl.price + permanentDrift
          : lvl.price - permanentDrift;

      sliceNotional += take * driftedPrice;
      sliceFilled += take;
      remaining -= take;
      sweptThisSlice = i + 1;

      if (s === 0 || take > lvl.filledSize) {
        lvl.filledSize = Math.min(lvl.size, Math.max(lvl.filledSize, take));
      }

      if (params.side === 'buy' && driftedPrice > worstPrice) worstPrice = driftedPrice;
      if (params.side === 'sell' && driftedPrice < worstPrice) worstPrice = driftedPrice;
    }

    totalFilled += sliceFilled;
    totalNotional += sliceNotional;
    if (sweptThisSlice > maxLevelsSwept) maxLevelsSwept = sweptThisSlice;

    // Permanent market impact proportional to slice size relative to top-of-book depth
    const sliceAvg = sliceFilled > 0 ? sliceNotional / sliceFilled : MID_PRICE;
    const rawSlip = Math.abs(sliceAvg - MID_PRICE);
    permanentDrift += rawSlip * 0.14;
  }

  const unfilledShares = Math.max(0, orderShares - totalFilled);
  const avgFillPrice = totalFilled > 0 ? totalNotional / totalFilled : MID_PRICE;
  const adverseMove =
    params.side === 'buy' ? avgFillPrice - MID_PRICE : MID_PRICE - avgFillPrice;
  const slippagePct = (adverseMove / MID_PRICE) * 100;
  const slippageBps = slippagePct * 100;
  const dollarImpact = adverseMove * totalFilled;

  return {
    midPrice: MID_PRICE,
    bestBid,
    bestAsk,
    bids,
    asks,
    filledShares: Math.round(totalFilled),
    unfilledShares: Math.round(unfilledShares),
    avgFillPrice,
    worstFillPrice: worstPrice,
    slippagePct,
    slippageBps,
    dollarImpact,
    levelsSwept: maxLevelsSwept,
    effectiveSpreadBps: slippageBps * 2,
  };
}
