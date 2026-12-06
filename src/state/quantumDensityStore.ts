import { create } from 'zustand';
import {
  type ChshAnglesDeg,
  type ChshFiniteShotResult,
  DEFAULT_CHSH_ANGLES_DEG,
  sampleChshExperiment,
} from '../simulation/calculations/chshBell';
import {
  analyzeDensityMatrix,
  applySingleQubitNoiseChannel,
  computeMixedStateConcurrence,
  createDensityMatrixFromPureState,
  createMaximallyMixed4x4,
  createMixedBellWhiteNoise,
  createSeparableMixedState,
  evolveDensityMatrixUnitary,
  type NoiseChannelType,
} from '../simulation/calculations/quantumDensityMatrix';
import {
  type BellStateId,
  createBasisTwoQubitState,
  createBellState,
  type Matrix4x4,
  type TwoQubitBasisId,
} from '../simulation/calculations/quantumEntanglement';

export type ChshShotOption = 100 | 1000 | 10000;

export interface NoiseHistoryEntry {
  id: string;
  label: string;
  purityBefore: number;
  purityAfter: number;
  concurrenceBefore: number;
  concurrenceAfter: number;
  completenessError: number;
}

export interface MixedChshActivity {
  id: string;
  title: string;
  objective: string;
  setup: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  actionHint: string;
  observed: string;
  explanation: string;
}

