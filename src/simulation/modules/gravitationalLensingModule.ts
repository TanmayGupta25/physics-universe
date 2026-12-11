import type { SimulationModuleDefinition } from '../types';

export const gravitationalLensingModule: SimulationModuleDefinition = {
  id: 'gravitational-lensing',
  title: 'Gravitational Lensing',
  shortTitle: 'Gravitational Lensing',
  domain: 'Relativistic Astrophysics',
  status: 'implemented',
  scientificClassification: 'simplified-model',
  classificationNote:
    'Thin-lens point-mass gravitational lensing approximation (θ_E, two-image lens equation y - 1/y = u, and Einstein ring limit). Uses Euclidean distance difference D_LS = D_S - D_L as an educational approximation.',
  shortExplanation:
    'Explore curved light paths around massive foreground galaxies, multiple images, magnification, Einstein arcs, and Einstein ring formation.',
  equations: [
    {
      id: 'lens-einstein-radius',
      label: 'Einstein Radius (Point Mass)',
      latex: '\\theta_E = \\sqrt{\\frac{4GM}{c^2}\\frac{D_{LS}}{D_L D_S}}',
      description: 'Characteristic angular scale of strong gravitational lensing.',
    },
    {
      id: 'lens-eq',
      label: 'Normalized Thin-Lens Equation',
      latex: 'y_\\pm = \\frac{u \\pm \\sqrt{u^2 + 4}}{2}, \\quad u = \\frac{\\beta}{\\theta_E}',
      description: 'Maps unlensed source position u to primary (+) and secondary (−) image positions.',
    },
  ],
  scientificAssumptions: [
    'Thin-lens weak-field general-relativistic deflection around a concentrated point mass.',
    'Flat-space distance difference D_LS = D_S - D_L rather than full FLRW angular-diameter distance.',
    'Extended galaxy shear/ellipticity is simplified to point-mass symmetry.',
  ],
  unitsSummary: 'Lens mass in 10¹² M☉, distances in Mpc, angles in arcseconds (″).',
  diagnosticsPlaceholder: 'Einstein radius θ_E, normalized offset u, image positions θ±, and magnification.',
  parameters: [],
  controls: {
    supportsPlayPause: true,
    supportsReset: true,
    supportsSpeedControl: true,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [0, 3.2, 9.5], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
