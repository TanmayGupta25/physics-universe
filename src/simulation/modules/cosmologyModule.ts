import type { SimulationModuleDefinition } from '../types';

export const cosmologyModule: SimulationModuleDefinition = {
  id: 'cosmology',
  title: 'Cosmology Laboratory',
  shortTitle: 'Cosmology',
  domain: 'Cosmology',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Homogeneous, isotropic FLRW background cosmology (ΛCDM, Einstein–de Sitter, and de Sitter models) with numerical Friedmann integration for cosmic age, lookback time, and comoving distance.',
  shortExplanation:
    'Explore cosmic expansion a(t), the Friedmann equation H(z), cosmological redshift 1 + z = 1/a, critical density ρ_c, and the low-redshift Hubble law v = H₀d.',
  equations: [
    {
      id: 'friedmann-eq',
      label: 'Friedmann Equation',
      latex: 'H^2(a) = H_0^2\\left(\\Omega_r a^{-4} + \\Omega_m a^{-3} + \\Omega_k a^{-2} + \\Omega_\\Lambda\\right)',
      description: 'Expansion rate of a homogeneous, isotropic FLRW universe.',
    },
    {
      id: 'critical-density',
      label: 'Critical Density',
      latex: '\\rho_c = \\frac{3H_0^2}{8\\pi G}',
      description: 'Total energy-mass density corresponding to spatially flat geometry (Ω_k = 0).',
    },
    {
      id: 'cosmological-redshift',
      label: 'Cosmological Redshift',
      latex: '1 + z = \\frac{\\lambda_{\\text{obs}}}{\\lambda_{\\text{emit}}} = \\frac{1}{a(t_{\\text{emit}})}',
      description: 'Wavelength stretching due to metric expansion of space, distinct from local Doppler shift.',
    },
  ],
  scientificAssumptions: [
    'Homogeneous and isotropic FLRW metric; local peculiar velocities and structure perturbations are neglected.',
    'Hubble law v = H₀d is a low-redshift (z ≪ 1) linear approximation; v > c at large distances reflects metric expansion.',
    'De Sitter (Ω_m = Ω_r = 0) has no Big Bang singularity (t → -∞ as a → 0).',
  ],
  unitsSummary: 'H₀ in km/s/Mpc, time in Gyr, distance in Mpc, density in kg/m³.',
  diagnosticsPlaceholder: 'Cosmic age, lookback time, critical density, comoving distance, and H(z).',
  parameters: [],
  controls: {
    supportsPlayPause: false,
    supportsReset: true,
    supportsSpeedControl: false,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [0, 0, 10], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