export const NOISE_CHSH_ACTIVITIES: readonly MixedChshActivity[] = [
  {
    id: 'pure-vs-mixed',
    title: '1. Pure vs. Maximally Mixed (I/4)',
    objective: 'Compare a pure product state |00⟩ with the maximally mixed state I/4.',
    setup: 'Select |00⟩ and then I/4 in Pure & Mixed States, inspecting eigenvalues, purity, and entropy.',
    prompt: 'What are the eigenvalues, purity Tr(ρ²), and entropy S(ρ) of I/4?',
    options: [
      'Eigenvalues (1, 0, 0, 0), purity 1.00, entropy 0 bits',
      'Eigenvalues (0.25, 0.25, 0.25, 0.25), purity 0.25, entropy 2.00 bits',
      'Eigenvalues (0.5, 0.5, 0, 0), purity 0.50, entropy 1.00 bit',
    ],
    correctIndex: 1,
    actionHint: 'Load I/4 and check the Density Matrix Inspector.',
    observed: 'Four equal eigenvalues of 0.25, Tr(ρ²) = 0.2500, S(ρ) = 2.0000 bits, C(ρ) = 0.',
    explanation:
      'I/4 represents maximal ignorance over all 4 computational basis states (log₂ 4 = 2 bits of entropy and minimal purity 1/d = 1/4).',
  },
  {
    id: 'bell-correlations',
    title: '2. Pre-Measurement Bell Correlations',
    objective: 'Compare ⟨XX⟩, ⟨YY⟩, and ⟨ZZ⟩ across all four Bell states before measurement.',
    setup: 'Select |Φ⁺⟩, |Φ⁻⟩, |Ψ⁺⟩, and |Ψ⁻⟩ in Pure & Mixed States.',
    prompt: 'What are (⟨XX⟩, ⟨YY⟩, ⟨ZZ⟩) for |Φ⁺⟩ vs |Ψ⁻⟩?',
    options: [
      '|Φ⁺⟩ has (+1, −1, +1) and |Ψ⁻⟩ has (−1, −1, −1)',
      'Both have (+1, +1, +1)',
      '|Φ⁺⟩ has (0, 0, +1) and |Ψ⁻⟩ has (0, 0, −1)',
    ],
    correctIndex: 0,
    actionHint: 'Switch between |Φ⁺⟩ and |Ψ⁻⟩ and read the Pauli correlations.',
    observed: '|Φ⁺⟩: (+1, −1, +1); |Φ⁻⟩: (−1, +1, +1); |Ψ⁺⟩: (+1, +1, −1); |Ψ⁻⟩: (−1, −1, −1).',
    explanation:
      'Each Bell state is a simultaneous eigenstate of XX, YY, and ZZ with distinct ±1 eigenvalues before any measurement collapse occurs.',
  },
  {
    id: 'chsh-violation',
    title: '3. Ideal CHSH Violation (|Φ⁺⟩)',
    objective: 'Measure the CHSH parameter S on |Φ⁺⟩ with optimal angles.',
    setup: 'Prepare |Φ⁺⟩ and use default angles (a=0°, a′=90°, b=45°, b′=−45°).',
    prompt: 'What CHSH value |S| does |Φ⁺⟩ achieve at these settings?',
    options: [
      '|S| = 2.000 (at the classical bound)',
      '|S| = 2√2 ≈ 2.8284 (maximum quantum Tsirelson bound)',
      '|S| = 4.000',
    ],
    correctIndex: 1,
    actionHint: 'Open CHSH Bell Experiment with |Φ⁺⟩ and default angles.',
    observed: 'E(a,b)=E(a,b′)=E(a′,b)=+0.7071, E(a′,b′)=−0.7071, giving S = 2.8284 > 2.',
    explanation:
      'Quantum correlations violate the local hidden-variable bound |S| ≤ 2 up to Tsirelson’s bound 2√2. This rules out local hidden-variable models without implying faster-than-light signaling.',
  },
  {
    id: 'measurement-angles',
    title: '4. Sensitivity to Measurement Angles',
    objective: 'Change one measurement angle and observe how E and S respond.',
    setup: 'Start from |Φ⁺⟩ at default CHSH angles, then set b = 0°.',
    prompt: 'What happens to |S| when b is shifted from 45° to 0°?',
    options: [
      '|S| drops below 2√2 (to ≈ 2.414 or lower depending on b)',
      '|S| stays fixed at 2.8284 for all angles',
      '|S| increases above 2√2',
    ],
    correctIndex: 0,
    actionHint: 'Drag slider b to 0° in the CHSH Bell Experiment tab.',
    observed: 'Each correlation E(θ_A, θ_B) = cos(θ_A − θ_B) updates live and |S| decreases.',
    explanation:
      'CHSH violation depends on choosing incompatible measurement axes at relative 45° offsets; aligned axes reduce the quantum advantage.',
  },
  {
    id: 'bit-flip-noise',
    title: '5. Bit-Flip Noise on a Bell State',
    objective: 'Apply bit-flip noise E_bit(ρ) = (1−p)ρ + p XρX to Qubit 1 of |Φ⁺⟩.',
    setup: 'Prepare |Φ⁺⟩ and apply Bit-Flip (p = 0.25) to Qubit 1.',
    prompt: 'How does bit-flip noise on Qubit 1 transform |Φ⁺⟩?',
    options: [
      'It mixes |Φ⁺⟩ with |Ψ⁺⟩, creating population in |01⟩ and |10⟩ and lowering C(ρ)',
      'It leaves |Φ⁺⟩ completely unchanged',
      'It only changes off-diagonal phases without changing populations',
    ],
    correctIndex: 0,
    actionHint: 'Select Bit-Flip, Target q₁, p = 0.25, and click Apply Channel.',
    observed: 'Diagonal weights appear on |01⟩ and |10⟩, purity drops to 0.625, and C(ρ) drops to 0.500.',
    explanation:
      '(X⊗I)|Φ⁺⟩ = |Ψ⁺⟩, so bit-flip noise creates a statistical mixture (1−p)|Φ⁺⟩⟨Φ⁺| + p|Ψ⁺⟩⟨Ψ⁺|.',
  },
  {
    id: 'phase-flip-noise',
    title: '6. Phase-Flip vs. Bit-Flip Noise',
    objective: 'Compare phase-flip noise E_phase(ρ) = (1−p)ρ + p ZρZ with bit-flip noise.',
    setup: 'Prepare |Φ⁺⟩ and apply Phase-Flip (p = 0.25) to Qubit 1.',
    prompt: 'Which matrix entries change under Phase-Flip on |Φ⁺⟩?',
    options: [
      'Computational-basis populations P(00), P(11) stay 50%/50%, while off-diagonal coherences shrink by (1−2p)',
      'P(00) becomes 100%',
      'Off-diagonal coherences increase',
    ],
    correctIndex: 0,
    actionHint: 'Reset to |Φ⁺⟩, choose Phase-Flip (p = 0.25), and inspect the matrix.',
    observed: 'Diagonal stays [0.5, 0, 0, 0.5], while ρ₀₃ = ρ₃₀ = 0.5(1−2p) = 0.25 and C(ρ) = 0.500.',
    explanation:
      '(Z⊗I)|Φ⁺⟩ = |Φ⁻⟩, so phase-flip noise damps quantum coherence between |00⟩ and |11⟩ without altering Z-basis populations.',
  },
  {
    id: 'depolarizing-noise',
    title: '7. Depolarizing Noise: Concurrence vs. CHSH',
    objective: 'Increase depolarizing probability p on Qubit 1 of |Φ⁺⟩ and compare C(ρ) with |S|.',
    setup: 'Apply Depolarizing noise with p = 0.40 on Qubit 1 of |Φ⁺⟩ (or use the preset).',
    prompt: 'Do mixed-state concurrence C(ρ) > 0 and CHSH violation |S| > 2 vanish at the exact same p?',
    options: [
      'No — at p = 0.40, |S| ≤ 2 (no CHSH violation) even while C(ρ) > 0 (still entangled!)',
      'Yes — both vanish at exactly p = 0.50',
      'CHSH violation persists even after C(ρ) = 0',
    ],
    correctIndex: 0,
    actionHint: 'Load the Bell + Depolarizing preset and inspect both C(ρ) and |S|.',
    observed: 'For depolarizing p = 0.40, C(ρ) > 0 while |S| ≈ 1.70 ≤ 2 (entangled yet CHSH-local).',
    explanation:
      'Entanglement (C > 0) is strictly broader than CHSH nonlocality (|S| > 2) for mixed states (Werner-state threshold vs Tsirelson threshold).',
  },
  {
    id: 'amplitude-damping',
    title: '8. Amplitude Damping (Relaxation |1⟩ → |0⟩)',
    objective: 'Observe how amplitude damping γ relaxes |1⟩ toward |0⟩ and reduces entanglement.',
    setup: 'Prepare |Φ⁺⟩ and apply Amplitude Damping (γ = 0.50) to Qubit 1.',
    prompt: 'How do the populations of |Φ⁺⟩ shift under Amplitude Damping on Qubit 1?',
    options: [
      'Population flows from |11⟩ into |01⟩, increasing P(00)+P(01) and reducing C(ρ)',
      'Population flows from |00⟩ into |11⟩',
      'All four basis states become equally populated',
    ],
    correctIndex: 0,
    actionHint: 'Apply Amplitude Damping (γ = 0.50) to Qubit 1 of |Φ⁺⟩.',
    observed: 'P(01) grows to 0.25, P(11) shrinks to 0.25, and global purity & concurrence decrease.',
    explanation:
      'K₁ = √γ |0⟩⟨1| relaxes Qubit 1 from |1⟩ to |0⟩, mapping |11⟩ → |01⟩ asymmetrically.',
  },
];

