import { create } from 'zustand';
import {
  applyTwoQubitGate,
  type BellStateId,
  createBasisTwoQubitState,
  createBellState,
  createPartialEntangledState,
  createProductState,
  evaluateTwoQubitCircuit,
  formatTwoQubitOpLabel,
  type JointMeasurementSamplingResult,
  normalizeTwoQubitState,
  type TwoQubitBasisId,
  type TwoQubitCircuitStep,
  type TwoQubitCircuitStepTrace,
  type TwoQubitGateOp,
  type TwoQubitState,
  sampleJointMeasurements,
} from '../simulation/calculations/quantumEntanglement';
import {
  type BasisPresetId,
  type Complex,
  createBasisPresetState,
} from '../simulation/calculations/quantumInformation';

export type TwoQubitShotOption = 1 | 10 | 100 | 1000 | 10000;

export type NewTwoQubitCircuitStep =
  | { type: 'gate'; op: TwoQubitGateOp }
  | { type: 'measure' };

export interface TwoQubitActivity {
  id: string;
  title: string;
  action: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  observe: string;
  explanation: string;
}

export const TWO_QUBIT_ACTIVITIES: readonly TwoQubitActivity[] = [
  {
    id: 'product-state',
    title: '1. Product State (|0⟩ ⊗ |0⟩)',
    action: 'Select the |00⟩ basis state in State & Bell Lab and inspect Concurrence.',
    prompt: 'What is the concurrence C and reduced purity Tr(ρ₁²) of |00⟩?',
    options: [
      'C = 0 (separable) and Tr(ρ₁²) = 1 (pure reduced state)',
      'C = 1 (maximally entangled) and Tr(ρ₁²) = 0.5',
      'C = 0.5 and Tr(ρ₁²) = 0.75',
    ],
    correctIndex: 0,
    observe: 'C = 0.000, S(ρ₁) = 0.000 bits, and both ρ₁, ρ₂ have purity 1.000.',
    explanation:
      '|00⟩ = |0⟩⊗|0⟩ factors cleanly into independent single-qubit states, so αδ − βγ = 1·0 − 0·0 = 0 and neither qubit is entangled.',
  },
  {
    id: 'create-bell',
    title: '2. Create a Bell State (H₁ + CNOT₁₂)',
    action: 'From |00⟩, apply H on Qubit 1, then apply CNOT (q1→q2) (or run the default circuit).',
    prompt: 'What state and concurrence result from H₁ followed by CNOT₁₂ on |00⟩?',
    options: [
      '|+0⟩ with C = 0',
      '|Φ⁺⟩ = (|00⟩ + |11⟩)/√2 with C = 1',
      '|Ψ⁺⟩ = (|01⟩ + |10⟩)/√2 with C = 0.5',
    ],
    correctIndex: 1,
    observe: 'State becomes (|00⟩ + |11⟩)/√2, C = 1.000, and S(ρ₁) = 1.000 bit.',
    explanation:
      'H₁ puts Qubit 1 in (|0⟩+|1⟩)/√2, giving (|00⟩+|10⟩)/√2. CNOT₁₂ flips Qubit 2 when Qubit 1 is |1⟩, producing (|00⟩+|11⟩)/√2.',
  },
  {
    id: 'bell-measurement',
    title: '3. Bell-State Joint Measurement',
    action: 'Prepare |Φ⁺⟩, switch to Measurement & Correlations, and run 100 or 1,000 shots.',
    prompt: 'Which computational-basis outcomes can occur when measuring |Φ⁺⟩?',
    options: [
      'All four outcomes (00, 01, 10, 11) at 25% each',
      'Only 00 and 11, each with theoretical probability 50%',
      'Only 01 and 10, each with theoretical probability 50%',
    ],
    correctIndex: 1,
    observe: 'Counts appear exclusively in 00 and 11 (~50% each); 01 and 10 stay at 0.',
    explanation:
      'Because β = γ = 0 in |Φ⁺⟩, P(01) = P(10) = 0. Note that single-basis correlation alone does not prove Bell nonlocality.',
  },
  {
    id: 'reduced-states',
    title: '4. Mixed Reduced States of a Pure Global State',
    action: 'Inspect ρ₁ and ρ₂ in the Mathematical Inspector while |Φ⁺⟩ is active.',
    prompt: 'Why are ρ₁ = ρ₂ = I/2 maximally mixed even though |Φ⁺⟩ is globally pure?',
    options: [
      'Because tracing out the partner qubit discards quantum phase/correlation information',
      'Because |Φ⁺⟩ is a classical 50/50 coin-flip mixture',
      'Because the normalization of |Φ⁺⟩ is 0.5 instead of 1',
    ],
    correctIndex: 0,
    observe: 'Global |ψ|² = 1 (pure), while ρ₁ = ρ₂ = I/2, purity = 0.500, and reduced Bloch vectors sit at (0,0,0).',
    explanation:
      'Entanglement stores information in joint correlations rather than individual subsystems. Tracing out Qubit 2 leaves Qubit 1 in I/2.',
  },
  {
    id: 'reverse-control',
    title: '5. Reverse the CNOT Control',
    action: 'Compare CNOT (q1→q2) vs CNOT (q2→q1) acting on |+0⟩ = (|00⟩ + |10⟩)/√2.',
    prompt: 'What does CNOT (q2→q1) do to |+0⟩ compared to CNOT (q1→q2)?',
    options: [
      'Both produce |Φ⁺⟩',
      'CNOT (q1→q2) produces |Φ⁺⟩, whereas CNOT (q2→q1) leaves |+0⟩ unchanged',
      'CNOT (q2→q1) produces |Ψ⁻⟩',
    ],
    correctIndex: 1,
    observe: 'With q2 = |0⟩, CNOT (q2→q1) never triggers, so |+0⟩ stays separable (C = 0).',
    explanation:
      'In CNOT (q2→q1), Qubit 2 is the control. Since Qubit 2 is |0⟩ in both |00⟩ and |10⟩, the target Qubit 1 is not flipped.',
  },
  {
    id: 'controlled-z',
    title: '6. Controlled-Z Relative Phase & Entanglement',
    action: 'Prepare |++⟩ (product state with H₁ and H₂ on |00⟩), then apply CZ.',
    prompt: 'Does CZ change computational-basis probabilities or create entanglement on |++⟩?',
    options: [
      'Probabilities stay 25% each, but relative phase flips on |11⟩ and C rises to 1',
      'Probabilities change to 50% |00⟩ and 50% |11⟩',
      'CZ has no effect on |++⟩ because it only adds a global phase',
    ],
    correctIndex: 0,
    observe: 'P(00)=P(01)=P(10)=P(11)=25%, yet αδ − βγ = 1/4 − (−1/4)? Wait: (-1/4 - 1/4) = -1/2, so C = 1!',
    explanation:
      'CZ leaves probabilities unchanged (|±1|² = 1) but flips the sign of |11⟩, breaking separability (αδ − βγ ≠ 0) and maximally entangling |++⟩.',
  },
  {
    id: 'partial-entanglement',
    title: '7. Partial Entanglement Family |ψ(θ)⟩',
    action: 'Use the θ slider for |ψ(θ)⟩ = cos(θ)|00⟩ + sin(θ)|11⟩ from 0° to 45° to 90°.',
    prompt: 'At which angle θ is C = |sin(2θ)| maximized?',
    options: [
      'θ = 0° and θ = 90°',
      'θ = 45° (where C = 1 and S = 1 bit)',
      'θ = 30° (where C = 1)',
    ],
    correctIndex: 1,
    observe: 'C = 0 at 0° and 90°, C ≈ 0.50 at 15°, and C = 1.000 at 45° (|Φ⁺⟩).',
    explanation:
      'For cos(θ)|00⟩ + sin(θ)|11⟩, C = 2|cos(θ)sin(θ)| = |sin(2θ)|, peaking at θ = 45° where |α| = |δ| = 1/√2.',
  },
  {
    id: 'correlations',
    title: '8. Bell-State Pauli Correlations (XX, YY, ZZ)',
    action: 'Compare ⟨XX⟩, ⟨YY⟩, and ⟨ZZ⟩ across |Φ⁺⟩, |Φ⁻⟩, |Ψ⁺⟩, and |Ψ⁻⟩.',
    prompt: 'Which Bell state is the unique eigenstate with ⟨XX⟩ = ⟨YY⟩ = ⟨ZZ⟩ = −1?',
    options: [
      '|Φ⁺⟩',
      '|Ψ⁺⟩',
      '|Ψ⁻⟩ (the singlet state)',
    ],
    correctIndex: 2,
    observe: '|Φ⁺⟩ has (+1, −1, +1), |Φ⁻⟩ has (−1, +1, +1), |Ψ⁺⟩ has (+1, +1, −1), and |Ψ⁻⟩ has (−1, −1, −1).',
    explanation:
      'Each Bell state is uniquely identified by its (±1, ±1, ±1) eigenvalues under (XX, YY, ZZ). Demonstrating Bell nonlocality requires multi-setting CHSH tests.',
  },
];

