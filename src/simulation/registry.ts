import type {
  ParameterValues,
  SimulationModuleDefinition,
} from './types';
import { blackHoleModule } from './modules/blackHoleModule';
import { gravityModule } from './modules/gravityModule';
import { quantumInfoModule } from './modules/quantumInfoModule';
import { quantumModule } from './modules/quantumModule';

function createPlannedModule(
  partial: Pick<
    SimulationModuleDefinition,
    | 'id'
    | 'title'
    | 'shortTitle'
    | 'domain'
    | 'shortExplanation'
    | 'equations'
    | 'scientificAssumptions'
    | 'unitsSummary'
    | 'diagnosticsPlaceholder'
  > &
    Partial<Pick<SimulationModuleDefinition, 'quantumFieldSpec'>>
): SimulationModuleDefinition {
  return {
    ...partial,
    status: 'planned',
    scientificClassification: 'simplified-model',
    classificationNote:
      'Planned Laboratory: Not yet implemented. This entry reserves the module slot and scientific specification in the platform registry.',
    parameters: [],
    controls: {
      supportsPlayPause: false,
      supportsReset: false,
      supportsSpeedControl: false,
      minSpeed: 0.25,
      maxSpeed: 4,
      defaultSpeed: 1,
    },
    cameraPreset: {
      position: [7.5, 4.2, 10.5],
      target: [0, 0, 0],
      fov: 45,
    },
    selectableObjects: [],
  };
}

