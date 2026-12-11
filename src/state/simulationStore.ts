import { create } from 'zustand';
import {
  getDefaultParametersForModule,
  getModuleById,
  SIMULATION_MODULES,
} from '../simulation/registry';
import type { ParameterValue, ParameterValues } from '../simulation/types';
import { useClassicalMechanicsStore } from './classicalMechanicsStore';
import { useCosmologyStore } from './cosmologyStore';
import { useElectromagnetismStore } from './electromagnetismStore';
import { useGravitationalLensingStore } from './gravitationalLensingStore';
import { useGravitationalWavesStore } from './gravitationalWavesStore';
import { useGravityStore } from './gravityStore';
import { useLhcStore } from './lhcStore';
import { useParticleClassificationStore } from './particleClassificationStore';
import { usePhysicsSandboxStore } from './physicsSandboxStore';
import { useQuantumComputingStore } from './quantumComputingStore';
import { useQuantumInfoStore } from './quantumInfoStore';
import { useQuantumEntanglementStore } from './quantumEntanglementStore';
import { useQuantumDensityStore } from './quantumDensityStore';
import { useQuantumThreeQubitStore } from './quantumThreeQubitStore';
import { useQuantumAlgorithmsStore } from './quantumAlgorithmsStore';
import { useSpecialRelativityStore } from './specialRelativityStore';
import { useQuantumStore } from './quantumStore';

function detectReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const initialModule = SIMULATION_MODULES[0];

const initialParametersByModule: Record<string, ParameterValues> = {};
for (const mod of SIMULATION_MODULES) {
  initialParametersByModule[mod.id] = getDefaultParametersForModule(mod);
}

export interface SimulationStoreState {
  activeModuleId: string;
  isPlaying: boolean;
  speed: number;
  simulationTime: number;
  parametersByModule: Record<string, ParameterValues>;
  selectedObjectId: string | null;
  cameraResetVersion: number;
  showGrid: boolean;
  showLabels: boolean;
  isExplorerOpen: boolean;
  isInspectorOpen: boolean;
  isSettingsExpanded: boolean;
  isHelpOpen: boolean;
  reducedMotion: boolean;