interface QuantumEntanglementStoreState {
  preparedState: TwoQubitState;
  currentState: TwoQubitState;
  partialThetaDeg: number;
  cpAngleDeg: number;
  rotationAngleDeg: number;
  lastOpLabel: string;
  lastUnitarityError: number;
  opHistory: string[];
  validationError: string | null;

  circuit: TwoQubitCircuitStep[];
  circuitTrace: TwoQubitCircuitStepTrace[];

  shotCount: TwoQubitShotOption;
  collapseOnMeasure: boolean;
  measurementSeed: number;
  lastMeasurement: JointMeasurementSamplingResult | null;

  teachingOpen: boolean;
  activeActivityIndex: number;
  prediction: string | null;
  evaluated: boolean;

  prepareBasis: (basis: TwoQubitBasisId) => void;
  prepareProductPresets: (q1: BasisPresetId, q2: BasisPresetId) => void;
  prepareBellPreset: (bell: BellStateId) => void;
  setPartialThetaDeg: (deg: number) => void;
  prepareCustomAmplitudes: (
    alpha: Complex,
    beta: Complex,
    gamma: Complex,
    delta: Complex,
  ) => void;

  setCpAngleDeg: (deg: number) => void;
  setRotationAngleDeg: (deg: number) => void;
  applyOp: (op: TwoQubitGateOp) => void;
  preparePhiPlusViaCircuit: () => void;

