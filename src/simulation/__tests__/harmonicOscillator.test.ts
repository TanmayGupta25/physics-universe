import { describe, expect, it } from 'vitest';
import {
  angularToOrdinaryFrequencyHz,
  computeAnalyticalExpectations,
  computeHarmonicEnergyJ,
  computeOscillatorLengthMeters,
  createElectronHarmonicParams,
  evaluateClassicalCellDensity,
  evaluateHarmonicWavefunction,
  evaluateHermitePolynomial,
  MAX_SUPPORTED_HARMONIC_N,
  ordinaryToAngularFrequencyRadS,
  solveHarmonicOscillator,
} from '../calculations/harmonicOscillator';
import {
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  HBAR_SI,
  joulesToEv,
  NM_TO_METERS,
} from '../calculations/quantumWell';
import { useQuantumStore } from '../../state/quantumStore';

describe('Quantum Harmonic Oscillator — Energy, Length & Hermite Polynomials', () => {
  it('computes exact eigenvalues E_n = hbar*omega*(n + 1/2), equal spacing, and eV conversion', () => {
    const omega = 3.0e14;
    const e0 = computeHarmonicEnergyJ(0, omega);
    expect(e0).toBeCloseTo(0.5 * HBAR_SI * omega, 25);
    expect(joulesToEv(e0)).toBeCloseTo(e0 / ELEMENTARY_CHARGE_C, 12);

    for (let n = 0; n < 10; n++) {
      const en = computeHarmonicEnergyJ(n, omega);
      const en1 = computeHarmonicEnergyJ(n + 1, omega);
      expect((en1 - en) / (HBAR_SI * omega)).toBeCloseTo(1.0, 12);
    }

    // Frequency conversion round-trip
    const f = angularToOrdinaryFrequencyHz(omega);
    expect(ordinaryToAngularFrequencyRadS(f)).toBeCloseTo(omega, 10);
  });

  it('computes oscillator length a_ho = sqrt(hbar/(m*omega)) with expected scaling', () => {
    const omega = 3.0e14;
    const a1 = computeOscillatorLengthMeters(ELECTRON_MASS_KG, omega);
    expect(a1).toBeCloseTo(Math.sqrt(HBAR_SI / (ELECTRON_MASS_KG * omega)), 15);

    // 4x mass -> 0.5x oscillator length; 4x omega -> 0.5x oscillator length
    expect(computeOscillatorLengthMeters(4 * ELECTRON_MASS_KG, omega)).toBeCloseTo(
      0.5 * a1,
      15
    );
    expect(computeOscillatorLengthMeters(ELECTRON_MASS_KG, 4 * omega)).toBeCloseTo(
      0.5 * a1,
      15
    );
  });

  it('matches analytical Hermite polynomials H_0..H_3 and stays finite up to n = 20', () => {
    for (const xi of [-1.7, 0, 0.85, 2.3]) {
      expect(evaluateHermitePolynomial(0, xi)).toBe(1);
      expect(evaluateHermitePolynomial(1, xi)).toBeCloseTo(2 * xi, 12);
      expect(evaluateHermonicDiff(2, xi)).toBeCloseTo(4 * xi * xi - 2, 12);
      expect(evaluateHermitePolynomial(3, xi)).toBeCloseTo(
        8 * xi * xi * xi - 12 * xi,
        12
      );
    }

    // Overflow-free eigenfunction evaluation at n = MAX_SUPPORTED_HARMONIC_N (20)
    const psi20 = evaluateHarmonicWavefunction(
      0.5 * NM_TO_METERS,
      MAX_SUPPORTED_HARMONIC_N,
      ELECTRON_MASS_KG,
      3.0e14
    );
    expect(Number.isFinite(psi20)).toBe(true);
  });
});

function evaluateHermonicDiff(n: number, xi: number): number {
  return evaluateHermitePolynomial(n, xi);
}

