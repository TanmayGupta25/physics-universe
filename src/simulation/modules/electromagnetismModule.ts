import type { SimulationModuleDefinition } from '../types';

export const electromagnetismModule: SimulationModuleDefinition = {
  id: 'electromagnetism',
  title: 'Electromagnetism',
  shortTitle: 'Electromagnetism',
  domain: 'Classical Fields',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Source-calculated electrostatics (Coulomb superposition & scalar potential), RK4 Lorentz-force charged-particle trajectories, and Faraday electromagnetic induction.',
  shortExplanation:
    'Explore Coulomb vector fields, electric dipoles/quadrupoles, Lorentz-force cyclotron trajectories, and Faraday electromagnetic induction.',
  equations: [
    {
      id: 'coulomb-superposition',
      label: 'Electrostatic Field & Potential',
      latex: '\\mathbf{E}(\\mathbf{r}) = \\sum_i \\frac{k_e q_i}{\\|\\mathbf{r}-\\mathbf{r}_i\\|^3}(\\mathbf{r}-\\mathbf{r}_i)',
      description: 'Linear superposition of Coulomb fields from specified point charges.',
    },
    {
      id: 'lorentz-force',
      label: 'Lorentz Force Law',
      latex: '\\mathbf{F} = q(\\mathbf{E} + \\mathbf{v} \\times \\mathbf{B})',
      description: 'Force governing charged-particle motion in electric and magnetic fields.',
    },
    {
      id: 'maxwell-faraday',
      label: 'Faraday Induction Law',
      latex: '\\mathcal{E} = -N\\frac{d\\Phi_B}{dt} = N B_0 A \\omega \\sin(\\omega t)',
      description: 'Induced EMF from a time-varying magnetic flux.',
    },
  ],
  scientificAssumptions: [
    'Electrostatic fields are evaluated from static point sources (not a full 3D FDTD Maxwell PDE solver).',
    'Lorentz trajectories assume non-relativistic point particles without radiation reaction.',
  ],
  unitsSummary: 'SI units (V/m, V, T, C, N, Wb).',
  diagnosticsPlaceholder: 'Field magnitude |E|, potential V, cyclotron radius r_c, and induced EMF.',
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
