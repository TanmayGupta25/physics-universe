/**
 * Particle Physics Standard Model Spectrum, Conservation Laws & Relativistic Kinematics.
 *
 * Masses in MeV/c² (PDG reference values for educational accuracy).
 */

export interface ParticleSpec {
  id: string;
  symbol: string;
  name: string;
  category: 'quark' | 'lepton' | 'boson' | 'hadron';
  massMeV: number;
  charge: number;
  spin: string;
  baryonNumber: number;
  leptonE: number;
  leptonMu: number;
  leptonTau: number;
}

export const STANDARD_MODEL_PARTICLES: ReadonlyArray<ParticleSpec> = [
  { id: 'u', symbol: 'u', name: 'Up Quark', category: 'quark', massMeV: 2.16, charge: 2 / 3, spin: '1/2', baryonNumber: 1 / 3, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'd', symbol: 'd', name: 'Down Quark', category: 'quark', massMeV: 4.67, charge: -1 / 3, spin: '1/2', baryonNumber: 1 / 3, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'c', symbol: 'c', name: 'Charm Quark', category: 'quark', massMeV: 1270, charge: 2 / 3, spin: '1/2', baryonNumber: 1 / 3, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 's', symbol: 's', name: 'Strange Quark', category: 'quark', massMeV: 93.4, charge: -1 / 3, spin: '1/2', baryonNumber: 1 / 3, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 't', symbol: 't', name: 'Top Quark', category: 'quark', massMeV: 172690, charge: 2 / 3, spin: '1/2', baryonNumber: 1 / 3, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'b', symbol: 'b', name: 'Bottom Quark', category: 'quark', massMeV: 4180, charge: -1 / 3, spin: '1/2', baryonNumber: 1 / 3, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'e-', symbol: 'e⁻', name: 'Electron', category: 'lepton', massMeV: 0.511, charge: -1, spin: '1/2', baryonNumber: 0, leptonE: 1, leptonMu: 0, leptonTau: 0 },
  { id: 'nue', symbol: 'ν_e', name: 'Electron Neutrino', category: 'lepton', massMeV: 0, charge: 0, spin: '1/2', baryonNumber: 0, leptonE: 1, leptonMu: 0, leptonTau: 0 },
  { id: 'nuebar', symbol: 'ν̄_e', name: 'Electron Antineutrino', category: 'lepton', massMeV: 0, charge: 0, spin: '1/2', baryonNumber: 0, leptonE: -1, leptonMu: 0, leptonTau: 0 },
  { id: 'mu-', symbol: 'μ⁻', name: 'Muon', category: 'lepton', massMeV: 105.658, charge: -1, spin: '1/2', baryonNumber: 0, leptonE: 0, leptonMu: 1, leptonTau: 0 },
  { id: 'numu', symbol: 'ν_μ', name: 'Muon Neutrino', category: 'lepton', massMeV: 0, charge: 0, spin: '1/2', baryonNumber: 0, leptonE: 0, leptonMu: 1, leptonTau: 0 },
  { id: 'gamma', symbol: 'γ', name: 'Photon', category: 'boson', massMeV: 0, charge: 0, spin: '1', baryonNumber: 0, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'W+', symbol: 'W⁺', name: 'W⁺ Boson', category: 'boson', massMeV: 80377, charge: 1, spin: '1', baryonNumber: 0, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'Z0', symbol: 'Z⁰', name: 'Z⁰ Boson', category: 'boson', massMeV: 91187.6, charge: 0, spin: '1', baryonNumber: 0, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'H0', symbol: 'H⁰', name: 'Higgs Boson', category: 'boson', massMeV: 125250, charge: 0, spin: '0', baryonNumber: 0, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'p', symbol: 'p', name: 'Proton', category: 'hadron', massMeV: 938.272, charge: 1, spin: '1/2', baryonNumber: 1, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'n', symbol: 'n', name: 'Neutron', category: 'hadron', massMeV: 939.565, charge: 0, spin: '1/2', baryonNumber: 1, leptonE: 0, leptonMu: 0, leptonTau: 0 },
  { id: 'pi0', symbol: 'π⁰', name: 'Neutral Pion', category: 'hadron', massMeV: 134.977, charge: 0, spin: '0', baryonNumber: 0, leptonE: 0, leptonMu: 0, leptonTau: 0 },
];

export function getParticleById(id: string): ParticleSpec {
  const found = STANDARD_MODEL_PARTICLES.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Unknown particle id "${id}".`);
  }
  return found;
}

export interface DecayCheckResult {
  parent: ParticleSpec;
  daughters: ParticleSpec[];
  chargeConserved: boolean;
  baryonConserved: boolean;
  leptonEConserved: boolean;
  leptonMuConserved: boolean;
  kinematicallyAllowed: boolean;
  qValueMeV: number;
  allValid: boolean;
}

export function checkParticleDecay(
  parentId: string,
  daughterIds: ReadonlyArray<string>,
): DecayCheckResult {
  const parent = getParticleById(parentId);
  if (daughterIds.length === 0) {
    throw new Error('Decay must specify at least one daughter particle.');
  }
  const daughters = daughterIds.map(getParticleById);

  const sum = (fn: (p: ParticleSpec) => number) =>
    daughters.reduce((acc, d) => acc + fn(d), 0);

  const tol = 1e-6;
  const chargeConserved = Math.abs(parent.charge - sum((p) => p.charge)) < tol;
  const baryonConserved = Math.abs(parent.baryonNumber - sum((p) => p.baryonNumber)) < tol;
  const leptonEConserved = Math.abs(parent.leptonE - sum((p) => p.leptonE)) < tol;
  const leptonMuConserved = Math.abs(parent.leptonMu - sum((p) => p.leptonMu)) < tol;

  const qValueMeV = parent.massMeV - sum((p) => p.massMeV);
  const kinematicallyAllowed = qValueMeV >= -1e-6;

  return {
    parent,
    daughters,
    chargeConserved,
    baryonConserved,
    leptonEConserved,
    leptonMuConserved,
    kinematicallyAllowed,
    qValueMeV,
    allValid:
      chargeConserved &&
      baryonConserved &&
      leptonEConserved &&
      leptonMuConserved &&
      kinematicallyAllowed,
  };
}

/**
 * Computes relativistic invariant mass M c² = √((Σ E_i)² - ||Σ p_i c||²).
 */
export function computeInvariantMassMeV(
  fourVectors: ReadonlyArray<{ eMeV: number; pxMeV: number; pyMeV: number; pzMeV: number }>,
): number {
  let eTot = 0;
  let pxTot = 0;
  let pyTot = 0;
  let pzTot = 0;
  for (const v of fourVectors) {
    eTot += v.eMeV;
    pxTot += v.pxMeV;
    pyTot += v.pyMeV;
    pzTot += v.pzMeV;
  }
  const m2 = eTot * eTot - (pxTot * pxTot + pyTot * pyTot + pzTot * pzTot);
  if (m2 < -1e-4) {
    throw new Error(`Unphysical spacelike 4-momentum sum (M² = ${m2}).`);
  }
  return Math.sqrt(Math.max(0, m2));
}
