import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SANDBOX_PARAMS,
  runSandboxExperiment,
  type SandboxExperimentId,
} from '../calculations/physicsSandbox';

describe('Physics Sandbox engine reuse', () => {
  it('runs all five controlled sandbox experiments cleanly with valid trajectories', () => {
    const modes: SandboxExperimentId[] = [
      'projectile',
      'oscillator',
      'pendulum',
      'lorentz',
      'two-body',
    ];
    for (const experimentId of modes) {
      const res = runSandboxExperiment({ ...DEFAULT_SANDBOX_PARAMS, experimentId });
      expect(res.points.length).toBeGreaterThan(10);
      expect(res.engineSource.length).toBeGreaterThan(0);
    }
  });

  it('conserves energy tightly for symplectic pendulum and two-body gravity presets', () => {
    const pend = runSandboxExperiment({ ...DEFAULT_SANDBOX_PARAMS, experimentId: 'pendulum' });
    expect(pend.energyDriftRel).not.toBeNull();
    expect(Math.abs(pend.energyDriftRel!)).toBeLessThan(1e-3);

    const orbit = runSandboxExperiment({ ...DEFAULT_SANDBOX_PARAMS, experimentId: 'two-body' });
    expect(orbit.energyDriftRel).not.toBeNull();
    expect(Math.abs(orbit.energyDriftRel!)).toBeLessThan(1e-5);
  });
});
