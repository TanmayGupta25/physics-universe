import { describe, expect, it } from 'vitest';
import {
  computeEnergySpectrum,
  computeInfiniteWellEnergyJ,
  computeIntervalProbability,
  computeNodesAndAntinodes,
  computeProbabilityDensity,
  computeWavefunction,
  ELECTRON_MASS_KG,
  joulesToEv,
  NM_TO_METERS,
} from '../calculations/quantumWell';
import { getModuleById } from '../registry';
import { getEffectiveMassKg, useQuantumStore } from '../../state/quantumStore';

describe('1D Infinite Potential Well — Wavefunctions', () => {
  it('vanishes at the boundaries x = 0 and x = L and outside the well', () => {
    const L = 1.0 * NM_TO_METERS;
    for (const n of [1, 2, 3, 5]) {
      expect(computeWavefunction(0, n, L)).toBe(0);
      expect(computeWavefunction(L, n, L)).toBe(0);
      expect(computeWavefunction(-0.1 * L, n, L)).toBe(0);
      expect(computeWavefunction(1.1 * L, n, L)).toBe(0);
    }
  });

  it('has exactly n - 1 interior nodes at x_k = k*L/n', () => {
    const L = 2.0 * NM_TO_METERS;
    for (let n = 1; n <= 5; n++) {
      const { interiorNodesMeters } = computeNodesAndAntinodes(n, L);
      expect(interiorNodesMeters).toHaveLength(n - 1);
      for (const xNode of interiorNodesMeters) {
        expect(Math.abs(computeWavefunction(xNode, n, L))).toBeLessThan(1e-6);
      }
    }
  });

  it('is normalized to 1 over [0, L] when verified by independent midpoint quadrature', () => {
    const L = 1.5 * NM_TO_METERS;
    const bins = 2000;
    const dx = L / bins;

    for (const n of [1, 2, 4, 7]) {
      let integral = 0;
      for (let i = 0; i < bins; i++) {
        const xMid = (i + 0.5) * dx;
        integral += computeProbabilityDensity(xMid, n, L) * dx;
      }
      expect(integral).toBeCloseTo(1.0, 5);
    }
  });
});

describe('1D Infinite Potential Well — Energy Levels', () => {
  it('matches independent textbook ground-state energy (~0.3760 eV for electron in 1 nm box)', () => {
    const L = 1.0 * NM_TO_METERS;
    const e1J = computeInfiniteWellEnergyJ(1, ELECTRON_MASS_KG, L);
    const e1Ev = joulesToEv(e1J);
    // Independent textbook benchmark: h^2 / (8 * m_e * (1 nm)^2) = 0.37603 eV
    expect(e1Ev).toBeCloseTo(0.37603, 4);
  });

  it('scales quadratically as E_n = n^2 * E_1', () => {
    const L = 1.0 * NM_TO_METERS;
    const spectrum = computeEnergySpectrum(6, ELECTRON_MASS_KG, L);
    const e1 = spectrum[0].energyJ;
    for (const lvl of spectrum) {
      expect(lvl.energyJ / e1).toBeCloseTo(lvl.n * lvl.n, 10);
    }
  });

  it('reduces energy by 4x when width L is doubled and by 2x when mass m is doubled', () => {
    const L = 1.0 * NM_TO_METERS;
    const eBase = computeInfiniteWellEnergyJ(1, ELECTRON_MASS_KG, L);
    const eDoubleL = computeInfiniteWellEnergyJ(1, ELECTRON_MASS_KG, 2 * L);
    const eDoubleM = computeInfiniteWellEnergyJ(1, 2 * ELECTRON_MASS_KG, L);

    expect(eDoubleL / eBase).toBeCloseTo(0.25, 12);
    expect(eDoubleM / eBase).toBeCloseTo(0.5, 12);
  });

  it('rejects invalid masses, widths, and quantum numbers safely', () => {
    const L = 1.0 * NM_TO_METERS;
    expect(() => computeInfiniteWellEnergyJ(0, ELECTRON_MASS_KG, L)).toThrow();
    expect(() => computeInfiniteWellEnergyJ(1.5, ELECTRON_MASS_KG, L)).toThrow();
    expect(() => computeInfiniteWellEnergyJ(1, -1, L)).toThrow();
    expect(() => computeInfiniteWellEnergyJ(1, ELECTRON_MASS_KG, 0)).toThrow();
  });
});

