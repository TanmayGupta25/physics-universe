import { GravityOrbitsScene } from '../../rendering/scenes/GravityOrbitsScene';
import type { SimulationModuleDefinition } from '../types';

export const gravityModule: SimulationModuleDefinition = {
  id: 'gravity-orbits',
  title: 'Gravity & Orbital Mechanics',
  shortTitle: 'Gravity & Orbits',
  domain: 'Astrophysics',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Scientifically Calculated (Newtonian Point-Mass N-Body): Integrates mutual Newtonian gravitational accelerations in SI units using a fixed-timestep second-order symplectic Velocity-Verlet solver in a Web Worker. General-relativistic precession, tidal deformation, and non-gravitational forces are not included.',
  shortExplanation:
    'Interactive Newtonian gravitational N-body laboratory supporting two-body circular, eccentric elliptical, and three-body orbital dynamics with live energy and angular-momentum conservation diagnostics.',
  parameters: [],
  equations: [
    {
      id: 'newton-force',
      label: 'Newtonian Gravitational Force',
      latex: 'F = \\frac{G m_1 m_2}{r^2}',
      description:
        'Magnitude of the attractive Newtonian gravitational force between two point masses separated by distance r.',
    },
    {
      id: 'potential-energy',
      label: 'Gravitational Potential Energy',
      latex: 'U = -\\frac{G m_1 m_2}{r}',
      description:
        'Pairwise gravitational potential energy (zero reference at infinite separation; summed over unique pairs i < j).',
    },
    {
      id: 'orbital-velocity',
      label: 'Circular Orbital Velocity (Idealized)',
      latex: 'v = \\sqrt{\\frac{G M}{r}}',
      description:
        'Assumes a circular orbit around a dominant central mass M >> m; for comparable masses, relative speed scales with M₁ + M₂.',
    },
    {
      id: 'orbital-period',
      label: 'Orbital Period (Dominant-Mass Approx.)',
      latex: 'T = 2\\pi\\sqrt{\\frac{r^3}{G M}}',
      description:
        'Dominant-central-mass approximation (M >> m). For an isolated two-body system with semi-major axis a, M is replaced by m₁ + m₂.',
    },
  ],
  controls: {
    supportsPlayPause: true,
    supportsReset: true,
    supportsSpeedControl: true,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  scientificAssumptions: [
    'Bodies are modeled as classical Newtonian point masses in 3D Euclidean space (no general-relativistic corrections).',
    'Integration uses fixed-timestep Velocity-Verlet (2nd-order symplectic) with gravitational softening ε = 10⁶ m to prevent singularity blowup.',
    'Visual rendering converts SI meters to scene units (1 AU = 5 scene units); displayed sphere radii are scaled for visibility and do not affect mass or gravity.',
    'Smaller integration timesteps improve energy conservation at higher CPU cost; overly large timesteps increase discrete integration error.',
  ],
  unitsSummary:
    'Internal SI units: meters (m), kilograms (kg), seconds (s), Joules (J), kg·m²/s. Display helpers also show AU, M☉, M⊕, and days/years.',
  diagnosticsPlaceholder:
    'Live conservation diagnostics active below.',
  cameraPreset: {
    position: [0, 10.5, 9.5],
    target: [0, 0, 0],
    fov: 45,
  },
  selectableObjects: [],
  visualizationComponent: GravityOrbitsScene,
};
