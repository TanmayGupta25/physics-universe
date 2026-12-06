import { create } from 'zustand';
import {
  DEFAULT_SANDBOX_PARAMS,
  runSandboxExperiment,
  type SandboxExperimentId,
  type SandboxParams,
  type SandboxResult,
} from '../simulation/calculations/physicsSandbox';

export interface PhysicsSandboxStoreState {
  params: SandboxParams;
  result: SandboxResult;
  playbackProgress: number;

  selectExperiment: (experimentId: SandboxExperimentId) => void;
  setParam: <K extends keyof SandboxParams>(key: K, value: SandboxParams[K]) => void;
  setPlaybackProgress: (progress: number) => void;
  advanceProgress: (deltaSec: number) => void;
  resetSandbox: () => void;
}

const initialParams: SandboxParams = { ...DEFAULT_SANDBOX_PARAMS };

export const usePhysicsSandboxStore = create<PhysicsSandboxStoreState>((set, get) => ({
  params: initialParams,
  result: runSandboxExperiment(initialParams),
  playbackProgress: 0,

  selectExperiment: (experimentId) => {
    const nextParams: SandboxParams = { ...get().params, experimentId };
    set({
      params: nextParams,
      result: runSandboxExperiment(nextParams),
      playbackProgress: 0,
    });
  },

  setParam: (key, value) => {
    const nextParams: SandboxParams = { ...get().params, [key]: value };
    set({
      params: nextParams,
      result: runSandboxExperiment(nextParams),
    });
  },

  setPlaybackProgress: (progress) =>
    set({ playbackProgress: Math.max(0, Math.min(1, progress)) }),

  advanceProgress: (deltaSec) => {
    if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
    set({ playbackProgress: (get().playbackProgress + deltaSec * 0.18) % 1 });
  },

  resetSandbox: () => {
    const nextParams: SandboxParams = { ...DEFAULT_SANDBOX_PARAMS };
    set({
      params: nextParams,
      result: runSandboxExperiment(nextParams),
      playbackProgress: 0,
    });
  },
}));
