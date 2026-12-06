/**
 * Special Relativity Analytical Calculation Engine.
 *
 * Units & Conventions:
 * - Dimensionless velocity β = v / c ∈ (-1, 1).
 * - Speed of light c = 299,792,458 m/s.
 * - Minkowski metric signature (+, -): s² = (cΔt)² - Δx².
 * - Flat Minkowski spacetime without gravitational curvature.
 */

export const SPEED_OF_LIGHT_MPS = 299_792_458;

export type SpacetimeIntervalType = 'timelike' | 'lightlike' | 'spacelike';

function assertValidBeta(beta: number, label: string = 'β'): void {
  if (!Number.isFinite(beta)) {
    throw new Error(`${label} must be finite (got ${beta}).`);
  }
  if (Math.abs(beta) >= 1) {
    throw new Error(
      `Massive-frame speed |${label}| must be strictly less than 1 (|v| < c); got ${beta}.`,
    );
  }
}

function assertFiniteNonNegative(val: number, label: string): void {
  if (!Number.isFinite(val) || val < 0) {
    throw new Error(`${label} must be finite and non-negative (got ${val}).`);
  }
}

export function lorentzFactor(beta: number): number {
  assertValidBeta(beta, 'β');
  return 1 / Math.sqrt(1 - beta * beta);
}

export function lorentzTransform(
  ct: number,
  x: number,
  beta: number,
): {
  ctPrime: number;
  xPrime: number;
  gamma: number;
  intervalSquared: number;
  intervalSquaredPrime: number;
  intervalType: SpacetimeIntervalType;
} {
  if (!Number.isFinite(ct) || !Number.isFinite(x)) {
    throw new Error('Spacetime coordinates (ct, x) must be finite.');
  }
  const gamma = lorentzFactor(beta);
  const ctPrime = gamma * (ct - beta * x);
  const xPrime = gamma * (x - beta * ct);
  const intervalSquared = ct * ct - x * x;
  const intervalSquaredPrime = ctPrime * ctPrime - xPrime * xPrime;

  let intervalType: SpacetimeIntervalType = 'lightlike';
  if (intervalSquared > 1e-9) intervalType = 'timelike';
  else if (intervalSquared < -1e-9) intervalType = 'spacelike';

  return {
    ctPrime,
    xPrime,
    gamma,
    intervalSquared,
    intervalSquaredPrime,
    intervalType,
  };
}

export function computeTimeDilation(
  properTime: number,
  beta: number,
): { dilatedTime: number; gamma: number } {
  assertFiniteNonNegative(properTime, 'Proper time');
  const gamma = lorentzFactor(beta);
  return { dilatedTime: gamma * properTime, gamma };
}

export function computeLengthContraction(
  properLength: number,
  beta: number,
): { contractedLength: number; gamma: number } {
  assertFiniteNonNegative(properLength, 'Proper length');
  const gamma = lorentzFactor(beta);
  return { contractedLength: properLength / gamma, gamma };
}

export function relativisticVelocityAddition(
  beta1: number,
  beta2: number,
): number {
  assertValidBeta(beta1, 'β₁');
  assertValidBeta(beta2, 'β₂');
  const denom = 1 + beta1 * beta2;
  if (Math.abs(denom) <= 1e-15) {
    throw new Error('Invalid velocity-addition denominator.');
  }
  return (beta1 + beta2) / denom;
}

export function computeRelativisticKinematics(
  restMassMeV: number,
  beta: number,
): {
  gamma: number;
  restEnergyMeV: number;
  totalEnergyMeV: number;
  kineticEnergyMeV: number;
  momentumMeVOverC: number;
  invariantResidual: number;
} {
  assertFiniteNonNegative(restMassMeV, 'Rest mass');
  const gamma = lorentzFactor(beta);
  const restEnergyMeV = restMassMeV;
  const totalEnergyMeV = gamma * restEnergyMeV;
  const kineticEnergyMeV = (gamma - 1) * restEnergyMeV;
  const momentumMeVOverC = gamma * restEnergyMeV * beta;
  const invariantResidual = Math.abs(
    totalEnergyMeV * totalEnergyMeV -
      momentumMeVOverC * momentumMeVOverC -
      restEnergyMeV * restEnergyMeV,
  );

  return {
    gamma,
    restEnergyMeV,
    totalEnergyMeV,
    kineticEnergyMeV,
    momentumMeVOverC,
    invariantResidual,
  };
}

export function computeLongitudinalDopplerFactor(beta: number): number {
  assertValidBeta(beta, 'β');
  return Math.sqrt((1 + beta) / (1 - beta));
}
