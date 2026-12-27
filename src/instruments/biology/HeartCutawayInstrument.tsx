import React, { useEffect, useState } from 'react';
import { Crosshair } from 'lucide-react';
import type {
  ChallengeResult,
  InstrumentControlsProps,
  InstrumentViewProps,
  LabPlugin,
  MetricMap,
  ParamMap,
  TelemetryMetric,
} from '../../core/types';
import { useLabParamsStore } from '../../core/stores/labParamsStore';
import { computeHeartMetrics, type HeartParams } from './heartModel';

type LayerId = 'skeleton' | 'lungs' | 'heart' | 'vessels';

const DEFAULT_LAYERS: Record<LayerId, boolean> = {
  skeleton: true,
  lungs: true,
  heart: true,
  vessels: true,
};

function toHeartParams(p: ParamMap): HeartParams {
  return {
    rvWallMm: Number(p.rvWallMm ?? 4),
    lvWallMm: Number(p.lvWallMm ?? 11),
    systemicBpMmHg: Number(p.systemicBpMmHg ?? 120),
    heartRateBpm: Number(p.heartRateBpm ?? 72),
    viewMode: (p.viewMode as HeartParams['viewMode']) || 'cutaway',
    beating: Boolean(p.beating ?? true),
  };
}

export const HeartCutawayView: React.FC<InstrumentViewProps> = ({
  params,
  metrics,
  onChangeParams,
  registerTrigger,
}) => {
  const hp = toHeartParams(params);
  const storeLayers = useLabParamsStore((s) => s.layers);
  const toggleLayer = useLabParamsStore((s) => s.toggleLayer);
  const setLayers = useLabParamsStore((s) => s.setLayers);

  const [isolatedLayer, setIsolatedLayer] = useState<LayerId | null>(null);
  const [pulsePhase, setPulsePhase] = useState(0);

  const layers: Record<LayerId, boolean> = {
    skeleton: storeLayers.skeleton ?? DEFAULT_LAYERS.skeleton,
    lungs: storeLayers.lungs ?? DEFAULT_LAYERS.lungs,
    heart: storeLayers.heart ?? DEFAULT_LAYERS.heart,
    vessels: storeLayers.vessels ?? DEFAULT_LAYERS.vessels,
  };

  useEffect(() => {
    registerTrigger('isolateHeart', () => {
      setIsolatedLayer('heart');
      setLayers({ skeleton: false, lungs: false, heart: true, vessels: true });
    });
    registerTrigger('showAllLayers', () => {
      setIsolatedLayer(null);
      setLayers(DEFAULT_LAYERS);
    });
  }, [registerTrigger, setLayers]);

  // Heartbeat animation phase
  useEffect(() => {
    if (!hp.beating) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const intervalMs = Math.max(25, Math.round(60000 / hp.heartRateBpm / 20));
    const timer = window.setInterval(() => {
      setPulsePhase((p) => (p + 0.314) % (Math.PI * 2));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hp.beating, hp.heartRateBpm]);

  const beatScale = hp.beating ? 1 + 0.028 * Math.sin(pulsePhase) : 1;
  const pulmP = Number(metrics.pulmPressureMmHg ?? 22);
  const edemaRisk = Number(metrics.lungEdemaRisk ?? 0);
  const perfusion = Number(metrics.systemicPerfusionPct ?? 100);
  const cavityPct = Number(metrics.cavityVolumePct ?? 100);

  // Visual thickness mapping for SVG coronal walls
  const rvStrokeW = Math.max(3, Math.min(20, hp.rvWallMm * 1.45));
  const lvStrokeW = Math.max(5, Math.min(28, hp.lvWallMm * 1.3));
  const isXray = hp.viewMode === 'xray';
  const isSolid = hp.viewMode === 'solid';

  const handleIsolate = (id: LayerId) => {
    if (isolatedLayer === id) {
      setIsolatedLayer(null);
      setLayers(DEFAULT_LAYERS);
    } else {
      setIsolatedLayer(id);
      setLayers({
        skeleton: id === 'skeleton',
        lungs: id === 'lungs',
        heart: id === 'heart',
        vessels: id === 'vessels',
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: View Mode + Layer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-100 dark:bg-[#0d111a] p-1">
          {(['solid', 'cutaway', 'xray'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeParams({ viewMode: mode })}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                hp.viewMode === mode
                  ? 'bg-white dark:bg-[#1a2234] text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {mode === 'xray' ? 'X-Ray' : mode}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['skeleton', 'lungs', 'heart', 'vessels'] as const).map((layerId) => (
            <div key={layerId} className="inline-flex items-center rounded-md border border-slate-200 dark:border-[#232c40] overflow-hidden">
              <button
                type="button"
                onClick={() => toggleLayer(layerId)}
                className={`px-2.5 py-1 text-xs capitalize ${
                  layers[layerId]
                    ? 'bg-white dark:bg-[#161e2e] text-slate-800 dark:text-slate-100 font-medium'
                    : 'bg-slate-50 dark:bg-[#0d111a] text-slate-400 line-through'
                }`}
              >
                {layerId}
              </button>
              <button
                type="button"
                onClick={() => handleIsolate(layerId)}
                title={`Isolate ${layerId}`}
                aria-label={`Isolate ${layerId} layer`}
                className={`px-1.5 py-1 border-l border-slate-200 dark:border-[#232c40] ${
                  isolatedLayer === layerId
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Crosshair className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Coronal Heart & Lungs SVG Stage */}
      <div className="rounded-lg border border-slate-200 dark:border-[#232c40] bg-slate-950 p-3 flex flex-col items-center">
        <svg
          viewBox="0 0 640 380"
          className="w-full max-w-2xl h-auto select-none"
          role="img"
          aria-label="Coronal heart and pulmonary circulation cutaway diagram"
        >
          <defs>
            <radialGradient id="edemaGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity={Math.min(0.65, edemaRisk / 110)} />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Ribcage / Skeleton Context */}
          {layers.skeleton && (
            <g opacity={isXray ? 0.65 : 0.22} stroke="#94a3b8" strokeWidth="2" fill="none">
              <path d="M 110 70 Q 320 40 530 70" />
              <path d="M 90 120 Q 320 90 550 120" />
              <path d="M 85 175 Q 320 145 555 175" />
              <path d="M 95 230 Q 320 205 545 230" />
              <path d="M 115 285 Q 320 265 525 285" />
              <line x1="320" y1="35" x2="320" y2="320" strokeDasharray="4 4" />
            </g>
          )}

          {/* Right & Left Lungs (Pulmonary Capillary Bed) */}
          {layers.lungs && (
            <g opacity={isXray ? 0.45 : 0.9}>
              {/* Anatomical Right Lung (viewer left) */}
              <path
                d="M 170 85 C 110 95, 75 180, 90 270 C 100 305, 165 305, 195 275 C 210 230, 200 130, 170 85 Z"
                fill={isXray ? 'none' : '#1e293b'}
                stroke={edemaRisk > 25 ? '#fb7185' : '#38bdf8'}
                strokeWidth="2"
              />
              {/* Anatomical Left Lung (viewer right) */}
              <path
                d="M 470 85 C 530 95, 565 180, 550 270 C 540 305, 475 305, 445 275 C 430 230, 440 130, 470 85 Z"
                fill={isXray ? 'none' : '#1e293b'}
                stroke={edemaRisk > 25 ? '#fb7185' : '#38bdf8'}
                strokeWidth="2"
              />

              {/* Edema fluid warning glow */}
              {edemaRisk > 15 && (
                <>
                  <ellipse cx="145" cy="215" rx="48" ry="68" fill="url(#edemaGlow)" />
                  <ellipse cx="495" cy="215" rx="48" ry="68" fill="url(#edemaGlow)" />
                </>
              )}

              <text x="140" y="325" textAnchor="middle" className="fill-slate-400 font-mono text-[11px]">
                Lungs · {pulmP.toFixed(0)} mmHg
              </text>
              <text x="498" y="325" textAnchor="middle" className="fill-slate-400 font-mono text-[11px]">
                {edemaRisk > 25 ? '▲ Edema Risk' : '● Low-Resistance'}
              </text>
            </g>
          )}

          {/* Great Vessels */}
          {layers.vessels && (
            <g fill="none" strokeLinecap="round">
              {/* Pulmonary Trunk from RV to Lungs */}
              <path
                d="M 295 160 C 290 105, 230 110, 175 135"
                stroke="#38bdf8"
                strokeWidth="8"
                opacity={0.75}
              />
              <path
                d="M 295 160 C 310 105, 405 110, 465 135"
                stroke="#38bdf8"
                strokeWidth="8"
                opacity={0.75}
              />
              {/* Aortic Arch from LV to Systemic Body */}
              <path
                d="M 345 155 C 350 75, 405 60, 415 110"
                stroke="#f43f5e"
                strokeWidth="10"
                opacity={0.85}
              />
              {/* Flow indicator dashes */}
              <path
                d="M 295 160 C 290 105, 230 110, 175 135"
                stroke="#e0f2fe"
                strokeWidth="2"
                strokeDasharray="6 10"
                strokeDashoffset={-pulsePhase * 12}
              />
              <path
                d="M 345 155 C 350 75, 405 60, 415 110"
                stroke="#ffe4e6"
                strokeWidth="2.5"
                strokeDasharray="7 10"
                strokeDashoffset={-pulsePhase * (perfusion / 6)}
              />
            </g>
          )}

          {/* Coronal Heart Chambers */}
          {layers.heart && (
            <g transform={`translate(320, 215) scale(${beatScale}) translate(-320, -215)`}>
              {/* Outer Pericardium Silhouette */}
              <path
                d="M 245 145 C 225 185, 235 280, 325 320 C 405 285, 420 185, 390 140 C 360 115, 275 115, 245 145 Z"
                fill={isSolid ? '#7f1d1d' : isXray ? 'rgba(15,23,42,0.4)' : '#1e1b2e'}
                stroke="#94a3b8"
                strokeWidth="1.5"
              />

              {!isSolid && (
                <>
                  {/* Right Ventricle (Viewer Left) — Dynamic wall thickness */}
                  <path
                    d="M 255 170 C 242 225, 260 278, 316 304 L 316 175 Z"
                    fill="rgba(56, 189, 248, 0.22)"
                    stroke="#38bdf8"
                    strokeWidth={rvStrokeW}
                    strokeLinejoin="round"
                  />

                  {/* Left Ventricle (Viewer Right) — Dynamic wall thickness & cavity shrinkage */}
                  <path
                    d={`M 326 175 L 326 304 C ${384 - (100 - cavityPct) * 0.22} 276, ${
                      396 - (100 - cavityPct) * 0.28
                    } 222, 382 170 Z`}
                    fill="rgba(244, 63, 94, 0.24)"
                    stroke="#f43f5e"
                    strokeWidth={lvStrokeW}
                    strokeLinejoin="round"
                  />

                  {/* Interventricular Septum */}
                  <line x1="321" y1="168" x2="321" y2="306" stroke="#cbd5e1" strokeWidth="6" />

                  {/* Chamber Labels */}
                  <text x="286" y="232" textAnchor="middle" className="fill-sky-200 font-mono text-xs font-semibold">
                    RV
                  </text>
                  <text x="286" y="248" textAnchor="middle" className="fill-sky-300 font-mono text-[10px]">
                    {hp.rvWallMm.toFixed(1)}mm
                  </text>

                  <text x="355" y="232" textAnchor="middle" className="fill-rose-200 font-mono text-xs font-semibold">
                    LV
                  </text>
                  <text x="355" y="248" textAnchor="middle" className="fill-rose-300 font-mono text-[10px]">
                    {hp.lvWallMm.toFixed(1)}mm
                  </text>
                </>
              )}

              {/* Atria */}
              <circle cx="278" cy="148" r="18" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" strokeWidth="1.5" />
              <circle cx="362" cy="148" r="18" fill="rgba(244,63,94,0.28)" stroke="#f43f5e" strokeWidth="1.5" />
              <text x="278" y="152" textAnchor="middle" className="fill-sky-100 font-mono text-[10px]">
                RA
              </text>
              <text x="362" y="152" textAnchor="middle" className="fill-rose-100 font-mono text-[10px]">
                LA
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

export const HeartControls: React.FC<InstrumentControlsProps> = ({
  params,
  onChangeParams,
}) => {
  const hp = toHeartParams(params);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="rv-wall" className="font-medium text-slate-700 dark:text-slate-200">
            Right Ventricle Wall (RV)
          </label>
          <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
            {hp.rvWallMm.toFixed(1)} mm
          </span>
        </div>
        <input
          id="rv-wall"
          type="range"
          min={2.5}
          max={11}
          step={0.1}
          value={hp.rvWallMm}
          onChange={(e) => onChangeParams({ rvWallMm: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="lv-wall" className="font-medium text-slate-700 dark:text-slate-200">
            Left Ventricle Wall (LV)
          </label>
          <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
            {hp.lvWallMm.toFixed(1)} mm
          </span>
        </div>
        <input
          id="lv-wall"
          type="range"
          min={6}
          max={22}
          step={0.1}
          value={hp.lvWallMm}
          onChange={(e) => onChangeParams({ lvWallMm: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="sys-bp" className="font-medium text-slate-700 dark:text-slate-200">
            Systemic Load (BP)
          </label>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {hp.systemicBpMmHg.toFixed(0)} mmHg
          </span>
        </div>
        <input
          id="sys-bp"
          type="range"
          min={90}
          max={185}
          step={1}
          value={hp.systemicBpMmHg}
          onChange={(e) => onChangeParams({ systemicBpMmHg: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="hr-bpm" className="font-medium text-slate-700 dark:text-slate-200">
            Heart Rate
          </label>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {hp.heartRateBpm.toFixed(0)} bpm
          </span>
        </div>
        <input
          id="hr-bpm"
          type="range"
          min={45}
          max={145}
          step={1}
          value={hp.heartRateBpm}
          onChange={(e) => onChangeParams({ heartRateBpm: Number(e.target.value) })}
          className="w-full"
        />
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-[#1c2436] flex items-center justify-between">
        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
          Cardiac Pulse Animation
        </span>
        <button
          type="button"
          onClick={() => onChangeParams({ beating: !hp.beating })}
          className={`rounded-md border px-3 py-1 text-xs font-medium ${
            hp.beating
              ? 'border-sky-600/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
              : 'border-slate-200 dark:border-[#232c40] text-slate-500'
          }`}
        >
          {hp.beating ? 'Beating On' : 'Paused'}
        </button>
      </div>
    </div>
  );
};

export function evaluateHeartChallenge(
  params: ParamMap,
  metrics: MetricMap
): ChallengeResult {
  const bp = Number(params.systemicBpMmHg ?? 120);
  const pulmP = Number(metrics.pulmPressureMmHg ?? 99);
  const perfusion = Number(metrics.systemicPerfusionPct ?? 0);
  const stiffness = Number(metrics.stiffnessIndexPct ?? 99);

  const bpOk = Math.abs(bp - 140) <= 5;
  const pulmOk = pulmP <= 24;
  const perfOk = perfusion >= 88;
  const stiffOk = stiffness <= 38;
  const passed = bpOk && pulmOk && perfOk && stiffOk;

  const misses: string[] = [];
  if (!bpOk) misses.push(`Systemic load is ${bp.toFixed(0)} mmHg (set to 140 mmHg for this mission).`);
  if (!pulmOk) misses.push(`Lung capillary pressure is ${pulmP.toFixed(1)} mmHg (must be ≤ 24 mmHg).`);
  if (!perfOk) misses.push(`Systemic perfusion is ${perfusion.toFixed(0)}% (must be ≥ 88%).`);
  if (!stiffOk) misses.push(`Ventricular stiffness is ${stiffness.toFixed(0)}% (must be ≤ 38%).`);

  return {
    passed,
    summary: passed
      ? `Matched RV (~4 mm) and LV (~13 mm) wall thicknesses to 140 mmHg load: Lung P ${pulmP.toFixed(1)} mmHg, Perfusion ${perfusion.toFixed(0)}%, Stiffness ${stiffness.toFixed(0)}%.`
      : 'Chamber wall geometry does not yet balance systemic perfusion against lung capillary protection and ventricular stiffness.',
    misses,
    reflectionPrompt:
      'Why does the LV need ~3× thicker muscle than the RV, yet over-thickening the LV beyond ~15 mm backfires?',
    expertReasoning:
      'The systemic circuit has ~5× higher resistance than the pulmonary capillary bed. Under 140 mmHg load, LV wall thickness around 12.8–14.5 mm preserves systemic perfusion without shrinking cavity volume or stiffening filling, while RV remains ~4 mm to protect delicate lung capillaries.',
  };
}

export const heartVentriclesPlugin: LabPlugin<ParamMap, MetricMap> = {
  id: 'biology-heart-ventricles',
  subject: 'biology',
  name: 'Coronal Heart & Pulmonary Pressure Cutaway',
  defaultParams: {
    rvWallMm: 4,
    lvWallMm: 11,
    systemicBpMmHg: 120,
    heartRateBpm: 72,
    viewMode: 'cutaway',
    beating: true,
  },
  computeMetrics: (params) => {
    const m = computeHeartMetrics(toHeartParams(params));
    return {
      pulmPressureMmHg: m.pulmPressureMmHg,
      lvRequiredWallMm: m.lvRequiredWallMm,
      cavityVolumePct: m.cavityVolumePct,
      stiffnessIndexPct: m.stiffnessIndexPct,
      systemicPerfusionPct: m.systemicPerfusionPct,
      lungEdemaRisk: m.lungEdemaRisk,
      status: m.status,
      statusLabel: m.statusLabel,
    };
  },
  formatTelemetry: (params, metrics): TelemetryMetric[] => {
    const hp = toHeartParams(params);
    const pulmP = Number(metrics.pulmPressureMmHg ?? 22);
    const perf = Number(metrics.systemicPerfusionPct ?? 100);
    const stiff = Number(metrics.stiffnessIndexPct ?? 18);
    const status = (metrics.status as TelemetryMetric['status']) || 'nominal';
    const statusLabel = String(metrics.statusLabel ?? 'Balanced');

    return [
      {
        id: 'rv-lung',
        label: 'RV Wall / Lung P',
        value: `${hp.rvWallMm.toFixed(1)}mm · ${pulmP.toFixed(0)}`,
        unit: 'mmHg',
        status: pulmP <= 24 ? 'nominal' : pulmP <= 30 ? 'warning' : 'critical',
        statusLabel: pulmP <= 24 ? 'Safe' : 'Edema Risk',
      },
      {
        id: 'lv-load',
        label: 'LV Wall / Load',
        value: `${hp.lvWallMm.toFixed(1)}mm · ${hp.systemicBpMmHg.toFixed(0)}`,
        unit: 'mmHg',
        status: 'neutral',
      },
      {
        id: 'perfusion',
        label: 'Systemic Perfusion',
        value: perf.toFixed(0),
        unit: '%',
        status: perf >= 88 ? 'nominal' : perf >= 75 ? 'warning' : 'critical',
        statusLabel: perf >= 88 ? 'Adequate' : 'Hypoperfused',
      },
      {
        id: 'stiffness',
        label: 'Wall Stiffness',
        value: stiff.toFixed(0),
        unit: '%',
        status,
        statusLabel,
      },
    ];
  },
  evaluateChallenge: (_lessonId, params, metrics) =>
    evaluateHeartChallenge(params, metrics),
  Component: HeartCutawayView,
  ControlsComponent: HeartControls,
};
