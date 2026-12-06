import type { ComponentType } from 'react';

export type SimulationStatus = 'implemented' | 'prototype' | 'planned';

/**
 * Scientific integrity classification required across all modules:
 * 1. scientifically-calculated: Validated numerical solver / physical equations
 * 2. simplified-model: Idealized analytical or reduced-order mathematical model
 * 3. conceptual-visualization: Illustrative / artistic prototype without full physical solver
 */
export type ScientificClassification =
  | 'scientifically-calculated'
  | 'simplified-model'
  | 'conceptual-visualization';

export type ParameterValue = number | boolean | string;

export interface BaseParameterDefinition {
  id: string;
  label: string;
  description: string;
  unit?: string;
  group?: 'primary' | 'advanced';
}

export interface NumberParameterDefinition extends BaseParameterDefinition {
  type: 'number';
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface BooleanParameterDefinition extends BaseParameterDefinition {
  type: 'boolean';
  defaultValue: boolean;
}

export interface SelectParameterDefinition extends BaseParameterDefinition {
  type: 'select';
  options: ReadonlyArray<{ label: string; value: string }>;
  defaultValue: string;
}

export type ParameterDefinition =
  | NumberParameterDefinition
  | BooleanParameterDefinition
  | SelectParameterDefinition;

export type ParameterValues = Record<string, ParameterValue>;

export interface EquationDefinition {
  id: string;
  label: string;
  latex: string;
  description: string;
}

export interface SelectableObjectInfo {
  id: string;
  name: string;
  category: string;
  summary: string;
  physicalNotes: string;
}

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

/**
 * Extensible specification for future Quantum Field Theory & Higgs Field modules.
 * Allows QFT modules to declare field layers, excitations, interactions, and conservation laws
 * without altering the core platform shell.
 */
export interface QuantumFieldLayerSpec {
  id: string;
  name: string;
  bosonOrFermion: 'boson' | 'fermion' | 'scalar';
  associatedParticle: string;
  gaugeGroup?: string;
}

export interface QuantumFieldSpec {
  fields: ReadonlyArray<QuantumFieldLayerSpec>;
  supportsExcitations: boolean;
  supportsInteractions: boolean;
  conservationConstraints: ReadonlyArray<string>;
}

export interface ModuleVisualizationProps {
  parameters: ParameterValues;
  simulationTime: number;
  isPlaying: boolean;
  speed: number;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  showGrid: boolean;
  showLabels: boolean;
  reducedMotion: boolean;
}

export interface SimulationControlsConfig {
  supportsPlayPause: boolean;
  supportsReset: boolean;
  supportsSpeedControl: boolean;
  minSpeed: number;
  maxSpeed: number;
  defaultSpeed: number;
}

export interface SimulationModuleDefinition {
  id: string;
  title: string;
  shortTitle: string;
  domain: string;
  status: SimulationStatus;
  scientificClassification: ScientificClassification;
  classificationNote: string;
  shortExplanation: string;
  parameters: ReadonlyArray<ParameterDefinition>;
  equations: ReadonlyArray<EquationDefinition>;
  controls: SimulationControlsConfig;
  scientificAssumptions: ReadonlyArray<string>;
  unitsSummary: string;
  diagnosticsPlaceholder: string;
  cameraPreset: CameraPreset;
  selectableObjects: ReadonlyArray<SelectableObjectInfo>;
  visualizationComponent?: ComponentType<ModuleVisualizationProps>;
  quantumFieldSpec?: QuantumFieldSpec;
}