  selectModule: (moduleId: string) => void;
  togglePlay: () => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  advanceTime: (deltaSeconds: number) => void;
  resetSimulation: () => void;
  setParameter: (moduleId: string, parameterId: string, value: ParameterValue) => void;
  resetParameters: (moduleId: string) => void;
  selectObject: (objectId: string | null) => void;
  triggerCameraReset: () => void;
  toggleGrid: () => void;
  toggleLabels: () => void;
  toggleExplorer: () => void;
  toggleInspector: () => void;
  toggleSettingsExpanded: () => void;
  setHelpOpen: (open: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
}

export const useSimulationStore = create<SimulationStoreState>((set, get) => ({
  activeModuleId: initialModule.id,
  isPlaying: true,
  speed: initialModule.controls.defaultSpeed,
  simulationTime: 0,
  parametersByModule: initialParametersByModule,
  selectedObjectId: null,
  cameraResetVersion: 0,
  showGrid: true,
  showLabels: true,
  isExplorerOpen: true,
  isInspectorOpen: true,
  isSettingsExpanded: false,
  isHelpOpen: false,
  reducedMotion: detectReducedMotion(),

  selectModule: (moduleId) => {
    const mod = getModuleById(moduleId);
    if (!mod) return;
    set({
      activeModuleId: mod.id,
      selectedObjectId: null,
      simulationTime: 0,
      speed: mod.controls.defaultSpeed,
      isPlaying: mod.status !== 'planned',
      cameraResetVersion: get().cameraResetVersion + 1,
    });
  },

  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setPlaying: (playing) => set({ isPlaying: playing }),
  setSpeed: (speed) => set({ speed }),

  advanceTime: (deltaSeconds) => {
    const { isPlaying, speed, simulationTime } = get();
    if (!isPlaying || speed <= 0 || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
      return;
    }
    const clampedDelta = Math.min(deltaSeconds, 0.05);
    set({ simulationTime: simulationTime + clampedDelta * speed });
  },

  resetSimulation: () => {
    const { activeModuleId, cameraResetVersion } = get();
    const mod = getModuleById(activeModuleId);
    if (activeModuleId === 'gravity-orbits') {
      useGravityStore.getState().resetExperiment();
    } else if (activeModuleId === 'quantum-mechanics') {
      const qState = useQuantumStore.getState();
      if (qState.experimentId === 'wavepacket-tdse') {
        qState.resetWavepacketSim();
      } else if (qState.experimentId === 'harmonic-oscillator') {
        qState.resetHarmonicDefaults();
      } else {
        qState.resetQuantumDefaults();
      }
    } else if (activeModuleId === 'quantum-information') {
      const mode = useQuantumInfoStore.getState().labMode;
      if (mode === 'algorithms') {
        useQuantumAlgorithmsStore.getState().resetAlgorithmsLab();
      } else if (mode === 'three-qubit') {
        useQuantumThreeQubitStore.getState().resetThreeQubitLab();
      } else if (mode === 'mixed-chsh') {
        useQuantumDensityStore.getState().resetDensityLab();
      } else if (mode === 'two-qubit') {
        useQuantumEntanglementStore.getState().resetEntanglementLab();
      } else {
        useQuantumInfoStore.getState().resetQuantumInfo();
      }
    } else if (activeModuleId === 'special-relativity') {
      useSpecialRelativityStore.getState().resetSpecialRelativity();
    } else if (activeModuleId === 'classical-mechanics') {
      useClassicalMechanicsStore.getState().resetClassical();
    } else if (activeModuleId === 'electromagnetism') {
      useElectromagnetismStore.getState().resetEm();
    } else if (activeModuleId === 'gravitational-waves') {
      useGravitationalWavesStore.getState().resetGravitationalWaves();
    } else if (activeModuleId === 'cosmology') {
      useCosmologyStore.getState().resetCosmology();
    } else if (activeModuleId === 'physics-sandbox') {
      usePhysicsSandboxStore.getState().resetSandbox();
    } else if (activeModuleId === 'lhc-accelerator') {
      useLhcStore.getState().resetLhc();
    } else if (activeModuleId === 'quantum-computing') {
      useQuantumComputingStore.getState().resetQuantumComputing();
    } else if (activeModuleId === 'gravitational-lensing') {
      useGravitationalLensingStore.getState().resetLensing();
    } else if (activeModuleId === 'fermions-bosons') {
      useParticleClassificationStore.getState().resetParticleZoo();
    }
    set((state) => ({
      simulationTime: 0,
      selectedObjectId: null,
      cameraResetVersion: cameraResetVersion + 1,
      parametersByModule: mod
        ? {
            ...state.parametersByModule,
            [mod.id]: getDefaultParametersForModule(mod),
          }
        : state.parametersByModule,
    }));
  },

  setParameter: (moduleId, parameterId, value) =>
    set((state) => ({
      parametersByModule: {
        ...state.parametersByModule,
        [moduleId]: {
          ...(state.parametersByModule[moduleId] ?? {}),
          [parameterId]: value,
        },
      },
    })),

  resetParameters: (moduleId) => {
    const mod = getModuleById(moduleId);
    if (!mod) return;
    set((state) => ({
      parametersByModule: {
        ...state.parametersByModule,
        [moduleId]: getDefaultParametersForModule(mod),
      },
    }));
  },

  selectObject: (objectId) => set({ selectedObjectId: objectId }),
  triggerCameraReset: () =>
    set((state) => ({ cameraResetVersion: state.cameraResetVersion + 1 })),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  toggleLabels: () => set((state) => ({ showLabels: !state.showLabels })),
  toggleExplorer: () => set((state) => ({ isExplorerOpen: !state.isExplorerOpen })),
  toggleInspector: () => set((state) => ({ isInspectorOpen: !state.isInspectorOpen })),
  toggleSettingsExpanded: () =>
    set((state) => ({ isSettingsExpanded: !state.isSettingsExpanded })),
  setHelpOpen: (open) => set({ isHelpOpen: open }),
  setReducedMotion: (reduced) => set({ reducedMotion: reduced }),
}));
