import { create } from 'zustand';
import {
  applyGateToState,
  type BasisPresetId,
  type CircuitStep,
  type CircuitStepTrace,
  collapseStateToBasis,
  type Complex,
  createBasisPresetState,
  createGateMatrix,
  createQubitFromAngles,
  evaluateCircuit,
  formatGateLabel,
  type GateId,
  type GateMatrix2x2,
  type MeasurementSamplingResult,
  normalizeQubitState,
  type QubitState,
  sampleMeasurements,
  stateToBlochVector,
} from '../simulation/calculations/quantumInformation';

export type ShotCountOption = 1 | 10 | 100 | 1000 | 10000;
export type QuantumInfoLabMode =
  | 'single-qubit'
  | 'two-qubit'
  | 'mixed-chsh'
  | 'three-qubit'
  | 'algorithms';

export type NewCircuitStep =
  | { type: 'gate'; gateId: GateId; angleRad?: number }
  | { type: 'measure' };

export interface AppliedGateInfo {
  gateId: GateId;
  angleRad: number;
  matrix: GateMatrix2x2;
  unitarityError: number;
}

export interface QuantumInfoStoreState {
  preparedState: QubitState;
  currentState: QubitState;
  thetaDeg: number;
  phiDeg: number;
  globalPhaseDeg: number;
  rotationAngleDeg: number;
  lastAppliedGate: AppliedGateInfo | null;
  gateHistory: string[];
  validationError: string | null;

  circuit: CircuitStep[];
  circuitTrace: CircuitStepTrace[];

  shotCount: ShotCountOption;
  collapseOnMeasure: boolean;
  measurementSeed: number;
  lastMeasurement: MeasurementSamplingResult | null;

  teachingOpen: boolean;
  activeActivityIndex: number;
  prediction: string | null;
  evaluated: boolean;

  prepareBasisPreset: (preset: BasisPresetId) => void;
  prepareFromAngles: (thetaDeg: number, phiDeg: number, globalPhaseDeg?: number) => void;
  prepareCustomAmplitudes: (alpha: Complex, beta: Complex) => void;
  setRotationAngleDeg: (deg: number) => void;
  applyGate: (gateId: GateId, customAngleDeg?: number) => void;

  setShotCount: (shots: ShotCountOption) => void;
  setCollapseOnMeasure: (collapse: boolean) => void;
  runMeasurement: () => void;

  addCircuitStep: (step: NewCircuitStep) => void;
  moveCircuitStep: (index: number, direction: -1 | 1) => void;
  removeCircuitStep: (index: number) => void;
  clearCircuit: () => void;
  executeCircuit: () => void;

  labMode: QuantumInfoLabMode;
  setLabMode: (mode: QuantumInfoLabMode) => void;
  setTeachingOpen: (open: boolean) => void;
  selectActivity: (index: number) => void;
  setPrediction: (prediction: string | null) => void;
  evaluateActivity: () => void;
  resetQuantumInfo: () => void;
}

const initialZero = createBasisPresetState('0');
const initialIdentityMatrix = createGateMatrix('I');