describe('Quantum Harmonic Oscillator — Normalization, Orthogonality & Nodes', () => {
  it('normalizes eigenstates to 1 across n = 0, 1, 5, 15, 20 over sufficient domain', () => {
    for (const n of [0, 1, 5, 15, 20]) {
      // Domain +-6 nm covers classical turning point ~3.9 nm at n=20 with margin
      const res = solveHarmonicOscillator(
        createElectronHarmonicParams(n, 3.0e14, 1.0, 6.0, 801)
      );
      expect(res.numericalDiagnostics.allFinite).toBe(true);
      expect(res.numericalDiagnostics.normError).toBeLessThan(1e-4);
    }
  });

  it('satisfies numerical orthogonality <psi_m | psi_n> ~ 0 for distinct states', () => {
    const xMax = 5.5 * NM_TO_METERS;
    const grid = 601;
    const dx = (2 * xMax) / (grid - 1);
    const omega = 3.0e14;

    const pairs: Array<[number, number]> = [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 6],
    ];

    for (const [m, n] of pairs) {
      let overlap = 0;
      for (let i = 0; i < grid; i++) {
        const x = -xMax + i * dx;
        const pm = evaluateHarmonicWavefunction(x, m, ELECTRON_MASS_KG, omega);
        const pn = evaluateHarmonicWavefunction(x, n, ELECTRON_MASS_KG, omega);
        const w = i === 0 || i === grid - 1 ? 0.5 * dx : dx;
        overlap += w * pm * pn;
      }
      expect(Math.abs(overlap)).toBeLessThan(1e-5);
    }
  });

  it('detects exactly n interior spatial nodes for state n', () => {
    for (const n of [0, 1, 2, 5, 12]) {
      const res = solveHarmonicOscillator(
        createElectronHarmonicParams(n, 3.0e14, 1.0, 5.5, 801)
      );
      expect(res.numericalDiagnostics.detectedNodeCount).toBe(n);
    }
  });
});

describe('Quantum Harmonic Oscillator — Expectations, Classical Limit & Validation', () => {
  it('verifies analytical expectation values, uncertainty saturation at n=0, and numerical agreement', () => {
    const res0 = solveHarmonicOscillator(
      createElectronHarmonicParams(0, 3.0e14, 1.0, 4.5, 601)
    );
    const ana0 = res0.analyticalExpectations;
    expect(ana0.meanX).toBe(0);
    expect(ana0.meanP).toBe(0);
    expect(ana0.uncertaintyProduct / (0.5 * HBAR_SI)).toBeCloseTo(1.0, 12);

    // Check numerical <x^2> and <p^2> agree with analytical values for n = 3
    const res3 = solveHarmonicOscillator(
      createElectronHarmonicParams(3, 3.0e14, 1.0, 5.0, 801)
    );
    const ana3 = computeAnalyticalExpectations(3, ELECTRON_MASS_KG, 3.0e14);
    expect(
      Math.abs(res3.numericalDiagnostics.numericalMeanX) /
        res3.oscillatorLengthMeters
    ).toBeLessThan(1e-6);
    expect(
      res3.numericalDiagnostics.numericalMeanX2 / ana3.meanX2
    ).toBeCloseTo(1.0, 3);
    // 2nd-order central finite-difference dpsi/dx on 801-point grid gives ~0.07% truncation error
    expect(
      res3.numericalDiagnostics.numericalMeanP2 / ana3.meanP2
    ).toBeCloseTo(1.0, 2);
  });

  it('computes non-negative, finite, normalized classical position distribution P_cl(x)', () => {
    const res = solveHarmonicOscillator(
      createElectronHarmonicParams(10, 3.0e14, 1.0, 5.5, 401)
    );
    expect(res.numericalDiagnostics.classicalNormIntegral).toBeCloseTo(1.0, 6);

    for (const pt of res.samples) {
      expect(Number.isFinite(pt.classicalDensity)).toBe(true);
      expect(pt.classicalDensity).toBeGreaterThanOrEqual(0);
    }

    // Outside turning points, classical cell density is identically zero
    const dx = res.numericalDiagnostics.dxMeters;
    expect(
      evaluateClassicalCellDensity(
        res.turningPointMeters + dx,
        dx,
        res.turningPointMeters
      )
    ).toBe(0);
  });

  it('rejects invalid mass, frequency, quantum number, grid, and NaN/Infinity inputs', () => {
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(-1))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(1.5))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(MAX_SUPPORTED_HARMONIC_N + 1))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(0, 0))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(0, 3.0e14, -1))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(0, 3.0e14, 1, 0))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(0, Number.NaN, 1, 3.5, 401))
    ).toThrow();
    expect(() =>
      solveHarmonicOscillator(createElectronHarmonicParams(0, 3.0e14, 1, 3.5, 10))
    ).toThrow();
  });

  it('updates state via quantumStore presets and resets cleanly', () => {
    const store = useQuantumStore.getState();
    store.applyHarmonicPreset('classical-correspondence');
    expect(useQuantumStore.getState().hoQuantumNumber).toBe(16);

    store.resetHarmonicDefaults();
    expect(useQuantumStore.getState().hoQuantumNumber).toBe(0);
    expect(useQuantumStore.getState().hoOmega1e14).toBe(3.0);
  });
});
