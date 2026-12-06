/**
 * Pure Newtonian N-Body Gravitational Simulation Engine (SI Units).
 *
 * Internal Unit Convention:
 * - Length: meters (m)
 * - Mass: kilograms (kg)
 * - Time: seconds (s)
 * - Velocity: meters per second (m/s)
 * - Acceleration: meters per second squared (m/s^2)
 * - Energy: Joules (J)
 * - Angular Momentum: kg * m^2 / s
 *
 * Numerical Method:
 * - Second-order symplectic Velocity-Verlet integrator with fixed timestep dt.
 * - Gravitational softening epsilon prevents division-by-zero singularities for
 *   coincident or nearly coincident bodies.
 *
 * Completely independent of React and Three.js so it can run in Web Workers
 * and be unit-tested directly.
 */

export const G_SI = 6.6743e-11; // m^3 kg^-1 s^-2
export const AU_METERS = 1.495978707e11; // m
export const SOLAR_MASS_KG = 1.98847e30; // kg
export const EARTH_MASS_KG = 5.9722e24; // kg
export const DAY_SECONDS = 86400; // s
export const YEAR_SECONDS = 365.25 * DAY_SECONDS; // s
export const DEFAULT_SOFTENING_METERS = 1.0e6; // 1,000 km softening scale

export type Vec3 = [number, number, number];

export interface CelestialBodyInit {
  id: string;
  name: string;
  category: 'star' | 'planet' | 'test-body';
  massKg: number;
  physicalRadiusMeters: number;
  visualRadius: number;
  color: string;
  positionMeters: Vec3;
  velocityMps: Vec3;
}

export interface CelestialBodyState extends CelestialBodyInit {
  accelerationMps2: Vec3;
}

export interface NBodyDiagnostics {
  kineticEnergyJ: number;
  potentialEnergyJ: number;
  totalEnergyJ: number;
  angularMomentumVec: Vec3;
  angularMomentumMag: number;
  initialTotalEnergyJ: number;
  initialAngularMomentumMag: number;
  /** Null when initial energy is too close to zero for a meaningful relative percentage. */
  relativeEnergyDrift: number | null;
  /** Null when initial angular momentum is too close to zero. */
  relativeAngularMomentumDrift: number | null;
  bodyCount: number;
  stepCount: number;
  physicalTimeSeconds: number;
  dtSeconds: number;
  integrationStatus: 'nominal' | 'warning-large-dt' | 'error-invalid-state';
}

export interface NBodySimulationState {
  bodies: CelestialBodyState[];
  softeningMeters: number;
  dtSeconds: number;
  physicalTimeSeconds: number;
  stepCount: number;
  initialTotalEnergyJ: number;
  initialAngularMomentumVec: Vec3;
  initialAngularMomentumMag: number;
  diagnostics: NBodyDiagnostics;
}

export function isFiniteVec3(v: Vec3): boolean {
  return (
    Array.isArray(v) &&
    v.length === 3 &&
    Number.isFinite(v[0]) &&
    Number.isFinite(v[1]) &&
    Number.isFinite(v[2])
  );
}

