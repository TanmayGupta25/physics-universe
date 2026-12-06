import { create } from 'zustand';
import {
  buildDoubleSlitDistribution,
  createSeededRng,
  type DoubleSlitParameters,
  sampleDetectionsInverseCdf,
} from '../simulation/calculations/doubleSlit';
import {
  createElectronTunnelingParams,
  solveRectangularBarrier,
} from '../simulation/calculations/quantumTunneling';
import {
  MAX_SUPPORTED_HARMONIC_N,
} from '../simulation/calculations/harmonicOscillator';
import {
  createWavepacketSimulation,
  stepWavepacket,
  type WavepacketParams,
  type WavepacketPotentialType,
  type WavepacketState,
} from '../simulation/calculations/wavepacketEngine';
import {
  computeInfiniteWellEnergyJ,
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  joulesToEv,
  NM_TO_METERS,
} from '../simulation/calculations/quantumWell';

export type QuantumExperimentId =
  | 'infinite-well'
  | 'tunneling-barrier'
  | 'double-slit'
  | 'wavepacket-tdse'
  | 'harmonic-oscillator';

export type HarmonicPresetId =
  | 'ground-state'
  | 'first-excited'
  | 'higher-excited'
  | 'nanoscale-electron'
  | 'heavy-particle'
  | 'classical-correspondence';
export type QuantumDisplayMode = 'both' | 'wavefunction' | 'probability';
export type QuantumParticlePreset = 'electron' | 'custom';

export interface DetectionHit {
  xMeters: number;
  yNorm: number; // deterministic vertical scatter in [0, 1] for 2D detection screen strip
}

export const DOUBLE_SLIT_SCREEN_HALF_WIDTH_M = 0.025; // ±25 mm screen
const MAX_STORED_HITS = 5000;

export function buildDoubleSlitParamsFromState(s: {
  slitCount: 1 | 2;
  slitSeparationUm: number;
  slitWidthUm: number;
  wavelengthNm: number;
  screenDistanceM: number;
  coherenceGamma: number;
}): DoubleSlitParameters {
  return {
    slitCount: s.slitCount,
    slitSeparationMeters: s.slitSeparationUm * 1e-6,
    slitWidthMeters: s.slitWidthUm * 1e-6,
    wavelengthMeters: s.wavelengthNm * 1e-9,
    screenDistanceMeters: s.screenDistanceM,
    coherenceGamma: s.coherenceGamma,
    screenHalfWidthMeters: DOUBLE_SLIT_SCREEN_HALF_WIDTH_M,
  };
}

export function buildWavepacketParamsFromState(s: {
  wpGridSize: number;
  wpDtFs: number;
  wpX0Nm: number;
  wpSigmaNm: number;
  wpK0InvNm: number;
  wpPotentialType: WavepacketPotentialType;
  wpPotentialStrengthEv: number;
  wpPotentialWidthNm: number;
  wpPotentialCenterNm: number;
  wpUseAbsorber: boolean;
  particlePreset: QuantumParticlePreset;
  massMultiplierMe: number;
}): WavepacketParams {
  const massKg =
    s.particlePreset === 'electron'
      ? ELECTRON_MASS_KG
      : s.massMultiplierMe * ELECTRON_MASS_KG;
  return {
    gridSize: s.wpGridSize,
    domainWidthMeters: 16 * NM_TO_METERS,
    dtSeconds: s.wpDtFs * 1e-15,
    massKg,
    x0Meters: s.wpX0Nm * NM_TO_METERS,
    sigmaXMeters: s.wpSigmaNm * NM_TO_METERS,
    k0PerMeter: s.wpK0InvNm / NM_TO_METERS,
    potentialType: s.wpPotentialType,
    potentialStrengthJ: s.wpPotentialStrengthEv * ELEMENTARY_CHARGE_C,
    potentialWidthMeters: s.wpPotentialWidthNm * NM_TO_METERS,
    potentialCenterMeters: s.wpPotentialCenterNm * NM_TO_METERS,
    useAbsorber: s.wpUseAbsorber,
  };
}

