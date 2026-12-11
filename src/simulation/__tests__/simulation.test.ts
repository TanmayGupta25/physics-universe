import { describe, expect, it } from 'vitest';
import { computeSchwarzschildReference } from '../calculations/blackHolePrototype';
import {
  getDefaultParametersForModule,
  getModuleById,
  SIMULATION_MODULES,
} from '../registry';
import {
  advanceSimulationTime,
  clampDeltaTime,
  formatSimulationTime,
} from '../time';

describe('Simulation Time Utilities', () => {
  it('clamps invalid and oversized frame deltas', () => {
    expect(clampDeltaTime(-1)).toBe(0);
    expect(clampDeltaTime(Number.NaN)).toBe(0);
    expect(clampDeltaTime(0.016)).toBe(0.016);
    expect(clampDeltaTime(1.5)).toBe(0.05);
  });

  it('advances simulation time only when playing', () => {
    expect(advanceSimulationTime(2.0, 0.02, false, 1)).toBe(2.0);
    expect(advanceSimulationTime(2.0, 0.02, true, 2)).toBeCloseTo(2.04, 6);
  });

  it('formats simulation time cleanly', () => {
    expect(formatSimulationTime(0)).toBe('0.00 s');
    expect(formatSimulationTime(12.345)).toBe('12.35 s');
  });
});

describe('Black Hole Reference Calculations', () => {
  it('computes Schwarzschild characteristic radii from solar mass', () => {
    const metrics = computeSchwarzschildReference(10);
    expect(metrics.schwarzschildRadiusKm).toBeCloseTo(29.5325, 4);
    expect(metrics.photonSphereKm).toBeCloseTo(1.5 * metrics.schwarzschildRadiusKm, 4);
    expect(metrics.iscoRadiusKm).toBeCloseTo(3.0 * metrics.schwarzschildRadiusKm, 4);
  });
});

describe('Simulation Module Registry', () => {
  it('registers all 17 laboratory modules with honest status', () => {
    expect(SIMULATION_MODULES).toHaveLength(17);

    const blackHole = getModuleById('black-holes-gr');
    expect(blackHole).toBeDefined();
    expect(blackHole?.status).toBe('prototype');
    expect(blackHole?.scientificClassification).toBe('conceptual-visualization');

    const plannedCount = SIMULATION_MODULES.filter((m) => m.status === 'planned').length;
    const implementedCount = SIMULATION_MODULES.filter(
      (m) => m.status === 'implemented'
    ).length;
    expect(implementedCount).toBe(16);
    expect(plannedCount).toBe(0);
  });

  it('includes quantum field specifications for QFT and Higgs modules', () => {
    const qft = getModuleById('quantum-fields');
    const higgs = getModuleById('higgs-field');

    expect(qft?.quantumFieldSpec?.fields.length).toBeGreaterThanOrEqual(3);
    expect(higgs?.quantumFieldSpec?.fields[0]?.associatedParticle).toContain('Higgs');
  });

  it('extracts default parameters for the active prototype module', () => {
    const blackHole = getModuleById('black-holes-gr')!;
    const defaults = getDefaultParametersForModule(blackHole);
    expect(defaults.massSolar).toBe(10);
    expect(defaults.showPolarJets).toBe(true);
  });
});
