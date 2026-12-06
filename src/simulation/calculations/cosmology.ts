/**
 * Cosmology & FLRW Expansion Engine (SI / Astrophysical Units).
 *
 * Implements:
 * - Flat / general FLRW Friedmann equation H(a) = H0 * sqrt(Omega_r a^-4 + Omega_m a^-3 + Omega_k a^-2 + Omega_L)
 * - Critical density rho_c = 3 H0^2 / (8 pi G)
 * - Numerical quadrature for cosmic age t(a), lookback time t_L(z), and comoving distance chi(z)
 * - Low-redshift Hubble law v = H0 * d with explicit linear-regime disclosure
 * - Cosmological redshift 1 + z = 1 / a
 */

export const COSMO_G_SI = 6.6743e-11; // m^3 kg^-1 s^-2
export const COSMO_C_KM_S = 299792.458; // km/s
export const COSMO_MPC_KM = 3.085677581491367e19; // km
export const COSMO_SEC_PER_GYR = 365.25 * 86400 * 1e9; // s
export const COSMO_PROTON_MASS_KG = 1.67262192369e-27; // kg

export type CosmologyPresetId = 'planck-lcdm' | 'einstein-de-sitter' | 'de-sitter';

export interface CosmologyParams {
  h0KmSPerMpc: number;
  omegaM: number;
  omegaLambda: number;
  omegaR: number;
  targetRedshift: number;
  hubbleDistanceMpc: number;
}

export interface CosmologySummary {
  h0PerSec: number;
  hubbleTimeGyr: number;
  criticalDensityKgM3: number;
  criticalProtonsPerM3: number;
  omegaK: number;
  ageTodayGyr: number | null;
  lookbackTimeGyr: number;
  comovingDistanceMpc: number;
  scaleFactorAtZ: number;
  hubbleAtZKmsMpc: number;
  hubbleLawVelocityKmS: number;
  hubbleLawExceedsC: boolean;
}

export interface ExpansionSample {
  timeGyr: number;
  scaleFactor: number;
  redshift: number;
  hubbleKmSMpc: number;
}

export const COSMOLOGY_PRESETS: Record<
  CosmologyPresetId,
  { label: string; description: string; params: CosmologyParams }
> = {
  'planck-lcdm': {
    label: 'Flat ΛCDM (Planck-like)',
    description: 'Concordance flat ΛCDM universe (H₀ = 67.4 km/s/Mpc, Ω_m = 0.315, Ω_Λ = 0.6849).',
    params: {
      h0KmSPerMpc: 67.4,
      omegaM: 0.315,
      omegaLambda: 0.68491,
      omegaR: 0.00009,
      targetRedshift: 1.5,
      hubbleDistanceMpc: 250,
    },
  },
  'einstein-de-sitter': {
    label: 'Matter-Only (EdS)',
    description: 'Flat matter-dominated Einstein–de Sitter universe (Ω_m = 1, Ω_Λ = 0).',
    params: {
      h0KmSPerMpc: 67.4,
      omegaM: 1.0,
      omegaLambda: 0.0,
      omegaR: 0.0,
      targetRedshift: 1.5,
      hubbleDistanceMpc: 250,
    },
  },
  'de-sitter': {
    label: 'Vacuum-Dominated (de Sitter)',
    description: 'Pure dark-energy exponential expansion (Ω_Λ = 1, Ω_m = 0, no Big Bang singularity).',
    params: {
      h0KmSPerMpc: 67.4,
      omegaM: 0.0,
      omegaLambda: 1.0,
      omegaR: 0.0,
      targetRedshift: 1.5,
      hubbleDistanceMpc: 250,
    },
  },
};

export function h0ToPerSec(h0KmSPerMpc: number): number {
  return Math.max(1, h0KmSPerMpc) / COSMO_MPC_KM;
}

export function computeCriticalDensityKgM3(h0KmSPerMpc: number): number {
  const h0 = h0ToPerSec(h0KmSPerMpc);
  return (3 * h0 * h0) / (8 * Math.PI * COSMO_G_SI);
}

export function computeHubbleE(
  a: number,
  omegaM: number,
  omegaLambda: number,
  omegaR: number,
): number {
  const safeA = Math.max(1e-5, a);
  const omegaK = 1 - omegaM - omegaLambda - omegaR;
  const inside =
    omegaR * Math.pow(safeA, -4) +
    omegaM * Math.pow(safeA, -3) +
    omegaK * Math.pow(safeA, -2) +
    omegaLambda;
  return Math.sqrt(Math.max(1e-12, inside));
}

