import {
  analyzeReducedDensityMatrix,
  type Matrix2x2,
  type ReducedStateAnalysis,
} from './quantumEntanglement';
import {
  cAdd,
  cConj,
  cMul,
  createBasisPresetState,
  normalizeQubitState,
  type QubitState,
} from './quantumInformation';
import {
  applyCnot3,
  applySingleQubitGate3,
  computeReducedSingleQubitDensityMatrix,
  computeThreeQubitProbabilities,
  computeTwoQubitMarginal,
  createProductThreeQubitState,
  measureThreeQubitSubsystem,
  normalizeThreeQubitState,
  type ThreeQubitAmplitudes,
} from './quantumThreeQubit';

/**
 * Standard Ideal Three-Qubit Quantum Teleportation Protocol Engine.
 *
 * Qubit roles:
 * - Qubit 1: Sender's unknown input state |ψ⟩₁ = α|0⟩ + β|1⟩
 * - Qubit 2: Sender's half of the shared Bell resource |Φ⁺⟩₂₃
 * - Qubit 3: Receiver's half of the shared Bell resource |Φ⁺⟩₂₃
 *
 * Classical bit ordering:
 * - Bit 1 (m₁): Measurement outcome of Qubit 1 (Z-correction trigger: Z^{m₁})
 * - Bit 2 (m₂): Measurement outcome of Qubit 2 (X-correction trigger: X^{m₂})
 * - Correction applied to Qubit 3: first X^{m₂}, then Z^{m₁}.
 */

export type TeleportationOutcomeBits = '00' | '01' | '10' | '11';

export interface TeleportationStageSnapshot {
  stageIndex: number;
  title: string;
  description: string;
  state: ThreeQubitAmplitudes;
  probabilities: readonly number[];
}

export interface TeleportationResult {
  inputState: QubitState;
  stages: readonly TeleportationStageSnapshot[];
  bellMeasurementMarginal: { p00: number; p01: number; p10: number; p11: number };
  measuredBits: TeleportationOutcomeBits;
  bit1Qubit1: 0 | 1;
  bit2Qubit2: 0 | 1;
  appliedCorrections: string[];
  receiverDensityMatrix: Matrix2x2;
  receiverAnalysis: ReducedStateAnalysis;
  fidelityWithInput: number;
}

function collapseToSpecificBranch(
  state: ThreeQubitAmplitudes,
  branch: TeleportationOutcomeBits,
): ThreeQubitAmplitudes {
  const b1 = branch[0] === '1' ? 1 : 0;
  const b2 = branch[1] === '1' ? 1 : 0;
  const zero = { re: 0, im: 0 };
  const projected = state.map((amp, idx) => {
    const q1 = (idx >> 2) & 1;
    const q2 = (idx >> 1) & 1;
    return q1 === b1 && q2 === b2 ? amp : zero;
  });
  return normalizeThreeQubitState(projected);
}

/**
 * Computes exact fidelity F = ⟨ψ|ρ₃|ψ⟩ for a pure input state |ψ⟩ and
 * receiver reduced density matrix ρ₃.
 */
export function computePureToReducedFidelity(
  inputState: QubitState,
  rho3: Matrix2x2,
): number {
  const a = inputState.alpha;
  const b = inputState.beta;
  // ρ₃ |ψ⟩
  const v0 = cAdd(cMul(rho3[0][0], a), cMul(rho3[0][1], b));
  const v1 = cAdd(cMul(rho3[1][0], a), cMul(rho3[1][1], b));
  // ⟨ψ| (ρ₃ |ψ⟩)
  const overlap = cAdd(cMul(cConj(a), v0), cMul(cConj(b), v1));
  return Math.min(1, Math.max(0, overlap.re));
}