  setShotCount: (shots: TwoQubitShotOption) => void;
  setCollapseOnMeasure: (collapse: boolean) => void;
  runJointMeasurement: () => void;

  addCircuitStep: (step: NewTwoQubitCircuitStep) => void;
  moveCircuitStep: (index: number, direction: -1 | 1) => void;
  removeCircuitStep: (index: number) => void;
  clearCircuit: () => void;
  executeCircuit: () => void;

  setTeachingOpen: (open: boolean) => void;
  selectActivity: (index: number) => void;
  setPrediction: (prediction: string | null) => void;
  evaluateActivity: () => void;
  resetEntanglementLab: () => void;
}

const initialState00 = createBasisTwoQubitState('00');
const defaultBellCircuit: TwoQubitCircuitStep[] = [
  { id: 'bell-h1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
  { id: 'bell-cnot', type: 'gate', op: { kind: 'cnot12' } },
];

export const useQuantumEntanglementStore = create<QuantumEntanglementStoreState>(
  (set, get) => ({
    preparedState: initialState00,
    currentState: initialState00,
    partialThetaDeg: 45,
    cpAngleDeg: 90,
    rotationAngleDeg: 90,
    lastOpLabel: 'Init |00⟩',
    lastUnitarityError: 0,
    opHistory: [],
    validationError: null,

    circuit: defaultBellCircuit,
    circuitTrace: evaluateTwoQubitCircuit(initialState00, defaultBellCircuit).trace,

    shotCount: 100,
    collapseOnMeasure: true,
    measurementSeed: 2026,
    lastMeasurement: null,

    teachingOpen: false,
    activeActivityIndex: 0,
    prediction: null,
    evaluated: false,

    prepareBasis: (basis) => {
      const state = createBasisTwoQubitState(basis);
      set({
        preparedState: state,
        currentState: state,
        lastOpLabel: `Prep |${basis}⟩`,
        lastUnitarityError: 0,
        opHistory: [`Prep |${basis}⟩`],
        lastMeasurement: null,
        validationError: null,
      });
    },

    prepareProductPresets: (q1, q2) => {
      const state = createProductState(
        createBasisPresetState(q1),
        createBasisPresetState(q2),
      );
      const label = `Prep |${q1}⟩⊗|${q2}⟩`;
      set({
        preparedState: state,
        currentState: state,
        lastOpLabel: label,
        lastUnitarityError: 0,
        opHistory: [label],
        lastMeasurement: null,
        validationError: null,
      });
    },

    prepareBellPreset: (bell) => {
      const state = createBellState(bell);
      const label = `Preset |${bell}⟩`;
      set({
        preparedState: state,
        currentState: state,
        lastOpLabel: label,
        lastUnitarityError: 0,
        opHistory: [label],
        lastMeasurement: null,
        validationError: null,
      });
    },

    setPartialThetaDeg: (deg) => {
      if (!Number.isFinite(deg)) {
        set({ validationError: 'Entanglement angle θ must be finite.' });
        return;
      }
      const clamped = Math.max(0, Math.min(90, deg));
      const state = createPartialEntangledState((clamped * Math.PI) / 180);
      set({
        partialThetaDeg: clamped,
        preparedState: state,
        currentState: state,
        lastOpLabel: `|ψ(${clamped.toFixed(0)}°)⟩`,
        lastUnitarityError: 0,
        opHistory: [`|ψ(${clamped.toFixed(0)}°)⟩`],
        lastMeasurement: null,
        validationError: null,
      });
    },

    prepareCustomAmplitudes: (alpha, beta, gamma, delta) => {
      try {
        const state = normalizeTwoQubitState(alpha, beta, gamma, delta);
        set({
          preparedState: state,
          currentState: state,
          lastOpLabel: 'Custom |ψ⟩',
          lastUnitarityError: 0,
          opHistory: ['Custom |ψ⟩'],
          lastMeasurement: null,
          validationError: null,
        });
      } catch (err) {
        set({
          validationError:
            err instanceof Error ? err.message : 'Invalid two-qubit amplitudes.',
        });
      }
    },

    setCpAngleDeg: (deg) => set({ cpAngleDeg: deg }),
    setRotationAngleDeg: (deg) => set({ rotationAngleDeg: deg }),

    applyOp: (op) => {
      try {
        const { currentState, opHistory } = get();
        const res = applyTwoQubitGate(currentState, op);
        const label = formatTwoQubitOpLabel(op);
        set({
          currentState: res.state,
          lastOpLabel: label,
          lastUnitarityError: res.unitarityError,
          opHistory: [...opHistory.slice(-11), label],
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

    preparePhiPlusViaCircuit: () => {
      const zero = createBasisTwoQubitState('00');
      const steps: TwoQubitCircuitStep[] = [
        { id: 'prep-h1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
        { id: 'prep-cnot', type: 'gate', op: { kind: 'cnot12' } },
      ];
      const res = evaluateTwoQubitCircuit(zero, steps);
      set({
        preparedState: zero,
        currentState: res.finalState,
        lastOpLabel: 'H(q1) → CNOT(q1→q2)',
        lastUnitarityError: 0,
        opHistory: ['Prep |00⟩', 'H (q1)', 'CNOT (q1→q2)'],
        lastMeasurement: null,
        validationError: null,
      });
    },

    setShotCount: (shotCount) => set({ shotCount }),
    setCollapseOnMeasure: (collapseOnMeasure) => set({ collapseOnMeasure }),

    runJointMeasurement: () => {
      const { currentState, shotCount, collapseOnMeasure, measurementSeed, opHistory } =
        get();
      const result = sampleJointMeasurements(
        currentState,
        shotCount,
        measurementSeed,
      );
      const lastOutcome = result.outcomes[result.outcomes.length - 1];
      let nextState = currentState;
      let label = `M(${shotCount})`;
      if (collapseOnMeasure && lastOutcome) {
        nextState = createBasisTwoQubitState(lastOutcome);
        label = `M(${shotCount})→|${lastOutcome}⟩`;
      }
      set({
        currentState: nextState,
        lastMeasurement: result,
        measurementSeed: measurementSeed + 17,
        opHistory: [...opHistory.slice(-11), label],
      });
    },

    addCircuitStep: (step) => {
      const id = `tq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const fullStep: TwoQubitCircuitStep =
        step.type === 'measure'
          ? { id, type: 'measure' }
          : { id, type: 'gate', op: step.op };
      const nextCircuit = [...get().circuit, fullStep];
      const { preparedState, collapseOnMeasure, measurementSeed } = get();
      const evalRes = evaluateTwoQubitCircuit(preparedState, nextCircuit, {
        collapseOnMeasure,
        seed: measurementSeed,
      });
      set({
        circuit: nextCircuit,
        circuitTrace: evalRes.trace,
        validationError: null,
      });
    },

    moveCircuitStep: (index, direction) => {
      const next = [...get().circuit];
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= next.length) return;
      [next[index], next[targetIdx]] = [next[targetIdx], next[index]];
      const { preparedState, collapseOnMeasure, measurementSeed } = get();
      const evalRes = evaluateTwoQubitCircuit(preparedState, next, {
        collapseOnMeasure,
        seed: measurementSeed,
      });
      set({ circuit: next, circuitTrace: evalRes.trace });
    },

    removeCircuitStep: (index) => {
      const next = get().circuit.filter((_, idx) => idx !== index);
      const { preparedState, collapseOnMeasure, measurementSeed } = get();
      const evalRes = evaluateTwoQubitCircuit(preparedState, next, {
        collapseOnMeasure,
        seed: measurementSeed,
      });
      set({ circuit: next, circuitTrace: evalRes.trace });
    },

    clearCircuit: () => {
      set({ circuit: [], circuitTrace: [] });
    },

    executeCircuit: () => {
      const { preparedState, circuit, collapseOnMeasure, measurementSeed } = get();
      const evalRes = evaluateTwoQubitCircuit(preparedState, circuit, {
        collapseOnMeasure,
        seed: measurementSeed,
      });
      const history = circuit.map((step) =>
        step.type === 'measure' ? 'Measure' : formatTwoQubitOpLabel(step.op),
      );
      set({
        currentState: evalRes.finalState,
        circuitTrace: evalRes.trace,
        opHistory: history.slice(-12),
        lastMeasurement: null,
        measurementSeed: measurementSeed + 13,
        validationError: null,
      });
    },

    setTeachingOpen: (open) => set({ teachingOpen: open }),
    selectActivity: (index) =>
      set({
        activeActivityIndex: index,
        prediction: null,
        evaluated: false,
      }),
    setPrediction: (prediction) => set({ prediction }),
    evaluateActivity: () => set({ evaluated: true }),

    resetEntanglementLab: () => {
      const zero = createBasisTwoQubitState('00');
      set((s) => ({
        preparedState: zero,
        currentState: zero,
        partialThetaDeg: 45,
        cpAngleDeg: 90,
        rotationAngleDeg: 90,
        lastOpLabel: 'Init |00⟩',
        lastUnitarityError: 0,
        opHistory: [],
        lastMeasurement: null,
        validationError: null,
        circuitTrace: evaluateTwoQubitCircuit(zero, s.circuit, {
          collapseOnMeasure: s.collapseOnMeasure,
          seed: s.measurementSeed,
        }).trace,
      }));
    },
  }),
);
