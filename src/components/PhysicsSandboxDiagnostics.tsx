import { usePhysicsSandboxStore } from '../state/physicsSandboxStore';

export function PhysicsSandboxDiagnostics() {
  const { result } = usePhysicsSandboxStore();

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        Sandbox Solver Diagnostics
      </div>
      <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5 font-mono text-[10px] text-emerald-300">
        {result.engineSource}
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">{result.primaryLabel}</div>
          <div className="text-sky-300">{result.primaryValue}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">{result.secondaryLabel}</div>
          <div className="text-amber-300">{result.secondaryValue}</div>
        </div>
      </div>
      {result.energyDriftRel !== null && (
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5 font-mono text-[10px]">
          <span className="text-slate-400">Relative Energy Change ΔE/E₀: </span>
          <span className="text-pink-300">{result.energyDriftRel.toExponential(2)}</span>
        </div>
      )}
    </section>
  );
}
