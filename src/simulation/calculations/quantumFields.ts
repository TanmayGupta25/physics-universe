/**
 * Quantum Fields Explorer — Educational Mode-Discretized Model (ħ = c = 1).
 *
 * Explicitly scoped as a simplified free-field / Fock-mode educational model
 * (not an interacting lattice QFT path-integral or renormalization solver).
 */

export interface FieldModeSummary {
  modeIndex: number;
  k: number;
  omegaK: number;
  occupationN: number;
  zeroPointEnergy: number;
  excitationEnergy: number;
  totalModeEnergy: number;
}

export function computeKleinGordonMode(
  k: number,
  mass: number,
  occupationN: number,
): FieldModeSummary {
  if (!Number.isFinite(k) || !Number.isFinite(mass) || mass < 0) {
    throw new Error('Wavevector k must be finite and mass m >= 0.');
  }
  if (!Number.isInteger(occupationN) || occupationN < 0 || occupationN > 20) {
    throw new Error(`Occupation number n must be an integer in [0, 20] (got ${occupationN}).`);
  }
  const omegaK = Math.sqrt(k * k + mass * mass);
  const zeroPointEnergy = 0.5 * omegaK;
  const excitationEnergy = occupationN * omegaK;
  return {
    modeIndex: Math.round(k),
    k,
    omegaK,
    occupationN,
    zeroPointEnergy,
    excitationEnergy,
    totalModeEnergy: zeroPointEnergy + excitationEnergy,
  };
}

export function evaluateClassicalFieldWave(params: {
  amplitude: number;
  k: number;
  mass: number;
  t: number;
  xPoints?: number;
}): Array<{ x: number; phi: number }> {
  const omega = Math.sqrt(params.k * params.k + params.mass * params.mass);
  const count = params.xPoints ?? 64;
  const out: Array<{ x: number; phi: number }> = [];
  for (let i = 0; i <= count; i++) {
    const x = -Math.PI + (2 * Math.PI * i) / count;
    const phi = params.amplitude * Math.cos(params.k * x - omega * params.t);
    out.push({ x, phi });
  }
  return out;
}
