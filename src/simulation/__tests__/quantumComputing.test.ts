import { describe, expect, it } from 'vitest';
import {
  computeSingleQubitBlochState,
  QC_DEMO_PRESETS,
  runQuantumComputingCircuit,
} from '../calculations/quantumComputingEngine';

describe('Quantum Computing Laboratory engine', () => {
  it('computes normalized Bloch qubit state probabilities accurately', () => {
    const zero = computeSingleQubitBlochState(0, 0);
    expect(zero.p0).toBeCloseTo(1, 8);
    expect(zero.p1).toBeCloseTo(0, 8);
    expect(zero.blochZ).toBeCloseTo(1, 8);

    const plus = computeSingleQubitBlochState(Math.PI / 2, 0);
    expect(plus.p0).toBeCloseTo(0.5, 8);
    expect(plus.p1).toBeCloseTo(0.5, 8);
    expect(plus.blochX).toBeCloseTo(1, 8);
  });

  it('executes Bell-state preparation and reproducible seeded sampling via quantumSimulator', () => {
    const preset = QC_DEMO_PRESETS['bell-state'];
    const runA = runQuantumComputingCircuit(preset.numQubits, preset.instructions, 200, 123);
    const runB = runQuantumComputingCircuit(preset.numQubits, preset.instructions, 200, 123);

    expect(runA.execution.probabilities[0]).toBeCloseTo(0.5, 6); // |00>
    expect(runA.execution.probabilities[1]).toBeCloseTo(0, 6); // |01>
    expect(runA.execution.probabilities[2]).toBeCloseTo(0, 6); // |10>
    expect(runA.execution.probabilities[3]).toBeCloseTo(0.5, 6); // |11>
    expect(runA.histogram.counts).toEqual(runB.histogram.counts);
  });

  it('executes 3-qubit QEC repetition encoding with injected bit-flip error on Qubit 2', () => {
    const qec = QC_DEMO_PRESETS['qec-encoding'];
    const out = runQuantumComputingCircuit(qec.numQubits, qec.instructions, 64, 7);
    // |101> is index 5 in MSB-first ordering
    expect(out.execution.probabilities[5]).toBeCloseTo(1, 6);
  });

  it('verifies gate identities (X, H^2 = I, Z phase invariance, CNOT control=0 vs 1, and teleportation)', () => {
    // X|0> = |1>, X|1> = |0>
    const xOut = runQuantumComputingCircuit(1, [
      { id: 'x1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
    ]);
    expect(xOut.execution.probabilities[1]).toBeCloseTo(1, 8);
    const xxOut = runQuantumComputingCircuit(1, [
      { id: 'x1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
      { id: 'x2', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
    ]);
    expect(xxOut.execution.probabilities[0]).toBeCloseTo(1, 8);

    // H^2 = I
    const hhOut = runQuantumComputingCircuit(1, [
      { id: 'h1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
      { id: 'h2', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
    ]);
    expect(hhOut.execution.probabilities[0]).toBeCloseTo(1, 8);
    expect(hhOut.execution.normSquared).toBeCloseTo(1, 8);

    // H Z H |0> = X |0> = |1> (verifies Z flips phase of |1> in |+> = (|0>+|1>)/sqrt(2))
    const hzhOut = runQuantumComputingCircuit(1, [
      { id: 'h1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
      { id: 'z1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'Z' } },
      { id: 'h2', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
    ]);
    expect(hzhOut.execution.probabilities[1]).toBeCloseTo(1, 8);

    // CNOT with control=|0> leaves target unchanged; with control=|1> flips target
    const cnot0 = runQuantumComputingCircuit(2, [
      { id: 'c0', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
    ]);
    expect(cnot0.execution.probabilities[0]).toBeCloseTo(1, 8); // |00>

    const cnot1 = runQuantumComputingCircuit(2, [
      { id: 'x1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
      { id: 'c1', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
    ]);
    expect(cnot1.execution.probabilities[3]).toBeCloseTo(1, 8); // |11>

    // Teleportation circuit preserves normalization across 8-dimensional state space
    const tel = QC_DEMO_PRESETS.teleportation;
    const telOut = runQuantumComputingCircuit(tel.numQubits, tel.instructions, 128, 99);
    expect(telOut.execution.normSquared).toBeCloseTo(1, 8);
  });
});
