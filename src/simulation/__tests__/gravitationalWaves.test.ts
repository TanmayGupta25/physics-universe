import { describe, expect, it } from 'vitest';
import {
  analyzeGwBinary,
  computeChirpMassSolar,
  computeIscoFrequencyHz,
  GW_PRESETS,
  simulateGwInspiralWaveform,
} from '../calculations/gravitationalWaves';

describe('Gravitational Waves calculation engine', () => {
  it('computes chirp mass and ISCO frequency accurately for equal-mass binaries', () => {
    // For equal masses m1 = m2 = m, chirp mass M_c = m * 2^(-1/5)
    const mc = computeChirpMassSolar(1.4, 1.4);
    expect(mc).toBeCloseTo(1.4 * Math.pow(2, -0.2), 6);

    // Total mass 65 M_sun -> f_ISCO ≈ 4397 / 65 ≈ 67.6 Hz
    const fIsco = computeIscoFrequencyHz(65);
    expect(fIsco).toBeGreaterThan(65);
    expect(fIsco).toBeLessThan(70);
  });

  it('produces monotonically increasing frequency and shrinking separation during inspiral', () => {
    const { summary, samples, durationSec } = simulateGwInspiralWaveform(GW_PRESETS.bbh.params, 120);
    expect(durationSec).toBeGreaterThan(0);
    expect(samples.length).toBe(120);
    expect(summary.iscoStrainPeak).toBeGreaterThan(summary.initialStrainPeak);

    for (let i = 1; i < samples.length; i++) {
      expect(samples[i].frequencyHz).toBeGreaterThanOrEqual(samples[i - 1].frequencyHz);
      expect(samples[i].separationKm).toBeLessThanOrEqual(samples[i - 1].separationKm + 1e-9);
    }
  });

  it('suppresses cross polarization h_x when viewed edge-on (inclination = 90 deg)', () => {
    const { samples } = simulateGwInspiralWaveform(
      { ...GW_PRESETS.bbh.params, inclinationDeg: 90 },
      80,
    );
    const maxCross = Math.max(...samples.map((s) => Math.abs(s.hCross)));
    expect(maxCross).toBeLessThan(1e-35);
    const summary = analyzeGwBinary(GW_PRESETS.bns.params);
    expect(summary.symmetricMassRatio).toBeCloseTo(0.25, 6);
  });
});
