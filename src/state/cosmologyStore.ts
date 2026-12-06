import { create } from 'zustand';
import {
  analyzeCosmology,
  COSMOLOGY_PRESETS,
  sampleExpansionHistory,
  type CosmologyParams,
  type CosmologyPresetId,
  type CosmologySummary,
  type ExpansionSample,
} from '../simulation/calculations/cosmology';

export interface CosmologyStoreState {
  presetId: CosmologyPresetId;
  params: CosmologyParams;
  summary: CosmologySummary;
  history: ExpansionSample[];

  selectPreset: (presetId: CosmologyPresetId) => void;
  setParam: <K extends keyof CosmologyParams>(key: K, value: CosmologyParams[K]) => void;
  setFlatOmegaM: (omegaM: number) => void;
  resetCosmology: () => void;
}

function buildState(presetId: CosmologyPresetId, params: CosmologyParams) {
  return {
    presetId,
    params,
    summary: analyzeCosmology(params),
    history: sampleExpansionHistory(params, 100),
  };
}

const initialPreset: CosmologyPresetId = 'planck-lcdm';
const initialParams: CosmologyParams = { ...COSMOLOGY_PRESETS[initialPreset].params };

export const useCosmologyStore = create<CosmologyStoreState>((set, get) => ({
  ...buildState(initialPreset, initialParams),

  selectPreset: (presetId) => {
    const nextParams = { ...COSMOLOGY_PRESETS[presetId].params };
    set(buildState(presetId, nextParams));
  },

  setParam: (key, value) => {
    const nextParams = { ...get().params, [key]: value };
    set(buildState(get().presetId, nextParams));
  },

  setFlatOmegaM: (omegaM) => {
    const clampedM = Math.max(0, Math.min(1 - get().params.omegaR, omegaM));
    const nextParams: CosmologyParams = {
      ...get().params,
      omegaM: clampedM,
      omegaLambda: Math.max(0, 1 - clampedM - get().params.omegaR),
    };
    set(buildState(get().presetId, nextParams));
  },

  resetCosmology: () => {
    const nextParams = { ...COSMOLOGY_PRESETS[initialPreset].params };
    set(buildState(initialPreset, nextParams));
  },
}));
