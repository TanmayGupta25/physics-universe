import { StepForward } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ELEMENTARY_CHARGE_C, NM_TO_METERS } from '../simulation/calculations/quantumWell';
import { useQuantumStore } from '../state/quantumStore';
import { useSimulationStore } from '../state/simulationStore';

export function QuantumWavepacketWorkspace() {
  const experimentId = useQuantumStore((s) => s.experimentId);
  const selectQuantumExperiment = useQuantumStore((s) => s.selectQuantumExperiment);

  const wpState = useQuantumStore((s) => s.wpState);
  const wpRevision = useQuantumStore((s) => s.wpRevision);
  const wpX0Nm = useQuantumStore((s) => s.wpX0Nm);
  const wpUseAbsorber = useQuantumStore((s) => s.wpUseAbsorber);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const stepWavepacketSim = useQuantumStore((s) => s.stepWavepacketSim);

  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const setPlaying = useSimulationStore((s) => s.setPlaying);
  const advanceTime = useSimulationStore((s) => s.advanceTime);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Single stable animation loop for TDSE evolution
  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      const currentState = useQuantumStore.getState().wpState;
      if (currentState.diagnostics.status === 'unstable-halted') {
        setPlaying(false);
        return;
      }

      if (lastFrameRef.current !== null) {
        const dtReal = Math.min((now - lastFrameRef.current) / 1000, 0.05);
        advanceTime(dtReal);
        const substeps = Math.max(1, Math.min(16, Math.round(4 * speed)));
        stepWavepacketSim(substeps);
      }
      lastFrameRef.current = now;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isPlaying, speed, reducedMotion, stepWavepacketSim, advanceTime, setPlaying]);

  const { params, xGrid, psiRe, psiIm, potentialJ, diagnostics } = wpState;
  const n = xGrid.length;
  const domainNm = params.domainWidthMeters / NM_TO_METERS;
  const halfDomainNm = domainNm * 0.5;
  const capWidthNm = 0.12 * domainNm;

  const svgW = 700;
  const padL = 52;
  const padR = 46;
  const plotW = svgW - padL - padR;

  const xNmToPx = (xNm: number) => padL + ((xNm + halfDomainNm) / domainNm) * plotW;

  // Graph 1: Complex Wavefunction (Re and Im)
  const psiH = 160;
  const psiPadT = 16;
  const psiPadB = 22;
  const psiZeroY = psiPadT + (psiH - psiPadT - psiPadB) * 0.5;
  const psiHalfH = (psiH - psiPadT - psiPadB) * 0.44;

  // Reference amplitude scale from initial peak (~ (2*pi*sigma^2)^(-1/4))
  const peakPsiRef = useMemo(
    () => Math.pow(2 * Math.PI * params.sigmaXMeters * params.sigmaXMeters, -0.25) * 1.15,
    [params.sigmaXMeters]
  );

  // Downsample to <= 256 SVG vertices for crisp 60fps rendering
  const stride = Math.max(1, Math.floor(n / 256));

  const { realPath, imagPath } = useMemo(() => {
    void wpRevision;
    let rStr = '';
    let iStr = '';
    let first = true;
    for (let i = 0; i < n; i += stride) {
      const xNm = xGrid[i] / NM_TO_METERS;
      const px = padL + ((xNm + halfDomainNm) / domainNm) * plotW;
      const normR = (psiRe[i] / peakPsiRef) * amplitudeVisualScale;
      const normI = (psiIm[i] / peakPsiRef) * amplitudeVisualScale;
      const pyR = psiZeroY - Math.max(-1.05, Math.min(1.05, normR)) * psiHalfH;
      const pyI = psiZeroY - Math.max(-1.05, Math.min(1.05, normI)) * psiHalfH;
      const cmd = first ? 'M' : 'L';
      rStr += `${cmd}${px.toFixed(1)},${pyR.toFixed(1)}`;
      iStr += `${cmd}${px.toFixed(1)},${pyI.toFixed(1)}`;
      first = false;
    }
    return { realPath: rStr, imagPath: iStr };
  }, [
    wpRevision,
    n,
    stride,
    xGrid,
    psiRe,
    psiIm,
    halfDomainNm,
    domainNm,
    plotW,
    peakPsiRef,
    amplitudeVisualScale,
    psiZeroY,
    psiHalfH,
  ]);

  // Graph 2: Probability Density |psi|^2 >= 0 + Scaled Potential V(x)
  const rhoH = 180;
  const rhoPadT = 16;
  const rhoPadB = 24;
  const rhoPlotH = rhoH - rhoPadT - rhoPadB;
  const rhoBaseY = rhoPadT + rhoPlotH;
  const peakRhoRef = peakPsiRef * peakPsiRef * 0.95;

  const { rhoPath, potPath } = useMemo(() => {
    void wpRevision;
    let dStr = '';
    let pStr = '';
    let first = true;
    const potMaxEv = Math.max(3.5, (params.potentialStrengthJ / ELEMENTARY_CHARGE_C) * 1.15);
    // For finite well (V <= 0), map V in [-potMaxEv, +potMaxEv] cleanly on right axis
    const potZeroY =
      params.potentialType === 'well' ? rhoPadT + rhoPlotH * 0.45 : rhoBaseY;
    const potScalePx =
      params.potentialType === 'well' ? rhoPlotH * 0.42 : rhoPlotH * 0.85;

    for (let i = 0; i < n; i += stride) {
      const xNm = xGrid[i] / NM_TO_METERS;
      const px = padL + ((xNm + halfDomainNm) / domainNm) * plotW;
      const rho = psiRe[i] * psiRe[i] + psiIm[i] * psiIm[i];
      const pyRho = rhoBaseY - Math.min(1.05, rho / peakRhoRef) * (rhoPlotH * 0.9);

      const vEv = potentialJ[i] / ELEMENTARY_CHARGE_C;
      const pyPot = potZeroY - (vEv / potMaxEv) * potScalePx;

      const cmd = first ? 'M' : 'L';
      dStr += `${cmd}${px.toFixed(1)},${pyRho.toFixed(1)}`;
      pStr += `${cmd}${px.toFixed(1)},${pyPot.toFixed(1)}`;
      first = false;
    }
    return { rhoPath: dStr, potPath: pStr };
  }, [
    wpRevision,
    n,
    stride,
    xGrid,
    psiRe,
    psiIm,
    potentialJ,
    halfDomainNm,
    domainNm,
    plotW,
    rhoBaseY,
    rhoPadT,
    rhoPlotH,
    peakRhoRef,
    params.potentialStrengthJ,
    params.potentialType,
  ]);

  const x1Nm = (params.potentialCenterMeters - 0.5 * params.potentialWidthMeters) / NM_TO_METERS;
  const x2Nm = (params.potentialCenterMeters + 0.5 * params.potentialWidthMeters) / NM_TO_METERS;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const frac = (relX - padL) / plotW;
    if (frac >= 0 && frac <= 1) {
      setHoverIdx(Math.min(n - 1, Math.max(0, Math.round(frac * (n - 1)))));
    } else {
      setHoverIdx(null);
    }
  };

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 sm:px-6">
      {/* Experiment Switcher & Live Solver Header */}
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
          <span className="rounded border border-indigo-500/35 bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-indigo-300">
            Numerical Split-Operator FFT
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono">
          <button
            type="button"
            onClick={() => stepWavepacketSim(1)}
            title="Advance 1 TDSE timestep"
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-200 hover:border-sky-500/50"
          >
            <StepForward className="h-3 w-3 text-sky-400" />
            +1 Δt
          </button>
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Time t</div>
            <div className="text-xs font-semibold text-sky-300">
              {(diagnostics.timeSeconds * 1e15).toFixed(2)} fs
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Norm ∫|ψ|²dx</div>
            <div className="text-xs font-semibold text-emerald-300">
              {diagnostics.norm.toFixed(4)}
            </div>
          </div>
        </div>
      </div>

      {diagnostics.status === 'unstable-halted' && (
        <div className="mb-3 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {diagnostics.statusMessage}
        </div>
      )}

      <div className="space-y-3">
        {/* Graph 1: Complex Wavefunction Re[psi] and Im[psi] */}
        {(displayMode === 'both' || displayMode === 'wavefunction') && (
          <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-semibold text-slate-200">
                  Complex Wavefunction ψ(x, t)
                </span>
                <span className="text-sky-300">— Re[ψ]</span>
                <span className="text-indigo-300">— Im[ψ]</span>
                <span className="text-slate-400">┆ x₀ = {wpX0Nm.toFixed(1)} nm</span>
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
              aria-label="Time-dependent wavefunction plot"
            >
              {/* Absorbing boundary zones */}
              {wpUseAbsorber && (
                <>
                  <rect
                    x={padL}
                    y={psiPadT}
                    width={xNmToPx(-halfDomainNm + capWidthNm) - padL}
                    height={psiH - psiPadT - psiPadB}
                    fill="#334155"
                    opacity="0.2"
                  />
                  <rect
                    x={xNmToPx(halfDomainNm - capWidthNm)}
                    y={psiPadT}
                    width={padL + plotW - xNmToPx(halfDomainNm - capWidthNm)}
                    height={psiH - psiPadT - psiPadB}
                    fill="#334155"
                    opacity="0.2"
                  />
                </>
              )}

              {/* Potential region highlight */}
              {params.potentialType !== 'free' && (
                <rect
                  x={xNmToPx(x1Nm)}
                  y={psiPadT}
                  width={Math.max(2, xNmToPx(x2Nm) - xNmToPx(x1Nm))}
                  height={psiH - psiPadT - psiPadB}
                  fill={params.potentialType === 'barrier' ? '#f59e0b' : '#22d3ee'}
                  opacity="0.1"
                />
              )}

              {/* Initial center x0 */}
              <line
                x1={xNmToPx(wpX0Nm)}
                y1={psiPadT}
                x2={xNmToPx(wpX0Nm)}
                y2={psiH - psiPadB}
                stroke="#475569"
                strokeWidth="1"
                strokeDasharray="3 3"
              />

              <line x1={padL} y1={psiZeroY} x2={padL + plotW} y2={psiZeroY} stroke="#334155" strokeWidth="1" />
              <text x={padL - 6} y={psiZeroY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                0
              </text>

              <path d={imagPath} fill="none" stroke="#818cf8" strokeWidth="1.35" opacity="0.8" />
              <path d={realPath} fill="none" stroke="#38bdf8" strokeWidth="1.9" />

              {hoverIdx !== null && (
                <line
                  x1={xNmToPx(xGrid[hoverIdx] / NM_TO_METERS)}
                  y1={psiPadT}
                  x2={xNmToPx(xGrid[hoverIdx] / NM_TO_METERS)}
                  y2={psiH - psiPadB}
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.6"
                />
              )}

              <text x={padL} y={psiH - 5} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                −{halfDomainNm.toFixed(0)} nm
              </text>
              <text x={padL + plotW / 2} y={psiH - 5} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                0 nm
              </text>
              <text x={padL + plotW} y={psiH - 5} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                +{halfDomainNm.toFixed(0)} nm
              </text>
            </svg>
          </div>
        )}

        {/* Graph 2: Probability Density |psi|^2 >= 0 & Separate-Axis Potential V(x) */}
        {(displayMode === 'both' || displayMode === 'probability') && (
          <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-semibold text-slate-200">
                  Probability Density |ψ(x, t)|² ≥ 0
                </span>
                <span className="text-cyan-300">— |ψ|² (left axis)</span>
                <span className="text-amber-300">— V(x) (right eV scale)</span>
              </div>
              {hoverIdx !== null && (
                <span className="text-slate-300">
                  x = {(xGrid[hoverIdx] / NM_TO_METERS).toFixed(2)} nm • |ψ|² ={' '}
                  {(
                    (psiRe[hoverIdx] * psiRe[hoverIdx] + psiIm[hoverIdx] * psiIm[hoverIdx]) *
                    NM_TO_METERS
                  ).toFixed(3)}{' '}
                  nm⁻¹ • V = {(potentialJ[hoverIdx] / ELEMENTARY_CHARGE_C).toFixed(2)} eV
                </span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${rhoH}`}
              className="w-full"
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setHoverIdx(null)}
              role="img"
              aria-label="Probability density and potential plot"
            >
              {/* Absorber regions */}
              {wpUseAbsorber && (
                <>
                  <rect
                    x={padL}
                    y={rhoPadT}
                    width={xNmToPx(-halfDomainNm + capWidthNm) - padL}
                    height={rhoPlotH}
                    fill="#334155"
                    opacity="0.2"
                  />
                  <rect
                    x={xNmToPx(halfDomainNm - capWidthNm)}
                    y={rhoPadT}
                    width={padL + plotW - xNmToPx(halfDomainNm - capWidthNm)}
                    height={rhoPlotH}
                    fill="#334155"
                    opacity="0.2"
                  />
                </>
              )}

              <line x1={padL} y1={rhoBaseY} x2={padL + plotW} y2={rhoBaseY} stroke="#334155" strokeWidth="1.2" />
              <text x={padL - 6} y={rhoBaseY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                0
              </text>
              <text x={padL + plotW + 6} y={rhoPadT + 8} textAnchor="start" fill="#f59e0b" fontSize="8.5" fontFamily="monospace">
                V (eV)
              </text>

              {/* Potential V(x) on separate visual scale */}
              <path d={potPath} fill="none" stroke="#f59e0b" strokeWidth="1.6" opacity="0.85" />

              {/* Probability density |psi|^2 */}
              <path d={rhoPath} fill="none" stroke="#22d3ee" strokeWidth="2.1" />

              {hoverIdx !== null && (
                <line
                  x1={xNmToPx(xGrid[hoverIdx] / NM_TO_METERS)}
                  y1={rhoPadT}
                  x2={xNmToPx(xGrid[hoverIdx] / NM_TO_METERS)}
                  y2={rhoBaseY}
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.6"
                />
              )}

              <text x={padL} y={rhoH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                −{halfDomainNm.toFixed(0)} nm
              </text>
              <text x={padL + plotW / 2} y={rhoH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                Position x (nm)
              </text>
              <text x={padL + plotW} y={rhoH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                +{halfDomainNm.toFixed(0)} nm
              </text>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
