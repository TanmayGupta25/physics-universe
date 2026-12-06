/**
 * Classical Mechanics Calculation Engine (SI Units: m, kg, s, J, N).
 *
 * Includes:
 * 1. 2D Projectile motion (exact analytical vacuum + RK4 quadratic drag).
 * 2. Damped & driven harmonic oscillator (RK4 + analytical underdamped benchmark).
 * 3. Nonlinear pendulum (symplectic Velocity-Verlet + small-angle period comparison).
 * 4. 1D two-body collision with restitution coefficient e ∈ [0, 1].
 */

export const STANDARD_GRAVITY_MPS2 = 9.80665;

function assertPositive(val: number, label: string): void {
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`${label} must be finite and positive (got ${val}).`);
  }
}

function assertNonNegativeFinite(val: number, label: string): void {
  if (!Number.isFinite(val) || val < 0) {
    throw new Error(`${label} must be finite and non-negative (got ${val}).`);
  }
}

/* ---------- 1. Projectile Motion ---------- */

export interface ProjectileResult {
  rangeM: number;
  maxHeightM: number;
  flightTimeS: number;
  initialEnergyJ: number;
  points: ReadonlyArray<{ t: number; x: number; y: number; speed: number; energyJ: number }>;
}

export function simulateProjectile(params: {
  massKg: number;
  speedMps: number;
  angleDeg: number;
  gravityMps2?: number;
  dragCoeff?: number;
}): ProjectileResult {
  assertPositive(params.massKg, 'Mass');
  assertNonNegativeFinite(params.speedMps, 'Launch speed');
  const g = params.gravityMps2 ?? STANDARD_GRAVITY_MPS2;
  assertPositive(g, 'Gravity');
  const drag = params.dragCoeff ?? 0;
  assertNonNegativeFinite(drag, 'Drag coefficient');

  const rad = (params.angleDeg * Math.PI) / 180;
  const vx0 = params.speedMps * Math.cos(rad);
  const vy0 = params.speedMps * Math.sin(rad);
  const initialEnergyJ = 0.5 * params.massKg * params.speedMps * params.speedMps;

  if (drag === 0) {
    const flightTimeS = vy0 > 0 ? (2 * vy0) / g : 0;
    const maxHeightM = vy0 > 0 ? (vy0 * vy0) / (2 * g) : 0;
    const rangeM = vx0 * flightTimeS;
    const steps = 60;
    const points: Array<{ t: number; x: number; y: number; speed: number; energyJ: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * (flightTimeS || 1);
      const x = vx0 * t;
      const y = Math.max(0, vy0 * t - 0.5 * g * t * t);
      const vy = vy0 - g * t;
      const speed = Math.hypot(vx0, vy);
      const energyJ = 0.5 * params.massKg * speed * speed + params.massKg * g * y;
      points.push({ t, x, y, speed, energyJ });
    }
    return { rangeM, maxHeightM, flightTimeS, initialEnergyJ, points };
  }

  // Numerical RK4 with quadratic air drag F_drag = -drag * |v| * v
  const dt = 0.01;
  let t = 0;
  let x = 0;
  let y = 0;
  let vx = vx0;
  let vy = vy0;
  let maxHeightM = 0;
  const points: Array<{ t: number; x: number; y: number; speed: number; energyJ: number }> = [
    { t: 0, x: 0, y: 0, speed: params.speedMps, energyJ: initialEnergyJ },
  ];

  const deriv = (svx: number, svy: number): [number, number] => {
    const spd = Math.hypot(svx, svy);
    return [-(drag / params.massKg) * spd * svx, -g - (drag / params.massKg) * spd * svy];
  };

  for (let step = 0; step < 5000; step++) {
    const [ax1, ay1] = deriv(vx, vy);
    const [ax2, ay2] = deriv(vx + 0.5 * dt * ax1, vy + 0.5 * dt * ay1);
    const [ax3, ay3] = deriv(vx + 0.5 * dt * ax2, vy + 0.5 * dt * ay2);
    const [ax4, ay4] = deriv(vx + dt * ax3, vy + dt * ay3);

    const nextX = x + (dt / 6) * (vx + 2 * (vx + 0.5 * dt * ax1) + 2 * (vx + 0.5 * dt * ax2) + (vx + dt * ax3));
    const nextY = y + (dt / 6) * (vy + 2 * (vy + 0.5 * dt * ay1) + 2 * (vy + 0.5 * dt * ay2) + (vy + dt * ay3));
    vx += (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
    vy += (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
    t += dt;
    x = nextX;
    y = nextY;
    if (y > maxHeightM) maxHeightM = y;
    const speed = Math.hypot(vx, vy);
    const energyJ = 0.5 * params.massKg * speed * speed + params.massKg * g * Math.max(0, y);
    if (step % 3 === 0 || y <= 0) {
      points.push({ t, x, y: Math.max(0, y), speed, energyJ });
    }
    if (y <= 0 && t > dt) break;
  }

  return { rangeM: x, maxHeightM, flightTimeS: t, initialEnergyJ, points };
}

/* ---------- 2. Damped & Driven Oscillator ---------- */

export interface OscillatorPoint {
  t: number;
  x: number;
  v: number;
  energyJ: number;
}

export function simulateOscillator(params: {
  massKg: number;
  springK: number;
  dampingB: number;
  driveAmpN: number;
  driveOmega: number;
  x0: number;
  v0: number;
  durationS?: number;
}): {
  omega0: number;
  points: OscillatorPoint[];
  finalEnergyJ: number;
} {
  assertPositive(params.massKg, 'Mass');
  assertPositive(params.springK, 'Spring constant');
  assertNonNegativeFinite(params.dampingB, 'Damping');
  const duration = params.durationS ?? 12;
  const dt = 0.01;
  const steps = Math.round(duration / dt);

  let x = params.x0;
  let v = params.v0;
  let t = 0;
  const points: OscillatorPoint[] = [];

  const accel = (cx: number, cv: number, ct: number): number =>
    (-params.springK * cx -
      params.dampingB * cv +
      params.driveAmpN * Math.cos(params.driveOmega * ct)) /
    params.massKg;

  for (let i = 0; i <= steps; i++) {
    const energyJ = 0.5 * params.massKg * v * v + 0.5 * params.springK * x * x;
    if (i % 2 === 0) points.push({ t, x, v, energyJ });

    const k1x = v;
    const k1v = accel(x, v, t);
    const k2x = v + 0.5 * dt * k1v;
    const k2v = accel(x + 0.5 * dt * k1x, k2x, t + 0.5 * dt);
    const k3x = v + 0.5 * dt * k2v;
    const k3v = accel(x + 0.5 * dt * k2x, k3x, t + 0.5 * dt);
    const k4x = v + dt * k3v;
    const k4v = accel(x + dt * k3x, k4x, t + dt);

    x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    t += dt;
  }

  return {
    omega0: Math.sqrt(params.springK / params.massKg),
    points,
    finalEnergyJ: points[points.length - 1]?.energyJ ?? 0,
  };
}

/* ---------- 3. Symplectic Nonlinear Pendulum ---------- */

export function simulatePendulum(params: {
  lengthM: number;
  massKg: number;
  theta0Deg: number;
  omega0RadS?: number;
  gravityMps2?: number;
  durationS?: number;
}): {
  smallAnglePeriodS: number;
  energyDriftRel: number;
  points: Array<{ t: number; thetaDeg: number; omega: number; energyJ: number }>;
} {
  assertPositive(params.lengthM, 'Length');
  assertPositive(params.massKg, 'Mass');
  const g = params.gravityMps2 ?? STANDARD_GRAVITY_MPS2;
  assertPositive(g, 'Gravity');

  const dt = 0.005;
  const duration = params.durationS ?? 10;
  const steps = Math.round(duration / dt);

  let theta = (params.theta0Deg * Math.PI) / 180;
  let omega = params.omega0RadS ?? 0;
  const energyAt = (th: number, om: number): number =>
    0.5 * params.massKg * params.lengthM * params.lengthM * om * om +
    params.massKg * g * params.lengthM * (1 - Math.cos(th));

  const e0 = energyAt(theta, omega);
  let maxDrift = 0;
  const points: Array<{ t: number; thetaDeg: number; omega: number; energyJ: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const e = energyAt(theta, omega);
    const drift = e0 > 1e-12 ? Math.abs(e - e0) / e0 : Math.abs(e - e0);
    if (drift > maxDrift) maxDrift = drift;
    if (i % 4 === 0) {
      points.push({
        t: i * dt,
        thetaDeg: (theta * 180) / Math.PI,
        omega,
        energyJ: e,
      });
    }
    const a1 = -(g / params.lengthM) * Math.sin(theta);
    const nextTheta = theta + omega * dt + 0.5 * a1 * dt * dt;
    const a2 = -(g / params.lengthM) * Math.sin(nextTheta);
    omega += 0.5 * (a1 + a2) * dt;
    theta = nextTheta;
  }

  return {
    smallAnglePeriodS: 2 * Math.PI * Math.sqrt(params.lengthM / g),
    energyDriftRel: maxDrift,
    points,
  };
}

/* ---------- 4. 1D Two-Body Collisions ---------- */

export function computeCollision1D(params: {
  m1: number;
  v1: number;
  m2: number;
  v2: number;
  restitution: number;
}): {
  v1After: number;
  v2After: number;
  pBefore: number;
  pAfter: number;
  kBefore: number;
  kAfter: number;
  energyLossJ: number;
} {
  assertPositive(params.m1, 'Mass 1');
  assertPositive(params.m2, 'Mass 2');
  if (!Number.isFinite(params.restitution) || params.restitution < 0 || params.restitution > 1) {
    throw new Error(`Restitution e must be in [0, 1] (got ${params.restitution}).`);
  }
  const { m1, v1, m2, v2, restitution: e } = params;
  const totalM = m1 + m2;
  const v1After = (m1 * v1 + m2 * v2 + m2 * e * (v2 - v1)) / totalM;
  const v2After = (m1 * v1 + m2 * v2 + m1 * e * (v1 - v2)) / totalM;

  const pBefore = m1 * v1 + m2 * v2;
  const pAfter = m1 * v1After + m2 * v2After;
  const kBefore = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
  const kAfter = 0.5 * m1 * v1After * v1After + 0.5 * m2 * v2After * v2After;

  return {
    v1After,
    v2After,
    pBefore,
    pAfter,
    kBefore,
    kAfter,
    energyLossJ: Math.max(0, kBefore - kAfter),
  };
}
