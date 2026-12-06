import { create } from 'zustand';
import {
  GW_PRESETS,
  simulateGwInspiralWaveform,
  type GwInspiralParams,
  type GwPresetId,
  type GwSummary,
  type GwWaveformSample,
} from '../simulation/calculations/gravitationalWaves';

export interface GravitationalWavesStoreState {
  presetId: GwPresetId;
  params: GwInspiralParams;
  summary: GwSummary;
  samples: GwWaveformSample[];
  durationSec: number;
  playbackProgress: number; // 0..1 along inspiral

  selectPreset: (presetId: GwPresetId) => void;
  setParam: <K extends keyof GwInspiralParams>(key: K, value: GwInspiralParams[K]) => void;
  setPlaybackProgress: (progress: number) => void;
  advanceProgress: (deltaSec: number) => void;
  resetGravitationalWaves: () => void;
}

function buildState(presetId: GwPresetId, params: GwInspiralParams) {
  const { summary, samples, durationSec } = simulateGwInspiralWaveform(params);
  return {
    presetId,
    params,
    summary,
    samples,
    durationSec,
  };
}

const initialPreset: GwPresetId = 'bbh';
const initialParams: GwInspiralParams = { ...GW_PRESETS[initialPreset].params };

export const useGravitationalWavesStore = create<GravitationalWavesStoreState>((set, get) => ({
  ...buildState(initialPreset, initialParams),
  playbackProgress: 0,

  selectPreset: (presetId) => {
    const nextParams = { ...GW_PRESETS[presetId].params };
    set({
      ...buildState(presetId, nextParams),
      playbackProgress: 0,
    });
  },

  setParam: (key, value) => {
    const nextParams = { ...get().params, [key]: value };
    set(buildState(get().presetId, nextParams));
  },

  setPlaybackProgress: (progress) =>
    set({ playbackProgress: Math.max(0, Math.min(1, progress)) }),

  advanceProgress: (deltaSec) => {
    if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
    const next = (get().playbackProgress + deltaSec * 0.14) % 1;
    set({ playbackProgress: next });
  },

  resetGravitationalWaves: () => {
    const nextParams = { ...GW_PRESETS[initialPreset].params };
    set({
      ...buildState(initialPreset, nextParams),
      playbackProgress: 0,
    });
  },
}));
