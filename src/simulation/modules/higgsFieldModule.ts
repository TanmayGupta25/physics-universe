import type { SimulationModuleDefinition } from '../types';

export const higgsFieldModule: SimulationModuleDefinition = {
  id: 'higgs-field',
  title: 'Higgs Field Laboratory',
  shortTitle: 'Higgs Field',
  domain: 'Quantum Field Theory',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Semi-classical Higgs potential & electroweak symmetry breaking: V(φ) = (μ²/2)φ² + (λ/4)φ⁴, vacuum expectation value v, radial Higgs boson mass m_H, and Yukawa fermion mass couplings.',
  shortExplanation:
    'Explore the Higgs Mexican-hat potential, spontaneous electroweak symmetry breaking (v ≈ 246 GeV), and Yukawa mass generation.',
  equations: [
    {
      id: 'higgs-potential',
      label: 'Higgs Potential',
      latex: 'V(\\phi) = \\mu^2 |\\phi|^2 + \\lambda |\\phi|^4',
      description: 'Mexican-hat scalar potential for μ² < 0 yielding non-zero vacuum expectation value.',
    },
    {
      id: 'yukawa-mass',
      label: 'Yukawa Fermion Mass',
      latex: 'm_f = \\frac{y_f v}{\\sqrt{2}}',
      description: 'Charged-fermion mass proportional to Yukawa coupling y_f and VEV v.',
    },
  ],
  scientificAssumptions: [
    'Tree-level scalar potential in natural units (ħ = c = 1, GeV).',
    'Not all mass arises from the Higgs mechanism (~99% of proton/neutron mass is QCD strong-binding energy).',
  ],
  unitsSummary: 'Natural units (ħ = c = 1), GeV (v ≈ 246.22 GeV).',
  diagnosticsPlaceholder: 'Vacuum expectation value v, m_H, and Yukawa mass.',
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
      { id: 'higgs-scalar-field', name: 'Higgs Complex Doublet Field', bosonOrFermion: 'scalar', associatedParticle: 'Higgs Boson (H⁰)', gaugeGroup: 'SU(2)_L × U(1)_Y' },
    ],
    supportsExcitations: true,
    supportsInteractions: true,
    conservationConstraints: ['Gauge invariance under SU(2)_L × U(1)_Y', 'Energy-momentum conservation'],
  },
};
