import type { SimulationModuleDefinition } from '../types';

export const particleClassificationModule: SimulationModuleDefinition = {
  id: 'fermions-bosons',
  title: 'Fermions & Bosons',
  shortTitle: 'Fermions & Bosons',
  domain: 'High-Energy Physics',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Standard Model classification of matter fermions (6 quarks, 6 leptons across 3 generations) and force/scalar bosons (γ, g, W⁺, W⁻, Z⁰, H⁰) with PDG rest-mass references. Particle icons are schematic, not literal spheres.',
  shortExplanation:
    'Explore half-integer-spin fermions (quarks & leptons) vs. integer-spin bosons (gauge & Higgs), three matter generations, and schematic interaction diagrams.',
  equations: [
    {
      id: 'sm-spin-stats',
      label: 'Spin–Statistics Classification',
      latex: 's \\in \\mathbb{Z} + \\tfrac{1}{2} \\text{ (Fermions)} \\quad | \\quad s \\in \\mathbb{Z} \\text{ (Bosons)}',
      description: 'Half-integer spin fermions obey Fermi–Dirac statistics; integer-spin bosons obey Bose–Einstein statistics.',
    },
  ],
  scientificAssumptions: [
    'Gravity is not incorporated into the Standard Model in the same manner as EM, weak, and strong interactions; the hypothetical graviton is not an established Standard Model particle.',
    'Rest masses are distinct from QCD strong-binding energy (~99% of proton/neutron mass).',
  ],
  unitsSummary: 'Rest mass in eV/c², MeV/c², or GeV/c²; charge in units of elementary charge e.',
  diagnosticsPlaceholder: 'Selected particle spin, statistics, generation, charge, and rest mass.',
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
