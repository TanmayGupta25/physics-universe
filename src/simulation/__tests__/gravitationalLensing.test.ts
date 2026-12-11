import { describe, expect, it } from 'vitest';
import {
  computeEinsteinRadiusArcsec,
  DEFAULT_LENSING_PARAMS,
  solvePointMassLens,
} from '../calculations/gravitationalLensingEngine';

describe('Gravitational Lensing thin-lens engine', () => {
  it('computes Einstein radius scaling as sqrt(M)', () => {
    const r1 = computeEinsteinRadiusArcsec(1.0, 800, 1600);
    const r4 = computeEinsteinRadiusArcsec(4.0, 800, 1600);
    expect(r4 / r1).toBeCloseTo(2.0, 6);
  });

  it('satisfies the point-mass lens equation y - 1/y = u and Einstein ring limit', () => {
    const sol = solvePointMassLens(DEFAULT_LENSING_PARAMS);
    const yPlus = sol.thetaPlusArcsec / sol.einsteinRadiusArcsec;
    const yMinus = sol.thetaMinusArcsec / sol.einsteinRadiusArcsec;
    expect(yPlus - 1 / yPlus).toBeCloseTo(sol.normalizedBetaU, 6);
    expect(yMinus - 1 / yMinus).toBeCloseTo(sol.normalizedBetaU, 6);
    expect(yPlus * yMinus).toBeCloseTo(-1, 6);

    const ring = solvePointMassLens({
      ...DEFAULT_LENSING_PARAMS,
      sourceOffsetXArcsec: 0,
      sourceOffsetYArcsec: 0,
    });
    expect(ring.regime).toBe('einstein-ring');
    expect(ring.totalMagnification).toBeNull();
  });

  it('rejects non-finite, non-positive mass, and invalid D_S <= D_L geometries explicitly', () => {
    expect(() => computeEinsteinRadiusArcsec(0, 800, 1600)).toThrow();
    expect(() => computeEinsteinRadiusArcsec(Number.NaN, 800, 1600)).toThrow();
    expect(() => computeEinsteinRadiusArcsec(2, 1600, 800)).toThrow();
    expect(() =>
      solvePointMassLens({
        ...DEFAULT_LENSING_PARAMS,
        sourceOffsetXArcsec: Number.NaN,
      }),
    ).toThrow();
  });
});
