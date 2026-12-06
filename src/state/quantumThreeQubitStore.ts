import { create } from 'zustand';
import {
  type QecErrorType,
  type QecProtocolResult,
  runRepetitionQecProtocol,
} from '../simulation/calculations/quantumErrorCorrection';
import {
  type BasisPresetId,
  createBasisPresetState,
  createQubitFromAngles,
  type QubitState,
} from '../simulation/calculations/quantumInformation';
import {
  runTeleportationProtocol,
  type TeleportationOutcomeBits,
  type TeleportationResult,
} from '../simulation/calculations/quantumTeleportation';
import {
  applyThreeQubitGate,
  createBasisThreeQubitState,
  createBellPairPlusZero,
  createGhzState,
  createPlusThreeQubitState,
  createWState,
  evaluateThreeQubitCircuit,
  formatThreeQubitGateLabel,
  measureThreeQubitSubsystem,
  type QubitIndex3,
  type ThreeQubitAmplitudes,
  type ThreeQubitBasisId,
  type ThreeQubitCircuitStep,
  type ThreeQubitCircuitTrace,
  type ThreeQubitGateOp,
} from '../simulation/calculations/quantumThreeQubit';

export type ThreeQubitSubTab = 'three-qubit' | 'qec' | 'teleportation';

export interface ThreeQubitActivity {
  id: string;
  section: 'Three-Qubit Lab' | 'Quantum Error Correction' | 'Quantum Teleportation';
  title: string;
  objective: string;
  initial: string;
  action: string;
  observed: string;
  explanation: string;
}

