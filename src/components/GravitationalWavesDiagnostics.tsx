import { useGravitationalWavesStore } from '../state/gravitationalWavesStore';

export function GravitationalWavesDiagnostics() {
  const { summary, durationSec, samples, playbackProgress } = useGravitationalWavesStore();
  const idx = Math.min(
    samples.length - 1,
    Math.max(0, Math.round(playbackProgress * (samples.length - 1))),
  );
  const current = samples[idx];

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        Inspiral Diagnostics
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Chirp Mass ℳ_c</div>
          <div className="text-sky-300">{summary.chirpMassSolar.toFixed(2)} M☉</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Total Mass M</div>
          <div className="text-slate-200">{summary.totalMassSolar.toFixed(2)} M☉</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">f_ISCO</div>
          <div className="text-emerald-300">{summary.iscoFreqHz.toFixed(1)} Hz</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Inspiral Duration</div>
          <div className="text-slate-200">{durationSec.toFixed(3)} s</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Current Strain h₀</div>
          <div className="text-pink-300">{current ? current.strainAmplitude.toExponential(2) : '—'}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">ISCO Luminosity</div>
          <div className="text-amber-300">{summary.iscoLuminosityW.toExponential(2)} W</div>
        </div>
      </div>
    </section>
  );
}
