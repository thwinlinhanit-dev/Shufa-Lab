export type DitherAlgorithm = 'threshold' | 'bayer' | 'floyd-steinberg';

export interface DitheringParams {
  algorithm: DitherAlgorithm;
  bitDepth: number; // 1 (2 shades), 2 (4 shades), 3 (8 shades)
}

export interface DitheringMetrics {
  width: number;
  height: number;
  targetField: number[]; // continuous 0..1 values (width * height)
  quantizedField: number[]; // discrete levels 0..1
  blurredQuantized: number[]; // Gaussian-filtered simulating human viewing acuity
  pixelRmsError: number;
  perceivedTonalError: number;
  paletteSize: number;
  bandingLabel: string;
}

const W = 28;
const H = 20;

// Normalized 4x4 Bayer ordered dither matrix in [-0.5, +0.5)
const BAYER_4X4 = [
  [-0.46875, 0.03125, -0.34375, 0.15625],
  [0.28125, -0.21875, 0.40625, -0.09375],
  [-0.28125, 0.21875, -0.40625, 0.09375],
  [0.46875, -0.03125, 0.34375, -0.15625],
];

function buildTestScene(): number[] {
  const field = new Array<number>(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (y < 4) {
        // Top 4 rows: smooth horizontal grayscale ramp
        field[y * W + x] = x / (W - 1);
      } else {
        // Lower 16 rows: shaded sphere on soft radial studio backdrop
        const cx = 13.5;
        const cy = 11.5;
        const dx = x - cx;
        const dy = y - cy;
        const r = 6.8;
        const distSq = dx * dx + dy * dy;
        if (distSq <= r * r) {
          const nz = Math.sqrt(r * r - distSq) / r;
          const nx = dx / r;
          const ny = dy / r;
          // Directional key light from top-left (-0.5, -0.55, 0.67) + soft ambient
          const diffuse = Math.max(0, nx * -0.5 + ny * -0.55 + nz * 0.67);
          field[y * W + x] = Math.min(1, 0.08 + 0.88 * diffuse);
        } else {
          // Subtle studio vignette backdrop
          const bg = 0.26 - 0.12 * Math.min(1, Math.hypot(dx / 15, dy / 10));
          field[y * W + x] = bg;
        }
      }
    }
  }
  return field;
}

const TARGET_FIELD = buildTestScene();

function quantize(val: number, levels: number): number {
  const clamped = Math.max(0, Math.min(1, val));
  return Math.round(clamped * (levels - 1)) / (levels - 1);
}

// 5x5 Gaussian kernel (sigma ≈ 1.15 px) approximating retinal spatial integration at viewing distance
function gaussianBlur(field: number[]): number[] {
  const out = new Array<number>(W * H);
  const sigma = 1.15;
  const twoSigSq = 2 * sigma * sigma;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let wSum = 0;
      for (let ky = -2; ky <= 2; ky++) {
        const sy = Math.max(0, Math.min(H - 1, y + ky));
        for (let kx = -2; kx <= 2; kx++) {
          const sx = Math.max(0, Math.min(W - 1, x + kx));
          const w = Math.exp(-(kx * kx + ky * ky) / twoSigSq);
          sum += field[sy * W + sx] * w;
          wSum += w;
        }
      }
      out[y * W + x] = sum / wSum;
    }
  }
  return out;
}

const BLURRED_TARGET = gaussianBlur(TARGET_FIELD);

export function simulateDithering(params: DitheringParams): DitheringMetrics {
  const depth = Math.max(1, Math.min(3, Math.round(params.bitDepth)));
  const levels = 1 << depth; // 2, 4, or 8
  const qField = new Array<number>(W * H);

  if (params.algorithm === 'threshold') {
    for (let i = 0; i < TARGET_FIELD.length; i++) {
      qField[i] = quantize(TARGET_FIELD[i], levels);
    }
  } else if (params.algorithm === 'bayer') {
    const step = 1 / (levels - 1);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const offset = BAYER_4X4[y % 4][x % 4] * step;
        qField[idx] = quantize(TARGET_FIELD[idx] + offset, levels);
      }
    }
  } else {
    // Floyd-Steinberg error diffusion: 7/16 right, 3/16 down-left, 5/16 down, 1/16 down-right
    const buf = [...TARGET_FIELD];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const idx = y * W + x;
        const oldVal = buf[idx];
        const newVal = quantize(oldVal, levels);
        qField[idx] = newVal;
        const err = oldVal - newVal;

        if (x + 1 < W) buf[y * W + (x + 1)] += err * (7 / 16);
        if (y + 1 < H) {
          if (x - 1 >= 0) buf[(y + 1) * W + (x - 1)] += err * (3 / 16);
          buf[(y + 1) * W + x] += err * (5 / 16);
          if (x + 1 < W) buf[(y + 1) * W + (x + 1)] += err * (1 / 16);
        }
      }
    }
  }

  const blurredQ = gaussianBlur(qField);

  let pixSqErr = 0;
  let percSqErr = 0;
  for (let i = 0; i < TARGET_FIELD.length; i++) {
    const dp = qField[i] - TARGET_FIELD[i];
    const db = blurredQ[i] - BLURRED_TARGET[i];
    pixSqErr += dp * dp;
    percSqErr += db * db;
  }

  const pixelRmsError = Math.sqrt(pixSqErr / TARGET_FIELD.length);
  const perceivedTonalError = Math.sqrt(percSqErr / TARGET_FIELD.length);

  let bandingLabel = 'Severe Banding';
  if (perceivedTonalError <= 0.032) bandingLabel = 'Smooth Illusion';
  else if (perceivedTonalError <= 0.052) bandingLabel = 'Fine Halftone';

  return {
    width: W,
    height: H,
    targetField: TARGET_FIELD,
    quantizedField: qField,
    blurredQuantized: blurredQ,
    pixelRmsError,
    perceivedTonalError,
    paletteSize: levels,
    bandingLabel,
  };
}