interface QuantumDensityStoreState {
  rho: Matrix4x4;
  stateLabel: string;
  history: NoiseHistoryEntry[];
  validationError: string | null;

  channelType: NoiseChannelType;
  targetQubit: 1 | 2;
  noiseProb: number;

  chshAnglesDeg: ChshAnglesDeg;
  chshShots: ChshShotOption;
  chshSeed: number;
  lastFiniteShot: ChshFiniteShotResult | null;

  teachingOpen: boolean;
  activeActivityIndex: number;
  prediction: string | null;
  evaluated: boolean;

  loadBasisState: (basis: TwoQubitBasisId) => void;
  loadBellState: (bell: BellStateId) => void;
  loadBellViaCircuit: () => void;
  loadMaximallyMixed: () => void;
  loadSeparableMixed: () => void;
  loadBellWhiteNoise: (bell: BellStateId, p: number) => void;
  loadNoisePreset: (
    preset:
      | 'ideal-bell'
      | 'bell-bit-flip'
      | 'bell-phase-flip'
      | 'bell-depolarizing'
      | 'bell-amp-damping'
      | 'sequential-noise',
  ) => void;

  setChannelType: (type: NoiseChannelType) => void;
  setTargetQubit: (target: 1 | 2) => void;
  setNoiseProb: (prob: number) => void;
  applyNoiseChannel: () => void;

  setChshAngle: (key: keyof ChshAnglesDeg, deg: number) => void;
  restoreDefaultChshAngles: () => void;
  setChshShots: (shots: ChshShotOption) => void;
  runFiniteShotChsh: () => void;

  selectActivity: (index: number) => void;
  setPrediction: (prediction: string | null) => void;
  evaluateActivity: () => void;
  resetDensityLab: () => void;
}

const initialPhiPlusRho = createDensityMatrixFromPureState(createBellState('Phi+'));

