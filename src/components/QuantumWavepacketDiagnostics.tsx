import { Activity } from 'lucide-react';
import {
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  NM_TO_METERS,
} from '../simulation/calculations/quantumWell';
import { useQuantumStore } from '../state/quantumStore';

export function QuantumWavepacketDiagnostics() {
  const wpState = useQuantumStore((s) => s.wpState);
  const wpRevision = useQuantumStore((s) => s.wpRevision);
  void wpRevision;

  const { params, dxMeters, diagnostics } = wpState;
  const centralKinEv = diagnostics.centralKineticEnergyJ / ELEMENTARY_CHARGE_C;
  const totalEnergyEv = diagnostics.totalEnergyExpectationJ / ELEMENTARY_CHARGE_C;
  const massMe = params.massKg / ELECTRON_MASS_KG;

  const energyDriftStr =
    diagnostics.energyDriftRelative !== null
      ? `${(diagnostics.energyDriftRelative * 100).toExponential(2)}%`
      : 'N/A (⟨H⟩ ≈ 0)';

  return (
    <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-indigo-400" />
          <span>Wavepacket TDSE Diagnostics</span>
        </div>
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${
            diagnostics.status === 'nominal'
              ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {diagnostics.status === 'nominal' ? 'Numerical TDSE' : 'Halted'}
        </span>
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Time t / Steps</span>
          <span className="font-mono text-sky-300">
            {(diagnostics.timeSeconds * 1e15).toFixed(2)} fs ({diagnostics.stepCount})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Grid N / Δx</span>
          <span className="font-mono text-slate-200">
            {params.gridSize} / {(dxMeters / NM_TO_METERS).toFixed(4)} nm
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Time Step Δt</span>
          <span className="font-mono text-slate-200">
            {(params.dtSeconds * 1e15).toFixed(2)} fs
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Mass / k₀</span>
          <span className="font-mono text-slate-200">
            {massMe.toFixed(1)} mₑ / {(params.k0PerMeter * NM_TO_METERS).toFixed(2)} nm⁻¹
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Central Kinetic E₀</span>
          <span className="font-mono text-cyan-300">{centralKinEv.toFixed(3)} eV</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Expectation ⟨H⟩</span>
          <span className="font-mono text-sky-300">
            {totalEnergyEv.toFixed(3)} eV (Δ: {energyDriftStr})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Norm ∫|ψ|²dx (Drift)</span>
          <span className="font-mono text-emerald-300">
            {diagnostics.norm.toFixed(5)} ({diagnostics.normDrift.toExponential(1)})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Boundary Absorbed</span>
          <span className="font-mono text-slate-300">
            {params.useAbsorber
              ? `${(diagnostics.absorbedProbability * 100).toFixed(2)}%`
              : 'Off (Periodic)'}
          </span>
        </div>

        {params.potentialType === 'barrier' && (
          <div className="mt-1.5 space-y-1 border-t border-slate-800/80 pt-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Scattering Phase</span>
              <span className="font-mono text-amber-300">
                {diagnostics.scatteringPhase}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">P_left / P_bar / P_right</span>
              <span className="font-mono text-slate-200">
                {(diagnostics.leftProbability * 100).toFixed(1)}% /{' '}
                {(diagnostics.interactionProbability * 100).toFixed(1)}% /{' '}
                {(diagnostics.rightProbability * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {params.useAbsorber && (
        <p className="mt-2 border-t border-slate-800/80 pt-1.5 text-[10px] leading-relaxed text-slate-500">
          With the Complex Absorbing Potential (CAP) active, outgoing waves are smoothly
          damped at edges to prevent periodic wrap-around, reducing norm and ⟨H⟩.
        </p>
      )}
    </section>
  );
}
