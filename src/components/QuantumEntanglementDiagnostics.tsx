import { Activity } from 'lucide-react';
import {
  analyzeReducedDensityMatrix,
  classifyPureEntanglement,
  computeBellCorrelations,
  computePureStateConcurrence,
  computeReducedDensityMatrices,
  twoQubitNormSquared,
  type Matrix2x2,
} from '../simulation/calculations/quantumEntanglement';
import type { Complex } from '../simulation/calculations/quantumInformation';
import { useQuantumEntanglementStore } from '../state/quantumEntanglementStore';
import { MathFormula } from './MathFormula';

function fmtComplexLatex(z: Complex): string {
  const re = Math.abs(z.re) < 1e-4 ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-4 ? 0 : z.im;
  if (im === 0) return re.toFixed(3);
  if (re === 0) return `${im.toFixed(3)}i`;
  const sign = im >= 0 ? '+' : '-';
  return `${re.toFixed(3)}${sign}${Math.abs(im).toFixed(3)}i`;
}

function matrix2x2Latex(m: Matrix2x2): string {
  return `\\begin{pmatrix} ${fmtComplexLatex(m[0][0])} & ${fmtComplexLatex(m[0][1])} \\\\ ${fmtComplexLatex(m[1][0])} & ${fmtComplexLatex(m[1][1])} \\end{pmatrix}`;
}

export function QuantumEntanglementDiagnostics() {
  const currentState = useQuantumEntanglementStore((s) => s.currentState);
  const lastOpLabel = useQuantumEntanglementStore((s) => s.lastOpLabel);
  const lastUnitarityError = useQuantumEntanglementStore((s) => s.lastUnitarityError);

  const norm2 = twoQubitNormSquared(currentState);
  const concurrence = computePureStateConcurrence(currentState);
  const entClass = classifyPureEntanglement(concurrence);
  const { rho1, rho2 } = computeReducedDensityMatrices(currentState);
  const a1 = analyzeReducedDensityMatrix(rho1);
  const a2 = analyzeReducedDensityMatrix(rho2);
  const corr = computeBellCorrelations(currentState);

  const stateLatex = `|\\psi\\rangle = \\begin{pmatrix} ${fmtComplexLatex(currentState.alpha)} \\\\ ${fmtComplexLatex(currentState.beta)} \\\\ ${fmtComplexLatex(currentState.gamma)} \\\\ ${fmtComplexLatex(currentState.delta)} \\end{pmatrix}`;

  return (
    <div className="space-y-3 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-cyan-400" />
          Two-Qubit Entanglement Inspector
        </div>
        <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
          Pure Global State
        </span>
      </div>

      <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-2 text-center">
        <MathFormula latex={stateLatex} />
      </div>

      <div className="space-y-1.5 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Global Norm |α|²+|β|²+|γ|²+|δ|²</span>
          <span className="font-mono text-emerald-300">{norm2.toFixed(6)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Pure-State Concurrence C</span>
          <span className="font-mono text-cyan-300">
            {concurrence.toFixed(4)} ({entClass})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Entropy S(ρ₁) = S(ρ₂)</span>
          <span className="font-mono text-indigo-300">
            {a1.vonNeumannEntropyBits.toFixed(4)} bits
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">⟨XX⟩ / ⟨YY⟩ / ⟨ZZ⟩</span>
          <span className="font-mono text-slate-200">
            {corr.xx.toFixed(2)} / {corr.yy.toFixed(2)} / {corr.zz.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Last Op ({lastOpLabel})</span>
          <span className="font-mono text-emerald-300">
            ||U†U−I||={lastUnitarityError.toExponential(1)}
          </span>
        </div>
      </div>

      {/* Reduced Density Matrices */}
      <div className="space-y-2 border-t border-slate-800/80 pt-2.5 text-[11px]">
        <div>
          <div className="mb-1 flex justify-between font-mono text-[10px] text-sky-300">
            <span>Reduced ρ₁ = Tr₂(ρ) = AA†</span>
            <span>Purity Tr(ρ₁²) = {a1.purity.toFixed(4)}</span>
          </div>
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex={`\\rho_1 = ${matrix2x2Latex(rho1)}`} />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
            <span>λ = ({a1.eigenvalues[0].toFixed(3)}, {a1.eigenvalues[1].toFixed(3)})</span>
            <span>r₁ = ({a1.blochVector.rx.toFixed(2)}, {a1.blochVector.ry.toFixed(2)}, {a1.blochVector.rz.toFixed(2)})</span>
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between font-mono text-[10px] text-pink-300">
            <span>Reduced ρ₂ = Tr₁(ρ) = AᵀA*</span>
            <span>Purity Tr(ρ₂²) = {a2.purity.toFixed(4)}</span>
          </div>
          <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
            <MathFormula latex={`\\rho_2 = ${matrix2x2Latex(rho2)}`} />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
            <span>Tr={a2.trace.toFixed(3)} • HermErr={a2.hermiticityError.toExponential(1)}</span>
            <span>|r₂| = {a2.blochVector.magnitude.toFixed(3)}</span>
          </div>
        </div>

        <p className="text-[10px] leading-relaxed text-slate-400">
          Note: C = 2|αδ−βγ| and S(ρ₁) apply to globally pure two-qubit states. Interior
          reduced Bloch vectors (|rᵢ| &lt; 1) indicate mixed subsystem states caused by
          entanglement, not classical noise on the global state.
        </p>
      </div>
    </div>
  );
}
