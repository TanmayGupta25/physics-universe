import { useGravitationalLensingStore } from '../state/gravitationalLensingStore';

export function GravitationalLensingDiagnostics() {
  const { solution } = useGravitationalLensingStore();

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        Lensing Diagnostics
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Einstein Radius θ_E</div>
          <div className="text-sky-300">{solution.einsteinRadiusArcsec.toFixed(3)}″</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Normalized u = β/θ_E</div>
          <div className="text-slate-200">{solution.normalizedBetaU.toFixed(3)}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Primary θ₊</div>
          <div className="text-emerald-300">{solution.thetaPlusArcsec.toFixed(3)}″</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Total Mag μ</div>
          <div className="text-amber-300">
            {solution.totalMagnification !== null ? `${solution.totalMagnification.toFixed(2)}×` : 'Ring Limit'}
          </div>
        </div>
      </div>
    </section>
  );
}
