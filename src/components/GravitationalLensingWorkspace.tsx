import { useGravitationalLensingStore } from '../state/gravitationalLensingStore';
import { GravitationalLensingCanvas } from './lensing/GravitationalLensingScene';

export function GravitationalLensingWorkspace() {
  const {
    params,
    solution,
    alignedRingCompleted,
    setParam,
    alignForEinsteinRing,
  } = useGravitationalLensingStore();

  // 2D Observer Sky Plane SVG (arcseconds)
  const skySize = 200;
  const maxArcsec = Math.max(2.5, solution.einsteinRadiusArcsec * 2.0);
  const toSky = (arcsec: number) => (arcsec / maxArcsec) * (skySize * 0.42);
  const cx = skySize / 2;
  const cy = skySize / 2;
  const rE = toSky(solution.einsteinRadiusArcsec);

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Header + Regime Banner */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
            GRAVITATIONAL LENSING — SEEING THE UNIVERSE THROUGH CURVED SPACETIME
          </h2>
          <p className="text-[11px] text-slate-400">
            Thin-lens point-mass deflection · θ_E = {solution.einsteinRadiusArcsec.toFixed(2)}″
          </p>
        </div>
        <span
          className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
            solution.regime === 'einstein-ring'
              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
              : solution.regime === 'einstein-arcs'
                ? 'border-pink-400/70 bg-pink-500/20 text-pink-200'
                : 'border-sky-400/70 bg-sky-500/20 text-sky-200'
          }`}
        >
          Regime: {solution.regime.replace('-', ' ')}
        </span>
      </section>

      {/* 3D Scene + Observer Sky-Plane Projection */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <section className="relative h-72 overflow-hidden rounded-lg border border-slate-800/90 bg-[#03050a] lg:col-span-2 lg:h-80">
          <GravitationalLensingCanvas />
          <div className="pointer-events-none absolute left-2.5 top-2.5 rounded border border-slate-700/80 bg-[#060a14]/85 px-2 py-1 font-mono text-[10px] text-slate-200">
            Source ({params.sourceDistanceMpc} Mpc) → Lens ({params.lensDistanceMpc} Mpc) → Observer
          </div>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
          <div className="flex justify-between font-mono text-[10px] text-sky-300">
            <span>Observer Sky-Plane View</span>
            <span>θ_E = {solution.einsteinRadiusArcsec.toFixed(2)}″</span>
          </div>
          <svg
            viewBox={`0 0 ${skySize} ${skySize}`}
            className="mx-auto w-full max-w-[200px] rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="Observer sky plane showing lensed images and Einstein ring"
          >
            {/* Einstein Radius Reference */}
            <circle
              cx={cx}
              cy={cy}
              r={rE}
              fill="none"
              stroke={solution.regime === 'einstein-ring' ? '#38bdf8' : '#334155'}
              strokeWidth={solution.regime === 'einstein-ring' ? 5 : 1.2}
              strokeDasharray={solution.regime === 'einstein-ring' ? undefined : '3 3'}
            />
            {/* Foreground Lens */}
            <circle cx={cx} cy={cy} r={4} fill="#fbbf24" />
            {/* Unlensed Source Position */}
            <circle
              cx={cx + toSky(params.sourceOffsetXArcsec)}
              cy={cy - toSky(params.sourceOffsetYArcsec)}
              r={3}
              fill="none"
              stroke="#94a3b8"
              strokeDasharray="2 2"
            />
            {/* Primary & Secondary Lensed Images */}
            {solution.regime !== 'einstein-ring' && (
              <>
                <circle
                  cx={cx + toSky(solution.imagePlusPosArcsec[0])}
                  cy={cy - toSky(solution.imagePlusPosArcsec[1])}
                  r={solution.regime === 'einstein-arcs' ? 6 : 4.5}
                  fill="#38bdf8"
                />
                <circle
                  cx={cx + toSky(solution.imageMinusPosArcsec[0])}
                  cy={cy - toSky(solution.imageMinusPosArcsec[1])}
                  r={3.5}
                  fill="#f472b6"
                />
              </>
            )}
          </svg>
          <div className="font-mono text-[10px] text-slate-400 space-y-0.5">
            <div>Blue: Primary image θ₊ = {solution.thetaPlusArcsec.toFixed(2)}″ (μ={solution.muPlus.toFixed(2)}×)</div>
            <div>Pink: Secondary image θ₋ = {solution.thetaMinusArcsec.toFixed(2)}″ (μ={solution.muMinus.toFixed(2)}×)</div>
          </div>
        </section>
      </div>

      {/* Controls + Guided Einstein Ring Activity */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="lens-mass">Lens Mass (10¹² M☉)</label><span className="font-mono">{params.lensMass10e12Solar.toFixed(2)}</span></div>
              <input id="lens-mass" type="range" className="lab-slider w-full" min={0.2} max={8.0} step={0.1} value={params.lensMass10e12Solar} onChange={(e) => setParam('lensMass10e12Solar', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="lens-bx">Source Offset β_x (″)</label><span className="font-mono">{params.sourceOffsetXArcsec.toFixed(2)}″</span></div>
              <input id="lens-bx" type="range" className="lab-slider w-full" min={-1.5} max={1.5} step={0.02} value={params.sourceOffsetXArcsec} onChange={(e) => setParam('sourceOffsetXArcsec', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="lens-by">Source Offset β_y (″)</label><span className="font-mono">{params.sourceOffsetYArcsec.toFixed(2)}″</span></div>
              <input id="lens-by" type="range" className="lab-slider w-full" min={-1.5} max={1.5} step={0.02} value={params.sourceOffsetYArcsec} onChange={(e) => setParam('sourceOffsetYArcsec', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="lens-dl">Lens Distance D_L (Mpc)</label><span className="font-mono">{params.lensDistanceMpc}</span></div>
              <input id="lens-dl" type="range" className="lab-slider w-full" min={200} max={1200} step={50} value={params.lensDistanceMpc} onChange={(e) => setParam('lensDistanceMpc', Number(e.target.value))} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-300">
              <input type="checkbox" checked={params.showLightRays} onChange={(e) => setParam('showLightRays', e.target.checked)} />
              Show Deflected Light Rays
            </label>
            <button
              type="button"
              onClick={alignForEinsteinRing}
              className="rounded border border-amber-400/70 bg-amber-500/20 px-2.5 py-1 font-mono text-[10px] text-amber-200"
            >
              Align Source for Einstein Ring (β = 0)
            </button>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              Guided Activity: Forming an Einstein Ring
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {alignedRingCompleted ? '✓ Completed' : 'Align β → 0'}
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300">
            Light follows null geodesics in curved spacetime around massive galaxies and dark matter halos. When a distant source lies off-axis, gravity produces multiple distorted images; as β → 0, axial symmetry merges them into a glowing Einstein ring at radius θ_E.
          </p>
        </section>
      </div>
    </div>
  );
}
