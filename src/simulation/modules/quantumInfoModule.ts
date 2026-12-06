import { BlochSphereScene } from '../../rendering/scenes/BlochSphereScene';
import type { SimulationModuleDefinition } from '../types';

export const quantumInfoModule: SimulationModuleDefinition = {
  id: 'quantum-information',
  title: 'Quantum Information',
  shortTitle: 'Quantum Info',
  domain: 'Quantum Computing',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Single-Qubit Pure-State Model: State vectors, unitary 2×2 gate operations, Bloch vectors, Born-rule probabilities, and ordered circuits are computed using exact complex linear algebra. Multi-qubit entanglement and mixed-state density matrices are planned future extensions.',
  shortExplanation:
    'Explore qubits, quantum superposition, relative vs. global phase, single-qubit gates, computational-basis measurement, and ordered quantum circuits on an interactive 3D Bloch sphere.',
  parameters: [],
  equations: [
    {
      id: 'qubit-state',
      label: 'Pure Qubit & Bloch Parameterization',
      latex: '|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle = \\cos\\frac{\\theta}{2}|0\\rangle + e^{i\\phi}\\sin\\frac{\\theta}{2}|1\\rangle',
      description:
        'Normalized pure state (|α|² + |β|² = 1) with relative phase φ; global phase e^(iγ) does not alter measurement predictions.',
    },
    {
      id: 'bloch-vector',
      label: 'Bloch Vector Components',
      latex: 'r_x = 2\\operatorname{Re}(\\alpha^*\\beta), \\quad r_y = 2\\operatorname{Im}(\\alpha^*\\beta), \\quad r_z = |\\alpha|^2 - |\\beta|^2',
      description:
        'Unit-length vector (r_x² + r_y² + r_z² = 1) mapping pure states onto the Bloch sphere.',
    },
    {
      id: 'unitary-evolution',
      label: 'Unitary Gate & Circuit Action',
      latex: '|\\psi_{\\mathrm{final}}\\rangle = U_N \\cdots U_2 U_1 |\\psi_0\\rangle, \\quad U^\\dagger U = I',
      description:
        'Gates act left-to-right in circuit order (matrices multiply right-to-left) and preserve normalization.',
    },
    {
      id: 'born-rule',
      label: 'Computational-Basis Measurement',
      latex: 'P(0) = |\\alpha|^2, \\quad P(1) = |\\beta|^2, \\quad P(0) + P(1) = 1',
      description:
        'Measurement is non-unitary and projects the state onto |0⟩ or |1⟩ upon collapse.',
    },
  ],
  controls: {
    supportsPlayPause: false,
    supportsReset: true,
    supportsSpeedControl: false,
    minSpeed: 1,
    maxSpeed: 1,
    defaultSpeed: 1,
  },
  scientificAssumptions: [
    'Single-qubit pure-state model (no multi-qubit entanglement, decoherence channels, or mixed-state density matrices).',
    'All unitary gates are verified numerically via ||U†U − I||_F.',
    'Measurement sampling uses a seedable PRNG following Born-rule probabilities P(0) = |α|², P(1) = |β|².',
  ],
  unitsSummary: 'Dimensionless complex amplitudes; Bloch angles θ, φ and rotation angles ϑ in degrees/radians.',
  diagnosticsPlaceholder: 'Live Mathematical Inspector active.',
  cameraPreset: {
    position: [2.3, 1.5, 2.5],
    target: [0, 0, 0],
    fov: 42,
  },
  selectableObjects: [],
  visualizationComponent: BlochSphereScene,
};
