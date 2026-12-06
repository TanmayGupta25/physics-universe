import { describe, expect, it } from 'vitest';
import {
  analyzeCosmology,
  computeCriticalDensityKgM3,
  COSMOLOGY_PRESETS,
  sampleExpansionHistory,
} from '../calculations/cosmology';

describe('Cosmology FLRW calculation engine', () => {
  it('computes Planck-like flat LCDM age near 13.8 Gyr and critical density ~8.5e-27 kg/m^3', () => {
    const summary = analyzeCosmology(COSMOLOGY_PRESETS['planck-lcdm'].params);
    expect(summary.ageTodayGyr).not.toBeNull();
    expect(summary.ageTodayGyr!).toBeGreaterThan(13.4);
    expect(summary.ageTodayGyr!).toBeLessThan(14.2);

    const rhoC = computeCriticalDensityKgM3(67.4);
    expect(rhoC).toBeGreaterThan(8e-27);
    expect(rhoC).toBeLessThan(9.5e-27);
  });

  it('matches Einstein-de Sitter analytical age t_0 = 2 / (3 H_0)', () => {
    const summary = analyzeCosmology(COSMOLOGY_PRESETS['einstein-de-sitter'].params);
    expect(summary.ageTodayGyr).not.toBeNull();
    const analyticalEdS = (2 / 3) * summary.hubbleTimeGyr;
    expect(summary.ageTodayGyr!).toBeCloseTo(analyticalEdS, 1);
  });

  it('produces monotonically increasing cosmic time with scale factor and handles de Sitter', () => {
    const lcdmHistory = sampleExpansionHistory(COSMOLOGY_PRESETS['planck-lcdm'].params, 50);
    for (let i = 1; i < lcdmHistory.length; i++) {
      expect(lcdmHistory[i].timeGyr).toBeGreaterThan(lcdmHistory[i - 1].timeGyr);
      expect(lcdmHistory[i].scaleFactor).toBeGreaterThan(lcdmHistory[i - 1].scaleFactor);
    }

    const dsSummary = analyzeCosmology(COSMOLOGY_PRESETS['de-sitter'].params);
    expect(dsSummary.ageTodayGyr).toBeNull();
    expect(dsSummary.lookbackTimeGyr).toBeGreaterThan(0);
  });
});
