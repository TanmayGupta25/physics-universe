import { Activity } from 'lucide-react';
import {
  createElectronTunnelingParams,
  solveRectangularBarrier,
} from '../simulation/calculations/quantumTunneling';
import { useQuantumStore } from '../state/quantumStore';

export function QuantumTunnelingDiagnostics() {
  const tunnelEnergyEv = useQuantumStore((s) => s.tunnelEnergyEv);
  const barrierHeightEv = useQuantumStore((s) => s.barrierHeightEv);
  const barrierWidthNm = useQuantumStore((s) => s.barrierWidthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);

  const massMult = particlePreset === 'electron' ? 1 : massMultiplierMe;
  const sol = solveRectangularBarrier(
    createElectronTunnelingParams(
      tunnelEnergyEv,
      barrierHeightEv,
      barrierWidthNm,
      massMult
    )
  );

  return (
    <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-cyan-400" />
          <span>Scattering Diagnostics</span>
        </div>
        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
          Exact + Flux Check
        </span>
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Scattering Regime</span>
          <span className="font-mono text-sky-300">{sol.regime}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Transmission (T)</span>
          <span className="font-mono text-cyan-300">
            {sol.transmissionCoeff.toExponential(4)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Numerical Flux (J_t/J_i)</span>
          <span className="font-mono text-slate-200">
            {sol.numericalFluxRatio.toExponential(4)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Reflection (R)</span>
          <span className="font-mono text-amber-300">
            {sol.reflectionCoeff.toFixed(6)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Flux Sum (R + T)</span>
          <span className="font-mono text-emerald-300">
            {(sol.reflectionCoeff + sol.transmissionCoeff).toFixed(8)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Outside Wavevector k</span>
          <span className="font-mono text-slate-200">
            {sol.kOutside.toExponential(3)} m⁻¹
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">
            {sol.regime === 'below-barrier' ? 'Decay Constant κ' : "Barrier Wavevector k'"}
          </span>
          <span className="font-mono text-slate-200">
            {sol.kappaOrKPrime.toExponential(3)} m⁻¹
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Incident Flux J_inc</span>
          <span className="font-mono text-slate-300">
            {sol.incidentFlux.toExponential(3)} m/s
          </span>
        </div>
      </div>
    </section>
  );
}
