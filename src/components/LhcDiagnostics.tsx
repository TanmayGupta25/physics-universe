import {
  LHC_SCENARIOS,
} from '../simulation/calculations/lhcSimulationEngine';
import { useLhcStore } from '../state/lhcStore';

export function LhcDiagnostics() {
  const { scenarioId, metrics, currentEvent, collisionStage } = useLhcStore();
  const spec = LHC_SCENARIOS[scenarioId];

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        LHC &amp; Event Diagnostics
      </div>
      <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5 font-mono text-[10px] text-slate-300">
        {spec.label} · √s = {spec.centerOfMassTeV.toFixed(1)} TeV
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Beam Energy</div>
          <div className="text-sky-300">{spec.beamEnergyTeV.toFixed(1)} TeV</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Dipole Field</div>
          <div className="text-cyan-300">{metrics.dipoleFieldT.toFixed(2)} T</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Lorentz γ</div>
          <div className="text-emerald-300">{metrics.lorentzGamma.toFixed(0)}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Collision Stage</div>
          <div className="text-amber-300">{collisionStage} / 6</div>
        </div>
      </div>
      <div className="rounded border border-amber-500/30 bg-amber-500/10 p-1.5 font-mono text-[10px]">
        <div className="text-amber-200">{currentEvent.title}</div>
        <div className="mt-0.5 text-slate-200">
          Reconstructed M_inv: <span className="text-emerald-300">{currentEvent.invariantMassGeV.toFixed(2)} GeV/c²</span>
        </div>
        <div className="text-[9px] text-slate-400">Illustrative synthetic event record</div>
      </div>
    </section>
  );
}
