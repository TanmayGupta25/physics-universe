import { Activity } from 'lucide-react';
import { solveHarmonicOscillator } from '../simulation/calculations/harmonicOscillator';
import { HBAR_SI, NM_TO_METERS } from '../simulation/calculations/quantumWell';
import { getEffectiveMassKg, useQuantumStore } from '../state/quantumStore';

export function QuantumHarmonicDiagnostics() {
  const hoQuantumNumber = useQuantumStore((s) => s.hoQuantumNumber);
  const hoOmega1e14 = useQuantumStore((s) => s.hoOmega1e14);
  const hoXMaxNm = useQuantumStore((s) => s.hoXMaxNm);
  const hoGridSize = useQuantumStore((s) => s.hoGridSize);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const res = solveHarmonicOscillator({
    quantumNumber: hoQuantumNumber,
    massKg,
    angularFrequencyRadS: hoOmega1e14 * 1e14,
    xMaxMeters: hoXMaxNm * NM_TO_METERS,
    gridSize: hoGridSize,
  });

  const { analyticalExpectations: ana, numericalDiagnostics: num } = res;
  const uncertaintyInHbar = ana.uncertaintyProduct / HBAR_SI;

  return (
    <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span>Harmonic Oscillator Diagnostics</span>
        </div>
        <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-emerald-300">
          Analytical + Num Check
        </span>
      </div>

      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">State n / Mass</span>
          <span className="font-mono text-slate-200">
            n = {hoQuantumNumber} / {massKg.toExponential(2)} kg
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">ω / f</span>
          <span className="font-mono text-cyan-300">
            {hoOmega1e14.toFixed(1)}e14 rad/s / {(res.ordinaryFrequencyHz / 1e12).toFixed(2)} THz
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Oscillator Length a_ho</span>
          <span className="font-mono text-sky-300">
            {(res.oscillatorLengthMeters / NM_TO_METERS).toFixed(3)} nm
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Grid N / Δx</span>
          <span className="font-mono text-slate-200">
            {hoGridSize} / {(num.dxMeters / NM_TO_METERS).toFixed(4)} nm
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Energy E_{hoQuantumNumber}</span>
          <span className="font-mono text-sky-300">
            {res.energyEv.toFixed(4)} eV ({res.energyJ.toExponential(3)} J)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">E₀ / ΔE (= ħω)</span>
          <span className="font-mono text-slate-200">
            {res.groundEnergyEv.toFixed(4)} / {res.levelSpacingEv.toFixed(4)} eV
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Turning Points ±x_max</span>
          <span className="font-mono text-amber-300">
            ±{(res.turningPointMeters / NM_TO_METERS).toFixed(3)} nm
          </span>
        </div>

        <div className="mt-1.5 space-y-1 border-t border-slate-800/80 pt-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">Nodes (Expected / Num)</span>
            <span className="font-mono text-pink-300">
              {hoQuantumNumber} / {num.detectedNodeCount}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Num. Norm ∫|ψ|²dx</span>
            <span className="font-mono text-emerald-300">
              {num.normIntegral.toFixed(6)} (err {num.normError.toExponential(1)})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Classical Norm ∫P_cl dx</span>
            <span className="font-mono text-rose-300">
              {num.classicalNormIntegral.toFixed(6)}
            </span>
          </div>
        </div>

        <div className="mt-1.5 space-y-1 border-t border-slate-800/80 pt-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">⟨x⟩ (Ana / Num)</span>
            <span className="font-mono text-slate-200">
              0 / {num.numericalMeanX.toExponential(1)} m
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">⟨x²⟩ (Ana / Num)</span>
            <span className="font-mono text-slate-200">
              {ana.meanX2.toExponential(2)} / {num.numericalMeanX2.toExponential(2)} m²
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">⟨p²⟩ (Ana / Num)</span>
            <span className="font-mono text-slate-200">
              {ana.meanP2.toExponential(2)} / {num.numericalMeanP2.toExponential(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Δx / Δp</span>
            <span className="font-mono text-slate-300">
              {(ana.deltaX / NM_TO_METERS).toFixed(3)} nm / {ana.deltaP.toExponential(2)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Δx·Δp (Bound ½ħ)</span>
            <span className="font-mono text-cyan-300">
              {uncertaintyInHbar.toFixed(2)} ħ {hoQuantumNumber === 0 ? '(Min!)' : ''}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
