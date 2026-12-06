import { useEffect } from 'react';
import {
  SANDBOX_EXPERIMENTS,
  type SandboxExperimentId,
} from '../simulation/calculations/physicsSandbox';
import { usePhysicsSandboxStore } from '../state/physicsSandboxStore';
import { useSimulationStore } from '../state/simulationStore';

export function PhysicsSandboxWorkspace() {
  const {
    params,
    result,
    playbackProgress,
    selectExperiment,
    setParam,
    setPlaybackProgress,
    advanceProgress,
  } = usePhysicsSandboxStore();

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

  const pts = result.points;
  const idx = Math.min(
    pts.length - 1,
    Math.max(0, Math.round(playbackProgress * Math.max(0, pts.length - 1))),
  );
  const current = pts[idx];

  const svgW = 460;
  const svgH = 210;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 1;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 1;
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  const mapX = (x: number) => 28 + ((x - minX) / spanX) * (svgW - 56);
  const mapY = (y: number) => svgH - 24 - ((y - minY) / spanY) * (svgH - 48);

  const polyline = pts.map((p) => `${mapX(p.x).toFixed(1)},${mapY(p.y).toFixed(1)}`).join(' ');
  const curX = current ? mapX(current.x) : svgW / 2;
  const curY = current ? mapY(current.y) : svgH / 2;

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Experiment Selector */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(SANDBOX_EXPERIMENTS) as SandboxExperimentId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => selectExperiment(id)}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] transition ${
                  params.experimentId === id
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                {SANDBOX_EXPERIMENTS[id].label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[10px] text-emerald-300">
            {result.engineSource}
          </span>
        </div>
        <p className="text-[11px] text-slate-400">
          {SANDBOX_EXPERIMENTS[params.experimentId].description}
        </p>
      </section>

      {/* Trajectory / Plot */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap justify-between font-mono text-[10px] text-slate-300">
          <span>
            {result.yLabel} vs {result.xLabel}
          </span>
          <span className="text-sky-300">
            t = {current ? current.t.toFixed(2) : '0.00'} · speed ={' '}
            {current ? current.speed.toFixed(2) : '0.00'}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full max-h-56 rounded border border-slate-800 bg-[#040711]"
          role="img"
          aria-label="Physics Sandbox trajectory plot"
        >
          {params.experimentId === 'two-body' && (
            <circle cx={mapX(0)} cy={mapY(0)} r={5.5} fill="#fbbf24" />
          )}
          <polyline fill="none" stroke="#38bdf8" strokeWidth={2} points={polyline} />
          {current && <circle cx={curX} cy={curY} r={5} fill="#f472b6" />}
        </svg>
        <div className="space-y-1 text-[11px]">
          <div className="flex justify-between font-mono text-[10px] text-slate-400">
            <label htmlFor="sb-scrub">Trajectory Progress</label>
            <span>{(playbackProgress * 100).toFixed(0)}%</span>
          </div>
          <input
            id="sb-scrub"
            type="range"
            className="lab-slider w-full"
            min={0}
            max={1}
            step={0.01}
            value={playbackProgress}
            onChange={(e) => setPlaybackProgress(Number(e.target.value))}
          />
        </div>
      </section>

      {/* Experiment-Specific Controls */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
        {params.experimentId === 'projectile' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="sb-v0">Launch Speed (m/s)</label><span className="font-mono">{params.projSpeedMps}</span></div>
              <input id="sb-v0" type="range" className="lab-slider w-full" min={5} max={60} step={1} value={params.projSpeedMps} onChange={(e) => setParam('projSpeedMps', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-ang">Launch Angle (°)</label><span className="font-mono">{params.projAngleDeg}°</span></div>
              <input id="sb-ang" type="range" className="lab-slider w-full" min={10} max={85} step={1} value={params.projAngleDeg} onChange={(e) => setParam('projAngleDeg', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-g">Gravity g (m/s²)</label><span className="font-mono">{params.projGravityMps2.toFixed(2)}</span></div>
              <input id="sb-g" type="range" className="lab-slider w-full" min={1.6} max={24.8} step={0.2} value={params.projGravityMps2} onChange={(e) => setParam('projGravityMps2', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-drag">Quadratic Drag</label><span className="font-mono">{params.projDrag.toFixed(3)}</span></div>
              <input id="sb-drag" type="range" className="lab-slider w-full" min={0} max={0.1} step={0.005} value={params.projDrag} onChange={(e) => setParam('projDrag', Number(e.target.value))} />
            </div>
          </div>
        )}

        {params.experimentId === 'oscillator' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <div className="flex justify-between"><label htmlFor="sb-k">Spring k (N/m)</label><span className="font-mono">{params.oscSpringK}</span></div>
              <input id="sb-k" type="range" className="lab-slider w-full" min={2} max={40} step={1} value={params.oscSpringK} onChange={(e) => setParam('oscSpringK', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-b">Damping b</label><span className="font-mono">{params.oscDampingB.toFixed(2)}</span></div>
              <input id="sb-b" type="range" className="lab-slider w-full" min={0} max={2} step={0.05} value={params.oscDampingB} onChange={(e) => setParam('oscDampingB', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-fd">Drive Amp (N)</label><span className="font-mono">{params.oscDriveAmpN.toFixed(1)}</span></div>
              <input id="sb-fd" type="range" className="lab-slider w-full" min={0} max={5} step={0.2} value={params.oscDriveAmpN} onChange={(e) => setParam('oscDriveAmpN', Number(e.target.value))} />
            </div>
          </div>
        )}

        {params.experimentId === 'pendulum' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="sb-len">Length L (m)</label><span className="font-mono">{params.pendLengthM.toFixed(2)}</span></div>
              <input id="sb-len" type="range" className="lab-slider w-full" min={0.5} max={5} step={0.1} value={params.pendLengthM} onChange={(e) => setParam('pendLengthM', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-th">Initial θ₀ (°)</label><span className="font-mono">{params.pendTheta0Deg}°</span></div>
              <input id="sb-th" type="range" className="lab-slider w-full" min={5} max={150} step={5} value={params.pendTheta0Deg} onChange={(e) => setParam('pendTheta0Deg', Number(e.target.value))} />
            </div>
          </div>
        )}

        {params.experimentId === 'lorentz' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <div className="flex justify-between"><label htmlFor="sb-bz">Magnetic B_z (T)</label><span className="font-mono">{params.emBzT.toFixed(2)}</span></div>
              <input id="sb-bz" type="range" className="lab-slider w-full" min={0.2} max={3} step={0.1} value={params.emBzT} onChange={(e) => setParam('emBzT', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-ex">Electric E_x (V/m)</label><span className="font-mono">{params.emExVm.toFixed(2)}</span></div>
              <input id="sb-ex" type="range" className="lab-slider w-full" min={-1} max={1} step={0.05} value={params.emExVm} onChange={(e) => setParam('emExVm', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-vx">Initial v₀x (m/s)</label><span className="font-mono">{params.emV0xMps.toFixed(1)}</span></div>
              <input id="sb-vx" type="range" className="lab-slider w-full" min={0.5} max={5} step={0.5} value={params.emV0xMps} onChange={(e) => setParam('emV0xMps', Number(e.target.value))} />
            </div>
          </div>
        )}

        {params.experimentId === 'two-body' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="sb-ms">Star Mass (M☉)</label><span className="font-mono">{params.gravStarSolar.toFixed(2)}</span></div>
              <input id="sb-ms" type="range" className="lab-slider w-full" min={0.5} max={2.5} step={0.1} value={params.gravStarSolar} onChange={(e) => setParam('gravStarSolar', Number(e.target.value))} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="sb-vf">Speed Factor (v / v_circ)</label><span className="font-mono">{params.gravSpeedFactor.toFixed(2)}</span></div>
              <input id="sb-vf" type="range" className="lab-slider w-full" min={0.6} max={1.3} step={0.05} value={params.gravSpeedFactor} onChange={(e) => setParam('gravSpeedFactor', Number(e.target.value))} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
