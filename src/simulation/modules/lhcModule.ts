import type { SimulationModuleDefinition } from '../types';

export const lhcModule: SimulationModuleDefinition = {
  id: 'lhc-accelerator',
  title: 'Large Hadron Collider',
  shortTitle: 'LHC & Higgs',
  domain: 'High-Energy Physics',
  status: 'implemented',
  scientificClassification: 'simplified-model',
  classificationNote:
    'Educational 3D representation of the ~27 km LHC accelerator, ATLAS-inspired layered detector, schematic parton collision stages, and illustrative Higgs decay invariant-mass reconstruction (not real CERN raw detector data or engineering CAD).',
  shortExplanation:
    'Explore the Large Hadron Collider ring, superconducting dipole & quadrupole magnets, layered collision detector, 6-stage proton collision sequence, and how the Higgs boson was discovered.',
  equations: [
    {
      id: 'lhc-invariant-mass',
      label: 'Relativistic Invariant Mass',
      latex: 'M_{\\text{inv}} = \\sqrt{\\left(\\sum_i E_i\\right)^2 - \\left\\|\\sum_i \\mathbf{p}_i\\right\\|^2}',
      description: 'Reconstructs short-lived parent particles (such as H⁰ → γγ or ZZ* → 4ℓ) from final-state 4-momenta (c = 1).',
    },
    {
      id: 'lhc-lorentz-bending',
      label: 'Magnetic Rigidity',
      latex: 'p = 0.3\\, |q|\\, B\\, R',
      description: 'Relates transverse momentum p (GeV/c) to magnetic field B (T) and track curvature radius R (m).',
    },
  ],
  scientificAssumptions: [
    'Accelerator ring and detector geometry are schematic educational 3D representations (~27 km ring compressed to viewport scale).',
    'Protons are composite quark/gluon systems; Higgs production occurs in only a tiny fraction of collisions.',
    'Simulated collision events (H → γγ, H → ZZ* → 4ℓ, QCD background) are illustrative synthetic 4-momentum records.',
  ],
  unitsSummary: 'TeV (beam/CoM energy), GeV/c² (mass), T (dipole field), K (cryogenics ~1.9 K).',
  diagnosticsPlaceholder: 'Operating scenario, Lorentz γ, revolution frequency, and reconstructed invariant mass.',
  parameters: [],
  controls: {
    supportsPlayPause: true,
    supportsReset: true,
    supportsSpeedControl: true,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [0, 5, 11], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
