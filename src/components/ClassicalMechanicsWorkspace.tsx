import { RotateCcw } from 'lucide-react';
import {
  computeCollision1D,
  simulateOscillator,
  simulatePendulum,
  simulateProjectile,
} from '../simulation/calculations/classicalMechanics';
import {
  type ClassicalTab,
  useClassicalMechanicsStore,
} from '../state/classicalMechanicsStore';

export function ClassicalMechanicsWorkspace() {
  const activeTab = useClassicalMechanicsStore((s) => s.activeTab);
  const projSpeed = useClassicalMechanicsStore((s) => s.projSpeed);
  const projAngleDeg = useClassicalMechanicsStore((s) => s.projAngleDeg);
  const projDrag = useClassicalMechanicsStore((s) => s.projDrag);
  const oscK = useClassicalMechanicsStore((s) => s.oscK);
  const oscB = useClassicalMechanicsStore((s) => s.oscB);
  const oscDriveF = useClassicalMechanicsStore((s) => s.oscDriveF);
  const oscDriveW = useClassicalMechanicsStore((s) => s.oscDriveW);
  const pendLength = useClassicalMechanicsStore((s) => s.pendLength);
  const pendThetaDeg = useClassicalMechanicsStore((s) => s.pendThetaDeg);
  const colM1 = useClassicalMechanicsStore((s) => s.colM1);
  const colV1 = useClassicalMechanicsStore((s) => s.colV1);
  const colM2 = useClassicalMechanicsStore((s) => s.colM2);
  const colV2 = useClassicalMechanicsStore((s) => s.colV2);
  const colE = useClassicalMechanicsStore((s) => s.colE);

  const setActiveTab = useClassicalMechanicsStore((s) => s.setActiveTab);
  const setProj = useClassicalMechanicsStore((s) => s.setProj);
  const setOsc = useClassicalMechanicsStore((s) => s.setOsc);
  const setPend = useClassicalMechanicsStore((s) => s.setPend);
  const setCol = useClassicalMechanicsStore((s) => s.setCol);
  const resetClassical = useClassicalMechanicsStore((s) => s.resetClassical);

  const proj = simulateProjectile({
    massKg: 1,
    speedMps: projSpeed,
    angleDeg: projAngleDeg,
    dragCoeff: projDrag,
  });
  const osc = simulateOscillator({
    massKg: 1,
    springK: oscK,
    dampingB: oscB,
    driveAmpN: oscDriveF,
    driveOmega: oscDriveW,
    x0: 1,
    v0: 0,
  });
  const pend = simulatePendulum({
    lengthM: pendLength,
    massKg: 1,
    theta0Deg: pendThetaDeg,
  });
  const col = computeCollision1D({
    m1: colM1,
    v1: colV1,
    m2: colM2,
    v2: colV2,
    restitution: colE,
  });

  // Build SVG polyline for active tab
  const svgW = 460;
  const svgH = 220;
  let polyline = '';
  let plotTitle = '';
  if (activeTab === 'projectile') {
    const maxX = Math.max(10, proj.rangeM * 1.05);
    const maxY = Math.max(5, proj.maxHeightM * 1.2);
    polyline = proj.points
      .map(
        (p) =>
          `${(20 + (p.x / maxX) * (svgW - 40)).toFixed(1)},${(
            svgH - 20 - (p.y / maxY) * (svgH - 40)
          ).toFixed(1)}`,
      )
      .join(' ');
    plotTitle =
      projDrag === 0
        ? '2D Trajectory y(x) — Exact Analytical Vacuum'
        : '2D Trajectory y(x) — RK4 Quadratic Drag';
  } else if (activeTab === 'oscillator') {
    const maxX = Math.max(1.2, ...osc.points.map((p) => Math.abs(p.x)));
    const maxV = Math.max(1.5, ...osc.points.map((p) => Math.abs(p.v)));
    polyline = osc.points
      .map(
        (p) =>
          `${(svgW / 2 + (p.x / maxX) * (svgW / 2 - 24)).toFixed(1)},${(
            svgH / 2 - (p.v / maxV) * (svgH / 2 - 24)
          ).toFixed(1)}`,
      )
      .join(' ');
    plotTitle = 'Oscillator Phase Space (x vs v) — RK4';
  } else if (activeTab === 'pendulum') {
    const maxTh = Math.max(20, ...pend.points.map((p) => Math.abs(p.thetaDeg)));
    const maxOm = Math.max(1, ...pend.points.map((p) => Math.abs(p.omega)));
    polyline = pend.points
      .map(
        (p) =>
          `${(svgW / 2 + (p.thetaDeg / maxTh) * (svgW / 2 - 24)).toFixed(1)},${(
            svgH / 2 - (p.omega / maxOm) * (svgH / 2 - 24)
          ).toFixed(1)}`,
      )
      .join(' ');
    plotTitle = 'Nonlinear Pendulum Phase Portrait (θ vs ω) — Symplectic Verlet';
  }

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'projectile', label: 'Projectile Motion' },
              { id: 'oscillator', label: 'Damped & Driven Oscillator' },
              { id: 'pendulum', label: 'Nonlinear Pendulum' },
              { id: 'collisions', label: '1D Collisions' },
            ] as Array<{ id: ClassicalTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium ${
                activeTab === t.id
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={resetClassical}
          className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] text-slate-300"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Plot for Projectile / Oscillator / Pendulum */}
      {activeTab !== 'collisions' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
          <div className="flex justify-between font-mono text-[10px] text-slate-300">
            <span>{plotTitle}</span>
            <span className="text-emerald-300">SI Units (m, kg, s, J)</span>
          </div>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-h-60 rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label={plotTitle}
          >
            <line x1={20} y1={svgH / 2} x2={svgW - 20} y2={svgH / 2} stroke="#1e293b" strokeWidth={1} />
            <line x1={svgW / 2} y1={16} x2={svgW / 2} y2={svgH - 16} stroke="#1e293b" strokeWidth={1} />
            <polyline fill="none" stroke="#38bdf8" strokeWidth={2.2} points={polyline} />
          </svg>
        </section>
      )}

      {/* Tab Controls & Readouts */}
      {activeTab === 'projectile' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <div className="flex justify-between">
                <label htmlFor="cm-v0">Launch Speed v₀ (m/s)</label>
                <span className="font-mono text-sky-300">{projSpeed} m/s</span>
              </div>
              <input id="cm-v0" type="range" className="lab-slider w-full" min={5} max={60} step={1} value={projSpeed} onChange={(e) => setProj({ speed: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between">
                <label htmlFor="cm-ang">Launch Angle θ (°)</label>
                <span className="font-mono text-sky-300">{projAngleDeg}°</span>
              </div>
              <input id="cm-ang" type="range" className="lab-slider w-full" min={5} max={85} step={1} value={projAngleDeg} onChange={(e) => setProj({ angle: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between">
                <label htmlFor="cm-drag">Quadratic Drag c_d (kg/m)</label>
                <span className="font-mono text-amber-300">{projDrag.toFixed(3)}</span>
              </div>
              <input id="cm-drag" type="range" className="lab-slider w-full" min={0} max={0.05} step={0.005} value={projDrag} onChange={(e) => setProj({ drag: Number(e.target.value) })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Range R</div>
              <div className="text-sky-300">{proj.rangeM.toFixed(2)} m</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Max Height H</div>
              <div className="text-cyan-300">{proj.maxHeightM.toFixed(2)} m</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Flight Time T</div>
              <div className="text-emerald-300">{proj.flightTimeS.toFixed(2)} s</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Initial Energy (1 kg)</div>
              <div className="text-indigo-300">{proj.initialEnergyJ.toFixed(1)} J</div>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'oscillator' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <div className="flex justify-between"><label htmlFor="cm-k">Stiffness k</label><span className="font-mono text-sky-300">{oscK} N/m</span></div>
              <input id="cm-k" type="range" className="lab-slider w-full" min={1} max={16} step={0.5} value={oscK} onChange={(e) => setOsc({ k: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-b">Damping b</label><span className="font-mono text-amber-300">{oscB.toFixed(2)}</span></div>
              <input id="cm-b" type="range" className="lab-slider w-full" min={0} max={2} step={0.05} value={oscB} onChange={(e) => setOsc({ b: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-df">Drive F₀</label><span className="font-mono text-cyan-300">{oscDriveF.toFixed(1)} N</span></div>
              <input id="cm-df" type="range" className="lab-slider w-full" min={0} max={3} step={0.2} value={oscDriveF} onChange={(e) => setOsc({ driveF: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-dw">Drive ω_d</label><span className="font-mono text-indigo-300">{oscDriveW.toFixed(1)} rad/s</span></div>
              <input id="cm-dw" type="range" className="lab-slider w-full" min={0.5} max={5} step={0.1} value={oscDriveW} onChange={(e) => setOsc({ driveW: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex justify-between font-mono text-[11px] text-slate-300">
            <span>Natural ω₀ = {osc.omega0.toFixed(3)} rad/s</span>
            <span>Final Energy = {osc.finalEnergyJ.toFixed(3)} J</span>
          </div>
        </section>
      )}

      {activeTab === 'pendulum' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="cm-plen">Length L (m)</label><span className="font-mono text-sky-300">{pendLength.toFixed(1)} m</span></div>
              <input id="cm-plen" type="range" className="lab-slider w-full" min={0.5} max={5} step={0.25} value={pendLength} onChange={(e) => setPend({ length: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-pth">Initial Angle θ₀ (°)</label><span className="font-mono text-cyan-300">{pendThetaDeg}°</span></div>
              <input id="cm-pth" type="range" className="lab-slider w-full" min={5} max={170} step={5} value={pendThetaDeg} onChange={(e) => setPend({ thetaDeg: Number(e.target.value) })} />
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px]">
            <span className="text-sky-300">Small-Angle Period T₀ = {pend.smallAnglePeriodS.toFixed(3)} s</span>
            <span className="text-emerald-300">Symplectic Energy Drift = {pend.energyDriftRel.toExponential(2)}</span>
          </div>
        </section>
      )}

      {activeTab === 'collisions' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <div className="flex justify-between"><label htmlFor="cm-m1">m₁ (kg)</label><span className="font-mono">{colM1}</span></div>
              <input id="cm-m1" type="range" className="lab-slider w-full" min={1} max={10} step={0.5} value={colM1} onChange={(e) => setCol({ m1: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-v1">v₁ (m/s)</label><span className="font-mono">{colV1}</span></div>
              <input id="cm-v1" type="range" className="lab-slider w-full" min={-10} max={10} step={0.5} value={colV1} onChange={(e) => setCol({ v1: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-m2">m₂ (kg)</label><span className="font-mono">{colM2}</span></div>
              <input id="cm-m2" type="range" className="lab-slider w-full" min={1} max={10} step={0.5} value={colM2} onChange={(e) => setCol({ m2: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-v2">v₂ (m/s)</label><span className="font-mono">{colV2}</span></div>
              <input id="cm-v2" type="range" className="lab-slider w-full" min={-10} max={10} step={0.5} value={colV2} onChange={(e) => setCol({ v2: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="cm-e">Restitution e</label><span className="font-mono text-cyan-300">{colE.toFixed(2)}</span></div>
              <input id="cm-e" type="range" className="lab-slider w-full" min={0} max={1} step={0.05} value={colE} onChange={(e) => setCol({ e: Number(e.target.value) })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Final Velocities</div>
              <div className="text-sky-300">v₁′ = {col.v1After.toFixed(3)} m/s</div>
              <div className="text-cyan-300">v₂′ = {col.v2After.toFixed(3)} m/s</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Momentum Conservation</div>
              <div className="text-emerald-300">p: {col.pBefore.toFixed(2)} → {col.pAfter.toFixed(2)}</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Kinetic Energy</div>
              <div className="text-slate-200">{col.kBefore.toFixed(2)} → {col.kAfter.toFixed(2)} J</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <div className="text-[10px] text-slate-400">Energy Dissipated ΔK</div>
              <div className="text-amber-300">{col.energyLossJ.toFixed(3)} J</div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
