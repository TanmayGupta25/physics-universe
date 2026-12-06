import { useEffect } from 'react';
import {
  GW_PRESETS,
  type GwPresetId,
} from '../simulation/calculations/gravitationalWaves';
import { useGravitationalWavesStore } from '../state/gravitationalWavesStore';
import { useSimulationStore } from '../state/simulationStore';

export function GravitationalWavesWorkspace() {
  const {
    presetId,
    params,
    summary,
    samples,
    durationSec,
    playbackProgress,
    selectPreset,
    setParam,
    setPlaybackProgress,
    advanceProgress,
  } = useGravitationalWavesStore();

  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      advanceProgress(dt * speed);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speed, reducedMotion, advanceProgress]);

  const idx = Math.min(
    samples.length - 1,
    Math.max(0, Math.round(playbackProgress * (samples.length - 1))),
  );
  const current = samples[idx] ?? samples[0];

  // Binary orbit SVG geometry
  const totalMass = params.m1Solar + params.m2Solar;
  const rFrac = current
    ? Math.max(0.2, Math.min(1, current.separationKm / Math.max(1, summary.initialSeparationKm)))
    : 1;
  const maxOrbitPx = 64;
  const sepPx = maxOrbitPx * rFrac;
  const r1 = sepPx * (params.m2Solar / totalMass);
  const r2 = sepPx * (params.m1Solar / totalMass);
  const angle = current?.orbitalPhaseRad ?? 0;
  const cx = 100;
  const cy = 95;
  const x1 = cx + r1 * Math.cos(angle);
  const y1 = cy + r1 * Math.sin(angle);
  const x2 = cx - r2 * Math.cos(angle);
  const y2 = cy - r2 * Math.sin(angle);

  // Waveform SVG polyline
  const wfW = 460;
  const wfH = 170;
  const peakH = Math.max(
    1e-30,
    ...samples.map((s) => Math.max(Math.abs(s.hPlus), Math.abs(s.hCross))),
  );
  const toWfPoint = (i: number, val: number) => {
    const x = 16 + (i / Math.max(1, samples.length - 1)) * (wfW - 32);
    const y = wfH / 2 - (val / peakH) * (wfH * 0.4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const hPlusPoints = samples.map((s, i) => toWfPoint(i, s.hPlus)).join(' ');
  const hCrossPoints = samples.map((s, i) => toWfPoint(i, s.hCross)).join(' ');
  const cursorX = 16 + playbackProgress * (wfW - 32);

  // Frequency curve SVG
  const maxFreq = Math.max(1, summary.iscoFreqHz);
  const freqPoints = samples
    .map((s, i) => {
      const x = 16 + (i / Math.max(1, samples.length - 1)) * (wfW - 32);
      const y = wfH - 18 - (s.frequencyHz / maxFreq) * (wfH - 36);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Presets */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(GW_PRESETS) as GwPresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => selectPreset(id)}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] transition ${
                  presetId === id
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {GW_PRESETS[id].label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10px] text-amber-300/90">
            0PN Quadrupole Inspiral Approximation (up to ISCO)
          </span>
        </div>
        <p className="text-[11px] text-slate-400">{GW_PRESETS[presetId].description}</p>
      </section>

      {/* Orbital Visualizer + Waveform */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
          <div className="flex justify-between font-mono text-[10px] text-slate-300">
            <span>Binary Inspiral Orbit</span>
            <span className="text-sky-300">r = {current ? current.separationKm.toFixed(0) : '—'} km</span>
          </div>
          <svg
            viewBox="0 0 200 190"
            className="w-full max-h-48 rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="Compact binary orbital inspiral visualization"
          >
            <circle cx={cx} cy={cy} r={82} fill="none" stroke="#1e293b" strokeDasharray="3 4" />
            <circle cx={cx} cy={cy} r={sepPx} fill="none" stroke="#0ea5e9" strokeOpacity={0.25} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth={1} strokeDasharray="2 2" />
            <circle cx={cx} cy={cy} r={2} fill="#94a3b8" />
            <circle cx={x1} cy={y1} r={7} fill="#38bdf8" />
            <circle cx={x2} cy={y2} r={5.5} fill="#f472b6" />
          </svg>
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between font-mono text-[10px] text-slate-400">
              <label htmlFor="gw-scrub">Inspiral Phase Scrub</label>
              <span>t = {current ? current.timeSec.toFixed(3) : '0.000'} s / {durationSec.toFixed(3)} s</span>
            </div>
            <input
              id="gw-scrub"
              type="range"
              className="lab-slider w-full"
              min={0}
              max={1}
              step={0.005}
              value={playbackProgress}
              onChange={(e) => setPlaybackProgress(Number(e.target.value))}
            />
          </div>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 lg:col-span-2">
          <div className="flex flex-wrap justify-between font-mono text-[10px] text-slate-300">
            <span>Strain Polarizations h₊(t) &amp; h×(t)</span>
            <div className="flex gap-3">
              <span className="text-sky-300">── h₊</span>
              <span className="text-pink-300">── h×</span>
              <span className="text-slate-400">Peak: {summary.iscoStrainPeak.toExponential(2)}</span>
            </div>
          </div>
          <svg
            viewBox={`0 0 ${wfW} ${wfH}`}
            className="w-full max-h-44 rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="Gravitational wave chirp waveform h plus and h cross"
          >
            <line x1={16} y1={wfH / 2} x2={wfW - 16} y2={wfH / 2} stroke="#1e293b" strokeWidth={1} />
            <polyline fill="none" stroke="#f472b6" strokeWidth={1.3} strokeOpacity={0.8} points={hCrossPoints} />
            <polyline fill="none" stroke="#38bdf8" strokeWidth={1.8} points={hPlusPoints} />
            <line x1={cursorX} y1={8} x2={cursorX} y2={wfH - 8} stroke="#fbbf24" strokeWidth={1.2} strokeDasharray="3 3" />
          </svg>
        </section>
      </div>

      {/* Frequency Evolution + Controls */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
          <div className="flex justify-between font-mono text-[10px] text-slate-300">
            <span>Chirp Frequency Evolution f_GW(t)</span>
            <span className="text-emerald-300">
              f_now = {current ? current.frequencyHz.toFixed(1) : '—'} Hz · f_ISCO = {summary.iscoFreqHz.toFixed(1)} Hz
            </span>
          </div>
          <svg
            viewBox={`0 0 ${wfW} ${wfH}`}
            className="w-full max-h-36 rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="Gravitational wave chirp frequency evolution"
          >
            <polyline fill="none" stroke="#34d399" strokeWidth={2} points={freqPoints} />
            <line x1={cursorX} y1={8} x2={cursorX} y2={wfH - 8} stroke="#fbbf24" strokeWidth={1.2} strokeDasharray="3 3" />
          </svg>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="gw-m1">Mass m₁ (M☉)</label><span className="font-mono">{params.m1Solar.toFixed(1)}</span></div>
              <input id="gw-m1" type="range" className="lab-slider w-full" min={1} max={60} step={0.5} value={params.m1Solar} onChange={(e) => setParam('m1Solar', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="gw-m2">Mass m₂ (M☉)</label><span className="font-mono">{params.m2Solar.toFixed(1)}</span></div>
              <input id="gw-m2" type="range" className="lab-slider w-full" min={1} max={60} step={0.5} value={params.m2Solar} onChange={(e) => setParam('m2Solar', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="gw-dist">Distance d_L (Mpc)</label><span className="font-mono">{params.distanceMpc}</span></div>
              <input id="gw-dist" type="range" className="lab-slider w-full" min={10} max={1000} step={10} value={params.distanceMpc} onChange={(e) => setParam('distanceMpc', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="gw-inc">Inclination ι (°)</label><span className="font-mono">{params.inclinationDeg}°</span></div>
              <input id="gw-inc" type="range" className="lab-slider w-full" min={0} max={90} step={5} value={params.inclinationDeg} onChange={(e) => setParam('inclinationDeg', Number(e.target.value))} />
            </div>
            <div className="sm:col-span-2">
              <div className="flex justify-between"><label htmlFor="gw-f0">Start Frequency f₀ (Hz)</label><span className="font-mono">{params.fStartHz} Hz</span></div>
              <input id="gw-f0" type="range" className="lab-slider w-full" min={15} max={150} step={5} value={params.fStartHz} onChange={(e) => setParam('fStartHz', Number(e.target.value))} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