export const SIMULATION_MODULES: ReadonlyArray<SimulationModuleDefinition> = [
  blackHoleModule,
  gravityModule,
  createPlannedModule({
    id: 'special-relativity',
    title: 'Special Relativity',
    shortTitle: 'Special Relativity',
    domain: 'Relativity',
    shortExplanation:
      'Planned Minkowski spacetime diagrams, Lorentz transformations, time dilation, and relativistic aberration.',
    equations: [
      {
        id: 'lorentz-factor',
        label: 'Lorentz Factor',
        latex: '\\gamma = \\frac{1}{\\sqrt{1 - v^2 / c^2}}',
        description: 'Relativistic time-dilation and length-contraction factor.',
      },
    ],
    scientificAssumptions: ['Flat Minkowski spacetime without gravitational curvature.'],
    unitsSummary: 'Natural units (c = 1) or SI (m/s).',
    diagnosticsPlaceholder: 'Planned: invariant spacetime interval s² = c²Δt² − Δx².',
  }),
  quantumModule,
  createPlannedModule({
    id: 'quantum-fields',
    title: 'Quantum Fields Explorer',
    shortTitle: 'Quantum Fields',
    domain: 'Quantum Field Theory',
    shortExplanation:
      'Planned multi-layer field visualization for electromagnetic, electron, and quark/gluon fields, field excitations, and simplified particle interactions.',
    equations: [
      {
        id: 'qed-lagrangian',
        label: 'QED Lagrangian Density',
        latex: '\\mathcal{L}_{\\text{QED}} = \\bar{\\psi}(i\\gamma^\\mu D_\\mu - m)\\psi - \\frac{1}{4}F_{\\mu\\nu}F^{\\mu\\nu}',
        description: 'Coupling between the Dirac electron field and the electromagnetic gauge field.',
      },
    ],
    scientificAssumptions: [
      'Lattice-discretized field modes and perturbative interaction vertices (conceptual/simplified).',
    ],
    unitsSummary: 'Natural units (ħ = c = 1), energies in MeV / GeV.',
    diagnosticsPlaceholder:
      'Planned: charge, momentum, and lepton/baryon number conservation checks.',
    quantumFieldSpec: {
      fields: [
        {
          id: 'em-field',
          name: 'Electromagnetic Field',
          bosonOrFermion: 'boson',
          associatedParticle: 'Photon (γ)',
          gaugeGroup: 'U(1)',
        },
        {
          id: 'electron-field',
          name: 'Electron Dirac Field',
          bosonOrFermion: 'fermion',
          associatedParticle: 'Electron / Positron (e⁻ / e⁺)',
        },
        {
          id: 'quark-gluon-fields',
          name: 'Quark & Gluon Fields',
          bosonOrFermion: 'boson',
          associatedParticle: 'Quarks (q) & Gluons (g)',
          gaugeGroup: 'SU(3)_C',
        },
      ],
      supportsExcitations: true,
      supportsInteractions: true,
      conservationConstraints: [
        '4-momentum conservation (E, p)',
        'Electric charge conservation',
        'Color charge conservation',
      ],
    },
  }),
  createPlannedModule({
    id: 'higgs-field',
    title: 'Higgs Field Laboratory',
    shortTitle: 'Higgs Field',
    domain: 'Quantum Field Theory',
    shortExplanation:
      'Planned interactive exploration of the Higgs scalar potential, spontaneous electroweak symmetry breaking, vacuum expectation value, and Higgs boson excitations.',
    equations: [
      {
        id: 'higgs-potential',
        label: 'Higgs Potential',
        latex: 'V(\\phi) = \\mu^2 |\\phi|^2 + \\lambda |\\phi|^4',
        description: 'Mexican-hat scalar potential for μ² < 0 yielding non-zero vacuum expectation value.',
      },
    ],
    scientificAssumptions: [
      'Classical/semi-classical scalar potential landscape with quantized radial excitations.',
    ],
    unitsSummary: 'Natural units (ħ = c = 1), GeV (v ≈ 246 GeV).',
    diagnosticsPlaceholder: 'Planned: vacuum expectation value v and Yukawa mass coupling readouts.',
    quantumFieldSpec: {
      fields: [
        {
          id: 'higgs-scalar-field',
          name: 'Higgs Complex Doublet Field',
          bosonOrFermion: 'scalar',
          associatedParticle: 'Higgs Boson (H⁰)',
          gaugeGroup: 'SU(2)_L × U(1)_Y',
        },
      ],
      supportsExcitations: true,
      supportsInteractions: true,
      conservationConstraints: [
        'Gauge invariance under SU(2)_L × U(1)_Y',
        'Energy-momentum conservation',
      ],
    },
  }),
  createPlannedModule({
    id: 'electromagnetism',
    title: 'Electromagnetism',
    shortTitle: 'Electromagnetism',
    domain: 'Classical Fields',
    shortExplanation:
      'Planned 3D vector-field visualization of electric/magnetic dipoles, Lorentz force trajectories, and Maxwell wave propagation.',
    equations: [
      {
        id: 'maxwell-faraday',
        label: 'Faraday–Maxwell Law',
        latex: '\\nabla \\times \\mathbf{E} = -\\frac{\\partial \\mathbf{B}}{\\partial t}',
        description: 'Time-varying magnetic flux inducing a rotational electric field.',
      },
    ],
    scientificAssumptions: ['Classical electrodynamics in vacuum.'],
    unitsSummary: 'SI units (V/m, T, C).',
    diagnosticsPlaceholder: 'Planned: field divergence ∇·B and Poynting energy flux.',
  }),
  createPlannedModule({
    id: 'classical-mechanics',
    title: 'Classical Mechanics',
    shortTitle: 'Classical Mechanics',
    domain: 'Mechanics',
    shortExplanation:
      'Planned Lagrangian and Hamiltonian phase-space visualizations: coupled oscillators, double pendulums, and rigid-body precession.',
    equations: [
      {
        id: 'euler-lagrange',
        label: 'Euler–Lagrange Equation',
        latex: '\\frac{d}{dt}\\left(\\frac{\\partial L}{\\partial \\dot{q}_i}\\right) - \\frac{\\partial L}{\\partial q_i} = 0',
        description: 'Stationary-action equations of motion for generalized coordinates.',
      },
    ],
    scientificAssumptions: ['Conservative holonomic systems.'],
    unitsSummary: 'SI units (m, kg, s, J).',
    diagnosticsPlaceholder: 'Planned: phase-space trajectory and Hamiltonian conservation.',
  }),
  createPlannedModule({
    id: 'particle-physics',
    title: 'Particle Physics',
    shortTitle: 'Particle Physics',
    domain: 'High-Energy Physics',
    shortExplanation:
      'Planned Standard Model spectrum explorer, detector event topology, and relativistic decay kinematics.',
    equations: [
      {
        id: 'invariant-mass',
        label: 'Relativistic Invariant Mass',
        latex: 'M^2 c^4 = \\left(\\sum_i E_i\\right)^2 - \\left\\|\\sum_i \\mathbf{p}_i c\\right\\|^2',
        description: 'Reconstructed parent particle mass from decay products.',
      },
    ],
    scientificAssumptions: ['Idealized detector geometry and 4-vector kinematics.'],
    unitsSummary: 'GeV/c², Tesla (solenoid field).',
    diagnosticsPlaceholder: 'Planned: invariant mass peak and missing transverse energy.',
  }),
  quantumInfoModule,
  createPlannedModule({
    id: 'gravitational-waves',
    title: 'Gravitational Waves',
    shortTitle: 'Gravitational Waves',
    domain: 'Relativistic Astrophysics',
    shortExplanation:
      'Planned quadrupole strain visualization for compact binary inspirals and laser-interferometer arm-length perturbations.',
    equations: [
      {
        id: 'quadrupole-strain',
        label: 'Quadrupole Strain Amplitude',
        latex: 'h_{ij}^{\\text{TT}} = \\frac{2G}{c^4 r} \\ddot{Q}_{ij}^{\\text{TT}}(t - r/c)',
        description: 'Far-field transverse-traceless metric perturbation from accelerating mass.',
      },
    ],
    scientificAssumptions: ['Linearized weak-field quadrupole approximation.'],
    unitsSummary: 'Dimensionless strain h, frequency (Hz), M☉.',
    diagnosticsPlaceholder: 'Planned: chirp waveform h(t) and orbital decay rate.',
  }),
  createPlannedModule({
    id: 'cosmology',
    title: 'Cosmology',
    shortTitle: 'Cosmology',
    domain: 'Cosmology',
    shortExplanation:
      'Planned FLRW cosmic expansion history, cosmological redshift, and large-scale structure growth.',
    equations: [
      {
        id: 'friedmann',
        label: 'Friedmann Equation',
        latex: 'H^2(a) = H_0^2 \\left(\\Omega_{r}a^{-4} + \\Omega_{m}a^{-3} + \\Omega_{k}a^{-2} + \\Omega_{\\Lambda}\\right)',
        description: 'Expansion rate of a homogeneous, isotropic FLRW universe.',
      },
    ],
    scientificAssumptions: ['Homogeneous and isotropic ΛCDM background metric.'],
    unitsSummary: 'Mpc, Gyr, km/s/Mpc (H₀).',
    diagnosticsPlaceholder: 'Planned: scale factor a(t), lookback time, and horizon distance.',
  }),
  createPlannedModule({
    id: 'physics-sandbox',
    title: 'Physics Sandbox',
    shortTitle: 'Physics Sandbox',
    domain: 'Experimental',
    shortExplanation:
      'Planned open-ended laboratory for combining fields, test particles, and custom potential landscapes.',
    equations: [
      {
        id: 'lorentz-force',
        label: 'Generalized Test-Particle Motion',
        latex: '\\mathbf{F} = m\\mathbf{g} + q(\\mathbf{E} + \\mathbf{v} \\times \\mathbf{B})',
        description: 'Combined gravitational and electromagnetic force on a test body.',
      },
    ],
    scientificAssumptions: ['Configurable solver backend (client Web Worker or FastAPI).'],
    unitsSummary: 'Configurable SI or natural units.',
    diagnosticsPlaceholder: 'Planned: live telemetry and custom observable plots.',
  }),
];

export function getModuleById(id: string): SimulationModuleDefinition | undefined {
  return SIMULATION_MODULES.find((mod) => mod.id === id);
}

export function getDefaultParametersForModule(
  mod: SimulationModuleDefinition
): ParameterValues {
  const defaults: ParameterValues = {};
  for (const param of mod.parameters) {
    defaults[param.id] = param.defaultValue;
  }
  return defaults;
}
