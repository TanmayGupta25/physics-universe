import { useMemo, useState } from 'react';
import { solveHarmonicOscillator } from '../simulation/calculations/harmonicOscillator';
import { NM_TO_METERS } from '../simulation/calculations/quantumWell';
import { getEffectiveMassKg, useQuantumStore } from '../state/quantumStore';

export function QuantumHarmonicWorkspace() {
  const experimentId = useQuantumStore((s) => s.experimentId);
  const selectQuantumExperiment = useQuantumStore((s) => s.selectQuantumExperiment);

  const hoQuantumNumber = useQuantumStore((s) => s.hoQuantumNumber);
  const hoOmega1e14 = useQuantumStore((s) => s.hoOmega1e14);
  const hoXMaxNm = useQuantumStore((s) => s.hoXMaxNm);
  const hoGridSize = useQuantumStore((s) => s.hoGridSize);
  const hoShowPotential = useQuantumStore((s) => s.hoShowPotential);
  const hoShowClassical = useQuantumStore((s) => s.hoShowClassical);
  const hoShowNodes = useQuantumStore((s) => s.hoShowNodes);
  const hoShowEnergyLevels = useQuantumStore((s) => s.hoShowEnergyLevels);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const setHoQuantumNumber = useQuantumStore((s) => s.setHoQuantumNumber);

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const omegaRadS = hoOmega1e14 * 1e14;

  const result = useMemo(
    () =>
      solveHarmonicOscillator(
        {
          quantumNumber: hoQuantumNumber,
          massKg,
          angularFrequencyRadS: omegaRadS,
          xMaxMeters: hoXMaxNm * NM_TO_METERS,
          gridSize: hoGridSize,
        },
        Math.max(8, hoQuantumNumber + 2)
      ),
    [hoQuantumNumber, massKg, omegaRadS, hoXMaxNm, hoGridSize]
  );

  const { samples, numericalDiagnostics, energySpectrum } = result;
  const xTurnNm = result.turningPointMeters / NM_TO_METERS;
  const aHoNm = result.oscillatorLengthMeters / NM_TO_METERS;

  const svgW = 680;
  const padL = 54;
  const padR = 46;
  const plotW = svgW - padL - padR;

  const xNmToPx = (xNm: number) => padL + ((xNm + hoXMaxNm) / (2 * hoXMaxNm)) * plotW;

  // Graph 1: Wavefunction psi_n(x)
  const psiH = 175;
  const psiPadT = 16;
  const psiPadB = 24;
  const psiZeroY = psiPadT + (psiH - psiPadT - psiPadB) * 0.5;
  const psiHalfH = (psiH - psiPadT - psiPadB) * 0.44;
  const maxAbsPsi = Math.max(1e-12, numericalDiagnostics.maxAbsPsi);

  const psiPath = useMemo(() => {
    const stride = Math.max(1, Math.floor(samples.length / 260));
    let path = '';
    for (let i = 0; i < samples.length; i += stride) {
      const pt = samples[i];
      const px = padL + ((pt.xNm + hoXMaxNm) / (2 * hoXMaxNm)) * plotW;
      const norm = (pt.psi / maxAbsPsi) * amplitudeVisualScale;
      const py = psiZeroY - Math.max(-1.05, Math.min(1.05, norm)) * psiHalfH;
      path += `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
    }
    return path;
  }, [samples, hoXMaxNm, plotW, maxAbsPsi, amplitudeVisualScale, psiZeroY, psiHalfH]);

  // Graph 2: Probability Density |psi|^2 >= 0, Classical P_cl(x), & Potential V(x)
  const rhoH = 195;
  const rhoPadT = 16;
  const rhoPadB = 26;
  const rhoPlotH = rhoH - rhoPadT - rhoPadB;
  const rhoBaseY = rhoPadT + rhoPlotH;

  const maxQuantumRho = useMemo(() => {
    let m = 1e-12;
    for (const s of samples) {
      if (s.probabilityDensity > m) m = s.probabilityDensity;
    }
    return m * 1.15;
  }, [samples]);

  const maxPotEv = useMemo(() => {
    const edgePot = samples[samples.length - 1]?.potentialEv ?? 1;
    return Math.max(result.energyEv * 1.35, edgePot * 1.05, 0.5);
  }, [samples, result.energyEv]);

  const { rhoPath, classicalPath, potPath } = useMemo(() => {
    const stride = Math.max(1, Math.floor(samples.length / 260));
    let qStr = '';
    let cStr = '';
    let pStr = '';

    for (let i = 0; i < samples.length; i += stride) {
      const pt = samples[i];
      const px = padL + ((pt.xNm + hoXMaxNm) / (2 * hoXMaxNm)) * plotW;
      const pyQ =
        rhoBaseY - Math.min(1.05, pt.probabilityDensity / maxQuantumRho) * (rhoPlotH * 0.9);
      const pyC =
        rhoBaseY - Math.min(1.05, pt.classicalDensity / maxQuantumRho) * (rhoPlotH * 0.9);
      const pyP =
        rhoBaseY - Math.min(1.02, pt.potentialEv / maxPotEv) * (rhoPlotH * 0.92);

      const cmd = i === 0 ? 'M' : 'L';
      qStr += `${cmd}${px.toFixed(2)},${pyQ.toFixed(2)}`;
      cStr += `${cmd}${px.toFixed(2)},${pyC.toFixed(2)}`;
      pStr += `${cmd}${px.toFixed(2)},${pyP.toFixed(2)}`;
    }
    return { rhoPath: qStr, classicalPath: cStr, potPath: pStr };
  }, [samples, hoXMaxNm, plotW, rhoBaseY, rhoPlotH, maxQuantumRho, maxPotEv]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const frac = (relX - padL) / plotW;
    if (frac >= 0 && frac <= 1) {
      setHoverIdx(Math.min(samples.length - 1, Math.max(0, Math.round(frac * (samples.length - 1)))));
    } else {
      setHoverIdx(null);
    }
  };

  const hovered = hoverIdx !== null ? samples[hoverIdx] : null;
  const maxSpecE = energySpectrum[energySpectrum.length - 1]?.energyEv ?? 1;

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 sm:px-6">
      {/* Experiment Switcher & Telemetry Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded border border-slate-800 bg-slate-950 p-0.5">
            <button
              type="button"
              onClick={() => selectQuantumExperiment('infinite-well')}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                experimentId === 'infinite-well'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Exp A: Infinite Well
            </button>
            <button
              type="button"
              onClick={() => selectQuantumExperiment('tunneling-barrier')}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                experimentId === 'tunneling-barrier'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Exp B: Tunnelling
            </button>
            <button
              type="button"
              onClick={() => selectQuantumExperiment('double-slit')}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                experimentId === 'double-slit'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Exp C: Double-Slit
            </button>
            <button
              type="button"
              onClick={() => selectQuantumExperiment('wavepacket-tdse')}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                experimentId === 'wavepacket-tdse'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Exp D: Wavepacket TDSE
            </button>
            <button
              type="button"
              onClick={() => selectQuantumExperiment('harmonic-oscillator')}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                experimentId === 'harmonic-oscillator'
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Exp E: Harmonic Oscillator
            </button>
          </div>
          <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-emerald-300">
            Exact Analytical Eigenstates
          </span>
        </div>

        <div className="flex items-center gap-4 font-mono">
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">State / Nodes</div>
            <div className="text-xs font-semibold text-sky-300">
              n = {hoQuantumNumber} ({numericalDiagnostics.detectedNodeCount} nodes)
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Energy E_{hoQuantumNumber}</div>
            <div className="text-xs font-semibold text-cyan-300">
              {result.energyEv.toFixed(4)} eV
            </div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="text-[9px] uppercase text-slate-500">a_ho / x_max</div>
            <div className="text-xs font-semibold text-slate-200">
              {aHoNm.toFixed(2)} / ±{xTurnNm.toFixed(2)} nm
            </div>
          </div>
        </div>
      </div>

      {/* Main Plots + Energy Ladder */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          hoShowEnergyLevels ? 'xl:grid-cols-[1fr_250px]' : ''
        }`}
      >
        <div className="space-y-3">
          {/* Graph 1: Wavefunction psi_n(x) */}
          {(displayMode === 'both' || displayMode === 'wavefunction') && (
            <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-semibold text-slate-200">
                    Hermite–Gaussian Eigenfunction ψ_{hoQuantumNumber}(x)
                  </span>
                  <span className="text-sky-300">— ψₙ(x)</span>
                  <span className="text-amber-300/80">┆ ±x_max = ±{xTurnNm.toFixed(2)} nm</span>
                  {hoShowNodes && hoQuantumNumber > 0 && (
                    <span className="text-pink-300">● Nodes ({numericalDiagnostics.detectedNodeCount})</span>
                  )}
                </div>
                <span className="text-slate-500">
                  Visual Scale: {amplitudeVisualScale.toFixed(2)}× (display only)
                </span>
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${psiH}`}
                className="w-full"
                onPointerMove={handlePointerMove}
                onPointerLeave={() => setHoverIdx(null)}
                role="img"
                aria-label={`Harmonic oscillator wavefunction n=${hoQuantumNumber}`}
              >
                {/* Classically forbidden region shading |x| > x_max */}
                {xTurnNm < hoXMaxNm && (
                  <>
                    <rect
                      x={padL}
                      y={psiPadT}
                      width={Math.max(0, xNmToPx(-xTurnNm) - padL)}
                      height={psiH - psiPadT - psiPadB}
                      fill="#1e293b"
                      opacity="0.25"
                    />
                    <rect
                      x={xNmToPx(xTurnNm)}
                      y={psiPadT}
                      width={Math.max(0, padL + plotW - xNmToPx(xTurnNm))}
                      height={psiH - psiPadT - psiPadB}
                      fill="#1e293b"
                      opacity="0.25"
                    />
                    <line
                      x1={xNmToPx(-xTurnNm)}
                      y1={psiPadT}
                      x2={xNmToPx(-xTurnNm)}
                      y2={psiH - psiPadB}
                      stroke="#f59e0b"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.65"
                    />
                    <line
                      x1={xNmToPx(xTurnNm)}
                      y1={psiPadT}
                      x2={xNmToPx(xTurnNm)}
                      y2={psiH - psiPadB}
                      stroke="#f59e0b"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      opacity="0.65"
                    />
                  </>
                )}

                <line x1={padL} y1={psiZeroY} x2={padL + plotW} y2={psiZeroY} stroke="#334155" strokeWidth="1" />
                <text x={padL - 6} y={psiZeroY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                  0
                </text>

                <path d={psiPath} fill="none" stroke="#38bdf8" strokeWidth="2.1" />

                {hoShowNodes &&
                  numericalDiagnostics.detectedNodesMeters.map((xM, idx) => (
                    <circle
                      key={idx}
                      cx={xNmToPx(xM / NM_TO_METERS)}
                      cy={psiZeroY}
                      r="3.2"
                      fill="#060a14"
                      stroke="#f472b6"
                      strokeWidth="1.5"
                    />
                  ))}

                {hovered && (
                  <line
                    x1={xNmToPx(hovered.xNm)}
                    y1={psiPadT}
                    x2={xNmToPx(hovered.xNm)}
                    y2={psiH - psiPadB}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                )}

                <text x={padL} y={psiH - 5} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  −{hoXMaxNm.toFixed(1)} nm
                </text>
                <text x={padL + plotW / 2} y={psiH - 5} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  0 nm
                </text>
                <text x={padL + plotW} y={psiH - 5} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  +{hoXMaxNm.toFixed(1)} nm
                </text>
              </svg>
            </div>
          )}

          {/* Graph 2: Probability Density |psi_n|^2 vs Classical P_cl(x) + Separate-Axis Potential V(x) */}
          {(displayMode === 'both' || displayMode === 'probability') && (
            <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-semibold text-slate-200">
                    Probability Density |ψ_{hoQuantumNumber}(x)|² ≥ 0
                  </span>
                  <span className="text-cyan-300">— Quantum |ψ|² (left axis)</span>
                  {hoShowClassical && (
                    <span className="text-rose-300">
                      ··· Classical Fixed-Energy P_cl(x)
                    </span>
                  )}
                  {hoShowPotential && (
                    <span className="text-amber-300">— V(x) (right eV axis)</span>
                  )}
                </div>
                {hovered && (
                  <span className="text-slate-300">
                    x = {hovered.xNm.toFixed(2)} nm • |ψ|² ={' '}
                    {(hovered.probabilityDensity * NM_TO_METERS).toFixed(3)} nm⁻¹ • V ={' '}
                    {hovered.potentialEv.toFixed(2)} eV
                  </span>
                )}
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${rhoH}`}
                className="w-full"
                onPointerMove={handlePointerMove}
                onPointerLeave={() => setHoverIdx(null)}
                role="img"
                aria-label="Quantum vs Classical Probability Density and Parabolic Potential"
              >
                <line x1={padL} y1={rhoBaseY} x2={padL + plotW} y2={rhoBaseY} stroke="#334155" strokeWidth="1.2" />
                <text x={padL - 6} y={rhoBaseY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                  0
                </text>

                {hoShowPotential && (
                  <>
                    <text x={padL + plotW + 6} y={rhoPadT + 8} textAnchor="start" fill="#f59e0b" fontSize="8.5" fontFamily="monospace">
                      V (eV)
                    </text>
                    {/* Energy eigenvalue E_n line on right eV axis */}
                    <line
                      x1={padL}
                      y1={rhoBaseY - Math.min(1, result.energyEv / maxPotEv) * (rhoPlotH * 0.92)}
                      x2={padL + plotW}
                      y2={rhoBaseY - Math.min(1, result.energyEv / maxPotEv) * (rhoPlotH * 0.92)}
                      stroke="#38bdf8"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                      opacity="0.45"
                    />
                    <path d={potPath} fill="none" stroke="#f59e0b" strokeWidth="1.6" opacity="0.85" />
                  </>
                )}

                {hoShowClassical && (
                  <path
                    d={classicalPath}
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                    opacity="0.9"
                  />
                )}

                <path d={rhoPath} fill="none" stroke="#22d3ee" strokeWidth="2.1" />

                {hovered && (
                  <line
                    x1={xNmToPx(hovered.xNm)}
                    y1={rhoPadT}
                    x2={xNmToPx(hovered.xNm)}
                    y2={rhoBaseY}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                )}

                <text x={padL} y={rhoH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  −{hoXMaxNm.toFixed(1)} nm
                </text>
                <text x={padL + plotW / 2} y={rhoH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  Position x (nm)
                </text>
                <text x={padL + plotW} y={rhoH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  +{hoXMaxNm.toFixed(1)} nm
                </text>
              </svg>
            </div>
          )}
        </div>

        {/* Energy Level Ladder */}
        {hoShowEnergyLevels && (
          <div className="flex flex-col rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                Energy Ladder (Eₙ = ħω(n+½))
              </h3>
              <span className="font-mono text-[10px] text-sky-400">
                ΔE = {result.levelSpacingEv.toFixed(3)} eV
              </span>
            </div>

            <svg viewBox="0 0 250 245" className="w-full select-none" role="img" aria-label="Harmonic Oscillator Energy Ladder">
              {/* Parabolic well guide */}
              <path
                d="M22,12 Q74,242 126,12"
                fill="none"
                stroke="#334155"
                strokeWidth="1.5"
              />
              {energySpectrum.slice(-8).map((lvl) => {
                const frac = maxSpecE > 0 ? lvl.energyEv / maxSpecE : 0;
                const y = 224 - frac * 198;
                const isSelected = lvl.n === hoQuantumNumber;
                return (
                  <g
                    key={lvl.n}
                    onClick={() => setHoQuantumNumber(lvl.n)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select harmonic state n=${lvl.n}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setHoQuantumNumber(lvl.n);
                      }
                    }}
                  >
                    <rect x="20" y={y - 8} width="226" height="16" fill="transparent" />
                    <line
                      x1="36"
                      y1={y}
                      x2="112"
                      y2={y}
                      stroke={isSelected ? '#38bdf8' : '#475569'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      x="130"
                      y={y + 3}
                      fill={isSelected ? '#7dd3fc' : '#94a3b8'}
                      fontSize="9.5"
                      fontFamily="monospace"
                      fontWeight={isSelected ? '700' : '400'}
                    >
                      n={lvl.n} ({lvl.energyEv.toFixed(3)} eV)
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 space-y-1 border-t border-slate-800/80 pt-2 text-[10px] leading-relaxed text-slate-400">
              <div>
                Equal spacing <span className="font-mono text-sky-300">ΔE = ħω</span> and
                nonzero zero-point energy{' '}
                <span className="font-mono text-emerald-300">E₀ = ½ħω</span>.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