export function vec3Norm(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

export function validateBodyInit(body: CelestialBodyInit): void {
  if (!Number.isFinite(body.massKg) || body.massKg <= 0) {
    throw new Error(`Invalid massKg for body "${body.name}": ${body.massKg}`);
  }
  if (!isFiniteVec3(body.positionMeters)) {
    throw new Error(`Invalid positionMeters for body "${body.name}"`);
  }
  if (!isFiniteVec3(body.velocityMps)) {
    throw new Error(`Invalid velocityMps for body "${body.name}"`);
  }
}

/**
 * Computes Newtonian gravitational accelerations for all bodies:
 * a_i = sum_{j != i} G * m_j * (r_j - r_i) / (|r_j - r_i|^2 + eps^2)^(3/2)
 */
export function computeAccelerations(
  bodies: ReadonlyArray<Pick<CelestialBodyInit, 'massKg' | 'positionMeters'>>,
  softeningMeters: number = DEFAULT_SOFTENING_METERS
): Vec3[] {
  const n = bodies.length;
  const eps2 = Math.max(0, softeningMeters) ** 2;
  const acc: Vec3[] = Array.from({ length: n }, () => [0, 0, 0]);

  for (let i = 0; i < n; i++) {
    const bi = bodies[i];
    for (let j = i + 1; j < n; j++) {
      const bj = bodies[j];
      const dx = bj.positionMeters[0] - bi.positionMeters[0];
      const dy = bj.positionMeters[1] - bi.positionMeters[1];
      const dz = bj.positionMeters[2] - bi.positionMeters[2];

      const distSq = dx * dx + dy * dy + dz * dz + eps2;
      if (distSq <= 0) {
        continue;
      }
      const invDist3 = 1 / (distSq * Math.sqrt(distSq));
      const factorI = G_SI * bj.massKg * invDist3;
      const factorJ = G_SI * bi.massKg * invDist3;

      acc[i][0] += dx * factorI;
      acc[i][1] += dy * factorI;
      acc[i][2] += dz * factorI;

      // Newton's third law symmetry: F_ji = -F_ij
      acc[j][0] -= dx * factorJ;
      acc[j][1] -= dy * factorJ;
      acc[j][2] -= dz * factorJ;
    }
  }

  return acc;
}

/**
 * Computes total kinetic energy, pairwise potential energy (no double-counting),
 * total mechanical energy, and total angular momentum vector.
 */
export function computeMechanicalQuantities(
  bodies: ReadonlyArray<Pick<CelestialBodyInit, 'massKg' | 'positionMeters' | 'velocityMps'>>,
  softeningMeters: number = DEFAULT_SOFTENING_METERS
): {
  kineticEnergyJ: number;
  potentialEnergyJ: number;
  totalEnergyJ: number;
  angularMomentumVec: Vec3;
  angularMomentumMag: number;
} {
  let kineticEnergyJ = 0;
  let potentialEnergyJ = 0;
  let lx = 0;
  let ly = 0;
  let lz = 0;
  const eps2 = Math.max(0, softeningMeters) ** 2;

  for (let i = 0; i < bodies.length; i++) {
    const bi = bodies[i];
    const [vx, vy, vz] = bi.velocityMps;
    const [rx, ry, rz] = bi.positionMeters;
    const v2 = vx * vx + vy * vy + vz * vz;

    kineticEnergyJ += 0.5 * bi.massKg * v2;

    // L_i = r_i x (m_i * v_i)
    lx += bi.massKg * (ry * vz - rz * vy);
    ly += bi.massKg * (rz * vx - rx * vz);
    lz += bi.massKg * (rx * vy - ry * vx);

    // Pairwise potential energy: j > i prevents double-counting
    for (let j = i + 1; j < bodies.length; j++) {
      const bj = bodies[j];
      const dx = bj.positionMeters[0] - rx;
      const dy = bj.positionMeters[1] - ry;
      const dz = bj.positionMeters[2] - rz;
      const rSoft = Math.sqrt(dx * dx + dy * dy + dz * dz + eps2);
      if (rSoft > 0) {
        potentialEnergyJ -= (G_SI * bi.massKg * bj.massKg) / rSoft;
      }
    }
  }

  const totalEnergyJ = kineticEnergyJ + potentialEnergyJ;
  const angularMomentumVec: Vec3 = [lx, ly, lz];
  const angularMomentumMag = vec3Norm(angularMomentumVec);

  return {
    kineticEnergyJ,
    potentialEnergyJ,
    totalEnergyJ,
    angularMomentumVec,
    angularMomentumMag,
  };
}

function buildDiagnostics(
  bodies: ReadonlyArray<CelestialBodyState>,
  softeningMeters: number,
  dtSeconds: number,
  physicalTimeSeconds: number,
  stepCount: number,
  initialTotalEnergyJ: number,
  initialAngularMomentumVec: Vec3,
  initialAngularMomentumMag: number
): NBodyDiagnostics {
  const q = computeMechanicalQuantities(bodies, softeningMeters);

  // Guard against near-zero initial energy producing misleading/infinite drift
  const energyScale = Math.max(q.kineticEnergyJ, Math.abs(q.potentialEnergyJ), 1);
  const relativeEnergyDrift =
    Math.abs(initialTotalEnergyJ) > 1e-10 * energyScale
      ? (q.totalEnergyJ - initialTotalEnergyJ) / Math.abs(initialTotalEnergyJ)
      : null;

  const dlx = q.angularMomentumVec[0] - initialAngularMomentumVec[0];
  const dly = q.angularMomentumVec[1] - initialAngularMomentumVec[1];
  const dlz = q.angularMomentumVec[2] - initialAngularMomentumVec[2];
  const dLMag = Math.hypot(dlx, dly, dlz);
  const relativeAngularMomentumDrift =
    initialAngularMomentumMag > 1e-12
      ? dLMag / initialAngularMomentumMag
      : null;

  const hasInvalidState = bodies.some(
    (b) =>
      !isFiniteVec3(b.positionMeters) ||
      !isFiniteVec3(b.velocityMps) ||
      !isFiniteVec3(b.accelerationMps2)
  );

  const integrationStatus: NBodyDiagnostics['integrationStatus'] = hasInvalidState
    ? 'error-invalid-state'
    : relativeEnergyDrift !== null && Math.abs(relativeEnergyDrift) > 1e-3
      ? 'warning-large-dt'
      : 'nominal';

  return {
    kineticEnergyJ: q.kineticEnergyJ,
    potentialEnergyJ: q.potentialEnergyJ,
    totalEnergyJ: q.totalEnergyJ,
    angularMomentumVec: q.angularMomentumVec,
    angularMomentumMag: q.angularMomentumMag,
    initialTotalEnergyJ,
    initialAngularMomentumMag,
    relativeEnergyDrift,
    relativeAngularMomentumDrift,
    bodyCount: bodies.length,
    stepCount,
    physicalTimeSeconds,
    dtSeconds,
    integrationStatus,
  };
}

/**
 * Creates a fresh N-body simulation state, validating all inputs and computing
 * initial accelerations and conservation baselines.
 */
export function createNBodySimulation(
  bodyInits: ReadonlyArray<CelestialBodyInit>,
  dtSeconds: number,
  softeningMeters: number = DEFAULT_SOFTENING_METERS
): NBodySimulationState {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
    throw new Error(`Invalid integration timestep dtSeconds: ${dtSeconds}`);
  }
  if (!Number.isFinite(softeningMeters) || softeningMeters < 0) {
    throw new Error(`Invalid softeningMeters: ${softeningMeters}`);
  }
  for (const b of bodyInits) {
    validateBodyInit(b);
  }

  const initialAcc = computeAccelerations(bodyInits, softeningMeters);
  const bodies: CelestialBodyState[] = bodyInits.map((b, i) => ({
    ...b,
    positionMeters: [...b.positionMeters] as Vec3,
    velocityMps: [...b.velocityMps] as Vec3,
    accelerationMps2: initialAcc[i],
  }));

  const q0 = computeMechanicalQuantities(bodies, softeningMeters);
  const diagnostics = buildDiagnostics(
    bodies,
    softeningMeters,
    dtSeconds,
    0,
    0,
    q0.totalEnergyJ,
    q0.angularMomentumVec,
    q0.angularMomentumMag
  );

  return {
    bodies,
    softeningMeters,
    dtSeconds,
    physicalTimeSeconds: 0,
    stepCount: 0,
    initialTotalEnergyJ: q0.totalEnergyJ,
    initialAngularMomentumVec: q0.angularMomentumVec,
    initialAngularMomentumMag: q0.angularMomentumMag,
    diagnostics,
  };
}