const DEFAULT_WP_CONFIG = {
  wpGridSize: 512,
  wpDtFs: 0.05,
  wpX0Nm: -3.5,
  wpSigmaNm: 0.45,
  wpK0InvNm: 7.24,
  wpPotentialType: 'barrier' as WavepacketPotentialType,
  wpPotentialStrengthEv: 2.4,
  wpPotentialWidthNm: 0.6,
  wpPotentialCenterNm: 0.5,
  wpUseAbsorber: true,
};

export interface QuantumStoreState {
  experimentId: QuantumExperimentId;

  // Experiment A: 1D Infinite Well
  quantumNumber: number;
  widthNm: number;
  particlePreset: QuantumParticlePreset;
  massMultiplierMe: number;
  displayMode: QuantumDisplayMode;
  amplitudeVisualScale: number;
  intervalANm: number;
  intervalBNm: number;

  // Experiment A Guided Educational Mode
  teachingOpen: boolean;
  activeQuestionIndex: number;
  selectedPrediction: string | null;
  baselineEnergyEv: number | null;
  hasEvaluated: boolean;

  // Experiment B: 1D Rectangular Barrier (Quantum Tunnelling)
  tunnelEnergyEv: number;
  barrierHeightEv: number;
  barrierWidthNm: number;
  tunnelShowImag: boolean;
  tunnelShowComponents: boolean;
  tunnelTeachingOpen: boolean;
  tunnelQuestionIndex: number;
  tunnelPrediction: string | null;
  tunnelBaselineT: number | null;
  tunnelEvaluated: boolean;

  // Experiment C: Double-Slit Quantum Experiment
  slitCount: 1 | 2;
  slitSeparationUm: number;
  slitWidthUm: number;
  wavelengthNm: number;
  screenDistanceM: number;
  coherenceGamma: number;
  doubleSlitBatchSize: number;
  detectionHits: DetectionHit[];
  detectionSeed: number;
  dsTeachingOpen: boolean;
  dsQuestionIndex: number;
  dsPrediction: string | null;
  dsEvaluated: boolean;

  // Experiment D: Time-Dependent Wavepacket (Split-Operator TDSE)
  wpGridSize: number;
  wpDtFs: number;
  wpX0Nm: number;
  wpSigmaNm: number;
  wpK0InvNm: number;
  wpPotentialType: WavepacketPotentialType;
  wpPotentialStrengthEv: number;
  wpPotentialWidthNm: number;
  wpPotentialCenterNm: number;
  wpUseAbsorber: boolean;
  wpState: WavepacketState;
  wpRevision: number;
  wpTeachingOpen: boolean;
  wpQuestionIndex: number;
  wpPrediction: string | null;
  wpEvaluated: boolean;

  // Experiment E: 1D Quantum Harmonic Oscillator
  hoQuantumNumber: number; // 0..20
  hoOmega1e14: number; // angular frequency in 10^14 rad/s
  hoXMaxNm: number; // symmetric domain [-xMax, +xMax] in nm
  hoGridSize: number; // 201 | 401 | 801
  hoShowPotential: boolean;
  hoShowClassical: boolean;
  hoShowNodes: boolean;
  hoShowEnergyLevels: boolean;
  hoTeachingOpen: boolean;
  hoQuestionIndex: number;
  hoPrediction: string | null;
  hoEvaluated: boolean;

  selectQuantumExperiment: (id: QuantumExperimentId) => void;
  setQuantumNumber: (n: number) => void;
  setWidthNm: (widthNm: number) => void;
  setParticlePreset: (preset: QuantumParticlePreset) => void;
  setMassMultiplierMe: (mult: number) => void;
  setDisplayMode: (mode: QuantumDisplayMode) => void;
  setAmplitudeVisualScale: (scale: number) => void;
  setIntervalANm: (aNm: number) => void;
  setIntervalBNm: (bNm: number) => void;
  resetQuantumDefaults: () => void;

  setTeachingOpen: (open: boolean) => void;
  selectTeachingQuestion: (index: number) => void;
  setSelectedPrediction: (prediction: string | null) => void;
  evaluateTeachingQuestion: () => void;
  resetTeachingState: () => void;

