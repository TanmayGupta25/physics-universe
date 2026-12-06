import type { SimulationModuleDefinition } from '../types';

export const particlePhysicsModule: SimulationModuleDefinition = {
  id: 'particle-physics',
  title: 'Particle Physics',
  shortTitle: 'Particle Physics',
  domain: 'High-Energy Physics',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'PDG-referenced Standard Model particle table, quantum-number conservation checker (Q, B, L_e, L_μ), kinematic threshold Q-value, and relativistic invariant mass M c².',
  shortExplanation:
    'Explore Standard Model particles, quantum-number conservation laws, decay Q-values, and relativistic invariant mass.',
  equations: [
    {
      id: 'invariant-mass',
      label: 'Relativistic Invariant Mass',
      latex: 'M^2 c^4 = \\left(\\sum_i E_i\\right)^2 - \\left\\|\\sum_i \\mathbf{p}_i c\\right\\|^2',
      description: 'Reconstructed parent mass from four-momentum conservation.',
    },
  ],
  scientificAssumptions: [
    'PDG reference rest masses and exact additive conservation laws (Q, B, L_e, L_μ).',
    'Educational kinematics and conservation check (not a Monte Carlo collider event generator).',
  ],
  unitsSummary: 'MeV/c², elementary charge e.',
  diagnosticsPlaceholder: 'Conservation status and decay Q-value.',
  parameters: [],
  controls: {
    supportsPlayPause: false,
    supportsReset: false,
    supportsSpeedControl: false,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [0, 0, 10], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
