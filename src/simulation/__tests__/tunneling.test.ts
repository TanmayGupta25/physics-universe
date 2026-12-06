import { describe, expect, it } from 'vitest';
import {
  createElectronTunnelingParams,
  evaluateScatteringWavefunction,
  solveRectangularBarrier,
} from '../calculations/quantumTunneling';
import {
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  HBAR_SI,
  NM_TO_METERS,
} from '../calculations/quantumWell';

describe('1D Rectangular Barrier — Analytical & Numerical Validation', () => {
  it('matches below-barrier analytical transmission formula and R + T = 1', () => {
    const params = createElectronTunnelingParams(1.2, 2.0, 0.5, 1.0);
    const sol = solveRectangularBarrier(params);

    expect(sol.regime).toBe('below-barrier');
    const kappa = Math.sqrt(2 * params.massKg * (params.barrierHeightJ - params.energyJ)) / HBAR_SI;
    const sinhVal = Math.sinh(kappa * params.barrierWidthMeters);
    const denom =
      1 +
      (params.barrierHeightJ ** 2 * sinhVal * sinhVal) /
        (4 * params.energyJ * (params.barrierHeightJ - params.energyJ));
    const expectedT = 1 / denom;

    expect(sol.transmissionCoeff).toBeCloseTo(expectedT, 12);
    expect(sol.reflectionCoeff + sol.transmissionCoeff).toBeCloseTo(1.0, 12);
    // Numerical probability-current ratio agrees with analytical T within finite-difference tolerance
    expect(sol.numericalFluxRatio).toBeCloseTo(sol.transmissionCoeff, 6);
  });

  it('matches above-barrier analytical transmission and resonance T = 1 when kPrime * a = pi', () => {
    const V0 = 1.5 * ELEMENTARY_CHARGE_C;
    const a = 0.6 * NM_TO_METERS;
    const m = ELECTRON_MASS_KG;

    // Choose E > V0 such that k'*a = pi => E - V0 = (pi^2 * hbar^2) / (2 * m * a^2)
    const deltaE = (Math.PI ** 2 * HBAR_SI ** 2) / (2 * m * a * a);
    const E = V0 + deltaE;

    const resonanceSol = solveRectangularBarrier({
      energyJ: E,
      barrierHeightJ: V0,
      barrierWidthMeters: a,
      massKg: m,
    });
    expect(resonanceSol.regime).toBe('above-barrier');
    expect(resonanceSol.transmissionCoeff).toBeCloseTo(1.0, 10);
    expect(resonanceSol.reflectionCoeff).toBeCloseTo(0.0, 10);

    // Off-resonance above-barrier case has R > 0 and R + T = 1
    const offRes = solveRectangularBarrier(
      createElectronTunnelingParams(2.4, 1.5, 0.6, 1.0)
    );
    expect(offRes.regime).toBe('above-barrier');
    expect(offRes.reflectionCoeff).toBeGreaterThan(0.001);
    expect(offRes.reflectionCoeff + offRes.transmissionCoeff).toBeCloseTo(1.0, 12);
  });

  it('handles the E = V0 critical limit analytically without singularity', () => {
    const E = 2.0;
    const params = createElectronTunnelingParams(E, E, 0.5, 1.0);
    const sol = solveRectangularBarrier(params);

    expect(sol.regime).toBe('critical-edge');
    const expectedT =
      1 /
      (1 +
        (params.massKg * params.energyJ * params.barrierWidthMeters ** 2) /
          (2 * HBAR_SI ** 2));

    expect(sol.transmissionCoeff).toBeCloseTo(expectedT, 12);
    expect(sol.reflectionCoeff + sol.transmissionCoeff).toBeCloseTo(1.0, 12);
  });

  it('handles zero barrier height V0 = 0 (free particle T = 1, R = 0)', () => {
    const sol = solveRectangularBarrier(
      createElectronTunnelingParams(1.5, 0.0, 0.5, 1.0)
    );
    expect(sol.regime).toBe('zero-barrier');
    expect(sol.transmissionCoeff).toBe(1);
    expect(sol.reflectionCoeff).toBe(0);
  });

  it('remains finite and overflow-free for very thin and very wide barriers', () => {
    const thin = solveRectangularBarrier(
      createElectronTunnelingParams(1.0, 3.0, 0.005, 1.0)
    );
    expect(Number.isFinite(thin.transmissionCoeff)).toBe(true);
    expect(thin.transmissionCoeff).toBeGreaterThan(0.9);
    expect(thin.reflectionCoeff + thin.transmissionCoeff).toBeCloseTo(1.0, 12);

    // Very wide barrier (50 nm -> kappa*a >> 350, naive sinh would overflow to Infinity)
    const wide = solveRectangularBarrier(
      createElectronTunnelingParams(1.0, 3.0, 50.0, 1.0)
    );
    expect(Number.isFinite(wide.transmissionCoeff)).toBe(true);
    expect(Number.isFinite(wide.reflectionCoeff)).toBe(true);
    expect(wide.transmissionCoeff).toBe(0);
    expect(wide.reflectionCoeff).toBeCloseTo(1.0, 12);
  });

  it('satisfies wavefunction and first-derivative continuity at x = 0 and x = a', () => {
    const regimes = [
      createElectronTunnelingParams(1.2, 2.0, 0.5, 1.0), // below-barrier
      createElectronTunnelingParams(2.0, 2.0, 0.5, 1.0), // critical-edge
      createElectronTunnelingParams(2.8, 2.0, 0.5, 1.0), // above-barrier
    ];
    const eps = 1e-16;

    for (const params of regimes) {
      const sol = solveRectangularBarrier(params);
      const a = params.barrierWidthMeters;

      // Continuity at x = 0 (left limit -eps vs barrier boundary 0)
      const left0 = evaluateScatteringWavefunction(-eps, params, sol);
      const right0 = evaluateScatteringWavefunction(0, params, sol);
      expect(right0.psi.re).toBeCloseTo(left0.psi.re, 5);
      expect(right0.psi.im).toBeCloseTo(left0.psi.im, 5);
      expect(right0.dPsiDx.re / sol.kOutside).toBeCloseTo(
        left0.dPsiDx.re / sol.kOutside,
        5
      );
      expect(right0.dPsiDx.im / sol.kOutside).toBeCloseTo(
        left0.dPsiDx.im / sol.kOutside,
        5
      );

      // Continuity at x = a (barrier boundary a vs right limit a + eps)
      const leftA = evaluateScatteringWavefunction(a, params, sol);
      const rightA = evaluateScatteringWavefunction(a + eps, params, sol);
      expect(rightA.psi.re).toBeCloseTo(leftA.psi.re, 5);
      expect(rightA.psi.im).toBeCloseTo(leftA.psi.im, 5);
      expect(rightA.dPsiDx.re / sol.kOutside).toBeCloseTo(
        leftA.dPsiDx.re / sol.kOutside,
        5
      );
      expect(rightA.dPsiDx.im / sol.kOutside).toBeCloseTo(
        leftA.dPsiDx.im / sol.kOutside,
        5
      );
    }
  });

  it('exhibits correct physical dependence on width, energy, barrier height, and mass', () => {
    const base = solveRectangularBarrier(
      createElectronTunnelingParams(1.2, 2.0, 0.5, 1.0)
    ).transmissionCoeff;

    // Wider barrier -> smaller T
    const wider = solveRectangularBarrier(
      createElectronTunnelingParams(1.2, 2.0, 0.9, 1.0)
    ).transmissionCoeff;
    expect(wider).toBeLessThan(base);

    // Higher energy (still < V0) -> larger T
    const higherE = solveRectangularBarrier(
      createElectronTunnelingParams(1.6, 2.0, 0.5, 1.0)
    ).transmissionCoeff;
    expect(higherE).toBeGreaterThan(base);

    // Higher barrier -> smaller T
    const higherV0 = solveRectangularBarrier(
      createElectronTunnelingParams(1.2, 3.0, 0.5, 1.0)
    ).transmissionCoeff;
    expect(higherV0).toBeLessThan(base);

    // Larger mass -> smaller T
    const heavier = solveRectangularBarrier(
      createElectronTunnelingParams(1.2, 2.0, 0.5, 2.0)
    ).transmissionCoeff;
    expect(heavier).toBeLessThan(base);
  });

  it('rejects invalid parameters (E <= 0, V0 < 0, a <= 0, m <= 0, NaN)', () => {
    expect(() =>
      solveRectangularBarrier(createElectronTunnelingParams(0, 2.0, 0.5, 1.0))
    ).toThrow();
    expect(() =>
      solveRectangularBarrier(createElectronTunnelingParams(1.0, -0.5, 0.5, 1.0))
    ).toThrow();
    expect(() =>
      solveRectangularBarrier(createElectronTunnelingParams(1.0, 2.0, 0, 1.0))
    ).toThrow();
    expect(() =>
      solveRectangularBarrier(createElectronTunnelingParams(1.0, 2.0, 0.5, -1))
    ).toThrow();
    expect(() =>
      solveRectangularBarrier(createElectronTunnelingParams(Number.NaN, 2.0, 0.5, 1.0))
    ).toThrow();
  });
});
