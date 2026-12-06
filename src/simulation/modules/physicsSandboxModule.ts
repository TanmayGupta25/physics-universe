import type { SimulationModuleDefinition } from '../types';

export const physicsSandboxModule: SimulationModuleDefinition = {
  id: 'physics-sandbox',
  title: 'Physics Sandbox',
  shortTitle: 'Physics Sandbox',
  domain: 'Experimental',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Controlled multi-experiment sandbox reusing the platform’s validated classical mechanics, electromagnetism, and symplectic N-body gravity engines with conservation diagnostics.',
  shortExplanation:
    'Switch between 2D projectile motion, harmonic oscillator, nonlinear pendulum, Lorentz charged-particle dynamics, and two-body gravitational orbits in one unified workspace.',
  equations: [
    {
      id: 'sandbox-newton-lorentz',
      label: 'Generalized Equation of Motion',
      latex: 'm\\ddot{\\mathbf{r}} = m\\mathbf{g} - k\\mathbf{r} - b\\dot{\\mathbf{r}} + q(\\mathbf{E} + \\mathbf{v} \\times \\mathbf{B})',
      description: 'Each sandbox preset activates the corresponding validated solver without arbitrary code execution.',
    },
  ],
  scientificAssumptions: [
    'All presets delegate to tested, deterministic solvers (RK4, symplectic Velocity-Verlet, or exact analytical kinematics).',
    'Arbitrary user-supplied JavaScript evaluation is intentionally disallowed for safety and reproducibility.',
  ],
  unitsSummary: 'SI units (m, kg, s, J, T, V/m) or AU/days for two-body orbital motion.',
  diagnosticsPlaceholder: 'Active solver backend, primary observable, secondary observable, and energy drift.',
  parameters: [],
  controls: {
    supportsPlayPause: true,
    supportsReset: true,
    supportsSpeedControl: true,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [0, 0, 10], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