describe('1D Infinite Potential Well — Analytical Probabilities', () => {
  it('satisfies full-box P([0, L]) = 1, zero-width P([a, a]) = 0, and half-box P([0, L/2]) = 0.5', () => {
    const L = 1.2 * NM_TO_METERS;
    for (const n of [1, 2, 3, 6]) {
      const full = computeIntervalProbability(0, L, n, L);
      expect(full.valid).toBe(true);
      expect(full.probability).toBeCloseTo(1.0, 12);

      const zero = computeIntervalProbability(0.4 * L, 0.4 * L, n, L);
      expect(zero.valid).toBe(true);
      expect(zero.probability).toBe(0);

      const half = computeIntervalProbability(0, 0.5 * L, n, L);
      expect(half.valid).toBe(true);
      expect(half.probability).toBeCloseTo(0.5, 12);
    }
  });

  it('matches exact analytical benchmark P(0 <= x <= L/4) for n = 1', () => {
    const L = 1.0 * NM_TO_METERS;
    const res = computeIntervalProbability(0, 0.25 * L, 1, L);
    // Exact: 1/4 - sin(pi/2)/(2*pi) = 0.25 - 1/(2*pi) ≈ 0.0908450569
    const expected = 0.25 - 1 / (2 * Math.PI);
    expect(res.valid).toBe(true);
    expect(res.probability).toBeCloseTo(expected, 10);
    expect(res.probability).toBeGreaterThanOrEqual(0);
    expect(res.probability).toBeLessThanOrEqual(1);
  });

  it('validates out-of-well and reversed interval endpoints without NaN or Infinity', () => {
    const L = 1.0 * NM_TO_METERS;
    const outLeft = computeIntervalProbability(-0.1 * L, 0.5 * L, 1, L);
    const outRight = computeIntervalProbability(0.2 * L, 1.2 * L, 1, L);
    const reversed = computeIntervalProbability(0.8 * L, 0.2 * L, 1, L);
    const nanInput = computeIntervalProbability(Number.NaN, 0.5 * L, 1, L);

    for (const r of [outLeft, outRight, reversed, nanInput]) {
      expect(r.valid).toBe(false);
      expect(r.error).toBeTruthy();
      expect(Number.isFinite(r.probability)).toBe(true);
    }
  });
});

describe('Quantum Module Registry & Store Integration', () => {
  it('registers quantum-mechanics as implemented and scientifically-calculated', () => {
    const mod = getModuleById('quantum-mechanics');
    expect(mod).toBeDefined();
    expect(mod?.status).toBe('implemented');
    expect(mod?.scientificClassification).toBe('scientifically-calculated');
  });

  it('updates dependent energy calculations when store parameters change', () => {
    const store = useQuantumStore.getState();
    store.resetQuantumDefaults();

    const m0 = getEffectiveMassKg(
      useQuantumStore.getState().particlePreset,
      useQuantumStore.getState().massMultiplierMe
    );
    const e0 = computeInfiniteWellEnergyJ(
      useQuantumStore.getState().quantumNumber,
      m0,
      useQuantumStore.getState().widthNm * NM_TO_METERS
    );

    store.setQuantumNumber(2);
    const eN2 = computeInfiniteWellEnergyJ(
      useQuantumStore.getState().quantumNumber,
      m0,
      useQuantumStore.getState().widthNm * NM_TO_METERS
    );
    expect(eN2 / e0).toBeCloseTo(4.0, 10);
  });
});