  setTunnelEnergyEv: (eEv: number) => void;
  setBarrierHeightEv: (v0Ev: number) => void;
  setBarrierWidthNm: (aNm: number) => void;
  setTunnelShowImag: (show: boolean) => void;
  setTunnelShowComponents: (show: boolean) => void;
  setTunnelTeachingOpen: (open: boolean) => void;
  selectTunnelQuestion: (index: number) => void;
  setTunnelPrediction: (prediction: string | null) => void;
  evaluateTunnelQuestion: () => void;
  resetTunnelTeachingState: () => void;

  setSlitCount: (count: 1 | 2) => void;
  setSlitSeparationUm: (dUm: number) => void;
  setSlitWidthUm: (aUm: number) => void;
  setWavelengthNm: (lambdaNm: number) => void;
  setScreenDistanceM: (lM: number) => void;
  setCoherenceGamma: (gamma: number) => void;
  setDoubleSlitBatchSize: (batch: number) => void;
  emitDetections: (count?: number) => void;
  clearDetections: () => void;
  setDsTeachingOpen: (open: boolean) => void;
  selectDsQuestion: (index: number) => void;
  setDsPrediction: (prediction: string | null) => void;
  evaluateDsQuestion: () => void;
  resetDsTeachingState: () => void;

  setWpGridSize: (n: number) => void;
  setWpDtFs: (dtFs: number) => void;
  setWpX0Nm: (x0Nm: number) => void;
  setWpSigmaNm: (sigmaNm: number) => void;
  setWpK0InvNm: (k0InvNm: number) => void;
  setWpPotentialType: (t: WavepacketPotentialType) => void;
  setWpPotentialStrengthEv: (v0Ev: number) => void;
  setWpPotentialWidthNm: (wNm: number) => void;
  setWpPotentialCenterNm: (cNm: number) => void;
  setWpUseAbsorber: (useAbs: boolean) => void;
  stepWavepacketSim: (substeps?: number) => void;
  resetWavepacketSim: () => void;
  setWpTeachingOpen: (open: boolean) => void;
  selectWpQuestion: (index: number) => void;
  setWpPrediction: (prediction: string | null) => void;
  evaluateWpQuestion: () => void;
  resetWpTeachingState: () => void;

  setHoQuantumNumber: (n: number) => void;
  setHoOmega1e14: (omega1e14: number) => void;
  setHoXMaxNm: (xMaxNm: number) => void;
  setHoGridSize: (gridSize: number) => void;
  setHoShowPotential: (show: boolean) => void;
  setHoShowClassical: (show: boolean) => void;
  setHoShowNodes: (show: boolean) => void;
  setHoShowEnergyLevels: (show: boolean) => void;
  applyHarmonicPreset: (preset: HarmonicPresetId) => void;
  resetHarmonicDefaults: () => void;
  setHoTeachingOpen: (open: boolean) => void;
  selectHoQuestion: (index: number) => void;
  setHoPrediction: (prediction: string | null) => void;
  evaluateHoQuestion: () => void;
  resetHoTeachingState: () => void;
}

export function getEffectiveMassKg(
  preset: QuantumParticlePreset,
  massMultiplierMe: number
): number {
  if (preset === 'electron') {
    return ELECTRON_MASS_KG;
  }
  const safeMult = Number.isFinite(massMultiplierMe) && massMultiplierMe > 0
    ? massMultiplierMe
    : 1.0;
  return safeMult * ELECTRON_MASS_KG;
}

