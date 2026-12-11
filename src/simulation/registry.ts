import type {
  ParameterValues,
  SimulationModuleDefinition,
} from './types';
import { blackHoleModule } from './modules/blackHoleModule';
import { classicalMechanicsModule } from './modules/classicalMechanicsModule';
import { cosmologyModule } from './modules/cosmologyModule';
import { electromagnetismModule } from './modules/electromagnetismModule';
import { gravitationalLensingModule } from './modules/gravitationalLensingModule';
import { gravitationalWavesModule } from './modules/gravitationalWavesModule';
import { gravityModule } from './modules/gravityModule';
import { higgsFieldModule } from './modules/higgsFieldModule';
import { lhcModule } from './modules/lhcModule';
import { particleClassificationModule } from './modules/particleClassificationModule';
import { particlePhysicsModule } from './modules/particlePhysicsModule';
import { physicsSandboxModule } from './modules/physicsSandboxModule';
import { quantumComputingModule } from './modules/quantumComputingModule';
import { quantumFieldsModule } from './modules/quantumFieldsModule';
import { quantumInfoModule } from './modules/quantumInfoModule';
import { quantumModule } from './modules/quantumModule';
import { specialRelativityModule } from './modules/specialRelativityModule';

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
  gravitationalWavesModule,
  cosmologyModule,
  physicsSandboxModule,
  lhcModule,
  quantumComputingModule,
  gravitationalLensingModule,
  particleClassificationModule,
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
