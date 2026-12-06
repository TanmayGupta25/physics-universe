import { create } from 'zustand';
import {
  type BernsteinVaziraniResult,
  type DeutschFunctionId,
  type DeutschResult,
  type GroverResult,
  type QftPreset,
  type QftResult,
  recommendedGroverIterations,
  runBernsteinVaziraniAlgorithm,
  runDeutschAlgorithm,
  runGroverSearch,
  runQftExperiment,
} from '../simulation/calculations/quantumAlgorithms';
import {
  type CircuitExecutionResult,
  type CircuitInstruction,
  DEFAULT_RESOURCE_POLICY,
  estimateStateVectorBytes,
  executeQuantumCircuit,
  sampleStateVector,
  type SamplingHistogramResult,
  type SimulatorGateOp,
  validateResourceRequest,
} from '../simulation/calculations/quantumSimulator';

export type AlgorithmsTab = 'simulator' | 'deutsch' | 'bv' | 'grover' | 'qft';

export interface AlgorithmActivity {
  id: string;
  section: 'Deutsch' | 'Bernstein–Vazirani' | 'Grover Search' | 'QFT';
  title: string;
  objective: string;
  initial: string;
  action: string;
  observed: string;
  explanation: string;
}

export const ALGORITHMS_ACTIVITIES: readonly AlgorithmActivity[] = [
  // Deutsch 1-4
  {
    id: 'alg-d-const0',
    section: 'Deutsch',
    title: '1. Constant-Zero Oracle',
    objective: 'Identify f(x) = 0 with a single quantum oracle query.',
    initial: 'Select Deutsch tab and function f(x) = 0 (Constant 0).',
    action: 'Inspect the oracle truth table, circuit, and P(q₁=0).',
    observed: 'P(q₁=0) = 100.0%, classifying f as CONSTANT.',
    explanation: 'Because f(0) = f(1) = 0, the phases on |0⟩ and |1⟩ interfere constructively into |0⟩.',
  },
  {
    id: 'alg-d-const1',
    section: 'Deutsch',
    title: '2. Constant-One Oracle',
    objective: 'Verify f(x) = 1 also classifies as constant despite flipping the auxiliary bit.',
    initial: 'Select Constant 1 (f(x) = 1).',
    action: 'Inspect P(q₁=0) and the global phase kickback.',
    observed: 'P(q₁=0) = 100.0% (CONSTANT); f(0)=f(1)=1 adds only a global phase −1 to q₁.',
    explanation: 'Phase kickback (−1)^{f(x)} factors out (−1) globally when f is constant, leaving q₁ in |+⟩ → H → |0⟩.',
  },
  {
    id: 'alg-d-balanced',
    section: 'Deutsch',
    title: '3. Constant vs. Balanced Oracle',
    objective: 'Distinguish Balanced Identity f(x)=x from Constant 0.',
    initial: 'Switch between Constant 0 and Balanced Identity.',
    action: 'Compare P(q₁=0) vs P(q₁=1) after one oracle invocation.',
    observed: 'Constant gives P(q₁=0) = 100%; Balanced gives P(q₁=1) = 100%.',
    explanation: 'When f(0) ≠ f(1), relative phase −1 flips |+⟩ to |−⟩, which H maps deterministically to |1⟩.',
  },
  {
    id: 'alg-d-interference',
    section: 'Deutsch',
    title: '4. Interference & Scope of Deutsch',
    objective: 'Inspect intermediate snapshots before and after the oracle.',
    initial: 'Select Balanced NOT (f(x) = ¬x).',
    action: 'Inspect the circuit snapshots before and after the final H(q₁).',
    observed: 'Superposition before H(q₁) collapses probability onto |1⟩ after H(q₁).',
    explanation: 'Deutsch solves the global constant-vs-balanced promise with 1 query instead of 2 classical queries, though it does not return f(0) and f(1) individually.',
  },
  // Bernstein-Vazirani 5-7
  {
    id: 'alg-bv-short',
    section: 'Bernstein–Vazirani',
    title: '5. Recover a Hidden Bit String',
    objective: 'Recover s = 101 in a single oracle query.',
    initial: 'Open Bernstein–Vazirani with s = 101.',
    action: 'Inspect the circuit and 1,000-shot measurement histogram.',
    observed: 'Exact target probability = 1.000000 and all 1,000 shots measure 101.',
    explanation: 'Phase kickback encodes (−1)^{s·x} into the n-qubit Hadamard state, which final H⊗ⁿ maps directly to |s⟩.',
  },
  {
    id: 'alg-bv-flip',
    section: 'Bernstein–Vazirani',
    title: '6. Change One Bit in s',
    objective: 'Observe how flipping one bit of s changes the oracle CNOTs and output.',
    initial: 'Change s from 101 to 111 (or 001).',
    action: 'Compare which CNOTs appear in the circuit and the recovered bitstring.',
    observed: 'Each 1 bit in s adds one CNOT to the auxiliary qubit, and the measured output matches s.',
    explanation: 'Quantum query complexity is O(1) for the promise f_s(x) = s·x mod 2 versus O(n) classically.',
  },
  {
    id: 'alg-bv-truth',
    section: 'Bernstein–Vazirani',
    title: '7. Compare Oracle Truth Table with Answer',
    objective: 'Verify f_s(x) = s·x mod 2 against the recovered string.',
    initial: 'Use a 3-bit string such as s = 110.',
    action: 'Inspect the displayed truth table alongside the recovered string.',
    observed: 'Every row satisfies f_s(x) = s·x mod 2, and measurement recovers 110 with probability 1.',
    explanation: 'The single-query speedup relies specifically on the linear inner-product promise structure.',
  },
  // Grover 8-10
  {
    id: 'alg-gr-amp',
    section: 'Grover Search',
    title: '8. Amplify a Marked State',
    objective: 'Amplify a marked state in an N = 8 (3-qubit) search space.',
    initial: 'Open Grover Search with n = 3, marked = |101⟩ (5), r = 2 iterations.',
    action: 'Compare initial 1/8 = 12.5% probability with simulated P(marked) after 2 iterations.',
    observed: 'Simulated probability rises to 94.53%, matching sin²((2r+1)arcsin(1/√8)).',
    explanation: 'Oracle flips marked phase; Diffusion 2|s⟩⟨s|−I reflects amplitudes about the mean, boosting marked probability.',
  },
  {
    id: 'alg-gr-iter',
    section: 'Grover Search',
    title: '9. Compare 0, 1, and Optimal Iterations',
    objective: 'Step r = 0 → 1 → 2 on n = 3 qubits.',
    initial: 'Set n = 3 and step iterations r from 0 to 1 to 2.',
    action: 'Observe the probability bar and amplitude-amplification curve.',
    observed: 'r=0 gives 12.5%, r=1 gives 78.1%, r=2 gives 94.5%.',
    explanation: 'Each Grover iteration rotates the state vector by 2θ toward the marked state.',
  },
  {
    id: 'alg-gr-over',
    section: 'Grover Search',
    title: '10. Over-Rotation from Too Many Iterations',
    objective: 'Show that excessive Grover iterations reduce success probability.',
    initial: 'Set n = 3 and increase r = 3, 4, 5.',
    action: 'Observe both the simulated and theoretical curves past r = 2.',
    observed: 'At r=3 P drops to 33.0%, and at r=4 P drops to 1.2%!',
    explanation: 'Because Grover is a unitary rotation in a 2D subspace, rotating past π/2 overshoots the marked state.',
  },
  // QFT 11-12
  {
    id: 'alg-qft-basis',
    section: 'QFT',
    title: '11. QFT of a Computational Basis State',
    objective: 'Verify QFT|x⟩ produces uniform magnitude 1/√N with linear phases.',
    initial: 'Open QFT with n = 3, preset Basis |001⟩ (x = 1).',
    action: 'Compare circuit output against Direct DFT and inspect phases.',
    observed: 'All 8 output probabilities equal 12.5% while phases advance by 2πy/8; max DFT error < 10⁻¹⁴.',
    explanation: 'QFT encodes the input value into relative phases across the Fourier basis, which cannot all be read from a single Z-basis measurement.',
  },
  {
    id: 'alg-qft-roundtrip',
    section: 'QFT',
    title: '12. QFT Followed by Inverse QFT',
    objective: 'Verify QFT†(QFT|ψ⟩) = |ψ⟩ on a complex superposition.',
    initial: 'Select Complex Superposition and enable Apply Inverse QFT After.',
    action: 'Inspect output probabilities and round-trip equivalence.',
    observed: 'Round-trip equivalence = YES (|⟨ψ_in|ψ_out⟩| = 1) and DFT error stays within machine precision.',
    explanation: 'Because QFT is unitary, reversing gate order and negating controlled-phase angles restores the exact input state.',
  },
];

