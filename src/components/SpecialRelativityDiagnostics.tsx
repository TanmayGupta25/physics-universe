import { Compass } from 'lucide-react';
import { lorentzTransform } from '../simulation/calculations/specialRelativity';
import { useSpecialRelativityStore } from '../state/specialRelativityStore';
import { MathFormula } from './MathFormula';

export function SpecialRelativityDiagnostics() {
  const beta = useSpecialRelativityStore((s) => s.beta);
  const eventCt = useSpecialRelativityStore((s) => s.eventCt);
  const eventX = useSpecialRelativityStore((s) => s.eventX);
  const lt = lorentzTransform(eventCt, eventX, beta);

  return (
    <div className="space-y-2.5 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Compass className="h-3.5 w-3.5 text-cyan-400" />
          Relativity Diagnostics
        </span>
        <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
          EXACT ANALYTICAL
        </span>
      </div>

      <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-1.5 text-center">
        <MathFormula latex={`s^2 = (c\\Delta t)^2 - \\Delta x^2 = ${lt.intervalSquared.toFixed(3)}`} />
      </div>

      <div className="space-y-1 font-mono">
        <div className="flex justify-between">
          <span className="text-slate-400">Lorentz γ</span>
          <span className="text-cyan-300">{lt.gamma.toFixed(5)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Frame S′ (ct′, x′)</span>
          <span className="text-sky-300">
            ({lt.ctPrime.toFixed(3)}, {lt.xPrime.toFixed(3)})
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Interval Classification</span>
          <span className="uppercase text-amber-300">{lt.intervalType}</span>
        </div>
      </div>
    </div>
  );
}
