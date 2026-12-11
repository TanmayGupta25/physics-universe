import { create } from 'zustand';
import {
  DEFAULT_LENSING_PARAMS,
  solvePointMassLens,
  type LensingImageSolution,
  type LensingParams,
} from '../simulation/calculations/gravitationalLensingEngine';

export interface GravitationalLensingStoreState {
  params: LensingParams;
  solution: LensingImageSolution;
  rayPulsePhase: number;
  alignedRingCompleted: boolean;

  setParam: <K extends keyof LensingParams>(key: K, value: LensingParams[K]) => void;
  alignForEinsteinRing: () => void;
  advanceRayPulse: (deltaSec: number) => void;
  resetLensing: () => void;
}

const initialParams: LensingParams = { ...DEFAULT_LENSING_PARAMS };

export const useGravitationalLensingStore = create<GravitationalLensingStoreState>(
  (set, get) => ({
    params: initialParams,
    solution: solvePointMassLens(initialParams),
    rayPulsePhase: 0,
    alignedRingCompleted: false,

    setParam: (key, value) => {
      const nextParams = { ...get().params, [key]: value };
      const sol = solvePointMassLens(nextParams);
      set({
        params: nextParams,
        solution: sol,
        alignedRingCompleted:
          get().alignedRingCompleted || sol.regime === 'einstein-ring',
      });
    },

    alignForEinsteinRing: () => {
      const nextParams: LensingParams = {
        ...get().params,
        sourceOffsetXArcsec: 0,
        sourceOffsetYArcsec: 0,
      };
      const sol = solvePointMassLens(nextParams);
      set({
        params: nextParams,
        solution: sol,
        alignedRingCompleted: true,
      });
    },

    advanceRayPulse: (deltaSec) => {
      if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
      set({ rayPulsePhase: (get().rayPulsePhase + deltaSec * 0.45) % 1 });
    },

    resetLensing: () => {
      const nextParams: LensingParams = { ...DEFAULT_LENSING_PARAMS };
      set({
        params: nextParams,
        solution: solvePointMassLens(nextParams),
        rayPulsePhase: 0,
        alignedRingCompleted: false,
      });
    },
  }),
);
