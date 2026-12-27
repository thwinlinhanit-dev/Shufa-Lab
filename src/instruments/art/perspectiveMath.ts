export interface PerspectiveParams {
  fovDeg: number; // horizontal field of view (28..115°)
  yawDeg: number; // camera rotation (0° = 1-point, 10..48° = 2-point)
  eyeHeightM: number; // viewer height relative to ground (0.6..4.2 m)
}

export interface Point2D {
  x: number;
  y: number;
}

export interface PerspectiveMetrics {
  corners2D: Point2D[];
  vpLeft: Point2D | null;
  vpRight: Point2D | null;
  horizonY: number;
  focalLengthMm: number; // 35mm full-frame equivalent
  edgeStretchRatio: number; // ratio of widest projected corner angle factor
  perspectiveMode: '1-Point Central' | '2-Point Natural' | '2-Point Extreme';
  isDistorted: boolean;
}

const VIEW_W = 520;
const VIEW_H = 260;

// 8 vertices of a 3m wide × 2.4m tall × 3m deep pavilion cube resting on y=0
const CUBE_VERTS: Array<[number, number, number]> = [
  [-1.5, 0, -1.5], // 0: front-left-bot
  [1.5, 0, -1.5], // 1: front-right-bot
  [1.5, 0, 1.5], // 2: back-right-bot
  [-1.5, 0, 1.5], // 3: back-left-bot
  [-1.5, 2.4, -1.5], // 4: front-left-top
  [1.5, 2.4, -1.5], // 5: front-right-top
  [1.5, 2.4, 1.5], // 6: back-right-top
  [-1.5, 2.4, 1.5], // 7: back-left-top
];

export function computePerspectiveScene(params: PerspectiveParams): PerspectiveMetrics {
  const fovDeg = Math.max(25, Math.min(120, params.fovDeg));
  const yawDeg = Math.max(0, Math.min(50, params.yawDeg));
  const eyeY = Math.max(0.5, Math.min(4.5, params.eyeHeightM));

  const fovRad = (fovDeg * Math.PI) / 180;
  const fPx = (VIEW_W * 0.5) / Math.tan(fovRad * 0.5);
  // 35mm full-frame sensor width = 36 mm
  const focalLengthMm = 18 / Math.tan(fovRad * 0.5);

  const yawRad = (yawDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);

  // Pull camera closer as FOV widens to keep subject framed nicely (classic dolly-zoom!)
  const camDist = 2.4 + 2.8 / Math.tan(fovRad * 0.5) * 0.42;
  const horizonY = VIEW_H * 0.52;

  const project = (vx: number, vy: number, vz: number): Point2D => {
    // Rotate cube by yaw around Y axis
    const rx = vx * cosY - vz * sinY;
    const rz = vx * sinY + vz * cosY;
    const cz = Math.max(0.45, rz + camDist);
    const cy = vy - eyeY;
    return {
      x: VIEW_W * 0.5 + (rx / cz) * fPx,
      y: horizonY - (cy / cz) * fPx,
    };
  };

  const corners2D = CUBE_VERTS.map(([vx, vy, vz]) => project(vx, vy, vz));

  // Vanishing points are projections of directions at infinity along rotated X and Z axes
  const projectDir = (dx: number, dz: number): Point2D | null => {
    const rx = dx * cosY - dz * sinY;
    const rz = dx * sinY + dz * cosY;
    if (rz <= 0.04) return null;
    return {
      x: VIEW_W * 0.5 + (rx / rz) * fPx,
      y: horizonY,
    };
  };

  const vpRight = projectDir(1, 0); // rotated X axis vanishing point
  const vpLeft = projectDir(0, 1); // rotated Z axis vanishing point

  // Measure rectilinear wide-angle stretching at the outer corner relative to center
  const maxAbsX = Math.max(...corners2D.map((p) => Math.abs(p.x - VIEW_W * 0.5)));
  const edgeTan = maxAbsX / fPx;
  const edgeStretchRatio = Math.sqrt(1 + edgeTan * edgeTan);
  const isDistorted = fovDeg >= 82;

  const perspectiveMode: PerspectiveMetrics['perspectiveMode'] =
    yawDeg <= 3 ? '1-Point Central' : isDistorted ? '2-Point Extreme' : '2-Point Natural';

  return {
    corners2D,
    vpLeft,
    vpRight,
    horizonY,
    focalLengthMm,
    edgeStretchRatio,
    perspectiveMode,
    isDistorted,
  };
}
