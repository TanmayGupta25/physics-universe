import { useMemo, useState } from 'react';
import {
  createElectronTunnelingParams,
  sampleTunnelingProfile,
} from '../simulation/calculations/quantumTunneling';
import { useQuantumStore } from '../state/quantumStore';

function formatProbPercent(p: number): string {
  if (p <= 0) return '0.00%';
  if (p < 0.0001) return `${(p * 100).toExponential(2)}%`;
  return `${(p * 100).toFixed(2)}%`;
}

export function QuantumTunnelingWorkspace() {
  const experimentId = useQuantumStore((s) => s.experimentId);
  const selectQuantumExperiment = useQuantumStore((s) => s.selectQuantumExperiment);

  const tunnelEnergyEv = useQuantumStore((s) => s.tunnelEnergyEv);
  const barrierHeightEv = useQuantumStore((s) => s.barrierHeightEv);
  const barrierWidthNm = useQuantumStore((s) => s.barrierWidthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const tunnelShowImag = useQuantumStore((s) => s.tunnelShowImag);
  const tunnelShowComponents = useQuantumStore((s) => s.tunnelShowComponents);

  const [hoverXNm, setHoverXNm] = useState<number | null>(null);

  const massMult = particlePreset === 'electron' ? 1 : massMultiplierMe;
  const xMinNm = -1.5;
  const xMaxNm = Math.max(2.5, barrierWidthNm + 1.5);

  const { solution, samples } = useMemo(() => {
    const params = createElectronTunnelingParams(
      tunnelEnergyEv,
      barrierHeightEv,
      barrierWidthNm,
      massMult
    );
    return sampleTunnelingProfile(params, xMinNm, xMaxNm, 360);
  }, [tunnelEnergyEv, barrierHeightEv, barrierWidthNm, massMult, xMinNm, xMaxNm]);

  // SVG dimensions
  const svgW = 700;
  const padL = 54;
  const padR = 24;
  const plotW = svgW - padL - padR;

  const xToPx = (xNm: number) =>
    padL + ((xNm - xMinNm) / (xMaxNm - xMinNm)) * plotW;

  const barrierStartPx = xToPx(0);
  const barrierEndPx = xToPx(barrierWidthNm);

  // 1. Potential Energy V(x) & E plot (height 115)
  const potH = 115;
  const potPadT = 14;
  const potPadB = 22;
  const potPlotH = potH - potPadT - potPadB;
  const maxEvAxis = Math.max(5.2, barrierHeightEv * 1.15, tunnelEnergyEv * 1.15);
  const evToY = (ev: number) => potPadT + potPlotH - (ev / maxEvAxis) * potPlotH;

  // 2. Wavefunction plot (height 165)
  const psiH = 165;
  const psiPadT = 16;
  const psiPadB = 22;
  const psiZeroY = psiPadT + (psiH - psiPadT - psiPadB) * 0.5;
  const psiHalfH = (psiH - psiPadT - psiPadB) * 0.44;
  const maxPsiBound = 2.1;

  const { realPath, imagPath, incPath, refPath } = useMemo(() => {
    const toY = (val: number) => {
      const scaled = (val / maxPsiBound) * amplitudeVisualScale;
      return psiZeroY - Math.max(-1.05, Math.min(1.05, scaled)) * psiHalfH;
    };
    const build = (getter: (pt: (typeof samples)[number]) => number) =>
      samples
        .map((pt, i) => {
          const px = padL + ((pt.xNm - xMinNm) / (xMaxNm - xMinNm)) * plotW;
          const py = toY(getter(pt));
          return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
        })
        .join(' ');

    const incPts = samples.filter((pt) => pt.xNm < 0);
    const buildIncRef = (getter: (pt: (typeof samples)[number]) => number) =>
      incPts
        .map((pt, i) => {
          const px = padL + ((pt.xNm - xMinNm) / (xMaxNm - xMinNm)) * plotW;
          const py = toY(getter(pt));
          return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
        })
        .join(' ');

    return {
      realPath: build((p) => p.psiReal),
      imagPath: build((p) => p.psiImag),
      incPath: buildIncRef((p) => p.incidentReal),
      refPath: buildIncRef((p) => p.reflectedReal),
    };
  }, [samples, amplitudeVisualScale, psiZeroY, psiHalfH, xMinNm, xMaxNm, plotW]);

  // 3. Probability density |psi(x)|^2 >= 0 plot (height 155)
  const rhoH = 155;
  const rhoPadT = 16;
  const rhoPadB = 24;
  const rhoPlotH = rhoH - rhoPadT - rhoPadB;
  const rhoBaseY = rhoPadT + rhoPlotH;
  const maxRho = 4.2;

  const rhoPath = useMemo(
    () =>
      samples
        .map((pt, i) => {
          const px = padL + ((pt.xNm - xMinNm) / (xMaxNm - xMinNm)) * plotW;
          const norm = Math.min(1.05, pt.probabilityDensity / maxRho);
          const py = rhoBaseY - norm * (rhoPlotH * 0.9);
          return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
        })
        .join(' '),
    [samples, xMinNm, xMaxNm, plotW, rhoBaseY, rhoPlotH]
  );

  const hoveredSample = useMemo(() => {
    if (hoverXNm === null || samples.length === 0) return null;
    let best = samples[0];
    let bestD = Math.abs(best.xNm - hoverXNm);
    for (const s of samples) {
      const d = Math.abs(s.xNm - hoverXNm);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }, [hoverXNm, samples]);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const xNm = xMinNm + ((relX - padL) / plotW) * (xMaxNm - xMinNm);
    if (xNm >= xMinNm && xNm <= xMaxNm) {
      setHoverXNm(xNm);
    } else {
      setHoverXNm(null);
    }
  };

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 sm:px-6">
      {/* Experiment Switcher & Telemetry Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded border border-slate-800 bg-slate-950 p-0.5">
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
              Exp B: Quantum Tunnelling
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
            Analytical Scattering
          </span>
        </div>

        <div className="flex items-center gap-4 font-mono">
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Transmission (T)</div>
            <div className="text-xs font-semibold text-cyan-300">
              {formatProbPercent(solution.transmissionCoeff)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Reflection (R)</div>
            <div className="text-xs font-semibold text-amber-300">
              {formatProbPercent(solution.reflectionCoeff)}
            </div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="text-[9px] uppercase text-slate-500">Flux R + T</div>
            <div className="text-xs font-semibold text-emerald-300">
              {(solution.reflectionCoeff + solution.transmissionCoeff).toFixed(6)}
            </div>
          </div>
        </div>
      </div>

      {/* Transmission / Reflection Indicator Bar */}
      <div className="mb-3 rounded-lg border border-slate-800/80 bg-[#060a14]/90 px-3.5 py-2">
        <div className="mb-1 flex items-center justify-between font-mono text-[10px]">
          <span className="text-amber-300">
            Reflected: {formatProbPercent(solution.reflectionCoeff)}
          </span>
          <span className="text-slate-400">
            Regime:{' '}
            {solution.regime === 'below-barrier'
              ? 'Below Barrier (E < V₀ — Tunnelling)'
              : solution.regime === 'critical-edge'
                ? 'Critical Edge (E = V₀)'
                : solution.regime === 'zero-barrier'
                  ? 'Free Particle (V₀ = 0)'
                  : 'Above Barrier (E > V₀)'}
          </span>
          <span className="text-cyan-300">
            Transmitted: {formatProbPercent(solution.transmissionCoeff)}
          </span>
        </div>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-900">
          <div
            className="bg-amber-400/80 transition-all"
            style={{ width: `${solution.reflectionCoeff * 100}%` }}
          />
          <div
            className="bg-cyan-400/85 transition-all"
            style={{ width: `${solution.transmissionCoeff * 100}%` }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {/* Graph 1: Potential Energy V(x) & Incident Energy E */}
        <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <span className="text-[11px] font-semibold text-slate-200">
              Potential Barrier V(x) &amp; Particle Energy E
            </span>
            <div className="flex items-center gap-3">
              <span className="text-amber-300">V₀ = {barrierHeightEv.toFixed(2)} eV</span>
              <span className="text-emerald-300">E = {tunnelEnergyEv.toFixed(2)} eV</span>
              <span className="text-slate-400">Width a = {barrierWidthNm.toFixed(2)} nm</span>
            </div>
          </div>

          <svg viewBox={`0 0 ${svgW} ${potH}`} className="w-full" role="img" aria-label="Rectangular potential barrier plot">
            {/* Region labels */}
            <text x={(padL + barrierStartPx) / 2} y="12" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
              Incident (x &lt; 0)
            </text>
            <text x={(barrierStartPx + barrierEndPx) / 2} y="12" textAnchor="middle" fill="#fbbf24" fontSize="9" fontFamily="monospace">
              Barrier
            </text>
            <text x={(barrierEndPx + padL + plotW) / 2} y="12" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
              Transmitted (x &gt; a)
            </text>

            {/* Barrier rectangle */}
            <rect
              x={barrierStartPx}
              y={evToY(barrierHeightEv)}
              width={Math.max(2, barrierEndPx - barrierStartPx)}
              height={Math.max(0, evToY(0) - evToY(barrierHeightEv))}
              fill="#f59e0b"
              opacity="0.16"
            />
            <polyline
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2"
              points={`${padL},${evToY(0)} ${barrierStartPx},${evToY(0)} ${barrierStartPx},${evToY(barrierHeightEv)} ${barrierEndPx},${evToY(barrierHeightEv)} ${barrierEndPx},${evToY(0)} ${padL + plotW},${evToY(0)}`}
            />

            {/* Incident energy horizontal dashed line */}
            <line
              x1={padL}
              y1={evToY(tunnelEnergyEv)}
              x2={padL + plotW}
              y2={evToY(tunnelEnergyEv)}
              stroke="#34d399"
              strokeWidth="1.5"
              strokeDasharray="5 3"
            />
            <text x={padL - 6} y={evToY(0) + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
              0
            </text>
            <text x={padL - 6} y={evToY(tunnelEnergyEv) + 3} textAnchor="end" fill="#34d399" fontSize="8.5" fontFamily="monospace">
              E
            </text>
          </svg>
        </div>

        {/* Graph 2: Complex Scattering Wavefunction */}
        {(displayMode === 'both' || displayMode === 'wavefunction') && (
          <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]">
                <span className="text-[11px] font-semibold text-slate-200">
                  Scattering Wavefunction ψ(x)
                </span>
                <span className="text-sky-300">— Re[ψ]</span>
                {tunnelShowImag && <span className="text-indigo-300">— Im[ψ]</span>}
                {tunnelShowComponents && (
                  <>
                    <span className="text-emerald-300">··· Inc</span>
                    <span className="text-amber-300">··· Ref</span>
                  </>
                )}
              </div>
              <span className="font-mono text-[10px] text-slate-500">
                Visual Scale: {amplitudeVisualScale.toFixed(2)}× (display only)
              </span>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${psiH}`}
              className="w-full"
              onPointerMove={handleSvgPointerMove}
              onPointerLeave={() => setHoverXNm(null)}
              role="img"
              aria-label="Scattering wavefunction plot"
            >
              {/* Barrier shading */}
              <rect
                x={barrierStartPx}
                y={psiPadT}
                width={Math.max(2, barrierEndPx - barrierStartPx)}
                height={psiH - psiPadT - psiPadB}
                fill="#f59e0b"
                opacity="0.08"
              />
              <line x1={barrierStartPx} y1={psiPadT} x2={barrierStartPx} y2={psiH - psiPadB} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              <line x1={barrierEndPx} y1={psiPadT} x2={barrierEndPx} y2={psiH - psiPadB} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />

              {/* Zero axis */}
              <line x1={padL} y1={psiZeroY} x2={padL + plotW} y2={psiZeroY} stroke="#334155" strokeWidth="1" />
              <text x={padL - 6} y={psiZeroY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                0
              </text>

              {tunnelShowComponents && (
                <>
                  <path d={incPath} fill="none" stroke="#34d399" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
                  <path d={refPath} fill="none" stroke="#fbbf24" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
                </>
              )}

              {tunnelShowImag && (
                <path d={imagPath} fill="none" stroke="#818cf8" strokeWidth="1.4" opacity="0.8" />
              )}
              <path d={realPath} fill="none" stroke="#38bdf8" strokeWidth="2" />

              {hoveredSample && (
                <line
                  x1={xToPx(hoveredSample.xNm)}
                  y1={psiPadT}
                  x2={xToPx(hoveredSample.xNm)}
                  y2={psiH - psiPadB}
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.6"
                />
              )}

              <text x={barrierStartPx} y={psiH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                0
              </text>
              <text x={barrierEndPx} y={psiH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                a = {barrierWidthNm.toFixed(2)} nm
              </text>
            </svg>
          </div>
        )}

        {/* Graph 3: Probability Density |psi(x)|^2 >= 0 */}
        {(displayMode === 'both' || displayMode === 'probability') && (
          <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <span className="text-[11px] font-semibold text-slate-200">
                Probability Density |ψ(x)|² ≥ 0
              </span>
              {hoveredSample ? (
                <span className="text-slate-300">
                  x = {hoveredSample.xNm.toFixed(3)} nm • |ψ|² ={' '}
                  {hoveredSample.probabilityDensity.toFixed(3)}
                </span>
              ) : (
                <span className="text-slate-500">
                  Analytical T = {solution.transmissionCoeff.toExponential(3)} • Numerical Flux J_trans/J_inc ={' '}
                  {solution.numericalFluxRatio.toExponential(3)}
                </span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${rhoH}`}
              className="w-full"
              onPointerMove={handleSvgPointerMove}
              onPointerLeave={() => setHoverXNm(null)}
              role="img"
              aria-label="Probability density plot"
            >
              <rect
                x={barrierStartPx}
                y={rhoPadT}
                width={Math.max(2, barrierEndPx - barrierStartPx)}
                height={rhoPlotH}
                fill="#f59e0b"
                opacity="0.08"
              />
              <line x1={barrierStartPx} y1={rhoPadT} x2={barrierStartPx} y2={rhoBaseY} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              <line x1={barrierEndPx} y1={rhoPadT} x2={barrierEndPx} y2={rhoBaseY} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />

              <line x1={padL} y1={rhoBaseY} x2={padL + plotW} y2={rhoBaseY} stroke="#334155" strokeWidth="1.2" />
              <text x={padL - 6} y={rhoBaseY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                0
              </text>

              <path d={rhoPath} fill="none" stroke="#22d3ee" strokeWidth="2.1" />

              {hoveredSample && (
                <line
                  x1={xToPx(hoveredSample.xNm)}
                  y1={rhoPadT}
                  x2={xToPx(hoveredSample.xNm)}
                  y2={rhoBaseY}
                  stroke="#94a3b8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  opacity="0.6"
                />
              )}

              <text x={padL} y={rhoH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                {xMinNm.toFixed(1)} nm
              </text>
              <text x={barrierStartPx} y={rhoH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                0
              </text>
              <text x={barrierEndPx} y={rhoH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                a
              </text>
              <text x={padL + plotW} y={rhoH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                {xMaxNm.toFixed(1)} nm
              </text>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
