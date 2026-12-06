import type { SimulationModuleDefinition } from '../types';

export const specialRelativityModule: SimulationModuleDefinition = {
  id: 'special-relativity',
  title: 'Special Relativity',
  shortTitle: 'Special Relativity',
  domain: 'Relativity',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Exact analytical Special Relativity in flat Minkowski spacetime: Lorentz transformations, invariant interval s², time dilation, length contraction, relativistic velocity addition, and energy-momentum kinematics.',
  shortExplanation:
    'Explore Minkowski spacetime diagrams, Lorentz boosts, time dilation, length contraction, relativistic velocity addition, and energy-momentum invariants.',
  equations: [
    {
      id: 'lorentz-factor',
      label: 'Lorentz Factor',
      latex: '\\gamma = \\frac{1}{\\sqrt{1 - \\beta^2}}, \\quad \\beta = \\frac{v}{c}',
      description: 'Factor governing time dilation, length contraction, and relativistic boosts.',
    },
    {
      id: 'spacetime-interval',
      label: 'Invariant Spacetime Interval',
      latex: 's^2 = (c\\Delta t)^2 - \\Delta x^2 = (c\\Delta t\')^2 - (\\Delta x\')^2',
      description: 'Lorentz-invariant separation classifying timelike, lightlike, and spacelike intervals.',
    },
    {
      id: 'energy-momentum',
      label: 'Energy–Momentum Relation',
      latex: 'E^2 = (pc)^2 + (m c^2)^2',
      description: 'Relativistic dispersion relation invariant across all inertial frames.',
    },
  ],
  scientificAssumptions: [
    'Flat (1+1)D Minkowski spacetime with no gravitational curvature.',
    'Inertial reference frames moving at constant relative velocity |v| < c.',
    'Coordinate transformations relate measurements between frames rather than deforming an object in its own rest frame.',
  ],
  unitsSummary: 'Natural c = 1 for β = v/c and spacetime coordinates; MeV for particle kinematics.',
  diagnosticsPlaceholder: 'Invariant spacetime interval s², Lorentz factor γ, and E² = (pc)² + (mc²)².',
  parameters: [],
  controls: {
    supportsPlayPause: false,
    supportsReset: true,
    supportsSpeedControl: false,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: {
    position: [0, 0, 10],
    target: [0, 0, 0],
    fov: 45,
  },
  selectableObjects: [],
};
