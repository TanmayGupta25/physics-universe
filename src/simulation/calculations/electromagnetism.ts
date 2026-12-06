/**
 * Electromagnetism Calculation Engine (SI Units: V/m, V, T, C, N, Wb).
 *
 * Clearly distinguishes source-calculated electrostatic/magnetostatic fields
 * and RK4 Lorentz trajectories from a full 3D FDTD Maxwell PDE solver.
 */

export const COULOMB_K = 8.9875517923e9; // N·m²/C²

export interface PointCharge {
  id: string;
  qMicroC: number; // microcoulombs (1e-6 C)
  x: number; // m
  y: number; // m
}

export function evaluateElectrostaticField(
  charges: ReadonlyArray<PointCharge>,
  x: number,
  y: number,
  softeningM: number = 0,
): { ex: number; ey: number; magnitude: number; potentialV: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Error('Evaluation coordinates (x, y) must be finite.');
  }
  let ex = 0;
  let ey = 0;
  let potentialV = 0;
  const eps2 = softeningM * softeningM;

  for (const ch of charges) {
    const dx = x - ch.x;
    const dy = y - ch.y;
    const r2 = dx * dx + dy * dy + eps2;
    if (r2 <= 1e-18) {
      throw new Error(`Field singularity at charge location (${ch.x}, ${ch.y}).`);
    }
    const r = Math.sqrt(r2);
    const qC = ch.qMicroC * 1e-6;
    const factor = (COULOMB_K * qC) / (r2 * r);
    ex += factor * dx;
    ey += factor * dy;
    potentialV += (COULOMB_K * qC) / r;
  }

  return { ex, ey, magnitude: Math.hypot(ex, ey), potentialV };
}

export function simulateLorentzTrajectory(params: {
  qC: number;
  mKg: number;
  v0x: number;
  v0y: number;
  ex: number;
  ey: number;
  bz: number;
  durationS?: number;
}): {
  cyclotronRadiusM: number | null;
  cyclotronOmegaRadS: number;
  points: Array<{ t: number; x: number; y: number; speed: number }>;
} {
  if (!Number.isFinite(params.mKg) || params.mKg <= 0) {
    throw new Error(`Particle mass must be positive (got ${params.mKg}).`);
  }
  if (!Number.isFinite(params.qC)) {
    throw new Error('Charge must be finite.');
  }
  const duration = params.durationS ?? 6;
  const dt = 0.01;
  const steps = Math.round(duration / dt);
  const qOverM = params.qC / params.mKg;

  let x = 0;
  let y = 0;
  let vx = params.v0x;
  let vy = params.v0y;
  const points: Array<{ t: number; x: number; y: number; speed: number }> = [];

  const accel = (svx: number, svy: number): [number, number] => [
    qOverM * (params.ex + svy * params.bz),
    qOverM * (params.ey - svx * params.bz),
  ];

  for (let i = 0; i <= steps; i++) {
    if (i % 3 === 0) {
      points.push({ t: i * dt, x, y, speed: Math.hypot(vx, vy) });
    }
    const [ax1, ay1] = accel(vx, vy);
    const [ax2, ay2] = accel(vx + 0.5 * dt * ax1, vy + 0.5 * dt * ay1);
    const [ax3, ay3] = accel(vx + 0.5 * dt * ax2, vy + 0.5 * dt * ay2);
    const [ax4, ay4] = accel(vx + dt * ax3, vy + dt * ay3);

    x += (dt / 6) * (vx + 2 * (vx + 0.5 * dt * ax1) + 2 * (vx + 0.5 * dt * ax2) + (vx + dt * ax3));
    y += (dt / 6) * (vy + 2 * (vy + 0.5 * dt * ay1) + 2 * (vy + 0.5 * dt * ay2) + (vy + dt * ay3));
    vx += (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
    vy += (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
  }

  const v0 = Math.hypot(params.v0x, params.v0y);
  const cyclotronOmegaRadS = Math.abs(qOverM * params.bz);
  const cyclotronRadiusM =
    Math.abs(params.bz) > 1e-12 && Math.abs(params.qC) > 1e-18
      ? (params.mKg * v0) / (Math.abs(params.qC) * Math.abs(params.bz))
      : null;

  return { cyclotronRadiusM, cyclotronOmegaRadS, points };
}

export function computeFaradayInduction(params: {
  turnsN: number;
  areaM2: number;
  b0T: number;
  omegaRadS: number;
  resistanceOhm: number;
  tS: number;
}): {
  fluxWb: number;
  emfV: number;
  currentA: number;
  peakEmfV: number;
} {
  if (params.turnsN <= 0 || params.areaM2 <= 0 || params.resistanceOhm <= 0) {
    throw new Error('Turns N, area A, and resistance R must be positive.');
  }
  const fluxWb = params.b0T * params.areaM2 * Math.cos(params.omegaRadS * params.tS);
  const peakEmfV = params.turnsN * params.b0T * params.areaM2 * Math.abs(params.omegaRadS);
  const emfV = peakEmfV * Math.sin(params.omegaRadS * params.tS);
  const currentA = emfV / params.resistanceOhm;
  return { fluxWb, emfV, currentA, peakEmfV };
}
