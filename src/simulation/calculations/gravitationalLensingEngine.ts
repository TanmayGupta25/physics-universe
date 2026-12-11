/**
 * Gravitational Lensing Thin-Lens Calculation Engine.
 *
 * Implements the point-mass thin-lens approximation:
 *   theta_E = sqrt((4 G M / c^2) * D_LS / (D_L * D_S))
 *   y^2 - u*y - 1 = 0  =>  y_+/- = (u +/- sqrt(u^2 + 4)) / 2
 *   mu_total = (u^2 + 2) / (u * sqrt(u^2 + 4))
 *
 * Scientific scope:
 * - Thin-lens, weak-field general-relativistic deflection around a point-mass lens.
 * - Uses flat-space distance difference D_LS = D_S - D_L as an educational approximation.
 */

export const LENS_G_SI = 6.6743e-11; // m^3 kg^-1 s^-2
export const LENS_C_SI = 299792458; // m/s
export const LENS_SOLAR_MASS_KG = 1.98847e30; // kg
export const LENS_MPC_METERS = 3.085677581491367e22; // m
export const RAD_TO_ARCSEC = (180 / Math.PI) * 3600;

export interface LensingParams {
  lensMass10e12Solar: number; // 10^12 M_sun (galaxy-scale lens)
  sourceOffsetXArcsec: number;
  sourceOffsetYArcsec: number;
  lensDistanceMpc: number;
  sourceDistanceMpc: number;
  showLightRays: boolean;
}

export type LensingRegime = 'einstein-ring' | 'einstein-arcs' | 'multiple-images';

export interface LensingImageSolution {
  einsteinRadiusArcsec: number;
  sourceBetaArcsec: number;
  normalizedBetaU: number;
  regime: LensingRegime;
  thetaPlusArcsec: number;
  thetaMinusArcsec: number;
  muPlus: number;
  muMinus: number;
  totalMagnification: number | null;
  imagePlusPosArcsec: [number, number];
  imageMinusPosArcsec: [number, number];
}

export const DEFAULT_LENSING_PARAMS: LensingParams = {
  lensMass10e12Solar: 2.0,
  sourceOffsetXArcsec: 0.35,
  sourceOffsetYArcsec: 0.0,
  lensDistanceMpc: 800,
  sourceDistanceMpc: 1600,
  showLightRays: true,
};

export function computeEinsteinRadiusArcsec(
  lensMass10e12Solar: number,
  lensDistanceMpc: number,
  sourceDistanceMpc: number,
): number {
  if (!Number.isFinite(lensMass10e12Solar) || lensMass10e12Solar <= 0) {
    throw new Error(`Lens mass must be finite and positive (got ${lensMass10e12Solar}).`);
  }
  if (!Number.isFinite(lensDistanceMpc) || lensDistanceMpc <= 0) {
    throw new Error(`Lens distance D_L must be finite and positive (got ${lensDistanceMpc}).`);
  }
  if (!Number.isFinite(sourceDistanceMpc) || sourceDistanceMpc <= lensDistanceMpc) {
    throw new Error(
      `Source distance D_S (${sourceDistanceMpc}) must be finite and greater than D_L (${lensDistanceMpc}).`,
    );
  }
  const mKg = lensMass10e12Solar * 1e12 * LENS_SOLAR_MASS_KG;
  const dL = lensDistanceMpc * LENS_MPC_METERS;
  const dS = sourceDistanceMpc * LENS_MPC_METERS;
  const dLS = dS - dL;
  const thetaRad = Math.sqrt(((4 * LENS_G_SI * mKg) / (LENS_C_SI * LENS_C_SI)) * (dLS / (dL * dS)));
  return thetaRad * RAD_TO_ARCSEC;
}

export function solvePointMassLens(params: LensingParams): LensingImageSolution {
  if (
    !Number.isFinite(params.sourceOffsetXArcsec) ||
    !Number.isFinite(params.sourceOffsetYArcsec)
  ) {
    throw new Error('Source angular offsets must be finite numbers.');
  }
  const einsteinRadiusArcsec = computeEinsteinRadiusArcsec(
    params.lensMass10e12Solar,
    params.lensDistanceMpc,
    params.sourceDistanceMpc,
  );
  const bx = params.sourceOffsetXArcsec;
  const by = params.sourceOffsetYArcsec;
  const sourceBetaArcsec = Math.hypot(bx, by);
  const normalizedBetaU = sourceBetaArcsec / Math.max(1e-6, einsteinRadiusArcsec);

  const root = Math.sqrt(normalizedBetaU * normalizedBetaU + 4);
  const yPlus = 0.5 * (normalizedBetaU + root);
  const yMinus = 0.5 * (normalizedBetaU - root);

  const thetaPlusArcsec = yPlus * einsteinRadiusArcsec;
  const thetaMinusArcsec = yMinus * einsteinRadiusArcsec;

  const ux = sourceBetaArcsec > 1e-8 ? bx / sourceBetaArcsec : 1;
  const uy = sourceBetaArcsec > 1e-8 ? by / sourceBetaArcsec : 0;

  const regime: LensingRegime =
    normalizedBetaU <= 0.04
      ? 'einstein-ring'
      : normalizedBetaU <= 0.35
        ? 'einstein-arcs'
        : 'multiple-images';

  const safeU = Math.max(0.02, normalizedBetaU);
  const safeRoot = Math.sqrt(safeU * safeU + 4);
  const term = 0.5 * (safeU / safeRoot + safeRoot / safeU);
  const muPlus = 0.5 * (term + 1);
  const muMinus = 0.5 * (term - 1);
  const totalMagnification =
    normalizedBetaU <= 0.02
      ? null
      : (normalizedBetaU * normalizedBetaU + 2) / (normalizedBetaU * root);

  return {
    einsteinRadiusArcsec,
    sourceBetaArcsec,
    normalizedBetaU,
    regime,
    thetaPlusArcsec,
    thetaMinusArcsec,
    muPlus,
    muMinus,
    totalMagnification,
    imagePlusPosArcsec: [ux * thetaPlusArcsec, uy * thetaPlusArcsec],
    imageMinusPosArcsec: [ux * thetaMinusArcsec, uy * thetaMinusArcsec],
  };
}
