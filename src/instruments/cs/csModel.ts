export type GateType = 'AND' | 'OR' | 'XOR' | 'NAND' | 'NOR';

export interface HalfAdderWiring {
  g1: GateType; // takes (A, B)
  g2: GateType; // takes (A, g1)
  g3: GateType; // takes (B, g1)
  g4: GateType; // Sum output: takes (g2, g3)
  g5: GateType; // Carry output: takes (g1, g1) -> inverter on g1
  mode: 'nand_topology' | 'direct_pair';
}

export function evalGate(gate: GateType, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'XOR':
      return a !== b;
    case 'NAND':
      return !(a && b);
    case 'NOR':
      return !(a || b);
  }
}

export interface TruthTableRow {
  a: number;
  b: number;
  sum: number;
  carry: number;
  expectedSum: number;
  expectedCarry: number;
  correct: boolean;
}

export function evaluateHalfAdderCircuit(
  wiring: HalfAdderWiring,
  aBool: boolean,
  bBool: boolean
): { sum: boolean; carry: boolean; intermediates: [boolean, boolean, boolean] } {
  if (wiring.mode === 'direct_pair') {
    const sum = evalGate(wiring.g4, aBool, bBool);
    const carry = evalGate(wiring.g5, aBool, bBool);
    return { sum, carry, intermediates: [sum, carry, false] };
  }

  const out1 = evalGate(wiring.g1, aBool, bBool);
  const out2 = evalGate(wiring.g2, aBool, out1);
  const out3 = evalGate(wiring.g3, bBool, out1);
  const sum = evalGate(wiring.g4, out2, out3);
  const carry = evalGate(wiring.g5, out1, out1);
  return { sum, carry, intermediates: [out1, out2, out3] };
}

export function computeHalfAdderTruthTable(wiring: HalfAdderWiring): TruthTableRow[] {
  const inputs: [boolean, boolean][] = [
    [false, false],
    [false, true],
    [true, false],
    [true, true],
  ];

  return inputs.map(([a, b]) => {
    const { sum, carry } = evaluateHalfAdderCircuit(wiring, a, b);
    const expectedSum = a !== b;
    const expectedCarry = a && b;
    return {
      a: a ? 1 : 0,
      b: b ? 1 : 0,
      sum: sum ? 1 : 0,
      carry: carry ? 1 : 0,
      expectedSum: expectedSum ? 1 : 0,
      expectedCarry: expectedCarry ? 1 : 0,
      correct: sum === expectedSum && carry === expectedCarry,
    };
  });
}

export function isNandOnlyHalfAdder(wiring: HalfAdderWiring): boolean {
  if (wiring.mode !== 'nand_topology') return false;
  const gates = [wiring.g1, wiring.g2, wiring.g3, wiring.g4, wiring.g5];
  if (!gates.every((g) => g === 'NAND')) return false;
  const rows = computeHalfAdderTruthTable(wiring);
  return rows.every((r) => r.correct);
}

export interface BigOOperations {
  n: number;
  hashOps: number;
  binarySearchOps: number;
  linearScanOps: number;
  bubbleSortOps: number;
}

export function computeBigOOperations(n: number, brokenHash: boolean): BigOOperations {
  const safeN = Math.max(1, Math.round(n));
  return {
    n: safeN,
    hashOps: brokenHash ? safeN : 1,
    binarySearchOps: Math.max(1, Math.ceil(Math.log2(safeN))),
    linearScanOps: safeN,
    bubbleSortOps: safeN * safeN,
  };
}
