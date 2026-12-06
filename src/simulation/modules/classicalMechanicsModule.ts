import type { SimulationModuleDefinition } from '../types';

export const classicalMechanicsModule: SimulationModuleDefinition = {
  id: 'classical-mechanics',
  title: 'Classical Mechanics',
  shortTitle: 'Classical Mechanics',
  domain: 'Mechanics',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Analytical and numerical classical mechanics in SI units: 2D projectile motion (vacuum & RK4 drag), damped/driven oscillator (RK4), symplectic nonlinear pendulum, and 1D momentum-conserving collisions.',
  shortExplanation:
    'Explore projectile motion, damped & driven harmonic oscillators, symplectic nonlinear pendulums in phase space, and elastic/inelastic collisions.',
  equations: [
    {
      id: 'newton-second',
      label: 'Newtonian / Damped Oscillator ODE',
      latex: 'm\\ddot{x} + b\\dot{x} + kx = F_0\\cos(\\omega_d t)',
      description: 'Second-order equation of motion integrated via 4th-order Runge–Kutta.',
    },
    {
      id: 'nonlinear-pendulum',
      label: 'Nonlinear Pendulum',
      latex: '\\ddot{\\theta} + \\frac{g}{L}\\sin\\theta = 0',
      description: 'Exact nonlinear restoring torque integrated symplectically via Velocity-Verlet.',
    },
  ],
  scientificAssumptions: [
    'Point-mass and rigid-rod idealizations in SI units (m, kg, s, J, N).',
    'Uniform gravitational acceleration g = 9.80665 m/s² near Earth’s surface.',
  ],
  unitsSummary: 'SI units (m, kg, s, J, N).',
  diagnosticsPlaceholder: 'Phase-space trajectory, mechanical energy, and conservation diagnostics.',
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
