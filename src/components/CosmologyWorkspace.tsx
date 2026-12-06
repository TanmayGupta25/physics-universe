import {
  COSMO_C_KM_S,
  COSMOLOGY_PRESETS,
  type CosmologyPresetId,
} from '../simulation/calculations/cosmology';
import { useCosmologyStore } from '../state/cosmologyStore';

export function CosmologyWorkspace() {
  const {
    presetId,
    params,
    summary,
    history,
    selectPreset,
    setParam,
    setFlatOmegaM,
  } = useCosmologyStore();

  const svgW = 460;
  const svgH = 190;
  const minT = Math.min(...history.map((s) => s.timeGyr));
  const maxT = Math.max(minT + 1, ...history.map((s) => s.timeGyr));
  const maxA = Math.max(2, ...history.map((s) => s.scaleFactor));

  const toPt = (t: number, a: number) => {
    const x = 24 + ((t - minT) / (maxT - minT)) * (svgW - 44);
    const y = svgH - 22 - (a / maxA) * (svgH - 40);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };
  const curvePoints = history.map((s) => toPt(s.timeGyr, s.scaleFactor)).join(' ');
  const todaySample = history.reduce((best, s) =>
    Math.abs(s.scaleFactor - 1) < Math.abs(best.scaleFactor - 1) ? s : best,
  );
  const todayX = 24 + ((todaySample.timeGyr - minT) / (maxT - minT)) * (svgW - 44);
  const todayY = svgH - 22 - (todaySample.scaleFactor / maxA) * (svgH - 40);

  // Redshift wavelength shift preview
  const lambdaEmitNm = 500;
  const lambdaObsNm = lambdaEmitNm * (1 + params.targetRedshift);

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Presets */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(COSMOLOGY_PRESETS) as CosmologyPresetId[]).map((id) => (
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
                {COSMOLOGY_PRESETS[id].label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10px] text-emerald-300">
            FLRW Friedmann Integrator
          </span>
        </div>
        <p className="text-[11px] text-slate-400">{COSMOLOGY_PRESETS[presetId].description}</p>
      </section>

      {/* Expansion History a(t) + Redshift Explorer */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 lg:col-span-2">
          <div className="flex flex-wrap justify-between font-mono text-[10px] text-slate-300">
            <span>Scale Factor Evolution a(t)</span>
            <span className="text-sky-300">
              {summary.ageTodayGyr !== null
                ? `Age today t₀ = ${summary.ageTodayGyr.toFixed(2)} Gyr`
                : 'De Sitter (no Big Bang singularity)'}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-h-48 rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="FLRW scale factor a of t evolution curve"
          >
            <line
              x1={24}
              y1={svgH - 22 - (1 / maxA) * (svgH - 40)}
              x2={svgW - 20}
              y2={svgH - 22 - (1 / maxA) * (svgH - 40)}
              stroke="#1e293b"
              strokeDasharray="3 3"
            />
            <polyline fill="none" stroke="#38bdf8" strokeWidth={2.2} points={curvePoints} />
            <circle cx={todayX} cy={todayY} r={4.5} fill="#fbbf24" />
            <text x={todayX + 6} y={todayY - 5} fill="#fbbf24" fontSize={10} fontFamily="monospace">
              a=1 (today)
            </text>
          </svg>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
          <div className="font-mono text-[10px] uppercase tracking-wider text-pink-300">
            Cosmological Redshift Explorer
          </div>
          <div>
            <div className="flex justify-between">
              <label htmlFor="cosmo-z">Target Redshift z</label>
              <span className="font-mono">{params.targetRedshift.toFixed(2)}</span>
            </div>
            <input
              id="cosmo-z"
              type="range"
              className="lab-slider w-full"
              min={0}
              max={6}
              step={0.1}
              value={params.targetRedshift}
              onChange={(e) => setParam('targetRedshift', Number(e.target.value))}
            />
          </div>
          <div className="space-y-1 rounded border border-slate-800 bg-slate-950/70 p-2 font-mono text-[10px]">
            <div className="flex justify-between"><span className="text-slate-400">Scale factor a = 1/(1+z):</span><span className="text-sky-300">{summary.scaleFactorAtZ.toFixed(4)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Lookback time t_L:</span><span className="text-emerald-300">{summary.lookbackTimeGyr.toFixed(2)} Gyr</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Comoving distance χ(z):</span><span className="text-amber-300">{summary.comovingDistanceMpc.toFixed(0)} Mpc</span></div>
            <div className="flex justify-between"><span className="text-slate-400">H(z):</span><span className="text-slate-200">{summary.hubbleAtZKmsMpc.toFixed(1)} km/s/Mpc</span></div>
            <div className="flex justify-between"><span className="text-slate-400">500 nm → λ_obs:</span><span className="text-pink-300">{lambdaObsNm.toFixed(0)} nm</span></div>
          </div>
          <p className="text-[10px] leading-relaxed text-slate-400">
            Cosmological redshift arises from metric expansion of space (1 + z = 1/a), distinct from local special-relativistic Doppler shift.
          </p>
        </section>
      </div>

      {/* Parameters + Hubble Law Explorer */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
          <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
            FLRW Parameters
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="cosmo-h0">Hubble Constant H₀</label><span className="font-mono">{params.h0KmSPerMpc.toFixed(1)}</span></div>
              <input id="cosmo-h0" type="range" className="lab-slider w-full" min={50} max={85} step={0.5} value={params.h0KmSPerMpc} onChange={(e) => setParam('h0KmSPerMpc', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cosmo-om">Matter Density Ω_m (flat)</label><span className="font-mono">{params.omegaM.toFixed(3)}</span></div>
              <input id="cosmo-om" type="range" className="lab-slider w-full" min={0} max={1} step={0.01} value={params.omegaM} onChange={(e) => setFlatOmegaM(Number(e.target.value))} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-slate-400">Ω_Λ</div>
              <div className="text-purple-300">{params.omegaLambda.toFixed(3)}</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-slate-400">Critical ρ_c</div>
              <div className="text-sky-300">{summary.criticalDensityKgM3.toExponential(2)} kg/m³</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-slate-400">Hubble Time 1/H₀</div>
              <div className="text-emerald-300">{summary.hubbleTimeGyr.toFixed(2)} Gyr</div>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
          <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-amber-300">
            <span>Hubble&apos;s Law (v = H₀ d)</span>
            <span>Low-z Linear Approximation</span>
          </div>
          <div>
            <div className="flex justify-between"><label htmlFor="cosmo-d">Distance d (Mpc)</label><span className="font-mono">{params.hubbleDistanceMpc} Mpc</span></div>
            <input id="cosmo-d" type="range" className="lab-slider w-full" min={10} max={5000} step={10} value={params.hubbleDistanceMpc} onChange={(e) => setParam('hubbleDistanceMpc', Number(e.target.value))} />
          </div>
          <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 p-2 font-mono text-[11px]">
            <span className="text-slate-400">Recession v = H₀ d:</span>
            <span className={summary.hubbleLawExceedsC ? 'text-amber-300' : 'text-emerald-300'}>
              {summary.hubbleLawVelocityKmS.toFixed(0)} km/s ({(summary.hubbleLawVelocityKmS / COSMO_C_KM_S).toFixed(2)} c)
            </span>
          </div>
          <p className="text-[10px] leading-relaxed text-slate-400">
            v = H₀d is valid only at low redshift (z ≪ 1). Values v &gt; c beyond the Hubble radius reflect metric expansion of space, not local superluminal motion.
          </p>
        </section>
      </div>
    </div>
  );
}
