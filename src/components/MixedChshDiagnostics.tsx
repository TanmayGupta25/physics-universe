import { ShieldCheck } from 'lucide-react';
import { evaluateChshExperiment } from '../simulation/calculations/chshBell';
import {
  analyzeDensityMatrix,
  computeMixedStateConcurrence,
} from '../simulation/calculations/quantumDensityMatrix';
import { classifyPureEntanglement } from '../simulation/calculations/quantumEntanglement';
import { useQuantumDensityStore } from '../state/quantumDensityStore';
import { MathFormula } from './MathFormula';

export function MixedChshDiagnostics() {
  const rho = useQuantumDensityStore((s) => s.rho);
  const stateLabel = useQuantumDensityStore((s) => s.stateLabel);
  const chshAnglesDeg = useQuantumDensityStore((s) => s.chshAnglesDeg);

  const analysis = analyzeDensityMatrix(rho);
  const concurrence = computeMixedStateConcurrence(rho);
  const entClass = classifyPureEntanglement(concurrence);
  const chsh = evaluateChshExperiment(rho, chshAnglesDeg);

  const rhoDiagLatex = `\\rho = \\begin{pmatrix} ${rho[0][0].re.toFixed(2)} & \\cdots & ${rho[0][3].re.toFixed(2)} \\\\ \\vdots & \\ddots & \\vdots \\\\ ${rho[3][0].re.toFixed(2)} & \\cdots & ${rho[3][3].re.toFixed(2)} \\end{pmatrix}`;

  return (
    <div className="space-y-3 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
          Density &amp; CHSH Inspector
        </div>
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${
            analysis.isPure
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
          }`}
        >
          {analysis.isPure ? 'Pure Global' : 'Mixed Global'}
        </span>
      </div>

      <div className="text-[11px] font-medium text-sky-200">{stateLabel}</div>

      <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-2 text-center">
        <MathFormula latex={rhoDiagLatex} />
      </div>

      <div className="space-y-1.5 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Trace / Hermiticity Err</span>
          <span className="font-mono text-emerald-300">
            {analysis.trace.toFixed(4)} / {analysis.hermiticityError.toExponential(1)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Global Purity Tr(ρ²)</span>
          <span className="font-mono text-cyan-300">{analysis.purity.toFixed(4)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Global Entropy S(ρ)</span>
          <span className="font-mono text-indigo-300">
            {analysis.vonNeumannEntropyBits.toFixed(4)} bits
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Wootters Concurrence C(ρ)</span>
          <span className="font-mono text-cyan-300">
            {concurrence.toFixed(4)} ({entClass})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Subsystem Purities Tr(ρ₁²) / Tr(ρ₂²)</span>
          <span className="font-mono text-slate-200">
            {analysis.reduced1.purity.toFixed(3)} / {analysis.reduced2.purity.toFixed(3)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">⟨XX⟩ / ⟨YY⟩ / ⟨ZZ⟩</span>
          <span className="font-mono text-slate-200">
            {analysis.pauliCorrelations.xx.toFixed(2)} /{' '}
            {analysis.pauliCorrelations.yy.toFixed(2)} /{' '}
            {analysis.pauliCorrelations.zz.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">CHSH |S| (Bound 2.000)</span>
          <span
            className={`font-mono font-semibold ${
              chsh.violatesClassical ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {chsh.absS.toFixed(4)} ({chsh.violatesClassical ? 'Violates' : 'Local'})
          </span>
        </div>
      </div>

      <p className="text-[10px] leading-relaxed text-slate-400">
        Wootters concurrence C(ρ) = max(0, √λ₁−√λ₂−√λ₃−√λ₄) is computed from the Hermitian
        positive-semidefinite matrix √ρ ρ̃ √ρ (valid for arbitrary pure or mixed two-qubit
        states).
      </p>
    </div>
  );
}
