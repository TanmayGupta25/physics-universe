import { describe, expect, it } from 'vitest';
import {
  analyzeHiggsPotential,
  computeYukawaFermionMassGeV,
  SM_HIGGS_VEV_GEV,
} from '../calculations/higgsField';
import {
  checkParticleDecay,
  computeInvariantMassMeV,
} from '../calculations/particlePhysics';
import { computeKleinGordonMode } from '../calculations/quantumFields';

describe('Quantum Fields, Higgs Field & Particle Physics Engines', () => {
  it('computes relativistic Klein–Gordon mode dispersion and Fock energy levels', () => {
    const mode = computeKleinGordonMode(3, 4, 2);
    expect(mode.omegaK).toBeCloseTo(5, 10);
    expect(mode.zeroPointEnergy).toBeCloseTo(2.5, 10);
    expect(mode.totalModeEnergy).toBeCloseTo(12.5, 10);
    expect(() => computeKleinGordonMode(1, -1, 0)).toThrow();
  });

  it('computes Higgs spontaneous symmetry breaking VEV, Higgs mass, and Yukawa mass', () => {
    const sm = analyzeHiggsPotential(-7844, 0.1294);
    expect(sm.isSymmetryBroken).toBe(true);
    expect(sm.vevGeV).toBeCloseTo(SM_HIGGS_VEV_GEV, 0);
    expect(sm.higgsMassGeV).toBeCloseTo(125.25, 0);

    const sym = analyzeHiggsPotential(1000, 0.13);
    expect(sym.isSymmetryBroken).toBe(false);
    expect(sym.vevGeV).toBe(0);

    expect(computeYukawaFermionMassGeV(0.99, 246.22)).toBeCloseTo(172.36, 0);
    expect(() => analyzeHiggsPotential(-100, 0)).toThrow();
  });

  it('validates allowed vs forbidden particle decays and invariant mass', () => {
    const betaDecay = checkParticleDecay('n', ['p', 'e-', 'nuebar']);
    expect(betaDecay.allValid).toBe(true);
    expect(betaDecay.qValueMeV).toBeCloseTo(0.782, 2);

    const muonDecay = checkParticleDecay('mu-', ['e-', 'nuebar', 'numu']);
    expect(muonDecay.allValid).toBe(true);

    const forbidden = checkParticleDecay('e-', ['nue', 'gamma']);
    expect(forbidden.chargeConserved).toBe(false);
    expect(forbidden.allValid).toBe(false);

    // Back-to-back photons of 62.625 GeV each -> M = 125.25 GeV = 125250 MeV
    const invM = computeInvariantMassMeV([
      { eMeV: 62625, pxMeV: 62625, pyMeV: 0, pzMeV: 0 },
      { eMeV: 62625, pxMeV: -62625, pyMeV: 0, pzMeV: 0 },
    ]);
    expect(invM).toBeCloseTo(125250, 4);
  });
});
