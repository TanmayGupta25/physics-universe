/**
 * Quantum Computing Laboratory Engine.
 *
 * Reuses the validated n-qubit state-vector simulator (`quantumSimulator.ts`)
 * and provides:
 * - Superconducting dilution refrigerator hardware metadata
 * - Single-qubit Bloch state calculation & Born-rule measurement
 * - Guided quantum circuit demonstrations (Bit Flip, Superposition, Bell State,
 *   3-Qubit Bit-Flip QEC Encoding, Teleportation Circuit)
 * - Applications & hardware limitations reference
 */

import {
  createZeroStateVector,
  executeQuantumCircuit,
  indexToBitString,
  sampleStateVector,
  type CircuitExecutionResult,
  type CircuitInstruction,
  type SamplingHistogramResult,
} from './quantumSimulator';

export type QuantumHardwarePartId =
  | 'dilution-fridge'
  | 'cooling-stages'
  | 'thermal-shields'
  | 'microwave-wiring'
  | 'quantum-chip';

export interface QuantumHardwarePartInfo {
  id: QuantumHardwarePartId;
  name: string;
  temperature: string;
  purpose: string;
  detail: string;
}

export const QUANTUM_HARDWARE_PARTS: Record<QuantumHardwarePartId, QuantumHardwarePartInfo> = {
  'dilution-fridge': {
    id: 'dilution-fridge',
    name: 'Dilution Refrigerator Frame',
    temperature: '300 K → ~10 mK',
    purpose: 'Isolates superconducting qubits from ambient room-temperature thermal noise.',
    detail:
      'Uses a ³He/⁴He closed-cycle dilution unit to reach ~10–15 millikelvin at the mixing chamber stage.',
  },
  'cooling-stages': {
    id: 'cooling-stages',
    name: 'Multi-Stage Cold Plates',
    temperature: '50 K, 4 K, 0.8 K, 0.1 K, 10 mK',
    purpose: 'Stepwise thermalization of wiring and mechanical supports.',
    detail:
      'Gold-plated copper plates intercept conducted and radiated heat at each temperature tier.',
  },
  'thermal-shields': {
    id: 'thermal-shields',
    name: 'Nested Thermal Radiation Shields',
    temperature: '50 K & 4 K',
    purpose: 'Block infrared blackbody photons from reaching the quantum processor.',
    detail:
      'Even millikelvin thermal photons can excite superconducting transmon transitions (~4–6 GHz).',
  },
  'microwave-wiring': {
    id: 'microwave-wiring',
    name: 'Microwave Control & Readout Coax',
    temperature: 'Attenuated per stage',
    purpose: 'Deliver shaped GHz control pulses and read out resonator frequency shifts.',
    detail:
      'Cryogenic attenuators suppress room-temperature Johnson–Nyquist noise on the drive lines.',
  },
  'quantum-chip': {
    id: 'quantum-chip',
    name: 'Superconducting Quantum Processor Chip',
    temperature: '~10–15 mK',
    purpose: 'Hosts superconducting qubits (e.g., transmons) and coupling resonators.',
    detail:
      'Educational 3D schematic only; actual processors require precision microwave calibration and error mitigation.',
  },
};

export interface BlochQubitState {
  thetaRad: number;
  phiRad: number;
  alphaRe: number;
  alphaIm: number;
  betaRe: number;
  betaIm: number;
  p0: number;
  p1: number;
  blochX: number;
  blochY: number;
  blochZ: number;
}

export function computeSingleQubitBlochState(thetaRad: number, phiRad: number): BlochQubitState {
  const halfTheta = thetaRad / 2;
  const alphaRe = Math.cos(halfTheta);
  const alphaIm = 0;
  const sinHalf = Math.sin(halfTheta);
  const betaRe = sinHalf * Math.cos(phiRad);
  const betaIm = sinHalf * Math.sin(phiRad);

  return {
    thetaRad,
    phiRad,
    alphaRe,
    alphaIm,
    betaRe,
    betaIm,
    p0: alphaRe * alphaRe + alphaIm * alphaIm,
    p1: betaRe * betaRe + betaIm * betaIm,
    blochX: Math.sin(thetaRad) * Math.cos(phiRad),
    blochY: Math.sin(thetaRad) * Math.sin(phiRad),
    blochZ: Math.cos(thetaRad),
  };
}

