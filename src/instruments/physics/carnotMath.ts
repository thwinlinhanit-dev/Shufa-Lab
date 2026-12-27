export interface CarnotParams {
  hotTempK: number; // 400..1200 K
  coldTempK: number; // 200..450 K
  heatInputKJ: number; // 100..500 kJ
  irreversibilityPct: number; // 0..60 % friction & finite-ΔT entropy loss
}

export interface PvPoint {
  volumeL: number;
  pressureAtm: number;
}

export interface CarnotMetrics {
  carnotEfficiencyPct: number;
  actualEfficiencyPct: number;
  workOutputKJ: number;
  rejectedHeatKJ: number;
  entropyInJK: number;
  entropyGeneratedJK: number;
  cycleLoop: PvPoint[];
  hotIsothermRatio: number;
}

export function computeCarnotCycle(params: CarnotParams): CarnotMetrics {
  const th = Math.max(350, Math.min(1300, params.hotTempK));
  const tc = Math.max(180, Math.min(th - 40, params.coldTempK));
  const qIn = Math.max(50, Math.min(600, params.heatInputKJ));
  const irrev = Math.max(0, Math.min(70, params.irreversibilityPct)) / 100;

  const carnotEta = 1 - tc / th;
  const actualEta = carnotEta * (1 - irrev);
  const workOutputKJ = qIn * actualEta;
  const rejectedHeatKJ = qIn - workOutputKJ;

  // Entropy transferred in (J/K) vs net universe entropy increase due to irreversibility
  const entropyInJK = (qIn * 1000) / th;
  const idealQout = qIn * (1 - carnotEta);
  const entropyGeneratedJK = ((rejectedHeatKJ - idealQout) * 1000) / tc;

  // Construct normalized 4-stroke P-V Carnot loop (gamma = 1.4 monatomic/diatomic gas)
  const gamma = 1.4;
  const v1 = 1.0;
  const v2 = 1.0 + 1.2 * (qIn / 300); // isothermal expansion scales with QH
  const tempRatio = th / tc;
  const v3 = v2 * Math.pow(tempRatio, 1 / (gamma - 1));
  const v4 = v1 * Math.pow(tempRatio, 1 / (gamma - 1));
  const scaleK = 1 / 300;
  const pAt = (v: number, t: number) => (t * scaleK) / v;

  const cycleLoop: PvPoint[] = [];
  // 1->2 Isothermal expansion at TH
  for (let i = 0; i <= 14; i++) {
    const v = v1 + (i / 14) * (v2 - v1);
    cycleLoop.push({ volumeL: v, pressureAtm: pAt(v, th) });
  }
  // 2->3 Adiabatic expansion TH -> TC
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const v = v2 + u * (v3 - v2);
    const t = th * Math.pow(v2 / v, gamma - 1);
    cycleLoop.push({ volumeL: v, pressureAtm: pAt(v, t) });
  }
  // 3->4 Isothermal compression at TC
  for (let i = 1; i <= 14; i++) {
    const v = v3 - (i / 14) * (v3 - v4);
    cycleLoop.push({ volumeL: v, pressureAtm: pAt(v, tc) });
  }
  // 4->1 Adiabatic compression TC -> TH
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const v = v4 - u * (v4 - v1);
    const t = tc * Math.pow(v4 / v, gamma - 1);
    cycleLoop.push({ volumeL: v, pressureAtm: pAt(v, t) });
  }

  return {
    carnotEfficiencyPct: carnotEta * 100,
    actualEfficiencyPct: actualEta * 100,
    workOutputKJ,
    rejectedHeatKJ,
    entropyInJK,
    entropyGeneratedJK,
    cycleLoop,
    hotIsothermRatio: th / tc,
  };
}
