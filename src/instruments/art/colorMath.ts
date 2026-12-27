export type VisionMode = 'normal' | 'grayscale' | 'deuteranopia' | 'protanopia';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function linearizeChannel(c255: number): number {
  const c = Math.max(0, Math.min(255, c255)) / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance in [0, 1] */
export function getRelativeLuminance(rgb: RgbColor): number {
  const R = linearizeChannel(rgb.r);
  const G = linearizeChannel(rgb.g);
  const B = linearizeChannel(rgb.b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/** WCAG 2.1 contrast ratio in [1, 21] */
export function getWcagContrastRatio(c1: RgbColor, c2: RgbColor): number {
  const l1 = getRelativeLuminance(c1);
  const l2 = getRelativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Machado et al. (2009) severity-1.0 colorblind simulation matrices in sRGB space
 */
export function simulateColorVision(rgb: RgbColor, mode: VisionMode): RgbColor {
  if (mode === 'normal') return rgb;
  if (mode === 'grayscale') {
    const lum = Math.round(0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b);
    return { r: lum, g: lum, b: lum };
  }

  const m =
    mode === 'deuteranopia'
      ? [
          [0.367322, 0.860646, -0.227968],
          [0.280085, 0.672501, 0.047413],
          [-0.01182, 0.04294, 0.968881],
        ]
      : [
          [0.152286, 1.052583, -0.204868],
          [0.114503, 0.786281, 0.099216],
          [-0.003882, -0.048116, 1.051998],
        ];

  const r = m[0][0] * rgb.r + m[0][1] * rgb.g + m[0][2] * rgb.b;
  const g = m[1][0] * rgb.r + m[1][1] * rgb.g + m[1][2] * rgb.b;
  const b = m[2][0] * rgb.r + m[2][1] * rgb.g + m[2][2] * rgb.b;

  return {
    r: Math.max(0, Math.min(255, Math.round(r))),
    g: Math.max(0, Math.min(255, Math.round(g))),
    b: Math.max(0, Math.min(255, Math.round(b))),
  };
}

export function mixAdditiveRgb(c1: RgbColor, c2: RgbColor): RgbColor {
  return {
    r: Math.min(255, c1.r + c2.r),
    g: Math.min(255, c1.g + c2.g),
    b: Math.min(255, c1.b + c2.b),
  };
}

/**
 * Spectral-band subtractive pigment mixing (Blue + Yellow -> Green).
 * Models realistic broad-band pigment reflectance overlap before multiplying absorption.
 */
export function mixSubtractivePigment(c1: RgbColor, c2: RgbColor): RgbColor {
  const toBroadBand = (c: RgbColor) => {
    const r = c.r / 255;
    const g = c.g / 255;
    const b = c.b / 255;
    return {
      r: Math.min(1, r + 0.08 * g + 0.04 * b),
      g: Math.min(1, g + 0.16 * r + 0.36 * b),
      b: Math.min(1, b + 0.06 * g + 0.02 * r),
    };
  };
  const b1 = toBroadBand(c1);
  const b2 = toBroadBand(c2);
  return {
    r: Math.round(255 * b1.r * b2.r),
    g: Math.round(255 * b1.g * b2.g),
    b: Math.round(255 * b1.b * b2.b),
  };
}
