import { Zap } from 'lucide-react';
import { evaluateElectrostaticField } from '../simulation/calculations/electromagnetism';
import { useElectromagnetismStore } from '../state/electromagnetismStore';

export function ElectromagnetismDiagnostics() {
  const charges = useElectromagnetismStore((s) => s.charges);
  const probeX = useElectromagnetismStore((s) => s.probeX);
  const probeY = useElectromagnetismStore((s) => s.probeY);
  const f = evaluateElectrostaticField(charges, probeX, probeY, 0.08);

  return (
    <div className="space-y-2 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Zap className="h-3.5 w-3.5 text-cyan-400" />
          Electromagnetism Inspector
        </span>
        <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
          SI UNITS
        </span>
      </div>
      <div className="space-y-1 font-mono">
        <div className="flex justify-between"><span className="text-slate-400">Probe |E|</span><span className="text-sky-300">{f.magnitude.toFixed(1)} V/m</span></div>
        <div className="flex justify-between"><span className="text-slate-400">Scalar Potential V</span><span className="text-cyan-300">{f.potentialV.toFixed(1)} V</span></div>
      </div>
    </div>
  );
}