export const THREE_QUBIT_ACTIVITIES: readonly ThreeQubitActivity[] = [
  // 1-6: Three-Qubit Laboratory
  {
    id: 'tq-ghz',
    section: 'Three-Qubit Lab',
    title: '1. Build a GHZ State',
    objective: 'Construct |GHZ⟩ = (|000⟩+|111⟩)/√2 from |000⟩.',
    initial: 'Start at |000⟩.',
    action: 'Apply H(q₁), then CNOT(q₁→q₂), then CNOT(q₁→q₃) (or select GHZ preset).',
    observed: 'Only |000⟩ and |111⟩ have 50% probability each; all three reduced Bloch vectors sit at (0,0,0).',
    explanation: 'GHZ exhibits maximal genuine 3-qubit entanglement while each individual qubit appears maximally mixed.',
  },
  {
    id: 'tq-w',
    section: 'Three-Qubit Lab',
    title: '2. Build a W State',
    objective: 'Explore |W⟩ = (|001⟩+|010⟩+|100⟩)/√3.',
    initial: 'Select the |W⟩ preset.',
    action: 'Inspect the 8 probability bars and single-qubit reduced purities.',
    observed: 'Exactly 3 basis states (|001⟩, |010⟩, |100⟩) each have probability 1/3 ≈ 33.3%.',
    explanation: 'GHZ and W belong to distinct SLOCC entanglement classes; one cannot be converted to the other by local unitaries.',
  },
  {
    id: 'tq-prod-vs-ent',
    section: 'Three-Qubit Lab',
    title: '3. Compare Product vs. Entangled',
    objective: 'Contrast |+⟩⊗³ with |GHZ⟩.',
    initial: 'Select |+⟩⊗³ then |GHZ⟩.',
    action: 'Compare the 8 basis probabilities and reduced Bloch vector lengths |rᵢ|.',
    observed: '|+⟩⊗³ has uniform 12.5% probabilities AND |r₁|=|r₂|=|r₃|=1.000; |GHZ⟩ has |rᵢ|=0.',
    explanation: 'Multiple nonzero basis amplitudes do not imply entanglement; reduced purity = 1 proves |+⟩⊗³ is a product state.',
  },
  {
    id: 'tq-measure-ghz',
    section: 'Three-Qubit Lab',
    title: '4. Measure One Qubit of GHZ',
    objective: 'Observe how measuring q₁ collapses the entire GHZ state.',
    initial: 'Select |GHZ⟩.',
    action: 'Measure Qubit 1 in the computational basis.',
    observed: 'Outcome 0 collapses the state to |000⟩; outcome 1 collapses it to |111⟩.',
    explanation: 'Because |000⟩ and |111⟩ are perfectly correlated, measuring one qubit determines the other two in the Z basis.',
  },
  {
    id: 'tq-gate-order',
    section: 'Three-Qubit Lab',
    title: '5. Gate Order Sensitivity',
    objective: 'Verify non-commutativity of CNOT and H in 3-qubit circuits.',
    initial: 'Open Three-Qubit Circuit with |000⟩.',
    action: 'Compare H(q₁) → CNOT(q₁→q₂) against CNOT(q₁→q₂) → H(q₁).',
    observed: 'H₁ then CNOT₁₂ creates entanglement; CNOT₁₂ then H₁ leaves a product state |+00⟩.',
    explanation: 'Quantum gates do not commute in general; circuit order determines entanglement.',
  },
  {
    id: 'tq-reduced-vs-corr',
    section: 'Three-Qubit Lab',
    title: '6. Local Reduced States vs. Global Correlations',
    objective: 'Compare ⟨Z₁⟩ = 0 with ⟨Z₁Z₂Z₃⟩ or ⟨X₁X₂X₃⟩ on GHZ.',
    initial: 'Select |GHZ⟩.',
    action: 'Inspect reduced Bloch vectors and 3-qubit Pauli correlations.',
    observed: 'Every single-qubit expectation ⟨Xᵢ⟩ = ⟨Zᵢ⟩ = 0, yet ⟨X₁X₂X₃⟩ = +1.000.',
    explanation: 'A single reduced Bloch vector cannot capture global multi-qubit correlations.',
  },
  // 7-12: Quantum Error Correction
  {
    id: 'qec-encode',
    section: 'Quantum Error Correction',
    title: '7. Encode a Logical Qubit',
    objective: 'Encode |+_L⟩ = (|000⟩+|111⟩)/√2 using CNOT(1→2) and CNOT(1→3).',
    initial: 'Open Quantum Error Correction and select Logical |+_L⟩ with No Error.',
    action: 'Inspect the initial product state vs. encoded state.',
    observed: '(|0⟩+|1⟩)|00⟩/√2 becomes (|000⟩+|111⟩)/√2 with syndrome (+1, +1) and fidelity 1.000.',
    explanation: 'Logical amplitudes α, β are preserved across the 3-qubit code subspace.',
  },
  {
    id: 'qec-x1',
    section: 'Quantum Error Correction',
    title: '8. Correct X Error on Qubit 1',
    objective: 'Detect and recover from a bit-flip on physical Qubit 1.',
    initial: 'Select |+_L⟩ and inject Error X₁.',
    action: 'Observe stabilizers (S₁, S₂) and recovery gate.',
    observed: 'S₁ = Z₁Z₂ = −1, S₂ = Z₂Z₃ = +1, triggering recovery X₁ and restoring F = 1.000000.',
    explanation: 'Qubit 1 disagrees with Qubit 2 (S₁ = −1) while Qubits 2 & 3 agree (S₂ = +1).',
  },
  {
    id: 'qec-x2',
    section: 'Quantum Error Correction',
    title: '9. Correct X Error on Qubit 2',
    objective: 'Detect and recover from a bit-flip on physical Qubit 2.',
    initial: 'Select |+_L⟩ and inject Error X₂.',
    action: 'Inspect stabilizers (S₁, S₂).',
    observed: 'Both S₁ = −1 and S₂ = −1, identifying Qubit 2 and restoring F = 1.000000.',
    explanation: 'Qubit 2 sits in both stabilizers, so flipping it flips both parity checks.',
  },
  {
    id: 'qec-x3',
    section: 'Quantum Error Correction',
    title: '10. Correct X Error on Qubit 3',
    objective: 'Detect and recover from a bit-flip on physical Qubit 3.',
    initial: 'Select |+_L⟩ and inject Error X₃.',
    action: 'Inspect stabilizers (S₁, S₂).',
    observed: 'S₁ = +1, S₂ = −1, triggering X₃ recovery and restoring F = 1.000000.',
    explanation: 'Only Qubit 3 is exclusively checked by S₂ = Z₂Z₃.',
  },
  {
    id: 'qec-syndrome-coherence',
    section: 'Quantum Error Correction',
    title: '11. Compare No-Error vs. Error Syndromes',
    objective: 'Verify that syndrome measurement preserves logical superposition coherence.',
    initial: 'Toggle between No Error and X₁ on |+_L⟩.',
    action: 'Confirm the recovered state retains (|000⟩+|111⟩)/√2 coherence.',
    observed: 'Syndrome (+1,+1) vs (−1,+1) identifies the error without measuring α or β.',
    explanation: 'Stabilizers measure parity differences between qubits, not individual qubit values.',
  },
  {
    id: 'qec-z-limit',
    section: 'Quantum Error Correction',
    title: '12. Phase-Flip Limitation (Z₁ Error)',
    objective: 'Demonstrate why the bit-flip repetition code fails on a Z phase flip.',
    initial: 'Select |+_L⟩ and inject Error Z₁.',
    action: 'Inspect the syndrome (S₁, S₂) and fidelity with |+_L⟩.',
    observed: 'Syndrome remains (+1, +1) (undetected!), and fidelity drops to 0.000 (orthogonal |−_L⟩)!',
    explanation: 'Z₁ commutes with Z₁Z₂ and Z₂Z₃. Correcting phase flips requires Hadamard-basis encoding (|±⟩⊗³) or Shor’s 9-qubit code.',
  },
  // 13-18: Quantum Teleportation
  {
    id: 'tp-zero',
    section: 'Quantum Teleportation',
    title: '13. Teleport |0⟩',
    objective: 'Run the 6-stage teleportation protocol on |0⟩.',
    initial: 'Open Quantum Teleportation and select input |0⟩.',
    action: 'Click Run Complete Protocol (or step Stage 1 → 6).',
    observed: 'Receiver ρ₃ matches |0⟩⟨0| with fidelity F = 1.000000.',
    explanation: 'Even for a basis state, Bell measurement produces random classical bits while corrections restore |0⟩ on Qubit 3.',
  },
  {
    id: 'tp-plus',
    section: 'Quantum Teleportation',
    title: '14. Teleport |+⟩',
    objective: 'Teleport an equal superposition |+⟩ = (|0⟩+|1⟩)/√2.',
    initial: 'Select input |+⟩.',
    action: 'Run complete protocol and inspect receiver ρ₃.',
    observed: 'Receiver Bloch vector equals (+1.00, 0.00, 0.00) with fidelity F = 1.000000.',
    explanation: 'Both amplitude and relative phase are transferred to Qubit 3.',
  },
  {
    id: 'tp-complex',
    section: 'Quantum Teleportation',
    title: '15. Teleport Complex Superposition |+i⟩',
    objective: 'Verify complex phase preservation in teleportation.',
    initial: 'Select input |+i⟩ (or custom θ, φ).',
    action: 'Run protocol and verify receiver ρ₃ and fidelity.',
    observed: 'Receiver Bloch vector equals (0.00, +1.00, 0.00) and F = 1.000000.',
    explanation: 'Complex relative phase e^{iφ} is reconstructed accurately after conditional X and Z corrections.',
  },
  {
    id: 'tp-branches',
    section: 'Quantum Teleportation',
    title: '16. Inspect All 4 Measurement Branches',
    objective: 'Test branches 00, 01, 10, and 11 deterministically.',
    initial: 'Select |+i⟩ and switch Forced Branch through 00, 01, 10, 11.',
    action: 'Compare Stage 4 collapsed state and Stage 5 correction for each branch.',
    observed: '00→I, 01→X, 10→Z, 11→X then Z; every branch yields F = 1.000000!',
    explanation: 'Each 25%-probable Bell outcome leaves Qubit 3 rotated by a known Pauli operator.',
  },
  {
    id: 'tp-corrections',
    section: 'Quantum Teleportation',
    title: '17. Conditional Correction Gates',
    objective: 'Verify bit ordering (m₁ triggers Z, m₂ triggers X).',
    initial: 'Force branch 10 (m₁=1, m₂=0) vs 01 (m₁=0, m₂=1) on |+⟩ or |0⟩.',
    action: 'Observe the applied correction in Stage 5.',
    observed: 'Branch 10 applies Z(q₃); branch 01 applies X(q₃).',
    explanation: 'Consistent bit ordering ensures the receiver undoes the exact Pauli frame shift.',
  },
  {
    id: 'tp-no-ftl',
    section: 'Quantum Teleportation',
    title: '18. Why Classical Communication Is Essential',
    objective: 'Understand why teleportation cannot transmit faster than light.',
    initial: 'Inspect Stage 4 (before classical bits arrive) vs Stage 6.',
    action: 'Note that without (m₁, m₂), Qubit 3 is an equal mixture of 4 Pauli-rotated states = I/2.',
    observed: 'Before classical communication, Qubit 3 carries zero usable information about |ψ⟩.',
    explanation: 'Entanglement alone is insufficient; classical bits (m₁, m₂) must travel sub-luminally for the receiver to apply the right correction.',
  },
];

