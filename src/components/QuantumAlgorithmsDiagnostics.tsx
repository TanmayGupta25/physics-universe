import { Terminal } from 'lucide-react';
import { DEFAULT_RESOURCE_POLICY } from '../simulation/calculations/quantumSimulator';
import {
  getSimMemorySummary,
  useQuantumAlgorithmsStore,
} from '../state/quantumAlgorithmsStore';
import { MathFormula } from './MathFormula';

export function QuantumAlgorithmsDiagnostics() {
  const activeTab = useQuantumAlgorithmsStore((s) => s.activeTab);
  const simNumQubits = useQuantumAlgorithmsStore((s) => s.simNumQubits);
  const simExecution = useQuantumAlgorithmsStore((s) => s.simExecution);
  const deutschResult = useQuantumAlgorithmsStore((s) => s.deutschResult);
  const bvResult = useQuantumAlgorithmsStore((s) => s.bvResult);
  const groverResult = useQuantumAlgorithmsStore((s) => s.groverResult);
  const qftResult = useQuantumAlgorithmsStore((s) => s.qftResult);

  return (
    <div className="space-y-3 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Terminal className="h-3.5 w-3.5 text-cyan-400" />
          Algorithms &amp; Simulator Inspector
        </div>
        <span className="rounded border border-cyan-500/35 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-cyan-300">
          Classical Sim
        </span>
      </div>

      {activeTab === 'simulator' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-400">Register Size / Limit</span>
            <span className="font-mono text-cyan-300">
              {simNumQubits} / {DEFAULT_RESOURCE_POLICY.maxQubits} qubits
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">State-Vector Memory</span>
            <span className="font-mono text-slate-200">
              {getSimMemorySummary(simNumQubits)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Norm Σ|aₓ|² / Exec Time</span>
            <span className="font-mono text-emerald-300">
              {simExecution.normSquared.toFixed(6)} /{' '}
              {simExecution.executionTimeMs.toFixed(2)} ms
            </span>
          </div>
        </div>
      )}

      {activeTab === 'deutsch' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex="U_f|x,y\rangle = |x, y \oplus f(x)\rangle" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">P(q₁=0) / P(q₁=1)</span>
            <span className="font-mono text-cyan-300">
              {(deutschResult.pQubit1Zero * 100).toFixed(1)}% /{' '}
              {(deutschResult.pQubit1One * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Oracle Classification</span>
            <span className="font-mono uppercase text-emerald-300">
              {deutschResult.classification}
            </span>
          </div>
        </div>
      )}

      {activeTab === 'bv' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex="f_s(x) = s \cdot x \pmod 2" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Hidden / Recovered</span>
            <span className="font-mono text-emerald-300">
              {bvResult.hiddenBits} / {bvResult.recoveredBits}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Exact Target Probability</span>
            <span className="font-mono text-cyan-300">
              {bvResult.exactTargetProbability.toFixed(6)}
            </span>
          </div>
        </div>
      )}

      {activeTab === 'grover' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex="P(r) = \sin^2\!\left((2r+1)\arcsin\!\frac{1}{\sqrt{N}}\right)" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Simulated vs Theory</span>
            <span className="font-mono text-emerald-300">
              {(groverResult.simulatedSuccessProb * 100).toFixed(2)}% vs{' '}
              {(groverResult.theoreticalSuccessProb * 100).toFixed(2)}%
            </span>
          </div>
        </div>
      )}

      {activeTab === 'qft' && (
        <div className="space-y-1.5 text-[11px]">
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex="\mathrm{QFT}|x\rangle = \frac{1}{\sqrt{N}}\sum_{y=0}^{N-1} e^{2\pi ixy/N}|y\rangle" />
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Direct DFT Max Error</span>
            <span className="font-mono text-cyan-300">
              {qftResult.dftMaxError !== null
                ? qftResult.dftMaxError.toExponential(2)
                : 'N/A (round-trip)'}
            </span>
          </div>
        </div>
      )}

      <p className="text-[10px] leading-relaxed text-slate-400">
        Simulated classically on a laptop CPU using O(2ⁿ) local gate updates over
        Float64Array state vectors (max {DEFAULT_RESOURCE_POLICY.maxQubits} qubits).
      </p>
    </div>
  );
}
