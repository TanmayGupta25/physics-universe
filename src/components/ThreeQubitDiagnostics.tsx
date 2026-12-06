import { Cpu } from 'lucide-react';
import {
  analyzeThreeQubitReducedStates,
  computeThreeQubitPauliExpectation,
  threeQubitNormSquared,
} from '../simulation/calculations/quantumThreeQubit';
import { useQuantumThreeQubitStore } from '../state/quantumThreeQubitStore';
import { MathFormula } from './MathFormula';

export function ThreeQubitDiagnostics() {
  const subTab = useQuantumThreeQubitStore((s) => s.subTab);
  const amps = useQuantumThreeQubitStore((s) => s.amps);
  const stateLabel = useQuantumThreeQubitStore((s) => s.stateLabel);
  const qecResult = useQuantumThreeQubitStore((s) => s.qecResult);
  const tpResult = useQuantumThreeQubitStore((s) => s.tpResult);

  const norm2 = threeQubitNormSquared(amps);
  const reduced = analyzeThreeQubitReducedStates(amps);
  const xxx = computeThreeQubitPauliExpectation(amps, 'X', 'X', 'X');
  const zzz = computeThreeQubitPauliExpectation(amps, 'Z', 'Z', 'Z');

  return (
    <div className="space-y-3 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Cpu className="h-3.5 w-3.5 text-cyan-400" />
          Three-Qubit, QEC &amp; Teleportation Inspector
        </div>
        <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-cyan-300">
          3 Qubits (ℂ⁸)
        </span>
      </div>

      {subTab === 'three-qubit' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="font-medium text-sky-200">{stateLabel}</div>
          <div className="flex justify-between">
            <span className="text-slate-400">Normalization Σ|aₖ|²</span>
            <span className="font-mono text-emerald-300">{norm2.toFixed(6)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Reduced Purities Tr(ρ₁², ρ₂², ρ₃²)</span>
            <span className="font-mono text-cyan-300">
              {reduced.q1.purity.toFixed(2)} / {reduced.q2.purity.toFixed(2)} /{' '}
              {reduced.q3.purity.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">⟨X₁X₂X₃⟩ / ⟨Z₁Z₂Z₃⟩</span>
            <span className="font-mono text-indigo-300">
              {xxx.toFixed(3)} / {zzz.toFixed(3)}
            </span>
          </div>
        </div>
      )}

      {subTab === 'qec' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex="|\psi_L\rangle = \alpha|000\rangle + \beta|111\rangle" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Error Injected</span>
            <span className="font-mono text-amber-300">{qecResult.injectedError}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Stabilizers (S₁, S₂)</span>
            <span className="font-mono text-cyan-300">
              ({qecResult.syndrome.s1 > 0 ? '+1' : '−1'},{' '}
              {qecResult.syndrome.s2 > 0 ? '+1' : '−1'})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Recovery &amp; Fidelity</span>
            <span className="font-mono text-emerald-300">
              {qecResult.syndrome.recommendedRecovery} • F={qecResult.fidelityWithEncoded.toFixed(6)}
            </span>
          </div>
        </div>
      )}

      {subTab === 'teleportation' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex="F = \langle\psi|\rho_3^{\mathrm{corr}}|\psi\rangle" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Classical Bits (m₁, m₂)</span>
            <span className="font-mono text-amber-300">{tpResult.measuredBits}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Receiver Purity Tr(ρ₃²)</span>
            <span className="font-mono text-cyan-300">
              {tpResult.receiverAnalysis.purity.toFixed(4)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Teleportation Fidelity F</span>
            <span className="font-mono text-emerald-300">
              {tpResult.fidelityWithInput.toFixed(6)}
            </span>
          </div>
        </div>
      )}

      <p className="text-[10px] leading-relaxed text-slate-400">
        <strong>Key Terms:</strong> <em>Syndrome</em> = stabilizer parity outcomes
        detecting errors without collapsing logical α, β. <em>Partial trace</em> =
        averaging out partner qubits to obtain ρᵢ. <em>Fidelity</em> = overlap F ∈ [0,1]
        between target and recovered states.
      </p>
    </div>
  );
}
