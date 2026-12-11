import { describe, expect, it } from 'vitest';
import { STANDARD_MODEL_ZOO } from '../calculations/standardModelParticleData';

describe('Standard Model Fermions and Bosons dataset', () => {
  it('contains all 6 quarks, 6 leptons, 5 gauge bosons, and 1 Higgs boson', () => {
    const quarks = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'quark');
    const leptons = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'lepton');
    const gauge = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'gauge-boson');
    const scalar = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'scalar-boson');

    expect(quarks).toHaveLength(6);
    expect(leptons).toHaveLength(6);
    expect(gauge).toHaveLength(5);
    expect(scalar).toHaveLength(1);
    expect(STANDARD_MODEL_ZOO).toHaveLength(18);
  });

  it('assigns spin, statistics, charges, and generations consistently', () => {
    for (const p of STANDARD_MODEL_ZOO) {
      if (p.group === 'fermion') {
        expect(p.spin).toBe('1/2');
        expect(p.statistics).toBe('Fermi–Dirac');
        expect([1, 2, 3]).toContain(p.generation);
      } else {
        expect(['0', '1']).toContain(p.spin);
        expect(p.statistics).toBe('Bose–Einstein');
        expect(p.generation).toBeNull();
      }
    }
  });
});