export type NewThreeQubitCircuitStep =
  | { type: 'gate'; op: ThreeQubitGateOp }
  | { type: 'measure'; targets: ReadonlyArray<QubitIndex3> };

interface QuantumThreeQubitStoreState {
  subTab: ThreeQubitSubTab;
  setSubTab: (tab: ThreeQubitSubTab) => void;

  // Feature A: Three-Qubit Lab
  amps: ThreeQubitAmplitudes;
  initialAmps: ThreeQubitAmplitudes;
  stateLabel: string;
  opHistory: string[];
  circuit: ThreeQubitCircuitStep[];
  circuitTrace: ThreeQubitCircuitTrace[];
  lastMeasureText: string | null;
  measureSeed: number;
  validationError: string | null;

  loadBasis3: (basis: ThreeQubitBasisId) => void;
  loadPreset3: (
    preset: 'plus3' | 'ghz' | 'w' | 'bell12' | 'bell13' | 'bell23',
  ) => void;
  applyGate3: (op: ThreeQubitGateOp) => void;
  measureSubsystem3: (targets: ReadonlyArray<QubitIndex3>) => void;
  addCircuitStep3: (step: NewThreeQubitCircuitStep) => void;
  moveCircuitStep3: (idx: number, dir: -1 | 1) => void;
  removeCircuitStep3: (idx: number) => void;
  clearCircuit3: () => void;
  executeCircuit3: () => void;

