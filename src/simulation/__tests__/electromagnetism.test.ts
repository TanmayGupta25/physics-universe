import { describe, expect, it } from 'vitest';
import {
  computeFaradayInduction,
  COULOMB_K,
  evaluateElectrostaticField,
  simulateLorentzTrajectory,
} from '../calculations/electromagnetism';

describe('Electromagnetism Calculation Engine', () => {
  it('computes exact Coulomb field & potential and rejects exact singularity', () => {
    const res = evaluateElectrostaticField(
      [{ id: 'q1', qMicroC: 1, x: 0, y: 0 }],
      3,
      4,
    );
    // r = 5 m, q = 1e-6 C => V = k * 1e-6 / 5, |E| = k * 1e-6 / 25
    expect(res.potentialV).toBeCloseTo((COULOMB_K * 1e-6) / 5, 4);
    expect(res.magnitude).toBeCloseTo((COULOMB_K * 1e-6) / 25, 4);

    expect(() =>
      evaluateElectrostaticField([{ id: 'q1', qMicroC: 1, x: 1, y: 1 }], 1, 1, 0),
    ).toThrow();
  });

  it('conserves kinetic speed in pure magnetic field and matches cyclotron radius', () => {
    const lor = simulateLorentzTrajectory({
      qC: 2,
      mKg: 1,
      v0x: 4,
      v0y: 0,
      ex: 0,
      ey: 0,
      bz: 2,
      durationS: 4,
    });
    expect(lor.cyclotronRadiusM).toBeCloseTo(1, 10);
    expect(lor.cyclotronOmegaRadS).toBeCloseTo(4, 10);
    const lastSpeed = lor.points[lor.points.length - 1].speed;
    expect(lastSpeed).toBeCloseTo(4, 3);
  });

  it('computes Faraday magnetic flux, induced EMF, and Ohm current', () => {
    const ind = computeFaradayInduction({
      turnsN: 100,
      areaM2: 0.02,
      b0T: 0.5,
      omegaRadS: 10,
      resistanceOhm: 5,
      tS: Math.PI / 20, // omega * t = pi/2
    });
    expect(ind.fluxWb).toBeCloseTo(0, 8);
    expect(ind.emfV).toBeCloseTo(10, 8);
    expect(ind.currentA).toBeCloseTo(2, 8);
  });
});
