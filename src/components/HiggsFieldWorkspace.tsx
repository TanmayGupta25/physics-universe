import { useState } from 'react';
import {
  analyzeHiggsPotential,
  computeYukawaFermionMassGeV,
  sampleHiggsPotentialCurve,
} from '../simulation/calculations/higgsField';

export function HiggsFieldWorkspace() {
  // Standard Model defaults: m_H ≈ 125.25 GeV => mu2 ≈ -(125.25^2)/2 ≈ -7844, lambda ≈ 0.1294
  const [mu2, setMu2] = useState(-7844);
  const [lambda, setLambda] = useState(0.1294);
  const [yukawa, setYukawa] = useState(0.99); // Top quark ~ 0.99

  const summary = analyzeHiggsPotential(mu2, lambda);
  const curve = sampleHiggsPotentialCurve(mu2, lambda, 320);
  const fermionMass = computeYukawaFermionMassGeV(yukawa, summary.vevGeV);

  const svgW = 440;
  const svgH = 200;
  const minV = Math.min(...curve.map((c) => c.potential));
  const maxV = Math.max(1e6, ...curve.map((c) => c.potential));
  const spanV = maxV - minV || 1;
  const poly = curve
    .map(
      (pt, i) =>
        `${(20 + (i / (curve.length - 1)) * (svgW - 40)).toFixed(1)},${(
          svgH - 20 - ((pt.potential - minV) / spanV) * (svgH - 40)
        ).toFixed(1)}`,
    )
    .join(' ');

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap justify-between font-mono text-[10px] text-slate-300">
          <span>Higgs Potential V(φ) = (μ²/2)φ² + (λ/4)φ⁴</span>
          <span className={summary.isSymmetryBroken ? 'text-emerald-300' : 'text-amber-300'}>
            {summary.isSymmetryBroken ? 'SPONTANEOUS SYMMETRY BREAKING (μ² < 0)' : 'SYMMETRIC PHASE (μ² ≥ 0)'}
          </span>
        </div>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-h-52 rounded border border-slate-800 bg-[#040711]" role="img" aria-label="Higgs Mexican-hat potential cross-section">
          <line x1={svgW / 2} y1={12} x2={svgW / 2} y2={svgH - 12} stroke="#1e293b" strokeWidth={1} />
          <polyline fill="none" stroke="#f472b6" strokeWidth={2.4} points={poly} />
        </svg>
      </section>

      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => { setMu2(-7844); setLambda(0.1294); }} className="rounded border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 font-mono text-[10px] text-sky-200">
            Standard Model (v=246.2 GeV, m_H=125.3 GeV)
          </button>
          <button type="button" onClick={() => { setMu2(4000); setLambda(0.13); }} className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] text-amber-200">
            Unbroken Symmetric Phase (μ² &gt; 0)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <div className="flex justify-between"><label htmlFor="hf-mu2">Parameter μ² (GeV²)</label><span className="font-mono">{mu2}</span></div>
            <input id="hf-mu2" type="range" className="lab-slider w-full" min={-12000} max={6000} step={200} value={mu2} onChange={(e) => setMu2(Number(e.target.value))} />
          </div>
          <div>
            <div className="flex justify-between"><label htmlFor="hf-lam">Self-Coupling λ</label><span className="font-mono">{lambda.toFixed(3)}</span></div>
            <input id="hf-lam" type="range" className="lab-slider w-full" min={0.05} max={0.35} step={0.01} value={lambda} onChange={(e) => setLambda(Number(e.target.value))} />
          </div>
          <div>
            <div className="flex justify-between"><label htmlFor="hf-yuk">Yukawa Coupling y_f</label><span className="font-mono">{yukawa.toFixed(3)}</span></div>
            <input id="hf-yuk" type="range" className="lab-slider w-full" min={0} max={1.2} step={0.02} value={yukawa} onChange={(e) => setYukawa(Number(e.target.value))} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><span className="text-slate-400">VEV v: </span><span className="text-sky-300">{summary.vevGeV.toFixed(2)} GeV</span></div>
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><span className="text-slate-400">Higgs Mass m_H: </span><span className="text-pink-300">{summary.higgsMassGeV.toFixed(2)} GeV</span></div>
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><span className="text-slate-400">Yukawa m_f = y_f v/√2: </span><span className="text-emerald-300">{fermionMass.toFixed(2)} GeV</span></div>
        </div>

        <p className="text-[11px] text-slate-400">
          Note: The Higgs mechanism generates masses for W±, Z⁰, and elementary charged fermions,
          whereas ~99% of proton and neutron mass arises from strong-interaction (QCD) binding energy.
        </p>
      </section>
    </div>
  );
}