export const useQuantumStore = create<QuantumStoreState>((set, get) => ({
  experimentId: 'infinite-well',
  quantumNumber: 1,
  widthNm: 1.0,
  particlePreset: 'electron',
  massMultiplierMe: 1.0,
  displayMode: 'both',
  amplitudeVisualScale: 1.0,
  intervalANm: 0.25,
  intervalBNm: 0.75,

  teachingOpen: false,
  activeQuestionIndex: 0,
  selectedPrediction: null,
  baselineEnergyEv: null,
  hasEvaluated: false,

  tunnelEnergyEv: 1.2,
  barrierHeightEv: 2.0,
  barrierWidthNm: 0.5,
  tunnelShowImag: true,
  tunnelShowComponents: false,
  tunnelTeachingOpen: false,
  tunnelQuestionIndex: 0,
  tunnelPrediction: null,
  tunnelBaselineT: null,
  tunnelEvaluated: false,

  slitCount: 2,
  slitSeparationUm: 120,
  slitWidthUm: 25,
  wavelengthNm: 550,
  screenDistanceM: 1.5,
  coherenceGamma: 1.0,
  doubleSlitBatchSize: 100,
  detectionHits: [],
  detectionSeed: 1337,
  dsTeachingOpen: false,
  dsQuestionIndex: 0,
  dsPrediction: null,
  dsEvaluated: false,

  ...DEFAULT_WP_CONFIG,
  wpState: createWavepacketSimulation(
    buildWavepacketParamsFromState({
      ...DEFAULT_WP_CONFIG,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
    })
  ),
  wpRevision: 0,
  wpTeachingOpen: false,
  wpQuestionIndex: 0,
  wpPrediction: null,
  wpEvaluated: false,

  hoQuantumNumber: 0,
  hoOmega1e14: 3.0,
  hoXMaxNm: 3.5,
  hoGridSize: 401,
  hoShowPotential: true,
  hoShowClassical: true,
  hoShowNodes: true,
  hoShowEnergyLevels: true,
  hoTeachingOpen: false,
  hoQuestionIndex: 0,
  hoPrediction: null,
  hoEvaluated: false,

  selectQuantumExperiment: (id) => set({ experimentId: id }),

  setQuantumNumber: (n) => {
    if (!Number.isFinite(n)) return;
    const clamped = Math.max(1, Math.min(8, Math.round(n)));
    set({ quantumNumber: clamped });
  },

  setWidthNm: (widthNm) => {
    if (!Number.isFinite(widthNm) || widthNm <= 0) return;
    const clamped = Math.max(0.2, Math.min(4.0, widthNm));
    set((state) => {
      // Keep interval proportional if it was valid, or clamp inside new width
      const ratioA = state.widthNm > 0 ? state.intervalANm / state.widthNm : 0.25;
      const ratioB = state.widthNm > 0 ? state.intervalBNm / state.widthNm : 0.75;
      const nextA =
        state.intervalANm >= 0 && state.intervalBNm <= state.widthNm
          ? Number((ratioA * clamped).toFixed(3))
          : state.intervalANm;
      const nextB =
        state.intervalANm >= 0 && state.intervalBNm <= state.widthNm
          ? Number((ratioB * clamped).toFixed(3))
          : state.intervalBNm;
      return {
        widthNm: clamped,
        intervalANm: nextA,
        intervalBNm: nextB,
      };
    });
  },

  setParticlePreset: (preset) =>
    set({
      particlePreset: preset,
      massMultiplierMe: preset === 'electron' ? 1.0 : get().massMultiplierMe,
    }),

  setMassMultiplierMe: (mult) => {
    if (!Number.isFinite(mult) || mult <= 0) return;
    const clamped = Math.max(0.1, Math.min(20.0, mult));
    set({
      particlePreset: 'custom',
      massMultiplierMe: clamped,
    });
  },

  setDisplayMode: (mode) => set({ displayMode: mode }),

  setAmplitudeVisualScale: (scale) => {
    if (!Number.isFinite(scale)) return;
    set({ amplitudeVisualScale: Math.max(0.5, Math.min(2.0, scale)) });
  },

  setIntervalANm: (aNm) => {
    if (!Number.isFinite(aNm)) return;
    set({ intervalANm: aNm });
  },

  setIntervalBNm: (bNm) => {
    if (!Number.isFinite(bNm)) return;
    set({ intervalBNm: bNm });
  },

  resetQuantumDefaults: () =>
    set({
      quantumNumber: 1,
      widthNm: 1.0,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      displayMode: 'both',
      amplitudeVisualScale: 1.0,
      intervalANm: 0.25,
      intervalBNm: 0.75,
      tunnelEnergyEv: 1.2,
      barrierHeightEv: 2.0,
      barrierWidthNm: 0.5,
      tunnelShowImag: true,
      tunnelShowComponents: false,
      slitCount: 2,
      slitSeparationUm: 120,
      slitWidthUm: 25,
      wavelengthNm: 550,
      screenDistanceM: 1.5,
      coherenceGamma: 1.0,
      doubleSlitBatchSize: 100,
      detectionHits: [],
      detectionSeed: 1337,
    }),

  setTunnelEnergyEv: (eEv) => {
    if (!Number.isFinite(eEv)) return;
    set({ tunnelEnergyEv: Math.max(0.1, Math.min(5.0, eEv)) });
  },

  setBarrierHeightEv: (v0Ev) => {
    if (!Number.isFinite(v0Ev)) return;
    set({ barrierHeightEv: Math.max(0.0, Math.min(5.0, v0Ev)) });
  },

  setBarrierWidthNm: (aNm) => {
    if (!Number.isFinite(aNm)) return;
    set({ barrierWidthNm: Math.max(0.1, Math.min(2.0, aNm)) });
  },

  setTunnelShowImag: (show) => set({ tunnelShowImag: show }),
  setTunnelShowComponents: (show) => set({ tunnelShowComponents: show }),

  setTunnelTeachingOpen: (open) => {
    if (open && get().tunnelBaselineT === null) {
      const s = get();
      const mult = s.particlePreset === 'electron' ? 1 : s.massMultiplierMe;
      const sol = solveRectangularBarrier(
        createElectronTunnelingParams(
          s.tunnelEnergyEv,
          s.barrierHeightEv,
          s.barrierWidthNm,
          mult
        )
      );
      set({ tunnelTeachingOpen: true, tunnelBaselineT: sol.transmissionCoeff });
    } else {
      set({ tunnelTeachingOpen: open });
    }
  },

  selectTunnelQuestion: (index) => {
    const baseSol = solveRectangularBarrier(
      createElectronTunnelingParams(1.2, 2.0, 0.5, 1.0)
    );
    set({
      tunnelEnergyEv: 1.2,
      barrierHeightEv: 2.0,
      barrierWidthNm: 0.5,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      tunnelQuestionIndex: index,
      tunnelPrediction: null,
      tunnelBaselineT: baseSol.transmissionCoeff,
      tunnelEvaluated: false,
    });
  },

  setTunnelPrediction: (prediction) => set({ tunnelPrediction: prediction }),
  evaluateTunnelQuestion: () => set({ tunnelEvaluated: true }),

  resetTunnelTeachingState: () => {
    const baseSol = solveRectangularBarrier(
      createElectronTunnelingParams(1.2, 2.0, 0.5, 1.0)
    );
    set({
      tunnelEnergyEv: 1.2,
      barrierHeightEv: 2.0,
      barrierWidthNm: 0.5,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      tunnelPrediction: null,
      tunnelBaselineT: baseSol.transmissionCoeff,
      tunnelEvaluated: false,
    });
  },

  setTeachingOpen: (open) => {
    if (open && get().baselineEnergyEv === null) {
      const s = get();
      const massKg = getEffectiveMassKg(s.particlePreset, s.massMultiplierMe);
      const eEv = joulesToEv(
        computeInfiniteWellEnergyJ(s.quantumNumber, massKg, s.widthNm * NM_TO_METERS)
      );
      set({ teachingOpen: true, baselineEnergyEv: eEv });
    } else {
      set({ teachingOpen: open });
    }
  },

  selectTeachingQuestion: (index) => {
    // Reset to clean baseline for each guided question
    const defaults = {
      quantumNumber: 1,
      widthNm: 1.0,
      particlePreset: 'electron' as QuantumParticlePreset,
      massMultiplierMe: 1.0,
    };
    const eEv = joulesToEv(
      computeInfiniteWellEnergyJ(
        defaults.quantumNumber,
        ELECTRON_MASS_KG,
        defaults.widthNm * NM_TO_METERS
      )
    );
    set({
      ...defaults,
      activeQuestionIndex: index,
      selectedPrediction: null,
      baselineEnergyEv: eEv,
      hasEvaluated: false,
    });
  },

  setSelectedPrediction: (prediction) => set({ selectedPrediction: prediction }),
  evaluateTeachingQuestion: () => set({ hasEvaluated: true }),

  resetTeachingState: () => {
    const eEv = joulesToEv(
      computeInfiniteWellEnergyJ(1, ELECTRON_MASS_KG, 1.0 * NM_TO_METERS)
    );
    set({
      quantumNumber: 1,
      widthNm: 1.0,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      selectedPrediction: null,
      baselineEnergyEv: eEv,
      hasEvaluated: false,
    });
  },

  setSlitCount: (count) => set({ slitCount: count, detectionHits: [] }),
  setSlitSeparationUm: (dUm) => {
    if (!Number.isFinite(dUm)) return;
    set({ slitSeparationUm: Math.max(40, Math.min(400, dUm)), detectionHits: [] });
  },
  setSlitWidthUm: (aUm) => {
    if (!Number.isFinite(aUm)) return;
    set({ slitWidthUm: Math.max(5, Math.min(80, aUm)), detectionHits: [] });
  },
  setWavelengthNm: (lambdaNm) => {
    if (!Number.isFinite(lambdaNm)) return;
    set({ wavelengthNm: Math.max(380, Math.min(750, lambdaNm)), detectionHits: [] });
  },
  setScreenDistanceM: (lM) => {
    if (!Number.isFinite(lM)) return;
    set({ screenDistanceM: Math.max(0.5, Math.min(3.0, lM)), detectionHits: [] });
  },
  setCoherenceGamma: (gamma) => {
    if (!Number.isFinite(gamma)) return;
    set({ coherenceGamma: Math.max(0, Math.min(1, gamma)), detectionHits: [] });
  },
  setDoubleSlitBatchSize: (batch) => {
    if (!Number.isFinite(batch)) return;
    set({ doubleSlitBatchSize: Math.max(10, Math.min(500, Math.round(batch))) });
  },

  emitDetections: (count) => {
    const s = get();
    const n = count ?? s.doubleSlitBatchSize;
    if (n <= 0) return;

    const params = buildDoubleSlitParamsFromState(s);
    const dist = buildDoubleSlitDistribution(params, 400);
    const rng = createSeededRng(s.detectionSeed);
    const xs = sampleDetectionsInverseCdf(dist, n, rng);
    const newHits: DetectionHit[] = xs.map((xMeters) => ({
      xMeters,
      yNorm: rng(),
    }));

    const combined = [...s.detectionHits, ...newHits];
    const capped =
      combined.length > MAX_STORED_HITS
        ? combined.slice(combined.length - MAX_STORED_HITS)
        : combined;

    set({
      detectionHits: capped,
      detectionSeed: (s.detectionSeed + n * 7 + 1) >>> 0,
    });
  },

  clearDetections: () => set({ detectionHits: [] }),
  setDsTeachingOpen: (open) => set({ dsTeachingOpen: open }),
  selectDsQuestion: (index) =>
    set({
      slitCount: 2,
      slitSeparationUm: 120,
      slitWidthUm: 25,
      wavelengthNm: 550,
      screenDistanceM: 1.5,
      coherenceGamma: 1.0,
      detectionHits: [],
      dsQuestionIndex: index,
      dsPrediction: null,
      dsEvaluated: false,
    }),
  setDsPrediction: (prediction) => set({ dsPrediction: prediction }),
  evaluateDsQuestion: () => set({ dsEvaluated: true }),
  resetDsTeachingState: () =>
    set({
      slitCount: 2,
      slitSeparationUm: 120,
      slitWidthUm: 25,
      wavelengthNm: 550,
      screenDistanceM: 1.5,
      coherenceGamma: 1.0,
      detectionHits: [],
      dsPrediction: null,
      dsEvaluated: false,
    }),

  setWpGridSize: (n) => {
    const allowed = n === 256 || n === 512 || n === 1024 ? n : 512;
    set((s) => {
      const next = { ...s, wpGridSize: allowed };
      return {
        wpGridSize: allowed,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpDtFs: (dtFs) => {
    if (!Number.isFinite(dtFs)) return;
    const clamped = Math.max(0.01, Math.min(0.2, dtFs));
    set((s) => {
      const next = { ...s, wpDtFs: clamped };
      return {
        wpDtFs: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpX0Nm: (x0Nm) => {
    if (!Number.isFinite(x0Nm)) return;
    const clamped = Math.max(-5.5, Math.min(2.0, x0Nm));
    set((s) => {
      const next = { ...s, wpX0Nm: clamped };
      return {
        wpX0Nm: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpSigmaNm: (sigmaNm) => {
    if (!Number.isFinite(sigmaNm)) return;
    const clamped = Math.max(0.2, Math.min(1.2, sigmaNm));
    set((s) => {
      const next = { ...s, wpSigmaNm: clamped };
      return {
        wpSigmaNm: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpK0InvNm: (k0InvNm) => {
    if (!Number.isFinite(k0InvNm)) return;
    const clamped = Math.max(-12.0, Math.min(12.0, k0InvNm));
    set((s) => {
      const next = { ...s, wpK0InvNm: clamped };
      return {
        wpK0InvNm: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpPotentialType: (t) => {
    set((s) => {
      const next = { ...s, wpPotentialType: t };
      return {
        wpPotentialType: t,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpPotentialStrengthEv: (v0Ev) => {
    if (!Number.isFinite(v0Ev)) return;
    const clamped = Math.max(0, Math.min(5.0, v0Ev));
    set((s) => {
      const next = { ...s, wpPotentialStrengthEv: clamped };
      return {
        wpPotentialStrengthEv: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpPotentialWidthNm: (wNm) => {
    if (!Number.isFinite(wNm)) return;
    const clamped = Math.max(0.2, Math.min(2.5, wNm));
    set((s) => {
      const next = { ...s, wpPotentialWidthNm: clamped };
      return {
        wpPotentialWidthNm: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpPotentialCenterNm: (cNm) => {
    if (!Number.isFinite(cNm)) return;
    const clamped = Math.max(-2.0, Math.min(3.5, cNm));
    set((s) => {
      const next = { ...s, wpPotentialCenterNm: clamped };
      return {
        wpPotentialCenterNm: clamped,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  setWpUseAbsorber: (useAbs) => {
    set((s) => {
      const next = { ...s, wpUseAbsorber: useAbs };
      return {
        wpUseAbsorber: useAbs,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
      };
    });
  },
  stepWavepacketSim: (substeps = 4) => {
    set((s) => {
      stepWavepacket(s.wpState, substeps);
      return { wpRevision: s.wpRevision + 1 };
    });
  },
  resetWavepacketSim: () => {
    set((s) => ({
      wpState: createWavepacketSimulation(buildWavepacketParamsFromState(s)),
      wpRevision: s.wpRevision + 1,
    }));
  },
  setWpTeachingOpen: (open) => set({ wpTeachingOpen: open }),
  selectWpQuestion: (index) =>
    set((s) => {
      const next = { ...s, ...DEFAULT_WP_CONFIG };
      return {
        ...DEFAULT_WP_CONFIG,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
        wpQuestionIndex: index,
        wpPrediction: null,
        wpEvaluated: false,
      };
    }),
  setWpPrediction: (prediction) => set({ wpPrediction: prediction }),
  evaluateWpQuestion: () => set({ wpEvaluated: true }),
  resetWpTeachingState: () =>
    set((s) => {
      const next = { ...s, ...DEFAULT_WP_CONFIG };
      return {
        ...DEFAULT_WP_CONFIG,
        wpState: createWavepacketSimulation(buildWavepacketParamsFromState(next)),
        wpRevision: s.wpRevision + 1,
        wpPrediction: null,
        wpEvaluated: false,
      };
    }),

  setHoQuantumNumber: (n) => {
    if (!Number.isFinite(n)) return;
    set({
      hoQuantumNumber: Math.max(0, Math.min(MAX_SUPPORTED_HARMONIC_N, Math.round(n))),
    });
  },
  setHoOmega1e14: (omega1e14) => {
    if (!Number.isFinite(omega1e14)) return;
    set({ hoOmega1e14: Math.max(0.5, Math.min(10.0, omega1e14)) });
  },
  setHoXMaxNm: (xMaxNm) => {
    if (!Number.isFinite(xMaxNm)) return;
    set({ hoXMaxNm: Math.max(1.5, Math.min(8.0, xMaxNm)) });
  },
  setHoGridSize: (gridSize) => {
    const allowed = gridSize === 201 || gridSize === 401 || gridSize === 801 ? gridSize : 401;
    set({ hoGridSize: allowed });
  },
  setHoShowPotential: (show) => set({ hoShowPotential: show }),
  setHoShowClassical: (show) => set({ hoShowClassical: show }),
  setHoShowNodes: (show) => set({ hoShowNodes: show }),
  setHoShowEnergyLevels: (show) => set({ hoShowEnergyLevels: show }),

  applyHarmonicPreset: (preset) => {
    if (preset === 'ground-state') {
      set({
        hoQuantumNumber: 0,
        hoOmega1e14: 3.0,
        hoXMaxNm: 3.5,
        particlePreset: 'electron',
        massMultiplierMe: 1.0,
        hoShowClassical: true,
      });
    } else if (preset === 'first-excited') {
      set({
        hoQuantumNumber: 1,
        hoOmega1e14: 3.0,
        hoXMaxNm: 3.5,
        particlePreset: 'electron',
        massMultiplierMe: 1.0,
        hoShowClassical: true,
      });
    } else if (preset === 'higher-excited') {
      set({
        hoQuantumNumber: 6,
        hoOmega1e14: 3.0,
        hoXMaxNm: 4.5,
        particlePreset: 'electron',
        massMultiplierMe: 1.0,
        hoShowClassical: true,
      });
    } else if (preset === 'nanoscale-electron') {
      set({
        hoQuantumNumber: 2,
        hoOmega1e14: 4.5,
        hoXMaxNm: 3.0,
        particlePreset: 'electron',
        massMultiplierMe: 1.0,
        hoShowClassical: true,
      });
    } else if (preset === 'heavy-particle') {
      set({
        hoQuantumNumber: 2,
        hoOmega1e14: 3.0,
        hoXMaxNm: 2.5,
        particlePreset: 'custom',
        massMultiplierMe: 4.0,
        hoShowClassical: true,
      });
    } else if (preset === 'classical-correspondence') {
      set({
        hoQuantumNumber: 16,
        hoOmega1e14: 3.0,
        hoXMaxNm: 5.5,
        particlePreset: 'electron',
        massMultiplierMe: 1.0,
        hoShowClassical: true,
      });
    }
  },

  resetHarmonicDefaults: () =>
    set({
      hoQuantumNumber: 0,
      hoOmega1e14: 3.0,
      hoXMaxNm: 3.5,
      hoGridSize: 401,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      amplitudeVisualScale: 1.0,
      hoShowPotential: true,
      hoShowClassical: true,
      hoShowNodes: true,
      hoShowEnergyLevels: true,
    }),

  setHoTeachingOpen: (open) => set({ hoTeachingOpen: open }),
  selectHoQuestion: (index) =>
    set({
      hoQuantumNumber: 0,
      hoOmega1e14: 3.0,
      hoXMaxNm: 3.5,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      hoQuestionIndex: index,
      hoPrediction: null,
      hoEvaluated: false,
    }),
  setHoPrediction: (prediction) => set({ hoPrediction: prediction }),
  evaluateHoQuestion: () => set({ hoEvaluated: true }),
  resetHoTeachingState: () =>
    set({
      hoQuantumNumber: 0,
      hoOmega1e14: 3.0,
      hoXMaxNm: 3.5,
      particlePreset: 'electron',
      massMultiplierMe: 1.0,
      hoPrediction: null,
      hoEvaluated: false,
    }),
}));
