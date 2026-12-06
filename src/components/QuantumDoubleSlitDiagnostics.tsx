import { Activity } from 'lucide-react';
import {
  buildDoubleSlitDistribution,
  compareEmpiricalToTheory,
} from '../simulation/calculations/doubleSlit';
import {
  buildDoubleSlitParamsFromState,
  useQuantumStore,
} from '../state/quantumStore';

export function QuantumDoubleSlitDiagnostics() {
  const slitCount = useQuantumStore((s) => s.slitCount);
  const slitSeparationUm = useQuantumStore((s) => s.slitSeparationUm);
  const slitWidthUm = useQuantumStore((s) => s.slitWidthUm);
  const wavelengthNm = useQuantumStore((s) => s.wavelengthNm);
  const screenDistanceM = useQuantumStore((s) => s.screenDistanceM);
  const coherenceGamma = useQuantumStore((s) => s.coherenceGamma);
  const detectionHits = useQuantumStore((s) => s.detectionHits);

  const params = buildDoubleSlitParamsFromState({
    slitCount,
    slitSeparationUm,
    slitWidthUm,
    wavelengthNm,
    screenDistanceM,
    coherenceGamma,
  });
  const dist = buildDoubleSlitDistribution(params, 360);
  const comparison = compareEmpiricalToTheory(
    detectionHits.map((h) => h.xMeters),
    dist,
    40
  );

  return (
    <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-cyan-400" />
          <span>Double-Slit Diagnostics</span>
        </div>
        <span className="rounded border border-sky-500/40 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-sky-300">
          Far-Field Analytical
        </span>
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Model / Approximation</span>
          <span className="font-mono text-slate-200">Fraunhofer + sinc(β)</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Wavelength (λ)</span>
          <span className="font-mono text-cyan-300">{wavelengthNm} nm</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Slits / Separation (d)</span>
          <span className="font-mono text-slate-200">
            {slitCount === 1 ? '1 Slit' : `2 Slits (${slitSeparationUm} µm)`}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Screen Distance (L)</span>
          <span className="font-mono text-slate-200">{screenDistanceM.toFixed(2)} m</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Fringe Spacing (λL/d)</span>
          <span className="font-mono text-sky-300">
            {dist.expectedFringeSpacingMeters !== null
              ? `${(dist.expectedFringeSpacingMeters * 1000).toFixed(2)} mm`
              : 'N/A (1 Slit)'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Coherence (γ)</span>
          <span className="font-mono text-indigo-300">
            {slitCount === 1 ? 'N/A' : coherenceGamma.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Normalization ∫p(x)dx</span>
          <span className="font-mono text-emerald-300">
            {dist.normalizationIntegral.toFixed(6)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Accumulated Detections</span>
          <span className="font-mono text-cyan-300">{comparison.totalHits}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Empirical TVD / RMSE</span>
          <span className="font-mono text-slate-200">
            {comparison.totalHits > 0
              ? `${comparison.totalVariationDistance.toFixed(3)} / ${comparison.rmse.toFixed(4)}`
              : '—'}
          </span>
        </div>
      </div>
    </section>
  );
}
