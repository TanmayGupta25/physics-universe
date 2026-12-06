import type {
  ParameterValues,
  SimulationModuleDefinition,
} from './types';
import { blackHoleModule } from './modules/blackHoleModule';
import { classicalMechanicsModule } from './modules/classicalMechanicsModule';
import { electromagnetismModule } from './modules/electromagnetismModule';
import { gravityModule } from './modules/gravityModule';
import { higgsFieldModule } from './modules/higgsFieldModule';
import { particlePhysicsModule } from './modules/particlePhysicsModule';
import { quantumFieldsModule } from './modules/quantumFieldsModule';
import { quantumInfoModule } from './modules/quantumInfoModule';
import { quantumModule } from './modules/quantumModule';
import { specialRelativityModule } from './modules/specialRelativityModule';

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
  specialRelativityModule,
  quantumModule,
  quantumFieldsModule,
  higgsFieldModule,
  electromagnetismModule,
  classicalMechanicsModule,
  particlePhysicsModule,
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
