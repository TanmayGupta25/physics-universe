import { Activity } from 'lucide-react';
import {
  areStatesEquivalentUpToGlobalPhase,
  type Complex,
  computeMeasurementProbabilities,
  formatGateLabel,
  stateNormSquared,
  stateToBlochVector,
} from '../simulation/calculations/quantumInformation';
import { useQuantumInfoStore } from '../state/quantumInfoStore';
import { MathFormula } from './MathFormula';
import { MixedChshDiagnostics } from './MixedChshDiagnostics';
import { QuantumAlgorithmsDiagnostics } from './QuantumAlgorithmsDiagnostics';
import { QuantumEntanglementDiagnostics } from './QuantumEntanglementDiagnostics';
import { ThreeQubitDiagnostics } from './ThreeQubitDiagnostics';

function formatComplexTex(z: Complex): string {
  const re = Math.abs(z.re) < 1e-6 ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-6 ? 0 : z.im;
  if (im === 0) return re.toFixed(3);
  if (re === 0) return `${im.toFixed(3)}i`;
  const sign = im >= 0 ? '+' : '-';
  return `${re.toFixed(3)} ${sign} ${Math.abs(im).toFixed(3)}i`;
}

export function QuantumInfoDiagnostics() {
  const labMode = useQuantumInfoStore((s) => s.labMode);
  const currentState = useQuantumInfoStore((s) => s.currentState);
  const preparedState = useQuantumInfoStore((s) => s.preparedState);
  const lastAppliedGate = useQuantumInfoStore((s) => s.lastAppliedGate);

  if (labMode === 'algorithms') {
    return <QuantumAlgorithmsDiagnostics />;
  }
  if (labMode === 'three-qubit') {
    return <ThreeQubitDiagnostics />;
  }
  if (labMode === 'mixed-chsh') {
    return <MixedChshDiagnostics />;
  }
  if (labMode === 'two-qubit') {
    return <QuantumEntanglementDiagnostics />;
  }

  const norm2 = stateNormSquared(currentState);
  const bloch = stateToBlochVector(currentState);
  const probs = computeMeasurementProbabilities(currentState);
  const equivToPrepared = areStatesEquivalentUpToGlobalPhase(
    currentState,
    preparedState
  );

  const stateLatex = `|\\psi\\rangle = \\begin{pmatrix} ${formatComplexTex(currentState.alpha)} \\\\ ${formatComplexTex(currentState.beta)} \\end{pmatrix}`;

  const gateLatex = lastAppliedGate
    ? `${formatGateLabel(lastAppliedGate.gateId, lastAppliedGate.angleRad)} = \\begin{pmatrix} ${formatComplexTex(lastAppliedGate.matrix[0][0])} & ${formatComplexTex(lastAppliedGate.matrix[0][1])} \\\\ ${formatComplexTex(lastAppliedGate.matrix[1][0])} & ${formatComplexTex(lastAppliedGate.matrix[1][1])} \\end{pmatrix}`
    : '';

  return (
    <section className="space-y-3 rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-cyan-400" />
          <span>Mathematical Inspector</span>
        </div>
        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
          Single-Qubit Exact
        </span>
      </div>

      {/* State Vector */}
      <div className="rounded border border-slate-800/80 bg-[#050810] px-2 py-1">
        <MathFormula latex={stateLatex} className="text-xs" />
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Normalization |α|²+|β|²</span>
          <span className="font-mono text-emerald-300">{norm2.toFixed(6)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Bloch (r_x, r_y, r_z)</span>
          <span className="font-mono text-sky-300">
            ({bloch.rx.toFixed(3)}, {bloch.ry.toFixed(3)}, {bloch.rz.toFixed(3)})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Bloch |r| / (θ, φ)</span>
          <span className="font-mono text-slate-200">
            {bloch.magnitude.toFixed(4)} / ({((bloch.thetaRad * 180) / Math.PI).toFixed(1)}°,{' '}
            {((bloch.phiRad * 180) / Math.PI).toFixed(1)}°)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">P(0) / P(1)</span>
          <span className="font-mono text-cyan-300">
            {(probs.p0 * 100).toFixed(2)}% / {(probs.p1 * 100).toFixed(2)}%
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Equiv. to Prepared (mod phase)</span>
          <span className="font-mono text-indigo-300">
            {equivToPrepared ? 'Yes (|⟨ψ|ψ₀⟩|=1)' : 'No'}
          </span>
        </div>
      </div>

      {/* Selected / Last Applied Gate Matrix & Unitarity Error */}
      {lastAppliedGate && (
        <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Last Gate Matrix
          </div>
          <div className="rounded border border-slate-800/80 bg-[#050810] px-2 py-1">
            <MathFormula latex={gateLatex} className="text-xs" />
          </div>
          <div className="flex justify-between text-[11px]">
            <span className="text-slate-400">Unitarity ||U†U − I||_F</span>
            <span className="font-mono text-emerald-300">
              {lastAppliedGate.unitarityError.toExponential(2)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