export const useQuantumDensityStore = create<QuantumDensityStoreState>(
  (set, get) => ({
    rho: initialPhiPlusRho,
    stateLabel: '|Φ⁺⟩ (Pure Bell State)',
    history: [],
    validationError: null,

    channelType: 'depolarizing',
    targetQubit: 1,
    noiseProb: 0.25,

    chshAnglesDeg: { ...DEFAULT_CHSH_ANGLES_DEG },
    chshShots: 1000,
    chshSeed: 4242,
    lastFiniteShot: null,

    teachingOpen: false,
    activeActivityIndex: 0,
    prediction: null,
    evaluated: false,

    loadBasisState: (basis) => {
      const rho = createDensityMatrixFromPureState(createBasisTwoQubitState(basis));
      set({
        rho,
        stateLabel: `|${basis}⟩ (Pure Basis)`,
        history: [],
        lastFiniteShot: null,
        validationError: null,
      });
    },

    loadBellState: (bell) => {
      const rho = createDensityMatrixFromPureState(createBellState(bell));
      set({
        rho,
        stateLabel: `|${bell}⟩ (Pure Bell State)`,
        history: [],
        lastFiniteShot: null,
        validationError: null,
      });
    },

    loadBellViaCircuit: () => {
      let rho = createDensityMatrixFromPureState(createBasisTwoQubitState('00'));
      rho = evolveDensityMatrixUnitary(rho, {
        kind: 'single',
        target: 1,
        gateId: 'H',
      });
      rho = evolveDensityMatrixUnitary(rho, { kind: 'cnot12' });
      set({
        rho,
        stateLabel: '|Φ⁺⟩ via H₁ + CNOT₁₂',
        history: [
          {
            id: 'prep-bell',
            label: 'Init |00⟩ → H(q₁) → CNOT(q₁→q₂)',
            purityBefore: 1,
            purityAfter: 1,
            concurrenceBefore: 0,
            concurrenceAfter: 1,
            completenessError: 0,
          },
        ],
        lastFiniteShot: null,
        validationError: null,
      });
    },

    loadMaximallyMixed: () => {
      set({
        rho: createMaximallyMixed4x4(),
        stateLabel: 'I/4 (Maximally Mixed)',
        history: [],
        lastFiniteShot: null,
        validationError: null,
      });
    },

    loadSeparableMixed: () => {
      const rho = createSeparableMixedState(
        [0.5, 0.5],
        [createBasisTwoQubitState('00'), createBasisTwoQubitState('11')],
      );
      set({
        rho,
        stateLabel: '0.5|00⟩⟨00| + 0.5|11⟩⟨11| (Separable Mixed)',
        history: [],
        lastFiniteShot: null,
        validationError: null,
      });
    },

    loadBellWhiteNoise: (bell, p) => {
      try {
        const rho = createMixedBellWhiteNoise(bell, p);
        set({
          rho,
          stateLabel: `Werner |${bell}⟩ + ${(p * 100).toFixed(0)}% I/4`,
          history: [],
          lastFiniteShot: null,
          validationError: null,
        });
      } catch (err) {
        set({
          validationError: err instanceof Error ? err.message : 'Invalid state.',
        });
      }
    },

    loadNoisePreset: (preset) => {
      const base = createDensityMatrixFromPureState(createBellState('Phi+'));
      if (preset === 'ideal-bell') {
        set({
          rho: base,
          stateLabel: '|Φ⁺⟩ (Ideal Bell State)',
          history: [],
          lastFiniteShot: null,
          validationError: null,
        });
        return;
      }

      const applyTracked = (
        currRho: Matrix4x4,
        type: NoiseChannelType,
        prob: number,
        target: 1 | 2,
      ): { rho: Matrix4x4; entry: NoiseHistoryEntry } => {
        const aBefore = analyzeDensityMatrix(currRho);
        const cBefore = computeMixedStateConcurrence(currRho);
        const res = applySingleQubitNoiseChannel(currRho, type, prob, target);
        const aAfter = analyzeDensityMatrix(res.rho);
        const cAfter = computeMixedStateConcurrence(res.rho);
        return {
          rho: res.rho,
          entry: {
            id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            label: `${type} (q${target}, p=${prob.toFixed(2)})`,
            purityBefore: aBefore.purity,
            purityAfter: aAfter.purity,
            concurrenceBefore: cBefore,
            concurrenceAfter: cAfter,
            completenessError: res.completenessError,
          },
        };
      };

      if (preset === 'sequential-noise') {
        const s1 = applyTracked(base, 'phase-flip', 0.2, 1);
        const s2 = applyTracked(s1.rho, 'amplitude-damping', 0.25, 2);
        set({
          rho: s2.rho,
          stateLabel: '|Φ⁺⟩ + Phase-Flip(q₁) + Amp-Damp(q₂)',
          history: [s1.entry, s2.entry],
          lastFiniteShot: null,
          validationError: null,
        });
        return;
      }

      const map: Record<
        Exclude<typeof preset, 'ideal-bell' | 'sequential-noise'>,
        { type: NoiseChannelType; prob: number; label: string }
      > = {
        'bell-bit-flip': {
          type: 'bit-flip',
          prob: 0.25,
          label: '|Φ⁺⟩ + Bit-Flip (q₁, p=0.25)',
        },
        'bell-phase-flip': {
          type: 'phase-flip',
          prob: 0.25,
          label: '|Φ⁺⟩ + Phase-Flip (q₁, p=0.25)',
        },
        'bell-depolarizing': {
          type: 'depolarizing',
          prob: 0.4,
          label: '|Φ⁺⟩ + Depolarizing (q₁, p=0.40)',
        },
        'bell-amp-damping': {
          type: 'amplitude-damping',
          prob: 0.5,
          label: '|Φ⁺⟩ + Amp-Damp (q₁, γ=0.50)',
        },
      };
      const cfg = map[preset];
      const step = applyTracked(base, cfg.type, cfg.prob, 1);
      set({
        rho: step.rho,
        stateLabel: cfg.label,
        history: [step.entry],
        lastFiniteShot: null,
        validationError: null,
      });
    },

    setChannelType: (channelType) => set({ channelType }),
    setTargetQubit: (targetQubit) => set({ targetQubit }),
    setNoiseProb: (noiseProb) => set({ noiseProb }),

    applyNoiseChannel: () => {
      try {
        const { rho, channelType, targetQubit, noiseProb, history } = get();
        const aBefore = analyzeDensityMatrix(rho);
        const cBefore = computeMixedStateConcurrence(rho);
        const res = applySingleQubitNoiseChannel(
          rho,
          channelType,
          noiseProb,
          targetQubit,
        );
        const aAfter = analyzeDensityMatrix(res.rho);
        const cAfter = computeMixedStateConcurrence(res.rho);
        const entry: NoiseHistoryEntry = {
          id: `${channelType}-${Date.now()}`,
          label: `${channelType} (q${targetQubit}, p=${noiseProb.toFixed(2)})`,
          purityBefore: aBefore.purity,
          purityAfter: aAfter.purity,
          concurrenceBefore: cBefore,
          concurrenceAfter: cAfter,
          completenessError: res.completenessError,
        };
        set({
          rho: res.rho,
          history: [...history.slice(-9), entry],
          lastFiniteShot: null,
          validationError: null,
        });
      } catch (err) {
        set({
          validationError:
            err instanceof Error ? err.message : 'Channel application failed.',
        });
      }
    },

    setChshAngle: (key, deg) => {
      if (!Number.isFinite(deg)) return;
      set((s) => ({
        chshAnglesDeg: { ...s.chshAnglesDeg, [key]: deg },
        lastFiniteShot: null,
      }));
    },

    restoreDefaultChshAngles: () =>
      set({
        chshAnglesDeg: { ...DEFAULT_CHSH_ANGLES_DEG },
        lastFiniteShot: null,
      }),

    setChshShots: (chshShots) => set({ chshShots }),

    runFiniteShotChsh: () => {
      const { rho, chshAnglesDeg, chshShots, chshSeed } = get();
      const res = sampleChshExperiment(rho, chshAnglesDeg, chshShots, chshSeed);
      set({
        lastFiniteShot: res,
        chshSeed: chshSeed + 31,
      });
    },

    selectActivity: (index) =>
      set({
        activeActivityIndex: index,
        prediction: null,
        evaluated: false,
      }),
    setPrediction: (prediction) => set({ prediction }),
    evaluateActivity: () => set({ evaluated: true }),

    resetDensityLab: () =>
      set({
        rho: createDensityMatrixFromPureState(createBellState('Phi+')),
        stateLabel: '|Φ⁺⟩ (Pure Bell State)',
        history: [],
        validationError: null,
        channelType: 'depolarizing',
        targetQubit: 1,
        noiseProb: 0.25,
        chshAnglesDeg: { ...DEFAULT_CHSH_ANGLES_DEG },
        lastFiniteShot: null,
      }),
  }),
);