  // Feature B: Quantum Error Correction
  qecInputPreset: BasisPresetId | 'custom';
  qecThetaDeg: number;
  qecPhiDeg: number;
  qecError: QecErrorType;
  qecResult: QecProtocolResult;

  setQecPreset: (preset: BasisPresetId) => void;
  setQecAngles: (thetaDeg: number, phiDeg: number) => void;
  setQecError: (err: QecErrorType) => void;

  // Feature C: Quantum Teleportation
  tpInputPreset: BasisPresetId | 'custom';
  tpThetaDeg: number;
  tpPhiDeg: number;
  tpForcedBranch: 'auto' | TeleportationOutcomeBits;
  tpSeed: number;
  tpStageIndex: number;
  tpResult: TeleportationResult;

  setTpPreset: (preset: BasisPresetId) => void;
  setTpAngles: (thetaDeg: number, phiDeg: number) => void;
  setTpForcedBranch: (branch: 'auto' | TeleportationOutcomeBits) => void;
  setTpStageIndex: (idx: number) => void;
  runTeleportation: () => void;
  resetTeleportation: () => void;

  // Guided Activities
  activeActivityIndex: number;
  selectActivity: (idx: number) => void;
  runActivitySetup: (idx: number) => void;
  resetThreeQubitLab: () => void;
}

