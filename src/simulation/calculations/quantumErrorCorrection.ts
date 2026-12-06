import {
  type QubitState,
  createBasisPresetState,
  normalizeQubitState,
} from './quantumInformation';
import {
  applyCnot3,
  applySingleQubitGate3,
  areThreeQubitStatesEquivalentUpToGlobalPhase,
  computeThreeQubitPauliExpectation,
  createProductThreeQubitState,
  threeQubitPureFidelity,
  type ThreeQubitAmplitudes,
} from './quantumThreeQubit';

/**
 * Three-Qubit Bit-Flip Repetition Code Engine.
 *
 * Logical encoding:
 *   |0_L⟩ = |000⟩,   |1_L⟩ = |111⟩
 *   |ψ_L⟩ = α|000⟩ + β|111⟩
 *
 * Stabilizers:
 *   S₁ = Z₁ Z₂ I₃,   S₂ = I₁ Z₂ Z₃
 *
 * Syndrome table:
 *   (S₁, S₂) = (+1, +1) -> No error
 *   (S₁, S₂) = (-1, +1) -> X₁ (bit-flip on Qubit 1)
 *   (S₁, S₂) = (-1, -1) -> X₂ (bit-flip on Qubit 2)
 *   (S₁, S₂) = (+1, -1) -> X₃ (bit-flip on Qubit 3)
 *
 * Scientific limitation:
 *   This computational-basis repetition code corrects a single X (bit-flip) error
 *   and does NOT protect against an isolated Z (phase-flip) error.
 */

export type QecErrorType = 'none' | 'X1' | 'X2' | 'X3' | 'Z1';
export type QecRecoveryAction = 'none' | 'X1' | 'X2' | 'X3';
export type StabilizerOutcome = 1 | -1;

export interface QecSyndromeResult {
  s1Expectation: number;
  s2Expectation: number;
  s1: StabilizerOutcome;
  s2: StabilizerOutcome;
  recommendedRecovery: QecRecoveryAction;
}

export interface QecProtocolResult {
  logicalInput: QubitState;
  initialProductState: ThreeQubitAmplitudes;
  encodedState: ThreeQubitAmplitudes;
  injectedError: QecErrorType;
  erroredState: ThreeQubitAmplitudes;
  syndrome: QecSyndromeResult;
  recoveredState: ThreeQubitAmplitudes;
  fidelityWithEncoded: number;
  isRecoveredUpToGlobalPhase: boolean;
}

export function encodeRepetitionCode(logicalInput: QubitState): {
  initialProductState: ThreeQubitAmplitudes;
  encodedState: ThreeQubitAmplitudes;
} {
  const normalized = normalizeQubitState(logicalInput.alpha, logicalInput.beta);
  const zero = createBasisPresetState('0');
  const initialProductState = createProductThreeQubitState(
    normalized,
    zero,
    zero,
  );
  // Standard encoding circuit: CNOT(1->2), then CNOT(1->3)
  const step1 = applyCnot3(initialProductState, 1, 2);
  const encodedState = applyCnot3(step1, 1, 3);
  return { initialProductState, encodedState };
}

export function injectQecError(
  encodedState: ThreeQubitAmplitudes,
  errorType: QecErrorType,
): ThreeQubitAmplitudes {
  switch (errorType) {
    case 'none':
      return encodedState;
    case 'X1':
      return applySingleQubitGate3(encodedState, 1, 'X');
    case 'X2':
      return applySingleQubitGate3(encodedState, 2, 'X');
    case 'X3':
      return applySingleQubitGate3(encodedState, 3, 'X');
    case 'Z1':
      return applySingleQubitGate3(encodedState, 1, 'Z');
  }
}

export function selectRepetitionRecovery(
  s1: StabilizerOutcome,
  s2: StabilizerOutcome,
): QecRecoveryAction {
  if (s1 === 1 && s2 === 1) return 'none';
  if (s1 === -1 && s2 === 1) return 'X1';
  if (s1 === -1 && s2 === -1) return 'X2';
  if (s1 === 1 && s2 === -1) return 'X3';
  throw new Error(`Invalid stabilizer syndrome (${s1}, ${s2}).`);
}

/**
 * Computes stabilizer eigenvalues S₁ = Z₁Z₂I₃ and S₂ = I₁Z₂Z₃ from the actual
 * three-qubit state without collapsing logical coherence between |000⟩ and |111⟩.
 */
export function measureRepetitionSyndromes(
  state: ThreeQubitAmplitudes,
  tolerance: number = 1e-6,
): QecSyndromeResult {
  const s1Exp = computeThreeQubitPauliExpectation(state, 'Z', 'Z', 'I');
  const s2Exp = computeThreeQubitPauliExpectation(state, 'I', 'Z', 'Z');

  if (
    Math.abs(Math.abs(s1Exp) - 1) > tolerance ||
    Math.abs(Math.abs(s2Exp) - 1) > tolerance
  ) {
    throw new Error(
      `State is not a sharp stabilizer eigenstate: ⟨S₁⟩=${s1Exp.toFixed(4)}, ⟨S₂⟩=${s2Exp.toFixed(4)}.`,
    );
  }

  const s1: StabilizerOutcome = s1Exp >= 0 ? 1 : -1;
  const s2: StabilizerOutcome = s2Exp >= 0 ? 1 : -1;

  return {
    s1Expectation: s1Exp,
    s2Expectation: s2Exp,
    s1,
    s2,
    recommendedRecovery: selectRepetitionRecovery(s1, s2),
  };
}

export function applyRepetitionRecovery(
  state: ThreeQubitAmplitudes,
  recovery: QecRecoveryAction,
): ThreeQubitAmplitudes {
  switch (recovery) {
    case 'none':
      return state;
    case 'X1':
      return applySingleQubitGate3(state, 1, 'X');
    case 'X2':
      return applySingleQubitGate3(state, 2, 'X');
    case 'X3':
      return applySingleQubitGate3(state, 3, 'X');
  }
}

export function runRepetitionQecProtocol(
  logicalInput: QubitState,
  errorType: QecErrorType,
): QecProtocolResult {
  const { initialProductState, encodedState } =
    encodeRepetitionCode(logicalInput);
  const erroredState = injectQecError(encodedState, errorType);
  const syndrome = measureRepetitionSyndromes(erroredState);
  const recoveredState = applyRepetitionRecovery(
    erroredState,
    syndrome.recommendedRecovery,
  );
  const fidelityWithEncoded = threeQubitPureFidelity(
    encodedState,
    recoveredState,
  );
  const isRecoveredUpToGlobalPhase =
    areThreeQubitStatesEquivalentUpToGlobalPhase(encodedState, recoveredState);

  return {
    logicalInput,
    initialProductState,
    encodedState,
    injectedError: errorType,
    erroredState,
    syndrome,
    recoveredState,
    fidelityWithEncoded,
    isRecoveredUpToGlobalPhase,
  };
}
