import { describe, expect, it } from 'vitest';
import {
  buildDoubleSlitDistribution,
  compareEmpiricalToTheory,
  createSeededRng,
  type DoubleSlitParameters,
  evaluateDoubleSlitAtX,
  sampleDetectionsInverseCdf,
} from '../calculations/doubleSlit';

function makeDefaultParams(
  overrides: Partial<DoubleSlitParameters> = {}
): DoubleSlitParameters {
  return {
    slitCount: 2,
    slitSeparationMeters: 120e-6,
    slitWidthMeters: 25e-6,
    wavelengthMeters: 550e-9,
    screenDistanceMeters: 1.5,
    coherenceGamma: 1.0,
    screenHalfWidthMeters: 0.025,
    ...overrides,
  };
}

describe('Double-Slit Far-Field Model & Inverse-CDF Sampler', () => {
  it('reduces to single-slit sinc^2 diffraction envelope when slitCount = 1', () => {
    const params = makeDefaultParams({ slitCount: 1 });
    const center = evaluateDoubleSlitAtX(0, params);
    expect(center.intensity).toBeCloseTo(1.0, 12);

    // First diffraction minimum at sin(theta) = lambda / a => x = L * tan(arcsin(lambda/a))
    const sinThetaMin = params.wavelengthMeters / params.slitWidthMeters;
    const xMin =
      (params.screenDistanceMeters * sinThetaMin) /
      Math.sqrt(1 - sinThetaMin * sinThetaMin);
    const minEval = evaluateDoubleSlitAtX(xMin, params);
    expect(minEval.intensity).toBeLessThan(1e-12);
  });

  it('produces constructive and destructive interference from complex amplitude sum', () => {
    const params = makeDefaultParams({ slitCount: 2, coherenceGamma: 1.0 });

    // Central maximum x = 0: Psi_1 = Psi_2 = 1/sqrt(2) -> |Psi_1 + Psi_2|^2 = 2
    const center = evaluateDoubleSlitAtX(0, params);
    expect(center.psiTotal.re).toBeCloseTo(Math.SQRT2, 12);
    expect(center.intensity).toBeCloseTo(2.0, 12);

    // First destructive minimum: d * sin(theta) = lambda / 2
    const sinThetaDark = params.wavelengthMeters / (2 * params.slitSeparationMeters);
    const xDark =
      (params.screenDistanceMeters * sinThetaDark) /
      Math.sqrt(1 - sinThetaDark * sinThetaDark);
    const dark = evaluateDoubleSlitAtX(xDark, params);
    expect(Math.hypot(dark.psiTotal.re, dark.psiTotal.im)).toBeLessThan(1e-12);
    expect(dark.intensity).toBeLessThan(1e-12);
  });

  it('scales fringe spacing proportionally to lambda * L / d', () => {
    const base = buildDoubleSlitDistribution(makeDefaultParams());
    const doubleLambda = buildDoubleSlitDistribution(
      makeDefaultParams({ wavelengthMeters: 1100e-9 })
    );
    const doubleL = buildDoubleSlitDistribution(
      makeDefaultParams({ screenDistanceMeters: 3.0 })
    );
    const doubleD = buildDoubleSlitDistribution(
      makeDefaultParams({ slitSeparationMeters: 240e-6 })
    );

    expect(doubleLambda.expectedFringeSpacingMeters!).toBeCloseTo(
      2 * base.expectedFringeSpacingMeters!,
      12
    );
    expect(doubleL.expectedFringeSpacingMeters!).toBeCloseTo(
      2 * base.expectedFringeSpacingMeters!,
      12
    );
    expect(doubleD.expectedFringeSpacingMeters!).toBeCloseTo(
      0.5 * base.expectedFringeSpacingMeters!,
      12
    );
  });

  it('maintains non-negative, normalized probability density over the screen', () => {
    for (const slitCount of [1, 2] as const) {
      const dist = buildDoubleSlitDistribution(makeDefaultParams({ slitCount }), 400);
      expect(dist.normalizationIntegral).toBeCloseTo(1.0, 6);
      for (const pt of dist.points) {
        expect(Number.isFinite(pt.normalizedDensity)).toBe(true);
        expect(pt.normalizedDensity).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('narrows the diffraction envelope as slit width a increases', () => {
    const narrow = makeDefaultParams({ slitCount: 1, slitWidthMeters: 15e-6 });
    const wide = makeDefaultParams({ slitCount: 1, slitWidthMeters: 60e-6 });

    // Evaluate off-axis inside main lobe of narrow slit
    const xProbe = 0.01; // 10 mm
    const pNarrow = evaluateDoubleSlitAtX(xProbe, narrow).intensity;
    const pWide = evaluateDoubleSlitAtX(xProbe, wide).intensity;
    expect(pWide).toBeLessThan(pNarrow);
  });

  it('removes the interference cross-term at complete decoherence (gamma = 0)', () => {
    const params = makeDefaultParams({ slitCount: 2, coherenceGamma: 0.0 });

    // At the dark fringe location of coherent light (d*sin(theta) = lambda/2),
    // incoherent sum |Psi_1|^2 + |Psi_2|^2 must remain strictly positive (~sinc^2)
    const sinThetaDark = params.wavelengthMeters / (2 * params.slitSeparationMeters);
    const xDark =
      (params.screenDistanceMeters * sinThetaDark) /
      Math.sqrt(1 - sinThetaDark * sinThetaDark);
    const ev = evaluateDoubleSlitAtX(xDark, params);
    const p1PlusP2 =
      ev.psi1.re ** 2 + ev.psi1.im ** 2 + ev.psi2.re ** 2 + ev.psi2.im ** 2;

    expect(ev.intensity).toBeCloseTo(p1PlusP2, 12);
    expect(ev.intensity).toBeGreaterThan(0.9);
  });

  it('generates reproducible particle samples with a fixed seed and converges to theory', () => {
    const dist = buildDoubleSlitDistribution(makeDefaultParams(), 400);

    // Reproducibility with fixed seed
    const s1 = sampleDetectionsInverseCdf(dist, 250, createSeededRng(4242));
    const s2 = sampleDetectionsInverseCdf(dist, 250, createSeededRng(4242));
    expect(s1).toEqual(s2);

    // Statistical convergence for N = 10,000 samples over K = 40 bins:
    // Expected TVD ~ sqrt(K / (2*pi*N)) ~ 0.025; threshold < 0.05 gives wide safety margin
    const largeSample = sampleDetectionsInverseCdf(dist, 10000, createSeededRng(9999));
    const cmp = compareEmpiricalToTheory(largeSample, dist, 40);
    expect(cmp.totalHits).toBe(10000);
    expect(cmp.totalVariationDistance).toBeLessThan(0.05);
  });

  it('rejects invalid parameters and avoids NaN/Infinity on extreme inputs', () => {
    expect(() =>
      buildDoubleSlitDistribution(makeDefaultParams({ wavelengthMeters: 0 }))
    ).toThrow();
    expect(() =>
      buildDoubleSlitDistribution(makeDefaultParams({ coherenceGamma: 1.5 }))
    ).toThrow();
    expect(() =>
      buildDoubleSlitDistribution(makeDefaultParams({ screenDistanceMeters: -1 }))
    ).toThrow();

    // Very small wavelength / wide separation remains finite
    const extreme = buildDoubleSlitDistribution(
      makeDefaultParams({ wavelengthMeters: 1e-11, slitSeparationMeters: 1e-3 }),
      400
    );
    expect(Number.isFinite(extreme.normalizationIntegral)).toBe(true);
    expect(extreme.normalizationIntegral).toBeCloseTo(1.0, 4);
  });
});
