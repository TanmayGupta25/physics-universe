import type { SimulationModuleDefinition } from '../types';

export const quantumFieldsModule: SimulationModuleDefinition = {
  id: 'quantum-fields',
  title: 'Quantum Fields Explorer',
  shortTitle: 'Quantum Fields',
  domain: 'Quantum Field Theory',
  status: 'implemented',
  scientificClassification: 'simplified-model',
  classificationNote:
    'Simplified Mode-Discretized Educational Model: Demonstrates free Klein–Gordon dispersion, Fock-space harmonic mode excitations E_n = (n + 1/2)ω_k, and classical wave profiles. Not a full interacting lattice QFT path-integral solver.',
  shortExplanation:
    'Explore free Klein–Gordon dispersion, Fock-space vacuum & particle excitations, and classical vs. quantized field-mode concepts.',
  equations: [
    {
      id: 'klein-gordon-disp',
      label: 'Relativistic Mode Dispersion',
      latex: '\\omega_k = \\sqrt{k^2 + m^2}, \\quad E_n = \\left(n + \\frac{1}{2}\\right)\\omega_k',
      description: 'Energy of a single quantized field mode with occupation number n.',
    },
    {
      id: 'qed-lagrangian',
      label: 'QED Lagrangian Density (Reference)',
      latex: '\\mathcal{L}_{\\text{QED}} = \\bar{\\psi}(i\\gamma^\\mu D_\\mu - m)\\psi - \\frac{1}{4}F_{\\mu\\nu}F^{\\mu\\nu}',
      description: 'Coupling between the Dirac electron field and the electromagnetic gauge field.',
    },
  ],
  scientificAssumptions: [
    'Free non-interacting scalar field modes in natural units (ħ = c = 1).',
    'Perturbative QED/QCD interactions are shown conceptually rather than via lattice Monte Carlo.',
  ],
  unitsSummary: 'Natural units (ħ = c = 1).',
  diagnosticsPlaceholder: 'Mode frequency ω_k, zero-point energy, and Fock occupation E_n.',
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
  quantumFieldSpec: {
    fields: [
      { id: 'em-field', name: 'Electromagnetic Field', bosonOrFermion: 'boson', associatedParticle: 'Photon (γ)', gaugeGroup: 'U(1)' },
      { id: 'electron-field', name: 'Electron Dirac Field', bosonOrFermion: 'fermion', associatedParticle: 'Electron / Positron (e⁻ / e⁺)' },
      { id: 'quark-gluon-fields', name: 'Quark & Gluon Fields', bosonOrFermion: 'boson', associatedParticle: 'Quarks (q) & Gluons (g)', gaugeGroup: 'SU(3)_C' },
    ],
    supportsExcitations: true,
    supportsInteractions: true,
    conservationConstraints: ['4-momentum conservation (E, p)', 'Electric charge conservation', 'Color charge conservation'],
  },
};