export function runTeleportationProtocol(
  rawInput: QubitState,
  options: { seed?: number; forcedBranch?: TeleportationOutcomeBits } = {},
): TeleportationResult {
  const inputState = normalizeQubitState(rawInput.alpha, rawInput.beta);
  const zero = createBasisPresetState('0');

  // Stage 0/1: |ψ⟩₁ ⊗ |0⟩₂ ⊗ |0⟩₃
  const stage1State = createProductThreeQubitState(inputState, zero, zero);

  // Stage 2: Prepare |Φ⁺⟩₂₃ via H(q2) followed by CNOT(q2→q3)
  const afterH2 = applySingleQubitGate3(stage1State, 2, 'H');
  const stage2State = applyCnot3(afterH2, 2, 3);

  // Stage 3: Bell-basis preparation on sender's qubits: CNOT(q1→q2), then H(q1)
  const afterCnot12 = applyCnot3(stage2State, 1, 2);
  const stage3State = applySingleQubitGate3(afterCnot12, 1, 'H');

  const bellMeasurementMarginal = computeTwoQubitMarginal(stage3State, 1, 2);

  // Stage 4: Bell measurement on (q1, q2)
  let measuredBits: TeleportationOutcomeBits;
  let stage4State: ThreeQubitAmplitudes;
  if (options.forcedBranch) {
    measuredBits = options.forcedBranch;
    stage4State = collapseToSpecificBranch(stage3State, measuredBits);
  } else {
    const m = measureThreeQubitSubsystem(stage3State, [1, 2], options.seed);
    measuredBits = m.outcomeBits as TeleportationOutcomeBits;
    stage4State = m.collapsedState;
  }

  const bit1Qubit1: 0 | 1 = measuredBits[0] === '1' ? 1 : 0;
  const bit2Qubit2: 0 | 1 = measuredBits[1] === '1' ? 1 : 0;

  // Stage 5: Classical communication & conditional corrections on Qubit 3
  // Apply X^{m₂} first, then Z^{m₁}
  let stage5State = stage4State;
  const appliedCorrections: string[] = [];
  if (bit2Qubit2 === 1) {
    stage5State = applySingleQubitGate3(stage5State, 3, 'X');
    appliedCorrections.push('X(q3)');
  }
  if (bit1Qubit1 === 1) {
    stage5State = applySingleQubitGate3(stage5State, 3, 'Z');
    appliedCorrections.push('Z(q3)');
  }
  if (appliedCorrections.length === 0) {
    appliedCorrections.push('I(q3) (No correction needed)');
  }

  // Stage 6: Trace out Qubits 1 & 2 and verify receiver fidelity
  const receiverDensityMatrix = computeReducedSingleQubitDensityMatrix(
    stage5State,
    3,
  );
  const receiverAnalysis = analyzeReducedDensityMatrix(receiverDensityMatrix);
  const fidelityWithInput = computePureToReducedFidelity(
    inputState,
    receiverDensityMatrix,
  );

  const stages: TeleportationStageSnapshot[] = [
    {
      stageIndex: 0,
      title: 'Stage 1: Input State |ψ⟩₁',
      description:
        'Sender holds unknown input state |ψ⟩₁ = α|0⟩ + β|1⟩ on Qubit 1; Qubits 2 & 3 start in |00⟩.',
      state: stage1State,
      probabilities: computeThreeQubitProbabilities(stage1State),
    },
    {
      stageIndex: 1,
      title: 'Stage 2: Entangled Resource |Φ⁺⟩₂₃',
      description:
        'H(q₂) followed by CNOT(q₂→q₃) prepares the shared Bell pair |Φ⁺⟩₂₃ = (|00⟩+|11⟩)/√2 between sender (q₂) and receiver (q₃).',
      state: stage2State,
      probabilities: computeThreeQubitProbabilities(stage2State),
    },
    {
      stageIndex: 2,
      title: 'Stage 3: Bell-Basis Preparation',
      description:
        'Sender applies CNOT(q₁→q₂) and H(q₁) to rotate the joint (q₁, q₂) state into the Bell basis.',
      state: stage3State,
      probabilities: computeThreeQubitProbabilities(stage3State),
    },
    {
      stageIndex: 3,
      title: 'Stage 4: Bell Measurement (q₁, q₂)',
      description: `Sender measures (q₁, q₂) in the computational basis, obtaining classical bits m₁m₂ = ${measuredBits} (consuming the original q₁ state).`,
      state: stage4State,
      probabilities: computeThreeQubitProbabilities(stage4State),
    },
    {
      stageIndex: 4,
      title: 'Stage 5: Classical Message & Correction',
      description: `Sender transmits classical bits (${bit1Qubit1}, ${bit2Qubit2}) to receiver, who applies ${appliedCorrections.join(' → ')} on Qubit 3.`,
      state: stage5State,
      probabilities: computeThreeQubitProbabilities(stage5State),
    },
    {
      stageIndex: 5,
      title: 'Stage 6: Receiver Verification',
      description: `Tracing out (q₁, q₂) yields ρ₃ with purity ${receiverAnalysis.purity.toFixed(4)} and fidelity F = ⟨ψ|ρ₃|ψ⟩ = ${fidelityWithInput.toFixed(6)}.`,
      state: stage5State,
      probabilities: computeThreeQubitProbabilities(stage5State),
    },
  ];

  return {
    inputState,
    stages,
    bellMeasurementMarginal,
    measuredBits,
    bit1Qubit1,
    bit2Qubit2,
    appliedCorrections,
    receiverDensityMatrix,
    receiverAnalysis,
    fidelityWithInput,
  };
}
