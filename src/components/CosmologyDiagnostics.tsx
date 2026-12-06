import { useCosmologyStore } from '../state/cosmologyStore';

export function CosmologyDiagnostics() {
  const { params, summary } = useCosmologyStore();

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        Cosmology Diagnostics
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Age Today t₀</div>
          <div className="text-sky-300">
            {summary.ageTodayGyr !== null ? `${summary.ageTodayGyr.toFixed(2)} Gyr` : 'Unbounded (dS)'}
          </div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Hubble Time 1/H₀</div>
          <div className="text-slate-200">{summary.hubbleTimeGyr.toFixed(2)} Gyr</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Lookback t_L(z)</div>
          <div className="text-emerald-300">{summary.lookbackTimeGyr.toFixed(2)} Gyr</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Comoving χ(z)</div>
          <div className="text-amber-300">{summary.comovingDistanceMpc.toFixed(0)} Mpc</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Critical ρ_c</div>
          <div className="text-pink-300">{summary.criticalDensityKgM3.toExponential(2)}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Ω_m / Ω_Λ</div>
          <div className="text-slate-200">
            {params.omegaM.toFixed(2)} / {params.omegaLambda.toFixed(2)}
          </div>
        </div>
      </div>
    </section>
  );
}