/**
 * Advances the simulation by a single fixed Velocity-Verlet step of `state.dtSeconds`.
 */
export function stepVelocityVerlet(state: NBodySimulationState): NBodySimulationState {
  const dt = state.dtSeconds;
  const halfDt2 = 0.5 * dt * dt;

  // 1. Update positions: r(t + dt) = r(t) + v(t)*dt + 0.5*a(t)*dt^2
  const nextBodiesIntermediate = state.bodies.map((b) => {
    const nx = b.positionMeters[0] + b.velocityMps[0] * dt + b.accelerationMps2[0] * halfDt2;
    const ny = b.positionMeters[1] + b.velocityMps[1] * dt + b.accelerationMps2[1] * halfDt2;
    const nz = b.positionMeters[2] + b.velocityMps[2] * dt + b.accelerationMps2[2] * halfDt2;

    if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz)) {
      throw new Error(`Non-finite position encountered for body "${b.name}"`);
    }

    return {
      ...b,
      positionMeters: [nx, ny, nz] as Vec3,
    };
  });

  // 2. Compute new accelerations a(t + dt) from updated positions
  const nextAcc = computeAccelerations(nextBodiesIntermediate, state.softeningMeters);

  // 3. Update velocities: v(t + dt) = v(t) + 0.5*(a(t) + a(t + dt))*dt
  const halfDt = 0.5 * dt;
  const nextBodies: CelestialBodyState[] = nextBodiesIntermediate.map((b, i) => {
    const aOld = state.bodies[i].accelerationMps2;
    const aNew = nextAcc[i];
    const vx = b.velocityMps[0] + (aOld[0] + aNew[0]) * halfDt;
    const vy = b.velocityMps[1] + (aOld[1] + aNew[1]) * halfDt;
    const vz = b.velocityMps[2] + (aOld[2] + aNew[2]) * halfDt;

    if (!Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz)) {
      throw new Error(`Non-finite velocity encountered for body "${b.name}"`);
    }

    return {
      ...b,
      velocityMps: [vx, vy, vz] as Vec3,
      accelerationMps2: aNew,
    };
  });

  const nextTime = state.physicalTimeSeconds + dt;
  const nextStepCount = state.stepCount + 1;
  const diagnostics = buildDiagnostics(
    nextBodies,
    state.softeningMeters,
    dt,
    nextTime,
    nextStepCount,
    state.initialTotalEnergyJ,
    state.initialAngularMomentumVec,
    state.initialAngularMomentumMag
  );

  return {
    ...state,
    bodies: nextBodies,
    physicalTimeSeconds: nextTime,
    stepCount: nextStepCount,
    diagnostics,
  };
}

