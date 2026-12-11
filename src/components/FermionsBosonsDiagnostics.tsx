import { STANDARD_MODEL_ZOO } from '../simulation/calculations/standardModelParticleData';
import { useParticleClassificationStore } from '../state/particleClassificationStore';

export function FermionsBosonsDiagnostics() {
  const selectedParticleId = useParticleClassificationStore((s) => s.selectedParticleId);
  const p = STANDARD_MODEL_ZOO.find((item) => item.id === selectedParticleId) ?? STANDARD_MODEL_ZOO[0];

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        Particle Classification Diagnostics
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Selected</div>
          <div className="text-sky-300">{p.symbol} ({p.name})</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Statistics</div>
          <div className="text-slate-200">{p.statistics}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Rest Mass</div>
          <div className="text-pink-300">{p.restMassDisplay}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Electric Charge</div>
          <div className="text-emerald-300">{p.electricCharge}</div>
        </div>
      </div>
    </section>
  );
}
