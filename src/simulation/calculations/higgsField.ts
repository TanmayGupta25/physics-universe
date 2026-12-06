/**
 * Higgs Field & Electroweak Symmetry Breaking Calculation Engine.
 *
 * Units: Natural units (ħ = c = 1), energies in GeV.
 * Standard Model reference: v ≈ 246.22 GeV, m_H ≈ 125.25 GeV.
 *
 * Scientific caveat:
 *   The Higgs mechanism gives mass to W±, Z⁰, and charged fermions via Yukawa
 *   couplings; ~99% of hadronic (proton/neutron) mass comes from QCD binding energy.
 */

export const SM_HIGGS_VEV_GEV = 246.22;

export interface HiggsPotentialSummary {
  mu2GeV2: number;
  lambda: number;
  isSymmetryBroken: boolean;
  vevGeV: number;
  higgsMassGeV: number;
  potentialAtMinGeV4: number;
}

export function analyzeHiggsPotential(
  mu2GeV2: number,
  lambda: number,
): HiggsPotentialSummary {
  if (!Number.isFinite(mu2GeV2)) {
    throw new Error('μ² must be finite.');
  }
  if (!Number.isFinite(lambda) || lambda <= 0) {
    throw new Error(`Quartic self-coupling λ must be positive (got ${lambda}).`);
  }

  if (mu2GeV2 >= 0) {
    return {
      mu2GeV2,
      lambda,
      isSymmetryBroken: false,
      vevGeV: 0,
      higgsMassGeV: Math.sqrt(mu2GeV2),
      potentialAtMinGeV4: 0,
    };
  }

  // V(φ) = μ² |φ|² + λ |φ|⁴, with |φ| = v / √2 => V(v) = (μ²/2)v² + (λ/4)v⁴
  // Minimum: v² = -μ² / λ  =>  m_H = √(2 λ v²) = √(-2 μ²)
  const vevGeV = Math.sqrt(-mu2GeV2 / lambda);
  const higgsMassGeV = Math.sqrt(-2 * mu2GeV2);
  const potentialAtMinGeV4 = -(mu2GeV2 * mu2GeV2) / (4 * lambda);

  return {
    mu2GeV2,
    lambda,
    isSymmetryBroken: true,
    vevGeV,
    higgsMassGeV,
    potentialAtMinGeV4,
  };
}

export function sampleHiggsPotentialCurve(
  mu2GeV2: number,
  lambda: number,
  maxPhiGeV: number = 320,
): Array<{ phi: number; potential: number }> {
  const out: Array<{ phi: number; potential: number }> = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const phi = -maxPhiGeV + (2 * maxPhiGeV * i) / steps;
    const potential = 0.5 * mu2GeV2 * phi * phi + 0.25 * lambda * Math.pow(phi, 4);
    out.push({ phi, potential });
  }
  return out;
}

export function computeYukawaFermionMassGeV(
  yukawaCoupling: number,
  vevGeV: number,
): number {
  if (!Number.isFinite(yukawaCoupling) || yukawaCoupling < 0) {
    throw new Error('Yukawa coupling must be non-negative.');
  }
  return (yukawaCoupling * vevGeV) / Math.SQRT2;
}