/**
 * Advances simulation by `targetPhysicalDeltaSeconds` using fixed `dtSeconds` substeps
 * and an accumulator, bounded by `maxSubsteps` to prevent main-thread or worker stalls.
 */
export function advanceNBodyWithAccumulator(
  state: NBodySimulationState,
  accumulatorSeconds: number,
  targetPhysicalDeltaSeconds: number,
  maxSubsteps: number = 400
): { state: NBodySimulationState; accumulatorSeconds: number; stepsTaken: number } {
  if (!Number.isFinite(targetPhysicalDeltaSeconds) || targetPhysicalDeltaSeconds <= 0) {
    return { state, accumulatorSeconds, stepsTaken: 0 };
  }

  let acc = accumulatorSeconds + targetPhysicalDeltaSeconds;
  let current = state;
  let stepsTaken = 0;

  while (acc >= current.dtSeconds && stepsTaken < maxSubsteps) {
    current = stepVelocityVerlet(current);
    acc -= current.dtSeconds;
    stepsTaken++;
  }

  // If maxSubsteps was hit, clamp remaining accumulator to avoid unbounded lag
  if (stepsTaken >= maxSubsteps && acc > current.dtSeconds * 2) {
    acc = current.dtSeconds;
  }

  return { state: current, accumulatorSeconds: acc, stepsTaken };
}

/* ---------- Analytical Two-Body Reference Helpers ---------- */

export function computeCircularVelocitySI(centralMassKg: number, radiusMeters: number): number {
  if (centralMassKg <= 0 || radiusMeters <= 0) return 0;
  return Math.sqrt((G_SI * centralMassKg) / radiusMeters);
}

export function computeDominantCentralPeriodSI(
  centralMassKg: number,
  radiusMeters: number
): number {
  if (centralMassKg <= 0 || radiusMeters <= 0) return 0;
  return 2 * Math.PI * Math.sqrt(radiusMeters ** 3 / (G_SI * centralMassKg));
}

export function computeTwoBodyPeriodSI(
  m1Kg: number,
  m2Kg: number,
  semiMajorAxisMeters: number
): number {
  const totalMass = m1Kg + m2Kg;
  if (totalMass <= 0 || semiMajorAxisMeters <= 0) return 0;
  return 2 * Math.PI * Math.sqrt(semiMajorAxisMeters ** 3 / (G_SI * totalMass));
}

/**
 * Computes orbital eccentricity from relative position r and relative velocity v
 * in a two-body system with gravitational parameter mu = G * (m1 + m2).
 */
export function computeTwoBodyEccentricity(
  relPosMeters: Vec3,
  relVelMps: Vec3,
  totalMassKg: number
): number {
  const mu = G_SI * totalMassKg;
  const r = vec3Norm(relPosMeters);
  if (mu <= 0 || r <= 0) return 0;

  const v2 =
    relVelMps[0] * relVelMps[0] +
    relVelMps[1] * relVelMps[1] +
    relVelMps[2] * relVelMps[2];
  const rDotV =
    relPosMeters[0] * relVelMps[0] +
    relPosMeters[1] * relVelMps[1] +
    relPosMeters[2] * relVelMps[2];

  // Eccentricity vector: e = ((v^2 - mu/r)*r - (r·v)*v) / mu
  const coeff = v2 - mu / r;
  const ex = (coeff * relPosMeters[0] - rDotV * relVelMps[0]) / mu;
  const ey = (coeff * relPosMeters[1] - rDotV * relVelMps[1]) / mu;
  const ez = (coeff * relPosMeters[2] - rDotV * relVelMps[2]) / mu;

  return Math.hypot(ex, ey, ez);
}