export function integrateCosmicTimeIntervalGyr(
  aStart: number,
  aEnd: number,
  params: CosmologyParams,
  steps = 400,
): number {
  if (aEnd <= aStart) return 0;
  const h0Sec = h0ToPerSec(params.h0KmSPerMpc);
  const hubbleTimeGyr = 1 / (h0Sec * COSMO_SEC_PER_GYR);
  const n = Math.max(40, steps);
  const da = (aEnd - aStart) / n;
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const aMid = aStart + (i + 0.5) * da;
    const eMid = computeHubbleE(aMid, params.omegaM, params.omegaLambda, params.omegaR);
    sum += 1 / (aMid * eMid);
  }
  return sum * da * hubbleTimeGyr;
}

export function computeComovingDistanceMpc(
  z: number,
  params: CosmologyParams,
  steps = 300,
): number {
  if (z <= 0) return 0;
  const h0 = Math.max(1, params.h0KmSPerMpc);
  const dH = COSMO_C_KM_S / h0; // Hubble distance in Mpc
  const n = Math.max(40, steps);
  const dz = z / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const zMid = (i + 0.5) * dz;
    const aMid = 1 / (1 + zMid);
    const eMid = computeHubbleE(aMid, params.omegaM, params.omegaLambda, params.omegaR);
    sum += 1 / eMid;
  }
  return dH * sum * dz;
}

export function analyzeCosmology(params: CosmologyParams): CosmologySummary {
  const h0PerSec = h0ToPerSec(params.h0KmSPerMpc);
  const hubbleTimeGyr = 1 / (h0PerSec * COSMO_SEC_PER_GYR);
  const criticalDensityKgM3 = computeCriticalDensityKgM3(params.h0KmSPerMpc);
  const criticalProtonsPerM3 = criticalDensityKgM3 / COSMO_PROTON_MASS_KG;
  const omegaK = 1 - params.omegaM - params.omegaLambda - params.omegaR;

  const hasBigBang = params.omegaM > 1e-4 || params.omegaR > 1e-6;
  const ageTodayGyr = hasBigBang
    ? integrateCosmicTimeIntervalGyr(1e-5, 1, params, 500)
    : null;

  const z = Math.max(0, params.targetRedshift);
  const scaleFactorAtZ = 1 / (1 + z);
  const lookbackTimeGyr = integrateCosmicTimeIntervalGyr(scaleFactorAtZ, 1, params, 400);
  const comovingDistanceMpc = computeComovingDistanceMpc(z, params, 300);
  const hubbleAtZKmsMpc =
    params.h0KmSPerMpc *
    computeHubbleE(scaleFactorAtZ, params.omegaM, params.omegaLambda, params.omegaR);
  const hubbleLawVelocityKmS = params.h0KmSPerMpc * params.hubbleDistanceMpc;

  return {
    h0PerSec,
    hubbleTimeGyr,
    criticalDensityKgM3,
    criticalProtonsPerM3,
    omegaK,
    ageTodayGyr,
    lookbackTimeGyr,
    comovingDistanceMpc,
    scaleFactorAtZ,
    hubbleAtZKmsMpc,
    hubbleLawVelocityKmS,
    hubbleLawExceedsC: hubbleLawVelocityKmS > COSMO_C_KM_S,
  };
}

export function sampleExpansionHistory(
  params: CosmologyParams,
  numSamples = 120,
): ExpansionSample[] {
  const count = Math.max(20, numSamples);
  const aMin = 0.05;
  const aMax = 2.0;
  const samples: ExpansionSample[] = [];
  const hasBigBang = params.omegaM > 1e-4 || params.omegaR > 1e-6;
  const t0 = hasBigBang ? integrateCosmicTimeIntervalGyr(1e-5, 1, params, 400) : 0;

  for (let i = 0; i < count; i++) {
    const a = aMin + (i / (count - 1)) * (aMax - aMin);
    const timeGyr = hasBigBang
      ? integrateCosmicTimeIntervalGyr(1e-5, a, params, 180)
      : t0 + (a >= 1
          ? integrateCosmicTimeIntervalGyr(1, a, params, 120)
          : -integrateCosmicTimeIntervalGyr(a, 1, params, 120));
    const h =
      params.h0KmSPerMpc *
      computeHubbleE(a, params.omegaM, params.omegaLambda, params.omegaR);
    samples.push({
      timeGyr,
      scaleFactor: a,
      redshift: 1 / a - 1,
      hubbleKmSMpc: h,
    });
  }
  return samples;
}
