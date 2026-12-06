import { Activity } from 'lucide-react';
import {
  computeInfiniteWellEnergyJ,
  computeIntervalProbability,
  joulesToEv,
  NM_TO_METERS,
} from '../simulation/calculations/quantumWell';
import { getEffectiveMassKg, useQuantumStore } from '../state/quantumStore';

export function QuantumDiagnosticsSection() {
  const quantumNumber = useQuantumStore((s) => s.quantumNumber);
  const widthNm = useQuantumStore((s) => s.widthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const intervalANm = useQuantumStore((s) => s.intervalANm);
  const intervalBNm = useQuantumStore((s) => s.intervalBNm);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const widthMeters = widthNm * NM_TO_METERS;

  const energyJ = computeInfiniteWellEnergyJ(quantumNumber, massKg, widthMeters);
  const energyEv = joulesToEv(energyJ);
  const groundEnergyEv = joulesToEv(
    computeInfiniteWellEnergyJ(1, massKg, widthMeters)
  );
  const intervalProb = computeIntervalProbability(
    intervalANm * NM_TO_METERS,
    intervalBNm * NM_TO_METERS,
    quantumNumber,
    widthMeters
  );

  return (
    <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span>Quantum State Diagnostics</span>
        </div>
        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
          Exact Analytical
        </span>
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Particle</span>
          <span className="font-mono text-slate-200">
            {particlePreset === 'electron'
              ? 'Electron (1.00 mₑ)'
              : `Custom (${massMultiplierMe.toFixed(2)} mₑ)`}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Mass (m)</span>
          <span className="font-mono text-slate-200">
            {massKg.toExponential(3)} kg
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Box Width (L)</span>
          <span className="font-mono text-slate-200">{widthNm.toFixed(2)} nm</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Quantum State (n)</span>
          <span className="font-mono text-sky-300">
            n = {quantumNumber} ({quantumNumber === 1 ? 'Ground' : 'Excited'})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Energy E_{quantumNumber} (J)</span>
          <span className="font-mono text-slate-200">
            {energyJ.toExponential(3)} J
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Energy E_{quantumNumber} (eV)</span>
          <span className="font-mono text-sky-300">
            {energyEv >= 0.01 ? `${energyEv.toPrecision(4)} eV` : `${energyEv.toExponential(3)} eV`}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Ground Energy E₁</span>
          <span className="font-mono text-slate-200">
            {groundEnergyEv >= 0.01
              ? `${groundEnergyEv.toPrecision(4)} eV`
              : `${groundEnergyEv.toExponential(3)} eV`}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Normalization ∫|ψ|²dx</span>
          <span className="font-mono text-emerald-300">1.0000 (Exact)</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">
            P([{intervalANm.toFixed(2)}, {intervalBNm.toFixed(2)}] nm)
          </span>
          <span className="font-mono text-cyan-300">
            {intervalProb.valid
              ? `${intervalProb.probability.toFixed(4)} (${intervalProb.percentage.toFixed(2)}%)`
              : 'Invalid interval'}
          </span>
        </div>
      </div>
    </section>
  );
}