const init000 = createBasisThreeQubitState('000');
const defaultGhzCircuit: ThreeQubitCircuitStep[] = [
  { id: 'ghz-h1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
  { id: 'ghz-c12', type: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
  { id: 'ghz-c13', type: 'gate', op: { kind: 'cnot', control: 1, target: 3 } },
];

function computeQec(
  preset: BasisPresetId | 'custom',
  thetaDeg: number,
  phiDeg: number,
  err: QecErrorType,
): QecProtocolResult {
  const input: QubitState =
    preset === 'custom'
      ? createQubitFromAngles((thetaDeg * Math.PI) / 180, (phiDeg * Math.PI) / 180)
      : createBasisPresetState(preset);
  return runRepetitionQecProtocol(input, err);
}

function computeTp(
  preset: BasisPresetId | 'custom',
  thetaDeg: number,
  phiDeg: number,
  forcedBranch: 'auto' | TeleportationOutcomeBits,
  seed: number,
): TeleportationResult {
  const input: QubitState =
    preset === 'custom'
      ? createQubitFromAngles((thetaDeg * Math.PI) / 180, (phiDeg * Math.PI) / 180)
      : createBasisPresetState(preset);
  return runTeleportationProtocol(input, {
    seed,
    forcedBranch: forcedBranch === 'auto' ? undefined : forcedBranch,
  });
}

export const useQuantumThreeQubitStore = create<QuantumThreeQubitStoreState>(
  (set, get) => ({
    subTab: 'three-qubit',
    setSubTab: (subTab) => set({ subTab }),

    amps: init000,
    initialAmps: init000,
    stateLabel: '|000⟩',
    opHistory: [],
    circuit: defaultGhzCircuit,
    circuitTrace: evaluateThreeQubitCircuit(init000, defaultGhzCircuit).trace,
    lastMeasureText: null,
    measureSeed: 777,
    validationError: null,

    loadBasis3: (basis) => {
      const s = createBasisThreeQubitState(basis);
      set({
        amps: s,
        initialAmps: s,
        stateLabel: `|${basis}⟩`,
        opHistory: [`Prep |${basis}⟩`],
        lastMeasureText: null,
        validationError: null,
        circuitTrace: evaluateThreeQubitCircuit(s, get().circuit, {
          seed: get().measureSeed,
        }).trace,
      });
    },

    loadPreset3: (preset) => {
      let s: ThreeQubitAmplitudes;
      let label: string;
      if (preset === 'plus3') {
        s = createPlusThreeQubitState();
        label = '|+⟩⊗³';
      } else if (preset === 'ghz') {
        s = createGhzState();
        label = '|GHZ⟩';
      } else if (preset === 'w') {
        s = createWState();
        label = '|W⟩';
      } else if (preset === 'bell12') {
        s = createBellPairPlusZero('12');
        label = '|Φ⁺⟩₁₂⊗|0⟩₃';
      } else if (preset === 'bell13') {
        s = createBellPairPlusZero('13');
        label = '|Φ⁺⟩₁₃⊗|0⟩₂';
      } else {
        s = createBellPairPlusZero('23');
        label = '|0⟩₁⊗|Φ⁺⟩₂₃';
      }
      set({
        amps: s,
        initialAmps: s,
        stateLabel: label,
        opHistory: [`Prep ${label}`],
        lastMeasureText: null,
        validationError: null,
        circuitTrace: evaluateThreeQubitCircuit(s, get().circuit, {
          seed: get().measureSeed,
        }).trace,
      });
    },

    applyGate3: (op) => {
      try {
        const next = applyThreeQubitGate(get().amps, op);
        const label = formatThreeQubitGateLabel(op);
        set((st) => ({
          amps: next,
          opHistory: [...st.opHistory.slice(-11), label],
          lastMeasureText: null,
          validationError: null,
        }));
      } catch (err) {
        set({
          validationError:
            err instanceof Error ? err.message : 'Three-qubit gate failed.',
        });
      }
    },

    measureSubsystem3: (targets) => {
      try {
        const { amps, measureSeed, opHistory } = get();
        const m = measureThreeQubitSubsystem(amps, targets, measureSeed);
        const desc = `M(q${targets.join(',q')})→${m.outcomeBits} (P=${(m.outcomeProbability * 100).toFixed(1)}%)`;
        set({
          amps: m.collapsedState,
          lastMeasureText: desc,
          measureSeed: measureSeed + 19,
          opHistory: [...opHistory.slice(-11), desc],
          validationError: null,
        });
      } catch (err) {
        set({
          validationError:
            err instanceof Error ? err.message : 'Measurement failed.',
        });
      }
    },

    addCircuitStep3: (step) => {
      const id = `tq3-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const full: ThreeQubitCircuitStep =
        step.type === 'measure'
          ? { id, type: 'measure', targets: step.targets }
          : { id, type: 'gate', op: step.op };
      const next = [...get().circuit, full];
      set({
        circuit: next,
        circuitTrace: evaluateThreeQubitCircuit(get().initialAmps, next, {
          seed: get().measureSeed,
        }).trace,
      });
    },

    moveCircuitStep3: (idx, dir) => {
      const next = [...get().circuit];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return;
      [next[idx], next[target]] = [next[target], next[idx]];
      set({
        circuit: next,
        circuitTrace: evaluateThreeQubitCircuit(get().initialAmps, next, {
          seed: get().measureSeed,
        }).trace,
      });
    },

    removeCircuitStep3: (idx) => {
      const next = get().circuit.filter((_, i) => i !== idx);
      set({
        circuit: next,
        circuitTrace: evaluateThreeQubitCircuit(get().initialAmps, next, {
          seed: get().measureSeed,
        }).trace,
      });
    },

    clearCircuit3: () => set({ circuit: [], circuitTrace: [] }),

    executeCircuit3: () => {
      const { initialAmps, circuit, measureSeed } = get();
      const res = evaluateThreeQubitCircuit(initialAmps, circuit, {
        seed: measureSeed,
      });
      set({
        amps: res.finalState,
        circuitTrace: res.trace,
        measureSeed: measureSeed + 11,
        opHistory: circuit.map((s) =>
          s.type === 'measure'
            ? `M(q${s.targets.join(',q')})`
            : formatThreeQubitGateLabel(s.op),
        ),
      });
    },

    // QEC defaults: |+_L> with X1 error
    qecInputPreset: '+',
    qecThetaDeg: 90,
    qecPhiDeg: 0,
    qecError: 'X1',
    qecResult: computeQec('+', 90, 0, 'X1'),

    setQecPreset: (preset) => {
      const { qecThetaDeg, qecPhiDeg, qecError } = get();
      set({
        qecInputPreset: preset,
        qecResult: computeQec(preset, qecThetaDeg, qecPhiDeg, qecError),
      });
    },

    setQecAngles: (thetaDeg, phiDeg) => {
      const { qecError } = get();
      set({
        qecInputPreset: 'custom',
        qecThetaDeg: thetaDeg,
        qecPhiDeg: phiDeg,
        qecResult: computeQec('custom', thetaDeg, phiDeg, qecError),
      });
    },

    setQecError: (err) => {
      const { qecInputPreset, qecThetaDeg, qecPhiDeg } = get();
      set({
        qecError: err,
        qecResult: computeQec(qecInputPreset, qecThetaDeg, qecPhiDeg, err),
      });
    },

    // Teleportation defaults: |+i>
    tpInputPreset: '+i',
    tpThetaDeg: 90,
    tpPhiDeg: 90,
    tpForcedBranch: 'auto',
    tpSeed: 2027,
    tpStageIndex: 5,
    tpResult: computeTp('+i', 90, 90, 'auto', 2027),

    setTpPreset: (preset) => {
      const { tpThetaDeg, tpPhiDeg, tpForcedBranch, tpSeed } = get();
      set({
        tpInputPreset: preset,
        tpResult: computeTp(preset, tpThetaDeg, tpPhiDeg, tpForcedBranch, tpSeed),
      });
    },

    setTpAngles: (thetaDeg, phiDeg) => {
      const { tpForcedBranch, tpSeed } = get();
      set({
        tpInputPreset: 'custom',
        tpThetaDeg: thetaDeg,
        tpPhiDeg: phiDeg,
        tpResult: computeTp('custom', thetaDeg, phiDeg, tpForcedBranch, tpSeed),
      });
    },

    setTpForcedBranch: (branch) => {
      const { tpInputPreset, tpThetaDeg, tpPhiDeg, tpSeed } = get();
      set({
        tpForcedBranch: branch,
        tpResult: computeTp(tpInputPreset, tpThetaDeg, tpPhiDeg, branch, tpSeed),
      });
    },

    setTpStageIndex: (idx) =>
      set({ tpStageIndex: Math.max(0, Math.min(5, idx)) }),

    runTeleportation: () => {
      const { tpInputPreset, tpThetaDeg, tpPhiDeg, tpForcedBranch, tpSeed } =
        get();
      const nextSeed = tpSeed + 29;
      set({
        tpSeed: nextSeed,
        tpStageIndex: 5,
        tpResult: computeTp(
          tpInputPreset,
          tpThetaDeg,
          tpPhiDeg,
          tpForcedBranch,
          nextSeed,
        ),
      });
    },

    resetTeleportation: () => {
      const { tpInputPreset, tpThetaDeg, tpPhiDeg, tpForcedBranch } = get();
      set({
        tpStageIndex: 0,
        tpSeed: 2027,
        tpResult: computeTp(
          tpInputPreset,
          tpThetaDeg,
          tpPhiDeg,
          tpForcedBranch,
          2027,
        ),
      });
    },

    activeActivityIndex: 0,
    selectActivity: (idx) => set({ activeActivityIndex: idx }),

    runActivitySetup: (idx) => {
      const act = THREE_QUBIT_ACTIVITIES[idx];
      if (!act) return;
      const s = get();
      if (act.section === 'Three-Qubit Lab') {
        s.setSubTab('three-qubit');
        if (act.id === 'tq-w') s.loadPreset3('w');
        else if (act.id === 'tq-prod-vs-ent') s.loadPreset3('plus3');
        else s.loadPreset3('ghz');
      } else if (act.section === 'Quantum Error Correction') {
        s.setSubTab('qec');
        s.setQecPreset('+');
        if (act.id === 'qec-encode') s.setQecError('none');
        else if (act.id === 'qec-x1') s.setQecError('X1');
        else if (act.id === 'qec-x2') s.setQecError('X2');
        else if (act.id === 'qec-x3') s.setQecError('X3');
        else if (act.id === 'qec-z-limit') s.setQecError('Z1');
        else s.setQecError('X1');
      } else {
        s.setSubTab('teleportation');
        if (act.id === 'tp-zero') s.setTpPreset('0');
        else if (act.id === 'tp-plus') s.setTpPreset('+');
        else s.setTpPreset('+i');
        s.setTpStageIndex(5);
      }
    },

    resetThreeQubitLab: () => {
      const zero = createBasisThreeQubitState('000');
      set({
        amps: zero,
        initialAmps: zero,
        stateLabel: '|000⟩',
        opHistory: [],
        lastMeasureText: null,
        validationError: null,
        circuitTrace: evaluateThreeQubitCircuit(zero, defaultGhzCircuit).trace,
        qecInputPreset: '+',
        qecError: 'X1',
        qecResult: computeQec('+', 90, 0, 'X1'),
        tpInputPreset: '+i',
        tpForcedBranch: 'auto',
        tpStageIndex: 5,
        tpResult: computeTp('+i', 90, 90, 'auto', 2027),
      });
    },
  }),
);
