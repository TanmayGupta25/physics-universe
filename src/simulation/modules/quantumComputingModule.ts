import type { SimulationModuleDefinition } from '../types';

export const quantumComputingModule: SimulationModuleDefinition = {
  id: 'quantum-computing',
  title: 'Quantum Computing',
  shortTitle: 'Quantum Computing',
  domain: 'Quantum Engineering',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Combines an educational 3D superconducting dilution-refrigerator hardware visualization with an exact classical state-vector quantum circuit simulator (up to 3 qubits in this lab).',
  shortExplanation:
    'Explore cryogenic dilution-refrigerator hardware, single-qubit Bloch states, interactive quantum gates (I, X, Y, Z, H, S, T, CNOT), entanglement, QEC, and teleportation.',
  equations: [
    {
      id: 'qc-qubit',
      label: 'Single-Qubit Pure State',
      latex: '|\\psi\\rangle = \\cos\\frac{\\theta}{2}|0\\rangle + e^{i\\phi}\\sin\\frac{\\theta}{2}|1\\rangle',
      description: 'Bloch sphere parameterization of a normalized single-qubit state.',
    },
    {
      id: 'qc-born',
      label: 'Born Measurement Rule',
      latex: 'P(x) = |\\langle x | \\psi \\rangle|^2',
      description: 'Probability of observing computational basis outcome x upon measurement.',
    },
  ],
  scientificAssumptions: [
    '3D hardware scene is an educational schematic of a superconducting dilution refrigerator, not a physical quantum processor.',
    'Circuit executions use idealized noiseless unitary evolution on a classical state-vector simulator.',
    'Single measurements sample probabilistically and do not reveal the full state vector.',
  ],
  unitsSummary: 'Angles in radians, temperatures in K / mK, dimensionless probabilities.',
  diagnosticsPlaceholder: 'Active qubit count, circuit depth, dominant basis state, and shot seed.',
  parameters: [],
  controls: {
    supportsPlayPause: false,
    supportsReset: true,
    supportsSpeedControl: false,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [4.2, 2.2, 5.2], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