interface QuantumAlgorithmsStoreState {
  activeTab: AlgorithmsTab;
  setActiveTab: (tab: AlgorithmsTab) => void;

  // Configurable n-qubit Circuit Simulator
  simNumQubits: number;
  simInstructions: CircuitInstruction[];
  simExecution: CircuitExecutionResult;
  simShots: number;
  simSeed: number;
  simSampling: SamplingHistogramResult | null;
  simError: string | null;

  setSimNumQubits: (n: number) => void;
  addSimInstruction: (op: SimulatorGateOp) => void;
  addSimMeasure: (target: number) => void;
  moveSimInstruction: (idx: number, dir: -1 | 1) => void;
  removeSimInstruction: (idx: number) => void;
  clearSimCircuit: () => void;
  runSimCircuit: () => void;
  setSimShots: (shots: number) => void;
  sampleSimResult: () => void;

  // Deutsch
  deutschFn: DeutschFunctionId;
  deutschResult: DeutschResult;
  setDeutschFn: (fn: DeutschFunctionId) => void;

  // Bernstein-Vazirani
  bvHiddenBits: string;
  bvShots: number;
  bvSeed: number;
  bvError: string | null;
  bvResult: BernsteinVaziraniResult;
  setBvHiddenBits: (bits: string) => void;
  setBvShots: (shots: number) => void;
  rerunBv: () => void;

