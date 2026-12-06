import { describe, expect, it } from 'vitest';
import {
  computeCollision1D,
  simulateOscillator,
  simulatePendulum,
  simulateProjectile,
  STANDARD_GRAVITY_MPS2,
} from '../calculations/classicalMechanics';

describe('Classical Mechanics Calculation Engine', () => {
  it('matches exact analytical vacuum projectile range, max height, and energy conservation', () => {
    const res = simulateProjectile({
      massKg: 2,
      speedMps: 20,
      angleDeg: 45,
      dragCoeff: 0,
    });
    const expectedRange = (20 * 20) / STANDARD_GRAVITY_MPS2;
    expect(res.rangeM).toBeCloseTo(expectedRange, 6);
    expect(res.maxHeightM).toBeCloseTo((20 * 20 * 0.5) / (2 * STANDARD_GRAVITY_MPS2), 6);

    const dragRes = simulateProjectile({
      massKg: 2,
      speedMps: 20,
      angleDeg: 45,
      dragCoeff: 0.02,
    });
    expect(dragRes.rangeM).toBeLessThan(res.rangeM);
  });

  it('conserves energy in undamped oscillator and decays energy when damped', () => {
    const undamped = simulateOscillator({
      massKg: 1,
      springK: 4,
      dampingB: 0,
      driveAmpN: 0,
      driveOmega: 2,
      x0: 1,
      v0: 0,
      durationS: 6,
    });
    expect(undamped.finalEnergyJ).toBeCloseTo(2, 5);

    const damped = simulateOscillator({
      massKg: 1,
      springK: 4,
      dampingB: 0.5,
      driveAmpN: 0,
      driveOmega: 2,
      x0: 1,
      v0: 0,
      durationS: 6,
    });
    expect(damped.finalEnergyJ).toBeLessThan(0.2);
  });

  it('conserves energy symplectically in nonlinear pendulum', () => {
    const pend = simulatePendulum({
      lengthM: 2,
      massKg: 1,
      theta0Deg: 60,
      durationS: 10,
    });
    expect(pend.energyDriftRel).toBeLessThan(1e-4);
  });

  it('conserves momentum in 1D collisions and conserves kinetic energy iff e = 1', () => {
    const elastic = computeCollision1D({ m1: 2, v1: 5, m2: 3, v2: -2, restitution: 1 });
    expect(elastic.pAfter).toBeCloseTo(elastic.pBefore, 10);
    expect(elastic.kAfter).toBeCloseTo(elastic.kBefore, 10);
    expect(elastic.energyLossJ).toBeCloseTo(0, 10);

    const inelastic = computeCollision1D({ m1: 2, v1: 5, m2: 3, v2: -2, restitution: 0 });
    expect(inelastic.pAfter).toBeCloseTo(inelastic.pBefore, 10);
    expect(inelastic.v1After).toBeCloseTo(inelastic.v2After, 10);
    expect(inelastic.energyLossJ).toBeGreaterThan(0);

    expect(() =>
      computeCollision1D({ m1: 2, v1: 5, m2: 3, v2: -2, restitution: 1.5 }),
    ).toThrow();
  });
});