export type QcDemoId =
  | 'bit-flip'
  | 'superposition'
  | 'bell-state'
  | 'qec-encoding'
  | 'teleportation';

export interface QcDemoPreset {
  id: QcDemoId;
  label: string;
  numQubits: number;
  instructions: CircuitInstruction[];
  explanation: string;
}

export const QC_DEMO_PRESETS: Record<QcDemoId, QcDemoPreset> = {
  'bit-flip': {
    id: 'bit-flip',
    label: '1. Bit Flip (X)',
    numQubits: 1,
    instructions: [
      { id: 'bf-1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
    ],
    explanation: 'Pauli-X flips |0⟩ to |1⟩, analogous to a classical NOT gate.',
  },
  superposition: {
    id: 'superposition',
    label: '2. Superposition (H)',
    numQubits: 1,
    instructions: [
      { id: 'sup-1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
    ],
    explanation:
      'Hadamard maps |0⟩ → (|0⟩ + |1⟩)/√2, giving P(0) = 0.5 and P(1) = 0.5 upon measurement.',
  },
  'bell-state': {
    id: 'bell-state',
    label: '3. Bell Entanglement',
    numQubits: 2,
    instructions: [
      { id: 'bell-1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
      { id: 'bell-2', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
    ],
    explanation:
      'H on Qubit 1 followed by CNOT(1→2) prepares |Φ⁺⟩ = (|00⟩ + |11⟩)/√2.',
  },
  'qec-encoding': {
    id: 'qec-encoding',
    label: '4. QEC Repetition Code',
    numQubits: 3,
    instructions: [
      { id: 'qec-1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
      { id: 'qec-2', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
      { id: 'qec-3', kind: 'gate', op: { kind: 'cnot', control: 1, target: 3 } },
      { id: 'qec-4', kind: 'gate', op: { kind: 'single', target: 2, gateId: 'X' } },
    ],
    explanation:
      'Encodes |1⟩ → |111⟩ and injects a simulated bit-flip error on Qubit 2 (|101⟩), detectable via parity.',
  },
  teleportation: {
    id: 'teleportation',
    label: '5. Teleportation Circuit',
    numQubits: 3,
    instructions: [
      { id: 'tel-1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
      { id: 'tel-2', kind: 'gate', op: { kind: 'single', target: 2, gateId: 'H' } },
      { id: 'tel-3', kind: 'gate', op: { kind: 'cnot', control: 2, target: 3 } },
      { id: 'tel-4', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
      { id: 'tel-5', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
    ],
    explanation:
      'Prepares an entangled pair (Q2, Q3) and entangles Q1 in the Bell basis prior to conditional classical readout.',
  },
};

export interface QcCircuitRunOutput {
  execution: CircuitExecutionResult;
  histogram: SamplingHistogramResult;
  basisLabels: string[];
}

export function runQuantumComputingCircuit(
  numQubits: number,
  instructions: CircuitInstruction[],
  shots = 256,
  seed = 42,
): QcCircuitRunOutput {
  const initialState = createZeroStateVector(numQubits);
  const execution = executeQuantumCircuit({
    numQubits,
    instructions,
    initialState,
    seed,
  });
  const histogram = sampleStateVector(execution.finalState, shots, seed);
  const totalStates = 1 << numQubits;
  const basisLabels = Array.from({ length: totalStates }, (_, i) =>
    `|${indexToBitString(i, numQubits)}⟩`,
  );
  return { execution, histogram, basisLabels };
}