  // Grover
  groverQubits: number;
  groverMarked: number;
  groverIterations: number;
  groverShots: number;
  groverSeed: number;
  groverError: string | null;
  groverResult: GroverResult;
  setGroverParams: (params: {
    numQubits?: number;
    markedIndex?: number;
    iterations?: number;
    shots?: number;
  }) => void;

  // QFT
  qftQubits: number;
  qftPreset: QftPreset;
  qftBasisIndex: number;
  qftInverse: boolean;
  qftRoundTrip: boolean;
  qftError: string | null;
  qftResult: QftResult;
  setQftParams: (params: {
    numQubits?: number;
    preset?: QftPreset;
    basisIndex?: number;
    inverse?: boolean;
    applyInverseAfter?: boolean;
  }) => void;

  // Guided Activities
  activeActivityIndex: number;
  selectActivity: (idx: number) => void;
  runActivitySetup: (idx: number) => void;
  resetAlgorithmsLab: () => void;
}

const defaultSimInstructions: CircuitInstruction[] = [
  { id: 'sim-h1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
  { id: 'sim-c12', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
  { id: 'sim-c23', kind: 'gate', op: { kind: 'cnot', control: 2, target: 3 } },
];

export const useQuantumAlgorithmsStore = create<QuantumAlgorithmsStoreState>(
  (set, get) => ({
    activeTab: 'deutsch',
    setActiveTab: (activeTab) => set({ activeTab }),

    simNumQubits: 3,
    simInstructions: defaultSimInstructions,
    simExecution: executeQuantumCircuit({
      numQubits: 3,
      instructions: defaultSimInstructions,
    }),
    simShots: 1000,
    simSeed: 101,
    simSampling: null,
    simError: null,

    setSimNumQubits: (n) => {
      try {
        validateResourceRequest({ numQubits: n, policy: DEFAULT_RESOURCE_POLICY });
        // Filter out instructions referencing qubits > n
        const filtered = get().simInstructions.filter((instr) => {
          if (instr.kind === 'measure') return instr.target <= n;
          const op = instr.op;
          if (op.kind === 'single') return op.target <= n;
          if (op.kind === 'cnot' || op.kind === 'cz' || op.kind === 'cp') {
            return op.control <= n && op.target <= n;
          }
          if (op.kind === 'swap') return op.qA <= n && op.qB <= n;
          if (op.kind === 'toffoli') {
            return op.control1 <= n && op.control2 <= n && op.target <= n;
          }
          if (op.kind === 'oracle_phase') return op.markedIndex < 1 << n;
          return true;
        });
        const exec = executeQuantumCircuit({
          numQubits: n,
          instructions: filtered,
          captureSnapshots: n <= 6,
        });
        set({
          simNumQubits: n,
          simInstructions: filtered,
          simExecution: exec,
          simSampling: null,
          simError: null,
        });
      } catch (err) {
        set({
          simError: err instanceof Error ? err.message : 'Invalid qubit count.',
        });
      }
    },

    addSimInstruction: (op) => {
      try {
        const { simNumQubits, simInstructions } = get();
        const next: CircuitInstruction[] = [
          ...simInstructions,
          {
            id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            kind: 'gate',
            op,
          },
        ];
        const exec = executeQuantumCircuit({
          numQubits: simNumQubits,
          instructions: next,
          captureSnapshots: simNumQubits <= 6,
        });
        set({
          simInstructions: next,
          simExecution: exec,
          simSampling: null,
          simError: null,
        });
      } catch (err) {
        set({
          simError: err instanceof Error ? err.message : 'Failed to add gate.',
        });
      }
    },

    addSimMeasure: (target) => {
      try {
        const { simNumQubits, simInstructions, simSeed } = get();
        const next: CircuitInstruction[] = [
          ...simInstructions,
          {
            id: `sim-m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            kind: 'measure',
            target,
          },
        ];
        const exec = executeQuantumCircuit({
          numQubits: simNumQubits,
          instructions: next,
          captureSnapshots: simNumQubits <= 6,
          seed: simSeed,
        });
        set({
          simInstructions: next,
          simExecution: exec,
          simSampling: null,
          simError: null,
        });
      } catch (err) {
        set({
          simError: err instanceof Error ? err.message : 'Failed to add measurement.',
        });
      }
    },

    moveSimInstruction: (idx, dir) => {
      const next = [...get().simInstructions];
      const tgt = idx + dir;
      if (tgt < 0 || tgt >= next.length) return;
      [next[idx], next[tgt]] = [next[tgt], next[idx]];
      const n = get().simNumQubits;
      set({
        simInstructions: next,
        simExecution: executeQuantumCircuit({
          numQubits: n,
          instructions: next,
          captureSnapshots: n <= 6,
          seed: get().simSeed,
        }),
        simSampling: null,
      });
    },

    removeSimInstruction: (idx) => {
      const next = get().simInstructions.filter((_, i) => i !== idx);
      const n = get().simNumQubits;
      set({
        simInstructions: next,
        simExecution: executeQuantumCircuit({
          numQubits: n,
          instructions: next,
          captureSnapshots: n <= 6,
          seed: get().simSeed,
        }),
        simSampling: null,
      });
    },

    clearSimCircuit: () => {
      const n = get().simNumQubits;
      set({
        simInstructions: [],
        simExecution: executeQuantumCircuit({
          numQubits: n,
          instructions: [],
          captureSnapshots: n <= 6,
        }),
        simSampling: null,
        simError: null,
      });
    },

    runSimCircuit: () => {
      try {
        const { simNumQubits, simInstructions, simSeed } = get();
        const nextSeed = simSeed + 17;
        const exec = executeQuantumCircuit({
          numQubits: simNumQubits,
          instructions: simInstructions,
          captureSnapshots: simNumQubits <= 6,
          seed: nextSeed,
        });
        set({
          simSeed: nextSeed,
          simExecution: exec,
          simSampling: null,
          simError: null,
        });
      } catch (err) {
        set({
          simError: err instanceof Error ? err.message : 'Circuit execution failed.',
        });
      }
    },

    setSimShots: (simShots) => set({ simShots }),

    sampleSimResult: () => {
      try {
        const { simExecution, simShots, simSeed } = get();
        const nextSeed = simSeed + 23;
        const hist = sampleStateVector(simExecution.finalState, simShots, nextSeed);
        set({ simSeed: nextSeed, simSampling: hist, simError: null });
      } catch (err) {
        set({
          simError: err instanceof Error ? err.message : 'Sampling failed.',
        });
      }
    },

    // Deutsch
    deutschFn: 'balanced-id',
    deutschResult: runDeutschAlgorithm('balanced-id'),
    setDeutschFn: (fn) =>
      set({ deutschFn: fn, deutschResult: runDeutschAlgorithm(fn) }),

    // Bernstein-Vazirani
    bvHiddenBits: '101',
    bvShots: 1000,
    bvSeed: 42,
    bvError: null,
    bvResult: runBernsteinVaziraniAlgorithm('101', 1000, 42),

    setBvHiddenBits: (bits) => {
      try {
        const res = runBernsteinVaziraniAlgorithm(bits, get().bvShots, get().bvSeed);
        set({ bvHiddenBits: bits, bvResult: res, bvError: null });
      } catch (err) {
        set({
          bvHiddenBits: bits,
          bvError: err instanceof Error ? err.message : 'Invalid hidden bit string.',
        });
      }
    },

    setBvShots: (shots) => {
      try {
        const res = runBernsteinVaziraniAlgorithm(
          get().bvHiddenBits,
          shots,
          get().bvSeed,
        );
        set({ bvShots: shots, bvResult: res, bvError: null });
      } catch (err) {
        set({
          bvError: err instanceof Error ? err.message : 'Invalid shot count.',
        });
      }
    },

    rerunBv: () => {
      try {
        const nextSeed = get().bvSeed + 13;
        const res = runBernsteinVaziraniAlgorithm(
          get().bvHiddenBits,
          get().bvShots,
          nextSeed,
        );
        set({ bvSeed: nextSeed, bvResult: res, bvError: null });
      } catch (err) {
        set({
          bvError: err instanceof Error ? err.message : 'BV execution failed.',
        });
      }
    },

    // Grover
    groverQubits: 3,
    groverMarked: 5,
    groverIterations: 2,
    groverShots: 1000,
    groverSeed: 42,
    groverError: null,
    groverResult: runGroverSearch(3, 5, 2, 1000, 42),

    setGroverParams: (params) => {
      try {
        const n = params.numQubits ?? get().groverQubits;
        const maxIdx = (1 << Math.min(n, 8)) - 1;
        const marked = Math.min(params.markedIndex ?? get().groverMarked, maxIdx);
        const iters =
          params.iterations ??
          (params.numQubits !== undefined
            ? recommendedGroverIterations(n)
            : get().groverIterations);
        const shots = params.shots ?? get().groverShots;
        const nextSeed = get().groverSeed + 7;
        const res = runGroverSearch(n, marked, iters, shots, nextSeed);
        set({
          groverQubits: n,
          groverMarked: marked,
          groverIterations: iters,
          groverShots: shots,
          groverSeed: nextSeed,
          groverResult: res,
          groverError: null,
        });
      } catch (err) {
        set({
          groverError: err instanceof Error ? err.message : 'Grover execution failed.',
        });
      }
    },

    // QFT
    qftQubits: 3,
    qftPreset: 'basis',
    qftBasisIndex: 1,
    qftInverse: false,
    qftRoundTrip: false,
    qftError: null,
    qftResult: runQftExperiment({
      numQubits: 3,
      preset: 'basis',
      basisIndex: 1,
      inverse: false,
      applyInverseAfter: false,
    }),

    setQftParams: (params) => {
      try {
        const n = params.numQubits ?? get().qftQubits;
        const preset = params.preset ?? get().qftPreset;
        const maxIdx = (1 << Math.min(n, 6)) - 1;
        const basisIndex = Math.min(params.basisIndex ?? get().qftBasisIndex, maxIdx);
        const inverse = params.inverse ?? get().qftInverse;
        const applyInverseAfter =
          params.applyInverseAfter ?? get().qftRoundTrip;
        const res = runQftExperiment({
          numQubits: n,
          preset,
          basisIndex,
          inverse,
          applyInverseAfter,
        });
        set({
          qftQubits: n,
          qftPreset: preset,
          qftBasisIndex: basisIndex,
          qftInverse: inverse,
          qftRoundTrip: applyInverseAfter,
          qftResult: res,
          qftError: null,
        });
      } catch (err) {
        set({
          qftError: err instanceof Error ? err.message : 'QFT execution failed.',
        });
      }
    },

    // Activities
    activeActivityIndex: 0,
    selectActivity: (idx) => set({ activeActivityIndex: idx }),

    runActivitySetup: (idx) => {
      const act = ALGORITHMS_ACTIVITIES[idx];
      if (!act) return;
      const s = get();
      if (act.section === 'Deutsch') {
        s.setActiveTab('deutsch');
        if (act.id === 'alg-d-const0') s.setDeutschFn('constant-0');
        else if (act.id === 'alg-d-const1') s.setDeutschFn('constant-1');
        else if (act.id === 'alg-d-balanced') s.setDeutschFn('balanced-id');
        else s.setDeutschFn('balanced-not');
      } else if (act.section === 'Bernstein–Vazirani') {
        s.setActiveTab('bv');
        if (act.id === 'alg-bv-short') s.setBvHiddenBits('101');
        else if (act.id === 'alg-bv-flip') s.setBvHiddenBits('111');
        else s.setBvHiddenBits('110');
      } else if (act.section === 'Grover Search') {
        s.setActiveTab('grover');
        if (act.id === 'alg-gr-over') {
          s.setGroverParams({ numQubits: 3, markedIndex: 5, iterations: 4 });
        } else if (act.id === 'alg-gr-iter') {
          s.setGroverParams({ numQubits: 3, markedIndex: 5, iterations: 1 });
        } else {
          s.setGroverParams({ numQubits: 3, markedIndex: 5, iterations: 2 });
        }
      } else {
        s.setActiveTab('qft');
        if (act.id === 'alg-qft-roundtrip') {
          s.setQftParams({
            numQubits: 3,
            preset: 'complex',
            inverse: false,
            applyInverseAfter: true,
          });
        } else {
          s.setQftParams({
            numQubits: 3,
            preset: 'basis',
            basisIndex: 1,
            inverse: false,
            applyInverseAfter: false,
          });
        }
      }
    },

    resetAlgorithmsLab: () => {
      set({
        simNumQubits: 3,
        simInstructions: defaultSimInstructions,
        simExecution: executeQuantumCircuit({
          numQubits: 3,
          instructions: defaultSimInstructions,
        }),
        simSampling: null,
        simError: null,
        deutschFn: 'balanced-id',
        deutschResult: runDeutschAlgorithm('balanced-id'),
        bvHiddenBits: '101',
        bvResult: runBernsteinVaziraniAlgorithm('101', 1000, 42),
        bvError: null,
        groverQubits: 3,
        groverMarked: 5,
        groverIterations: 2,
        groverResult: runGroverSearch(3, 5, 2, 1000, 42),
        groverError: null,
        qftQubits: 3,
        qftPreset: 'basis',
        qftBasisIndex: 1,
        qftInverse: false,
        qftRoundTrip: false,
        qftResult: runQftExperiment({
          numQubits: 3,
          preset: 'basis',
          basisIndex: 1,
        }),
        qftError: null,
      });
    },
  }),
);

export function getSimMemorySummary(numQubits: number): string {
  const bytes = estimateStateVectorBytes(numQubits);
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}
