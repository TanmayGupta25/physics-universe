import { RotateCcw } from 'lucide-react';
import {
  computeLengthContraction,
  computeLongitudinalDopplerFactor,
  computeRelativisticKinematics,
  computeTimeDilation,
  lorentzTransform,
  relativisticVelocityAddition,
} from '../simulation/calculations/specialRelativity';
import {
  type RelativityTab,
  useSpecialRelativityStore,
} from '../state/specialRelativityStore';

export function SpecialRelativityWorkspace() {
  const activeTab = useSpecialRelativityStore((s) => s.activeTab);
  const beta = useSpecialRelativityStore((s) => s.beta);
  const beta2 = useSpecialRelativityStore((s) => s.beta2);
  const eventCt = useSpecialRelativityStore((s) => s.eventCt);
  const eventX = useSpecialRelativityStore((s) => s.eventX);
  const properTimeS = useSpecialRelativityStore((s) => s.properTimeS);
  const properLengthM = useSpecialRelativityStore((s) => s.properLengthM);
  const restMassMeV = useSpecialRelativityStore((s) => s.restMassMeV);

  const setActiveTab = useSpecialRelativityStore((s) => s.setActiveTab);
  const setBeta = useSpecialRelativityStore((s) => s.setBeta);
  const setBeta2 = useSpecialRelativityStore((s) => s.setBeta2);
  const setEvent = useSpecialRelativityStore((s) => s.setEvent);
  const setProperTimeS = useSpecialRelativityStore((s) => s.setProperTimeS);
  const setProperLengthM = useSpecialRelativityStore((s) => s.setProperLengthM);
  const setRestMassMeV = useSpecialRelativityStore((s) => s.setRestMassMeV);
  const resetSpecialRelativity = useSpecialRelativityStore(
    (s) => s.resetSpecialRelativity,
  );

  const lt = lorentzTransform(eventCt, eventX, beta);
  const td = computeTimeDilation(properTimeS, beta);
  const lc = computeLengthContraction(properLengthM, beta);
  const vSum = relativisticVelocityAddition(beta, beta2);
  const kin = computeRelativisticKinematics(restMassMeV, beta);
  const doppler = computeLongitudinalDopplerFactor(beta);

  // Minkowski SVG coordinates (range [-6, 6] in ct and x)
  const svgSize = 360;
  const scale = svgSize / 12;
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const toSvgX = (x: number) => cx + x * scale;
  const toSvgY = (ct: number) => cy - ct * scale;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#03050a] lg:flex-row">
      {/* Left: Minkowski Spacetime Diagram */}
      <div className="flex flex-col items-center justify-center border-b border-slate-800/80 bg-[#040711] p-4 lg:w-[46%] lg:border-b-0 lg:border-r">
        <div className="mb-2 flex w-full max-w-[380px] items-center justify-between">
          <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
            ANALYTICAL MINKOWSKI (1+1)D
          </span>
          <span className="font-mono text-[11px] text-cyan-300">
            γ = {lt.gamma.toFixed(4)}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="w-full max-w-[360px] rounded-lg border border-slate-800/90 bg-[#050914]"
          role="img"
          aria-label="Minkowski spacetime diagram showing light cone, boosted axes, and event coordinates"
        >
          {/* Grid */}
          {[-4, -2, 2, 4].map((v) => (
            <g key={v} opacity={0.25}>
              <line x1={toSvgX(v)} y1={0} x2={toSvgX(v)} y2={svgSize} stroke="#475569" strokeWidth={1} />
              <line x1={0} y1={toSvgY(v)} x2={svgSize} y2={toSvgY(v)} stroke="#475569" strokeWidth={1} />
            </g>
          ))}

          {/* Light cone ct = ±x */}
          <line x1={0} y1={svgSize} x2={svgSize} y2={0} stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.85} />
          <line x1={0} y1={0} x2={svgSize} y2={svgSize} stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.85} />

          {/* Rest-frame axes */}
          <line x1={cx} y1={8} x2={cx} y2={svgSize - 8} stroke="#94a3b8" strokeWidth={1.4} />
          <line x1={8} y1={cy} x2={svgSize - 8} y2={cy} stroke="#94a3b8" strokeWidth={1.4} />
          <text x={cx + 6} y={18} fill="#cbd5e1" fontSize="11" fontFamily="monospace">ct</text>
          <text x={svgSize - 20} y={cy - 6} fill="#cbd5e1" fontSize="11" fontFamily="monospace">x</text>

          {/* Boosted frame axes: ct' has x = β*ct; x' has ct = β*x */}
          <line
            x1={toSvgX(-5.5 * beta)}
            y1={toSvgY(-5.5)}
            x2={toSvgX(5.5 * beta)}
            y2={toSvgY(5.5)}
            stroke="#38bdf8"
            strokeWidth={1.6}
          />
          <line
            x1={toSvgX(-5.5)}
            y1={toSvgY(-5.5 * beta)}
            x2={toSvgX(5.5)}
            y2={toSvgY(5.5 * beta)}
            stroke="#22d3ee"
            strokeWidth={1.6}
          />
          <text x={toSvgX(5.1 * beta) + 4} y={toSvgY(5.1)} fill="#38bdf8" fontSize="11" fontFamily="monospace">ct′</text>
          <text x={toSvgX(5.0)} y={toSvgY(5.0 * beta) - 6} fill="#22d3ee" fontSize="11" fontFamily="monospace">x′</text>

          {/* Event Point */}
          <circle cx={toSvgX(eventX)} cy={toSvgY(eventCt)} r={5.5} fill="#34d399" stroke="#ecfdf5" strokeWidth={1.5} />
          <text x={toSvgX(eventX) + 8} y={toSvgY(eventCt) - 6} fill="#a7f3d0" fontSize="10" fontFamily="monospace">
            E({eventCt.toFixed(1)}, {eventX.toFixed(1)})
          </text>
        </svg>

        <p className="mt-2 max-w-[360px] text-center text-[11px] text-slate-400">
          Light cones (±45°, amber) remain invariant across all inertial boosts. Boosted axes
          (ct′, x′) tilt inward by arctan(β).
        </p>
      </div>

      {/* Right: Controls & Experiments */}
      <div className="lab-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-24 pt-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: 'spacetime', label: 'Lorentz & Spacetime' },
                { id: 'dilation', label: 'Dilation, Contraction & Velocity' },
                { id: 'kinematics', label: 'Energy & Momentum' },
              ] as Array<{ id: RelativityTab; label: string }>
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
            onClick={resetSpecialRelativity}
            className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] text-slate-300"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        {/* Shared Beta Slider */}
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
          <div className="flex justify-between text-xs">
            <label htmlFor="sr-beta" className="text-slate-200">
              Relative Frame Velocity β = v / c
            </label>
            <span className="font-mono text-cyan-300">
              β = {beta.toFixed(2)} (γ = {lt.gamma.toFixed(4)})
            </span>
          </div>
          <input
            id="sr-beta"
            type="range"
            className="lab-slider w-full"
            min={-0.95}
            max={0.95}
            step={0.05}
            value={beta}
            onChange={(e) => setBeta(Number(e.target.value))}
          />
        </section>

        {activeTab === 'spacetime' && (
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="sr-ct" className="text-slate-300">Event Time ct</label>
                  <span className="font-mono text-sky-300">{eventCt.toFixed(2)}</span>
                </div>
                <input
                  id="sr-ct"
                  type="range"
                  className="lab-slider w-full"
                  min={-5}
                  max={5}
                  step={0.5}
                  value={eventCt}
                  onChange={(e) => setEvent(Number(e.target.value), eventX)}
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="sr-x" className="text-slate-300">Event Position x</label>
                  <span className="font-mono text-sky-300">{eventX.toFixed(2)}</span>
                </div>
                <input
                  id="sr-x"
                  type="range"
                  className="lab-slider w-full"
                  min={-5}
                  max={5}
                  step={0.5}
                  value={eventX}
                  onChange={(e) => setEvent(eventCt, Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-xs">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Boosted Coordinates</div>
                <div className="text-sky-300">ct′ = {lt.ctPrime.toFixed(4)}</div>
                <div className="text-cyan-300">x′ = {lt.xPrime.toFixed(4)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Invariant Interval s²</div>
                <div className="text-emerald-300">s² = {lt.intervalSquared.toFixed(4)}</div>
                <div className="text-emerald-300">s′² = {lt.intervalSquaredPrime.toFixed(4)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Causal Structure</div>
                <div className="uppercase text-amber-300">{lt.intervalType}</div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'dilation' && (
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="sr-tau" className="text-slate-300">Proper Time Δτ (s)</label>
                  <span className="font-mono text-sky-300">{properTimeS.toFixed(1)} s</span>
                </div>
                <input
                  id="sr-tau"
                  type="range"
                  className="lab-slider w-full"
                  min={1}
                  max={50}
                  step={1}
                  value={properTimeS}
                  onChange={(e) => setProperTimeS(Number(e.target.value))}
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="sr-l0" className="text-slate-300">Proper Length L₀ (m)</label>
                  <span className="font-mono text-sky-300">{properLengthM.toFixed(0)} m</span>
                </div>
                <input
                  id="sr-l0"
                  type="range"
                  className="lab-slider w-full"
                  min={10}
                  max={200}
                  step={5}
                  value={properLengthM}
                  onChange={(e) => setProperLengthM(Number(e.target.value))}
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="sr-beta2" className="text-slate-300">Object Speed β₂</label>
                  <span className="font-mono text-indigo-300">{beta2.toFixed(2)}</span>
                </div>
                <input
                  id="sr-beta2"
                  type="range"
                  className="lab-slider w-full"
                  min={-0.95}
                  max={0.95}
                  step={0.05}
                  value={beta2}
                  onChange={(e) => setBeta2(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Dilated Time Δt = γΔτ</div>
                <div className="text-sky-300">{td.dilatedTime.toFixed(3)} s</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Contracted Length L = L₀/γ</div>
                <div className="text-cyan-300">{lc.contractedLength.toFixed(3)} m</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Relativistic Velocity Sum</div>
                <div className="text-emerald-300">β_total = {vSum.toFixed(5)} c</div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Longitudinal Doppler Factor √((1+β)/(1−β)) = {doppler.toFixed(4)}. Note that
              time dilation and length contraction describe frame-dependent coordinate
              measurements, not internal mechanical deformation in the object’s rest frame.
            </p>
          </section>
        )}

        {activeTab === 'kinematics' && (
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-300">Rest Energy Presets:</span>
              {[
                ['Electron (0.511 MeV)', 0.511],
                ['Muon (105.7 MeV)', 105.7],
                ['Proton (938.3 MeV)', 938.272],
              ].map(([lbl, val]) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setRestMassMeV(Number(val))}
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[10px] text-sky-200"
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Rest Energy mc²</div>
                <div className="text-slate-200">{kin.restEnergyMeV.toFixed(3)} MeV</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Total Energy E = γmc²</div>
                <div className="text-sky-300">{kin.totalEnergyMeV.toFixed(3)} MeV</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Kinetic K = (γ−1)mc²</div>
                <div className="text-cyan-300">{kin.kineticEnergyMeV.toFixed(3)} MeV</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">Momentum pc = γmc²β</div>
                <div className="text-emerald-300">{kin.momentumMeVOverC.toFixed(3)} MeV</div>
              </div>
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              Invariant Residual |E² − (pc)² − (mc²)²| = {kin.invariantResidual.toExponential(2)} MeV²
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
