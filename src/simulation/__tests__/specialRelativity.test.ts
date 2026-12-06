import { describe, expect, it } from 'vitest';
import {
  computeLengthContraction,
  computeLongitudinalDopplerFactor,
  computeRelativisticKinematics,
  computeTimeDilation,
  lorentzFactor,
  lorentzTransform,
  relativisticVelocityAddition,
} from '../calculations/specialRelativity';

describe('Special Relativity Analytical Engine', () => {
  it('computes exact Lorentz factor and rejects |beta| >= 1 or NaN', () => {
    expect(lorentzFactor(0)).toBeCloseTo(1, 12);
    expect(lorentzFactor(0.6)).toBeCloseTo(1.25, 10);
    expect(lorentzFactor(-0.8)).toBeCloseTo(1 / 0.6, 10);

    expect(() => lorentzFactor(1)).toThrow();
    expect(() => lorentzFactor(-1)).toThrow();
    expect(() => lorentzFactor(1.2)).toThrow();
    expect(() => lorentzFactor(Number.NaN)).toThrow();
  });

  it('preserves invariant spacetime interval s² = ct² - x² under Lorentz boosts', () => {
    const res = lorentzTransform(5, 3, 0.75);
    expect(res.intervalSquared).toBeCloseTo(16, 10);
    expect(res.intervalSquaredPrime).toBeCloseTo(res.intervalSquared, 10);
    expect(res.intervalType).toBe('timelike');

    const spacelike = lorentzTransform(2, 4, -0.5);
    expect(spacelike.intervalSquared).toBeCloseTo(-12, 10);
    expect(spacelike.intervalSquaredPrime).toBeCloseTo(-12, 10);
    expect(spacelike.intervalType).toBe('spacelike');

    const lightlike = lorentzTransform(3, 3, 0.9);
    expect(lightlike.intervalSquared).toBeCloseTo(0, 10);
    expect(lightlike.intervalType).toBe('lightlike');
  });

  it('computes time dilation, length contraction, Doppler shift, and bounded velocity addition', () => {
    expect(computeTimeDilation(10, 0.6).dilatedTime).toBeCloseTo(12.5, 10);
    expect(computeLengthContraction(100, 0.6).contractedLength).toBeCloseTo(80, 10);

    const vSum = relativisticVelocityAddition(0.9, 0.9);
    expect(vSum).toBeCloseTo(1.8 / 1.81, 10);
    expect(Math.abs(vSum)).toBeLessThan(1);

    expect(computeLongitudinalDopplerFactor(0.6)).toBeCloseTo(2, 10);
  });

  it('satisfies relativistic energy-momentum dispersion E² = (pc)² + (mc²)²', () => {
    const kin = computeRelativisticKinematics(0.511, 0.8);
    expect(kin.gamma).toBeCloseTo(1 / 0.6, 10);
    expect(kin.totalEnergyMeV).toBeCloseTo(0.511 / 0.6, 8);
    expect(kin.invariantResidual).toBeLessThan(1e-12);
  });
});
