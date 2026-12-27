export interface CacheParams {
  strideElements: number; // array stride in 4-byte floats (1..16)
  blockBytes: number; // cache line size: 16, 32, or 64
  associativity: number; // 1 (direct-mapped), 2, or 4
  threadPaddingBytes: number; // byte gap between two threads' counters (0..64)
}

export interface CacheAccessRecord {
  index: number;
  byteAddr: number;
  hit: boolean;
  conflict: boolean;
}

export interface CacheMetrics {
  accesses: CacheAccessRecord[];
  hitRatePct: number;
  compulsoryMisses: number;
  conflictMisses: number;
  coherenceInvalidations: number;
  hasFalseSharing: boolean;
  avgCyclesPerAccess: number;
  speedupVsWorst: number;
}

const CACHE_TOTAL_BYTES = 512; // compact illustrative L1 data cache (512 B)
const TOTAL_ACCESSES = 64;

export function simulateCpuCache(params: CacheParams): CacheMetrics {
  const blockBytes = params.blockBytes === 16 || params.blockBytes === 32 ? params.blockBytes : 64;
  const assoc = params.associativity === 2 || params.associativity === 4 ? params.associativity : 1;
  const stride = Math.max(1, Math.min(32, Math.round(params.strideElements)));
  const padding = Math.max(0, Math.min(64, Math.round(params.threadPaddingBytes)));

  const numLines = Math.max(1, Math.floor(CACHE_TOTAL_BYTES / blockBytes));
  const numSets = Math.max(1, Math.floor(numLines / assoc));

  // LRU sets holding block tags
  const sets: number[][] = Array.from({ length: numSets }, () => []);
  const seenBlocks = new Set<number>();

  let hits = 0;
  let compulsoryMisses = 0;
  let conflictMisses = 0;
  const accesses: CacheAccessRecord[] = [];

  for (let i = 0; i < TOTAL_ACCESSES; i++) {
    // Pass twice over the strided footprint (modulo 256 floats = 1024 B) to reveal temporal/conflict hits
    const elemIdx = ((i % 32) * stride) % 256;
    const byteAddr = elemIdx * 4;
    const blockAddr = Math.floor(byteAddr / blockBytes);
    const setIdx = blockAddr % numSets;
    const tag = Math.floor(blockAddr / numSets);

    const set = sets[setIdx];
    const hitPos = set.indexOf(tag);
    let hit = false;
    let conflict = false;

    if (hitPos !== -1) {
      hit = true;
      hits++;
      set.splice(hitPos, 1);
      set.push(tag);
    } else {
      if (seenBlocks.has(blockAddr)) {
        conflict = true;
        conflictMisses++;
      } else {
        seenBlocks.add(blockAddr);
        compulsoryMisses++;
      }
      if (set.length >= assoc) set.shift();
      set.push(tag);
    }

    accesses.push({ index: i, byteAddr, hit, conflict });
  }

  // False sharing simulation: Thread 0 writes addr 0, Thread 1 writes addr (4 + padding)
  const hasFalseSharing = 4 + padding < blockBytes;
  const coherenceInvalidations = hasFalseSharing ? 32 : 0;

  const hitRatePct = (hits / TOTAL_ACCESSES) * 100;
  const missRate = 1 - hits / TOTAL_ACCESSES;
  const coherencePenalty = hasFalseSharing ? 42 : 0;
  const avgCyclesPerAccess = 4 + missRate * 116 + coherencePenalty;
  const speedupVsWorst = 162 / avgCyclesPerAccess;

  return {
    accesses,
    hitRatePct,
    compulsoryMisses,
    conflictMisses,
    coherenceInvalidations,
    hasFalseSharing,
    avgCyclesPerAccess,
    speedupVsWorst,
  };
}
