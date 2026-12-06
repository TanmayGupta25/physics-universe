import { useState } from 'react';
import {
  computeKleinGordonMode,
  evaluateClassicalFieldWave,
} from '../simulation/calculations/quantumFields';

export function QuantumFieldsWorkspace() {
  const [k, setK] = useState(2);
  const [mass, setMass] = useState(1);
  const [nOcc, setNOcc] = useState(2);
  const [phaseT, setPhaseT] = useState(0);

  const mode = computeKleinGordonMode(k, mass, nOcc);
  const wave = evaluateClassicalFieldWave({
    amplitude: 0.4 + 0.25 * Math.sqrt(nOcc),
    k,
    mass,
    t: phaseT,
  });

  const svgW = 440;
  const svgH = 180;
  const poly = wave
    .map(
      (pt, i) =>
        `${(20 + (i / (wave.length - 1)) * (svgW - 40)).toFixed(1)},${(
          svgH / 2 - pt.phi * 45
        ).toFixed(1)}`,
    )
    .join(' ');

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-100">
        <span>
          <strong>Educational Free-Field Model:</strong> Quantized Fock modes E_n = (n + 1/2)ω_k
          and classical Klein–Gordon wave profile (ħ = c = 1). Not an interacting lattice QFT solver.
        </span>
      </div>

      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex justify-between font-mono text-[10px] text-slate-300">
          <span>Classical Mode Profile φ(x, t) = A cos(kx − ω_k t)</span>
          <span className="text-cyan-300">ω_k = √(k²+m²) = {mode.omegaK.toFixed(4)}</span>
        </div>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-h-48 rounded border border-slate-800 bg-[#040711]" role="img" aria-label="Klein-Gordon field mode profile">
          <line x1={16} y1={svgH / 2} x2={svgW - 16} y2={svgH / 2} stroke="#1e293b" strokeWidth={1} />
          <polyline fill="none" stroke="#38bdf8" strokeWidth={2.2} points={poly} />
        </svg>
      </section>

      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <div className="flex justify-between"><label htmlFor="qf-k">Wavevector k</label><span className="font-mono">{k}</span></div>
            <input id="qf-k" type="range" className="lab-slider w-full" min={0} max={8} step={0.5} value={k} onChange={(e) => setK(Number(e.target.value))} />
          </div>
          <div>
            <div className="flex justify-between"><label htmlFor="qf-m">Field Mass m</label><span className="font-mono">{mass}</span></div>
            <input id="qf-m" type="range" className="lab-slider w-full" min={0} max={5} step={0.5} value={mass} onChange={(e) => setMass(Number(e.target.value))} />
          </div>
          <div>
            <div className="flex justify-between"><label htmlFor="qf-n">Quanta n</label><span className="font-mono text-emerald-300">{nOcc}</span></div>
            <input id="qf-n" type="range" className="lab-slider w-full" min={0} max={10} step={1} value={nOcc} onChange={(e) => setNOcc(Number(e.target.value))} />
          </div>
          <div>
            <div className="flex justify-between"><label htmlFor="qf-t">Time t</label><span className="font-mono">{phaseT.toFixed(1)}</span></div>
            <input id="qf-t" type="range" className="lab-slider w-full" min={0} max={6} step={0.2} value={phaseT} onChange={(e) => setPhaseT(Number(e.target.value))} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><span className="text-slate-400">Vacuum Zero-Point (1/2)ω_k: </span><span className="text-amber-300">{mode.zeroPointEnergy.toFixed(4)}</span></div>
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><span className="text-slate-400">Particle Quanta n ω_k: </span><span className="text-sky-300">{mode.excitationEnergy.toFixed(4)}</span></div>
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><span className="text-slate-400">Total Mode Energy E_n: </span><span className="text-emerald-300">{mode.totalModeEnergy.toFixed(4)}</span></div>
        </div>
      </section>
    </div>
  );
}
