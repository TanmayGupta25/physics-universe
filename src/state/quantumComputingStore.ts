import { create } from 'zustand';
import {
  computeSingleQubitBlochState,
  QC_DEMO_PRESETS,
  runQuantumComputingCircuit,
  type BlochQubitState,
  type QcCircuitRunOutput,
  type QcDemoId,
  type QuantumHardwarePartId,
} from '../simulation/calculations/quantumComputingEngine';
import type { CircuitInstruction } from '../simulation/calculations/quantumSimulator';

export interface QuantumComputingStoreState {
  activeTab: 'hardware' | 'bloch' | 'circuit' | 'apps';
  selectedHardwarePart: QuantumHardwarePartId;
  explodedHardware: boolean;
  thetaRad: number;
  phiRad: number;
  blochState: BlochQubitState;
  lastSingleMeasurement: 0 | 1 | null;

  demoId: QcDemoId;
  numQubits: number;
  instructions: CircuitInstruction[];
  shots: number;
  seed: number;
  circuitOutput: QcCircuitRunOutput;

  setActiveTab: (tab: 'hardware' | 'bloch' | 'circuit' | 'apps') => void;
  selectHardwarePart: (part: QuantumHardwarePartId) => void;
  setExplodedHardware: (exploded: boolean) => void;
  setBlochAngles: (thetaRad: number, phiRad: number) => void;
  measureSingleQubit: () => void;

  loadDemo: (demoId: QcDemoId) => void;
  addInstruction: (inst: CircuitInstruction) => void;
  removeInstruction: (index: number) => void;
  moveInstruction: (index: number, delta: -1 | 1) => void;
  runShotsWithNewSeed: () => void;
  resetQuantumComputing: () => void;
}

const initialDemo = QC_DEMO_PRESETS['bell-state'];
const initialInstructions = initialDemo.instructions.map((g) => ({ ...g }));

export const useQuantumComputingStore = create<QuantumComputingStoreState>((set, get) => ({
  activeTab: 'hardware',
  selectedHardwarePart: 'quantum-chip',
  explodedHardware: false,
  thetaRad: Math.PI / 2,
  phiRad: 0,
  blochState: computeSingleQubitBlochState(Math.PI / 2, 0),
  lastSingleMeasurement: null,

  demoId: initialDemo.id,
  numQubits: initialDemo.numQubits,
  instructions: initialInstructions,
  shots: 256,
  seed: 42,
  circuitOutput: runQuantumComputingCircuit(initialDemo.numQubits, initialInstructions, 256, 42),

  setActiveTab: (activeTab) => set({ activeTab }),
  selectHardwarePart: (selectedHardwarePart) => set({ selectedHardwarePart }),
  setExplodedHardware: (explodedHardware) => set({ explodedHardware }),

  setBlochAngles: (thetaRad, phiRad) =>
    set({
      thetaRad,
      phiRad,
      blochState: computeSingleQubitBlochState(thetaRad, phiRad),
      lastSingleMeasurement: null,
    }),

  measureSingleQubit: () => {
    const p0 = get().blochState.p0;
    const outcome: 0 | 1 = Math.random() < p0 ? 0 : 1;
    set({ lastSingleMeasurement: outcome });
  },

  loadDemo: (demoId) => {
    const preset = QC_DEMO_PRESETS[demoId];
    const insts = preset.instructions.map((g) => ({ ...g }));
    set({
      demoId,
      numQubits: preset.numQubits,
      instructions: insts,
      circuitOutput: runQuantumComputingCircuit(preset.numQubits, insts, get().shots, get().seed),
    });
  },

  addInstruction: (inst) => {
    const next = [...get().instructions, inst];
    set({
      instructions: next,
      circuitOutput: runQuantumComputingCircuit(get().numQubits, next, get().shots, get().seed),
    });
  },

  removeInstruction: (index) => {
    const next = get().instructions.filter((_, i) => i !== index);
    set({
      instructions: next,
      circuitOutput: runQuantumComputingCircuit(get().numQubits, next, get().shots, get().seed),
    });
  },

  moveInstruction: (index, delta) => {
    const arr = [...get().instructions];
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= arr.length) return;
    [arr[index], arr[targetIdx]] = [arr[targetIdx], arr[index]];
    set({
      instructions: arr,
      circuitOutput: runQuantumComputingCircuit(get().numQubits, arr, get().shots, get().seed),
    });
  },

  runShotsWithNewSeed: () => {
    const nextSeed = get().seed + 1;
    set({
      seed: nextSeed,
      circuitOutput: runQuantumComputingCircuit(
        get().numQubits,
        get().instructions,
        get().shots,
        nextSeed,
      ),
    });
  },

  resetQuantumComputing: () => {
    const insts = initialDemo.instructions.map((g) => ({ ...g }));
    set({
      activeTab: 'hardware',
      selectedHardwarePart: 'quantum-chip',
      explodedHardware: false,
      thetaRad: Math.PI / 2,
      phiRad: 0,
      blochState: computeSingleQubitBlochState(Math.PI / 2, 0),
      lastSingleMeasurement: null,
      demoId: initialDemo.id,
      numQubits: initialDemo.numQubits,
      instructions: insts,
      seed: 42,
      circuitOutput: runQuantumComputingCircuit(initialDemo.numQubits, insts, 256, 42),
    });
  },
}));
