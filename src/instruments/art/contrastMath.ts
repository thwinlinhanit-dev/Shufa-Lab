export interface ContrastParams {
  bgLightnessPct: number; // 2..98
  fgLightnessPct: number; // 2..98
  fgSaturationPct: number; // 0..95
  fgHueDeg: number; // 0..360
  fontSizePx: number; // 12..28
}

export interface ContrastMetrics {
  bgHex: string;
  fgHex: string;
  bgLuminanceY: number;
  fgLuminanceY: number;
  contrastRatio: number; // WCAG 2.1 (1..21)
  apcaLc: number; // APCA signed contrast (-108..+106)
  wcagGrade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
}

function hslToSrgb01(hDeg: number, sPct: number, lPct: number): [number, number, number] {
  const h = ((hDeg % 360) + 360) % 360;
  const s = Math.max(0, Math.min(1, sPct / 100));
  const l = Math.max(0, Math.min(1, lPct / 100));

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}

function linearize(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function relativeLuminance(rgb01: [number, number, number]): number {
  const [r, g, b] = rgb01.map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function toHex(rgb01: [number, number, number]): string {
  const ch = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(rgb01[0])}${ch(rgb01[1])}${ch(rgb01[2])}`;
}

function clampSoftBlack(y: number): number {
  return y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414);
}

export function computeContrastAudit(params: ContrastParams): ContrastMetrics {
  const bgRgb = hslToSrgb01(220, 14, params.bgLightnessPct);
  const fgRgb = hslToSrgb01(params.fgHueDeg, params.fgSaturationPct, params.fgLightnessPct);

  const bgY = relativeLuminance(bgRgb);
  const fgY = relativeLuminance(fgRgb);

  const contrastRatio = (Math.max(bgY, fgY) + 0.05) / (Math.min(bgY, fgY) + 0.05);

  // Polarity-aware perceptual APCA Lc
  const txtS = clampSoftBlack(fgY);
  const bgS = clampSoftBlack(bgY);
  let apcaLc = 0;
  if (Math.abs(bgS - txtS) >= 0.0005) {
    if (bgS > txtS) {
      const sapc = (Math.pow(bgS, 0.56) - Math.pow(txtS, 0.57)) * 1.14;
      apcaLc = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
    } else {
      const sapc = (Math.pow(bgS, 0.65) - Math.pow(txtS, 0.62)) * 1.14;
      apcaLc = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
    }
  }

  let wcagGrade: ContrastMetrics['wcagGrade'] = 'Fail';
  if (contrastRatio >= 7.0) wcagGrade = 'AAA';
  else if (contrastRatio >= 4.5) wcagGrade = 'AA';
  else if (contrastRatio >= 3.0 && params.fontSizePx >= 18) wcagGrade = 'AA Large';

  return {
    bgHex: toHex(bgRgb),
    fgHex: toHex(fgRgb),
    bgLuminanceY: bgY,
    fgLuminanceY: fgY,
    contrastRatio,
    apcaLc,
    wcagGrade,
  };
}