export const useQuantumInfoStore = create<QuantumInfoStoreState>((set, get) => ({
  labMode: 'single-qubit',
  preparedState: initialZero,
  currentState: initialZero,
  thetaDeg: 0,
  phiDeg: 0,
  globalPhaseDeg: 0,
  rotationAngleDeg: 90,
  lastAppliedGate: {
    gateId: 'I',
    angleRad: 0,
    matrix: initialIdentityMatrix,
    unitarityError: 0,
  },
  gateHistory: [],
  validationError: null,

  circuit: [
    { id: 'init-h', type: 'gate', gateId: 'H' },
    { id: 'init-s', type: 'gate', gateId: 'S' },
  ],
  circuitTrace: evaluateCircuit(initialZero, [
    { id: 'init-h', type: 'gate', gateId: 'H' },
    { id: 'init-s', type: 'gate', gateId: 'S' },
  ]).trace,

  shotCount: 100,
  collapseOnMeasure: true,
  measurementSeed: 1337,
  lastMeasurement: null,

  teachingOpen: false,
  activeActivityIndex: 0,
  prediction: null,
  evaluated: false,

  prepareBasisPreset: (preset) => {
    const state = createBasisPresetState(preset);
    const bloch = stateToBlochVector(state);
    set({
      preparedState: state,
      currentState: state,
      thetaDeg: Number(((bloch.thetaRad * 180) / Math.PI).toFixed(1)),
      phiDeg: Number(((bloch.phiRad * 180) / Math.PI).toFixed(1)),
      globalPhaseDeg: 0,
      gateHistory: [`Prep |${preset}⟩`],
      lastMeasurement: null,
      validationError: null,
    });
  },

  prepareFromAngles: (thetaDeg, phiDeg, globalPhaseDeg = get().globalPhaseDeg) => {
    if (
      !Number.isFinite(thetaDeg) ||
      !Number.isFinite(phiDeg) ||
      !Number.isFinite(globalPhaseDeg)
    ) {
      set({ validationError: 'Angles must be finite numbers.' });
      return;
    }
    const clampedTheta = Math.max(0, Math.min(180, thetaDeg));
    const wrappedPhi = ((phiDeg % 360) + 360) % 360;
    const wrappedGlobal = ((globalPhaseDeg % 360) + 360) % 360;

    const state = createQubitFromAngles(
      (clampedTheta * Math.PI) / 180,
      (wrappedPhi * Math.PI) / 180,
      (wrappedGlobal * Math.PI) / 180
    );
    set({
      preparedState: state,
      currentState: state,
      thetaDeg: clampedTheta,
      phiDeg: wrappedPhi,
      globalPhaseDeg: wrappedGlobal,
      gateHistory: [`Prep (θ=${clampedTheta.toFixed(0)}°, φ=${wrappedPhi.toFixed(0)}°)`],
      lastMeasurement: null,
      validationError: null,
    });
  },

  prepareCustomAmplitudes: (alpha, beta) => {
    try {
      const state = normalizeQubitState(alpha, beta);
      const bloch = stateToBlochVector(state);
      set({
        preparedState: state,
        currentState: state,
        thetaDeg: Number(((bloch.thetaRad * 180) / Math.PI).toFixed(1)),
        phiDeg: Number(((bloch.phiRad * 180) / Math.PI).toFixed(1)),
        gateHistory: ['Prep custom (normalized)'],
        lastMeasurement: null,
        validationError: null,
      });
    } catch (err) {
      set({
        validationError:
          err instanceof Error ? err.message : 'Invalid complex amplitudes.',
      });
    }
  },

  setRotationAngleDeg: (deg) => {
    if (!Number.isFinite(deg)) return;
    set({ rotationAngleDeg: Math.max(-360, Math.min(360, deg)) });
  },

  applyGate: (gateId, customAngleDeg) => {
    const s = get();
    const angleRad =
      ((customAngleDeg ?? s.rotationAngleDeg) * Math.PI) / 180;
    try {
      const res = applyGateToState(s.currentState, gateId, angleRad);
      const bloch = stateToBlochVector(res.state);
      const label = formatGateLabel(gateId, angleRad);
      set({
        currentState: res.state,
        thetaDeg: Number(((bloch.thetaRad * 180) / Math.PI).toFixed(1)),
        phiDeg: Number(((bloch.phiRad * 180) / Math.PI).toFixed(1)),
        lastAppliedGate: {
          gateId,
          angleRad,
          matrix: res.matrix,
          unitarityError: res.unitarityError,
        },
        gateHistory: [...s.gateHistory.slice(-11), label],
        lastMeasurement: null,
        validationError: null,
      });
    } catch (err) {
      set({
        validationError:
          err instanceof Error ? err.message : 'Gate application failed.',
      });
    }
  },

  setShotCount: (shots) => set({ shotCount: shots }),
  setCollapseOnMeasure: (collapse) => set({ collapseOnMeasure: collapse }),

  runMeasurement: () => {
    const s = get();
    const res = sampleMeasurements(s.currentState, s.shotCount, s.measurementSeed);
    const nextSeed = (s.measurementSeed + s.shotCount * 13 + 7) >>> 0;

    if (s.collapseOnMeasure && res.outcomes.length > 0) {
      const lastOutcome = res.outcomes[res.outcomes.length - 1];
      const collapsed = collapseStateToBasis(lastOutcome);
      const bloch = stateToBlochVector(collapsed);
      set({
        currentState: collapsed,
        thetaDeg: Number(((bloch.thetaRad * 180) / Math.PI).toFixed(1)),
        phiDeg: Number(((bloch.phiRad * 180) / Math.PI).toFixed(1)),
        lastMeasurement: res,
        measurementSeed: nextSeed,
        gateHistory: [...s.gateHistory.slice(-11), `M(${s.shotCount})→|${lastOutcome}⟩`],
        validationError: null,
      });
    } else {
      set({
        lastMeasurement: res,
        measurementSeed: nextSeed,
        validationError: null,
      });
    }
  },

  addCircuitStep: (step) => {
    const id = `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const fullStep = { ...step, id } as CircuitStep;
    set((s) => {
      const nextCircuit = [...s.circuit, fullStep];
      const evalRes = evaluateCircuit(s.preparedState, nextCircuit, {
        collapseOnMeasure: s.collapseOnMeasure,
        seed: s.measurementSeed,
      });
      return {
        circuit: nextCircuit,
        circuitTrace: evalRes.trace,
      };
    });
  },

  moveCircuitStep: (index, direction) => {
    set((s) => {
      const target = index + direction;
      if (target < 0 || target >= s.circuit.length) return s;
      const nextCircuit = [...s.circuit];
      const temp = nextCircuit[index];
      nextCircuit[index] = nextCircuit[target];
      nextCircuit[target] = temp;
      const evalRes = evaluateCircuit(s.preparedState, nextCircuit, {
        collapseOnMeasure: s.collapseOnMeasure,
        seed: s.measurementSeed,
      });
      return {
        circuit: nextCircuit,
        circuitTrace: evalRes.trace,
      };
    });
  },

  removeCircuitStep: (index) => {
    set((s) => {
      const nextCircuit = s.circuit.filter((_, i) => i !== index);
      const evalRes = evaluateCircuit(s.preparedState, nextCircuit, {
        collapseOnMeasure: s.collapseOnMeasure,
        seed: s.measurementSeed,
      });
      return {
        circuit: nextCircuit,
        circuitTrace: evalRes.trace,
      };
    });
  },

  clearCircuit: () => set({ circuit: [], circuitTrace: [] }),

  executeCircuit: () => {
    const s = get();
    try {
      const evalRes = evaluateCircuit(s.preparedState, s.circuit, {
        collapseOnMeasure: s.collapseOnMeasure,
        seed: s.measurementSeed,
      });
      const bloch = evalRes.finalBloch;
      set({
        currentState: evalRes.finalState,
        thetaDeg: Number(((bloch.thetaRad * 180) / Math.PI).toFixed(1)),
        phiDeg: Number(((bloch.phiRad * 180) / Math.PI).toFixed(1)),
        circuitTrace: evalRes.trace,
        measurementSeed: (s.measurementSeed + 17) >>> 0,
        gateHistory: [
          `Circuit (${s.circuit.length} ops)`,
        ],
        lastMeasurement: null,
        validationError: null,
      });
    } catch (err) {
      set({
        validationError:
          err instanceof Error ? err.message : 'Circuit execution failed.',
      });
    }
  },

  setLabMode: (labMode) => set({ labMode }),
  setTeachingOpen: (open) => set({ teachingOpen: open }),
  selectActivity: (index) =>
    set({
      activeActivityIndex: index,
      prediction: null,
      evaluated: false,
    }),
  setPrediction: (prediction) => set({ prediction }),
  evaluateActivity: () => set({ evaluated: true }),

  resetQuantumInfo: () => {
    const zero = createBasisPresetState('0');
    set((s) => ({
      preparedState: zero,
      currentState: zero,
      thetaDeg: 0,
      phiDeg: 0,
      globalPhaseDeg: 0,
      rotationAngleDeg: 90,
      lastAppliedGate: {
        gateId: 'I',
        angleRad: 0,
        matrix: initialIdentityMatrix,
        unitarityError: 0,
      },
      gateHistory: [],
      lastMeasurement: null,
      validationError: null,
      circuitTrace: evaluateCircuit(zero, s.circuit, {
        collapseOnMeasure: s.collapseOnMeasure,
        seed: s.measurementSeed,
      }).trace,
    }));
  },
}));
