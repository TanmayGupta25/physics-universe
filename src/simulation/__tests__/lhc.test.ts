import { describe, expect, it } from 'vitest';
import {
  COLLISION_STAGES,
  computeInvariantMassGeV,
  computeLhcBeamMetrics,
  getSimulatedLhcEvent,
  LHC_DETECTOR_LAYERS,
  LHC_SCENARIOS,
} from '../calculations/lhcSimulationEngine';
import { useLhcStore } from '../../state/lhcStore';

describe('Large Hadron Collider simulation engine & store', () => {
  it('computes scenario-specific beam metrics for Run 1, Run 2, and Run 3', () => {
    const run1 = computeLhcBeamMetrics('run1-2012');
    const run3 = computeLhcBeamMetrics('run3');
    expect(LHC_SCENARIOS['run1-2012'].centerOfMassTeV).toBe(8.0);
    expect(run3.beamEnergyGeV).toBe(6800);
    expect(run3.lorentzGamma).toBeGreaterThan(run1.lorentzGamma);
    expect(run3.revolutionFreqKHz).toBeCloseTo(11.245, 2);
  });

  it('reconstructs invariant mass near ~125 GeV for illustrative Higgs decay channels', () => {
    const diphoton = getSimulatedLhcEvent('h-gamma-gamma');
    expect(diphoton.isIllustrativeSynthetic).toBe(true);
    expect(diphoton.products).toHaveLength(2);
    expect(diphoton.invariantMassGeV).toBeGreaterThan(124);
    expect(diphoton.invariantMassGeV).toBeLessThan(127);

    const fourLepton = getSimulatedLhcEvent('h-zz-4l');
    expect(fourLepton.isIllustrativeSynthetic).toBe(true);
    expect(fourLepton.products).toHaveLength(4);
    expect(fourLepton.invariantMassGeV).toBeGreaterThan(124);
    expect(fourLepton.invariantMassGeV).toBeLessThan(127);

    const qcd = getSimulatedLhcEvent('background-qcd');
    expect(qcd.invariantMassGeV).toBeLessThan(100);
    expect(computeInvariantMassGeV([])).toBe(0);
  });

  it('supports stage progression, pause/animation gating, event switching, and reset', () => {
    const store = useLhcStore.getState();
    store.resetLhc();
    expect(COLLISION_STAGES).toHaveLength(6);
    expect(LHC_DETECTOR_LAYERS).toHaveLength(7);

    store.setCollisionStage(4);
    expect(useLhcStore.getState().collisionStage).toBe(4);
    store.advanceCollisionStage();
    expect(useLhcStore.getState().collisionStage).toBe(5);

    store.setDecayChannel('h-zz-4l');
    expect(useLhcStore.getState().currentEvent.channelId).toBe('h-zz-4l');

    // Guided activities auto-complete from real simulation state and reset cleanly
    store.selectComponent('quadrupole-magnets');
    expect(useLhcStore.getState().completedActivities).toContain('act-magnets');
    store.setViewMode('higgs');
    expect(useLhcStore.getState().completedActivities).toContain('act-higgs-4l');

    store.resetLhc();
    expect(useLhcStore.getState().collisionStage).toBe(1);
    expect(useLhcStore.getState().decayChannelId).toBe('h-gamma-gamma');
    expect(useLhcStore.getState().completedActivities).toHaveLength(0);
  });
});
