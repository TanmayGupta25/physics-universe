import { RotateCcw } from 'lucide-react';
import {
  computeFaradayInduction,
  evaluateElectrostaticField,
  simulateLorentzTrajectory,
} from '../simulation/calculations/electromagnetism';
import {
  type EmPreset,
  type EmTab,
  useElectromagnetismStore,
} from '../state/electromagnetismStore';

export function ElectromagnetismWorkspace() {
  const activeTab = useElectromagnetismStore((s) => s.activeTab);
  const preset = useElectromagnetismStore((s) => s.preset);
  const charges = useElectromagnetismStore((s) => s.charges);
  const probeX = useElectromagnetismStore((s) => s.probeX);
  const probeY = useElectromagnetismStore((s) => s.probeY);

  const lorentzQ = useElectromagnetismStore((s) => s.lorentzQ);
  const lorentzBz = useElectromagnetismStore((s) => s.lorentzBz);
  const lorentzEx = useElectromagnetismStore((s) => s.lorentzEx);
  const lorentzV0x = useElectromagnetismStore((s) => s.lorentzV0x);

  const indN = useElectromagnetismStore((s) => s.indN);
  const indB0 = useElectromagnetismStore((s) => s.indB0);
  const indOmega = useElectromagnetismStore((s) => s.indOmega);
  const indTimeS = useElectromagnetismStore((s) => s.indTimeS);

  const setActiveTab = useElectromagnetismStore((s) => s.setActiveTab);
  const setPreset = useElectromagnetismStore((s) => s.setPreset);
  const setProbe = useElectromagnetismStore((s) => s.setProbe);
  const setLorentz = useElectromagnetismStore((s) => s.setLorentz);
  const setInduction = useElectromagnetismStore((s) => s.setInduction);
  const resetEm = useElectromagnetismStore((s) => s.resetEm);

  const probe = evaluateElectrostaticField(charges, probeX, probeY, 0.08);
  const lorentz = simulateLorentzTrajectory({
    qC: lorentzQ,
    mKg: 1,
    v0x: lorentzV0x,
    v0y: 0,
    ex: lorentzEx,
    ey: 0,
    bz: lorentzBz,
    durationS: 8,
  });
  const ind = computeFaradayInduction({
    turnsN: indN,
    areaM2: 0.05,
    b0T: indB0,
    omegaRadS: indOmega,
    resistanceOhm: 10,
    tS: indTimeS,
  });

  // Electrostatics vector field grid (-3..3)
  const svgW = 380;
  const svgH = 260;
  const arrows: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  if (activeTab === 'electrostatics') {
    for (let gx = -2.7; gx <= 2.71; gx += 0.6) {
      for (let gy = -2.1; gy <= 2.11; gy += 0.6) {
        const f = evaluateElectrostaticField(charges, gx, gy, 0.25);
        const mag = f.magnitude || 1;
        const len = Math.min(16, 4 + Math.log10(1 + mag) * 2.5);
        const sx = svgW / 2 + (gx / 3.2) * (svgW / 2);
        const sy = svgH / 2 - (gy / 2.5) * (svgH / 2);
        arrows.push({
          x1: sx,
          y1: sy,
          x2: sx + (f.ex / mag) * len,
          y2: sy - (f.ey / mag) * len,
        });
      }
    }
  }

  // Lorentz trajectory polyline
  const lorPts = lorentz.points;
  const lorMax = Math.max(
    2,
    ...lorPts.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y))),
  );
  const lorPoly = lorPts
    .map(
      (p) =>
        `${(svgW / 2 + (p.x / lorMax) * (svgW / 2 - 20)).toFixed(1)},${(
          svgH / 2 - (p.y / lorMax) * (svgH / 2 - 20)
        ).toFixed(1)}`,
    )
    .join(' ');

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'electrostatics', label: 'Coulomb Vector Field' },
              { id: 'lorentz', label: 'Lorentz Force Trajectory' },
              { id: 'induction', label: 'Faraday Induction' },
            ] as Array<{ id: EmTab; label: string }>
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
          onClick={resetEm}
          className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] text-slate-300"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {activeTab === 'electrostatics' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(['monopole', 'dipole', 'quadrupole'] as EmPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`rounded border px-2.5 py-1 font-mono text-[11px] capitalize ${
                    preset === p
                      ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              Source-Calculated Superposition (q = ±2 µC)
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-w-[440px] rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="2D electrostatic vector field and probe point"
          >
            {arrows.map((a, idx) => (
              <line key={idx} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} stroke="#38bdf8" strokeWidth={1.3} opacity={0.75} />
            ))}
            {charges.map((ch) => (
              <circle
                key={ch.id}
                cx={svgW / 2 + (ch.x / 3.2) * (svgW / 2)}
                cy={svgH / 2 - (ch.y / 2.5) * (svgH / 2)}
                r={7}
                fill={ch.qMicroC > 0 ? '#f43f5e' : '#3b82f6'}
                stroke="#f8fafc"
                strokeWidth={1.2}
              />
            ))}
            <circle
              cx={svgW / 2 + (probeX / 3.2) * (svgW / 2)}
              cy={svgH / 2 - (probeY / 2.5) * (svgH / 2)}
              r={5}
              fill="#10b981"
            />
          </svg>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="flex justify-between"><label htmlFor="em-px">Probe x (m)</label><span className="font-mono">{probeX.toFixed(1)} m</span></div>
              <input id="em-px" type="range" className="lab-slider w-full" min={-2.5} max={2.5} step={0.25} value={probeX} onChange={(e) => setProbe(Number(e.target.value), probeY)} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-py">Probe y (m)</label><span className="font-mono">{probeY.toFixed(1)} m</span></div>
              <input id="em-py" type="range" className="lab-slider w-full" min={-2.0} max={2.0} step={0.25} value={probeY} onChange={(e) => setProbe(probeX, Number(e.target.value))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <span className="text-slate-400">|E| at Probe: </span>
              <span className="text-sky-300">{probe.magnitude.toFixed(1)} V/m</span>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
              <span className="text-slate-400">Potential V: </span>
              <span className="text-cyan-300">{probe.potentialV.toFixed(1)} V</span>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'lorentz' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-w-[440px] rounded border border-slate-800 bg-[#040711]"
            role="img"
            aria-label="Charged particle trajectory in crossed E and B fields"
          >
            <line x1={16} y1={svgH / 2} x2={svgW - 16} y2={svgH / 2} stroke="#1e293b" strokeWidth={1} />
            <line x1={svgW / 2} y1={16} x2={svgW / 2} y2={svgH - 16} stroke="#1e293b" strokeWidth={1} />
            <polyline fill="none" stroke="#22d3ee" strokeWidth={2} points={lorPoly} />
          </svg>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <div className="flex justify-between"><label htmlFor="em-q">Charge q (C)</label><span className="font-mono">{lorentzQ}</span></div>
              <input id="em-q" type="range" className="lab-slider w-full" min={-2} max={2} step={0.5} value={lorentzQ} onChange={(e) => setLorentz({ q: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-bz">B_z (T)</label><span className="font-mono">{lorentzBz}</span></div>
              <input id="em-bz" type="range" className="lab-slider w-full" min={0.5} max={4} step={0.25} value={lorentzBz} onChange={(e) => setLorentz({ bz: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-ex">E_x (V/m)</label><span className="font-mono">{lorentzEx}</span></div>
              <input id="em-ex" type="range" className="lab-slider w-full" min={-2} max={2} step={0.25} value={lorentzEx} onChange={(e) => setLorentz({ ex: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-vx">v₀ₓ (m/s)</label><span className="font-mono">{lorentzV0x}</span></div>
              <input id="em-vx" type="range" className="lab-slider w-full" min={1} max={6} step={0.5} value={lorentzV0x} onChange={(e) => setLorentz({ v0x: Number(e.target.value) })} />
            </div>
          </div>

          <div className="flex justify-between font-mono text-[11px] text-slate-300">
            <span>Cyclotron ω_c = {lorentz.cyclotronOmegaRadS.toFixed(3)} rad/s</span>
            <span>Ideal B-only Radius r_c = {lorentz.cyclotronRadiusM !== null ? `${lorentz.cyclotronRadiusM.toFixed(3)} m` : '∞'}</span>
          </div>
        </section>
      )}

      {activeTab === 'induction' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <div className="flex justify-between"><label htmlFor="em-n">Turns N</label><span className="font-mono">{indN}</span></div>
              <input id="em-n" type="range" className="lab-slider w-full" min={10} max={200} step={10} value={indN} onChange={(e) => setInduction({ n: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-b0">B₀ (T)</label><span className="font-mono">{indB0.toFixed(2)}</span></div>
              <input id="em-b0" type="range" className="lab-slider w-full" min={0.1} max={2} step={0.1} value={indB0} onChange={(e) => setInduction({ b0: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-om">ω (rad/s)</label><span className="font-mono">{indOmega}</span></div>
              <input id="em-om" type="range" className="lab-slider w-full" min={1} max={12} step={0.5} value={indOmega} onChange={(e) => setInduction({ omega: Number(e.target.value) })} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="em-t">Time t (s)</label><span className="font-mono">{indTimeS.toFixed(2)}</span></div>
              <input id="em-t" type="range" className="lab-slider w-full" min={0} max={2} step={0.05} value={indTimeS} onChange={(e) => setInduction({ t: Number(e.target.value) })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><div className="text-[10px] text-slate-400">Flux Φ_B(t)</div><div className="text-sky-300">{ind.fluxWb.toFixed(4)} Wb</div></div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><div className="text-[10px] text-slate-400">Induced EMF ε(t)</div><div className="text-cyan-300">{ind.emfV.toFixed(3)} V</div></div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><div className="text-[10px] text-slate-400">Current I(t) (10 Ω)</div><div className="text-emerald-300">{ind.currentA.toFixed(4)} A</div></div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2"><div className="text-[10px] text-slate-400">Peak EMF</div><div className="text-amber-300">{ind.peakEmfV.toFixed(3)} V</div></div>
          </div>
        </section>
      )}
    </div>
  );
}
