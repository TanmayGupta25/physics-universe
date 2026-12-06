import { Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  buildDoubleSlitDistribution,
  compareEmpiricalToTheory,
} from '../simulation/calculations/doubleSlit';
import {
  buildDoubleSlitParamsFromState,
  DOUBLE_SLIT_SCREEN_HALF_WIDTH_M,
  useQuantumStore,
} from '../state/quantumStore';
import { useSimulationStore } from '../state/simulationStore';

export function QuantumDoubleSlitWorkspace() {
  const experimentId = useQuantumStore((s) => s.experimentId);
  const selectQuantumExperiment = useQuantumStore((s) => s.selectQuantumExperiment);

  const slitCount = useQuantumStore((s) => s.slitCount);
  const slitSeparationUm = useQuantumStore((s) => s.slitSeparationUm);
  const slitWidthUm = useQuantumStore((s) => s.slitWidthUm);
  const wavelengthNm = useQuantumStore((s) => s.wavelengthNm);
  const screenDistanceM = useQuantumStore((s) => s.screenDistanceM);
  const coherenceGamma = useQuantumStore((s) => s.coherenceGamma);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const doubleSlitBatchSize = useQuantumStore((s) => s.doubleSlitBatchSize);
  const detectionHits = useQuantumStore((s) => s.detectionHits);
  const emitDetections = useQuantumStore((s) => s.emitDetections);
  const clearDetections = useQuantumStore((s) => s.clearDetections);

  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);
  const advanceTime = useSimulationStore((s) => s.advanceTime);

  const [hoverXMm, setHoverXMm] = useState<number | null>(null);

  // Stream particle detections when Play is active
  useEffect(() => {
    if (!isPlaying || reducedMotion) return;
    const intervalMs = Math.max(90, Math.round(240 / Math.max(0.25, speed)));
    const timer = window.setInterval(() => {
      advanceTime(intervalMs / 1000);
      emitDetections(Math.max(10, Math.round(doubleSlitBatchSize * 0.25)));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, reducedMotion, doubleSlitBatchSize, emitDetections, advanceTime]);

  const params = useMemo(
    () =>
      buildDoubleSlitParamsFromState({
        slitCount,
        slitSeparationUm,
        slitWidthUm,
        wavelengthNm,
        screenDistanceM,
        coherenceGamma,
      }),
    [
      slitCount,
      slitSeparationUm,
      slitWidthUm,
      wavelengthNm,
      screenDistanceM,
      coherenceGamma,
    ]
  );

  const distribution = useMemo(
    () => buildDoubleSlitDistribution(params, 360),
    [params]
  );

  const comparison = useMemo(
    () =>
      compareEmpiricalToTheory(
        detectionHits.map((h) => h.xMeters),
        distribution,
        40
      ),
    [detectionHits, distribution]
  );

  const xMaxMm = DOUBLE_SLIT_SCREEN_HALF_WIDTH_M * 1000;
  const svgW = 700;
  const padL = 52;
  const padR = 24;
  const plotW = svgW - padL - padR;

  const xMetersToPx = (xM: number) =>
    padL + ((xM + DOUBLE_SLIT_SCREEN_HALF_WIDTH_M) / (2 * DOUBLE_SLIT_SCREEN_HALF_WIDTH_M)) * plotW;

  // Graph 1: Complex Amplitudes
  const ampH = 140;
  const ampPadT = 14;
  const ampPadB = 20;
  const ampZeroY = ampPadT + (ampH - ampPadT - ampPadB) * 0.5;
  const ampHalfH = (ampH - ampPadT - ampPadB) * 0.44;
  const maxAmp = 1.45;

  const { psi1Path, psi2Path, psiTotalPath } = useMemo(() => {
    const toY = (val: number) => {
      const scaled = (val / maxAmp) * amplitudeVisualScale;
      return ampZeroY - Math.max(-1.05, Math.min(1.05, scaled)) * ampHalfH;
    };
    const build = (getter: (pt: (typeof distribution.points)[number]) => number) =>
      distribution.points
        .map((pt, i) => {
          const px =
            padL +
            ((pt.xMeters + DOUBLE_SLIT_SCREEN_HALF_WIDTH_M) /
              (2 * DOUBLE_SLIT_SCREEN_HALF_WIDTH_M)) *
              plotW;
          return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${toY(getter(pt)).toFixed(2)}`;
        })
        .join(' ');
    return {
      psi1Path: build((p) => p.psi1Real),
      psi2Path: build((p) => p.psi2Real),
      psiTotalPath: build((p) => p.psiTotalReal),
    };
  }, [distribution.points, amplitudeVisualScale, ampZeroY, ampHalfH, plotW]);

  // Graph 2: Normalized Probability Density vs Empirical Histogram
  const probH = 175;
  const probPadT = 16;
  const probPadB = 24;
  const probPlotH = probH - probPadT - probPadB;
  const probBaseY = probPadT + probPlotH;

  const binWidthM = (2 * DOUBLE_SLIT_SCREEN_HALF_WIDTH_M) / comparison.theoreticalFreq.length;
  const maxDensity = useMemo(() => {
    let m = 1e-9;
    for (const pt of distribution.points) {
      if (pt.normalizedDensity > m) m = pt.normalizedDensity;
    }
    for (const f of comparison.empiricalFreq) {
      const d = f / binWidthM;
      if (d > m) m = d;
    }
    return m * 1.12;
  }, [distribution.points, comparison.empiricalFreq, binWidthM]);

  const probCurvePath = useMemo(
    () =>
      distribution.points
        .map((pt, i) => {
          const px =
            padL +
            ((pt.xMeters + DOUBLE_SLIT_SCREEN_HALF_WIDTH_M) /
              (2 * DOUBLE_SLIT_SCREEN_HALF_WIDTH_M)) *
              plotW;
          const py = probBaseY - (pt.normalizedDensity / maxDensity) * probPlotH;
          return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
        })
        .join(' '),
    [distribution.points, maxDensity, probBaseY, probPlotH, plotW]
  );

  const fringeMm =
    distribution.expectedFringeSpacingMeters !== null
      ? distribution.expectedFringeSpacingMeters * 1000
      : null;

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
          <span className="rounded border border-sky-500/35 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-sky-300">
            Far-Field Analytical + Inverse-CDF
          </span>
        </div>

        <div className="flex items-center gap-4 font-mono">
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Fringe Δy</div>
            <div className="text-xs font-semibold text-sky-300">
              {fringeMm !== null ? `${fringeMm.toFixed(2)} mm` : 'N/A (1 Slit)'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500">Detections</div>
            <div className="text-xs font-semibold text-cyan-300">
              {detectionHits.length}
            </div>
          </div>
          <div className="hidden text-right sm:block">
            <div className="text-[9px] uppercase text-slate-500">TVD Error</div>
            <div className="text-xs font-semibold text-emerald-300">
              {detectionHits.length > 0
                ? comparison.totalVariationDistance.toFixed(3)
                : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Apparatus Schematic + 2D Detection Screen Strip */}
      <div className="mb-3 grid grid-cols-1 gap-3 lg:grid-cols-[240px_1fr]">
        {/* Schematic */}
        <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-2.5">
          <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Far-Field Apparatus (Schematic)
          </div>
          <svg viewBox="0 0 220 96" className="w-full" role="img" aria-label="Double-slit apparatus schematic">
            {/* Particle Source */}
            <circle cx="22" cy="48" r="7" fill="#38bdf8" opacity="0.85" />
            <text x="22" y="72" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
              Source
            </text>

            {/* Rays */}
            {slitCount === 2 ? (
              <>
                <line x1="29" y1="48" x2="100" y2="35" stroke="#38bdf8" strokeWidth="1" opacity="0.45" />
                <line x1="29" y1="48" x2="100" y2="61" stroke="#38bdf8" strokeWidth="1" opacity="0.45" />
                <line x1="104" y1="35" x2="196" y2="48" stroke="#22d3ee" strokeWidth="1" strokeDasharray="2 2" opacity="0.55" />
                <line x1="104" y1="61" x2="196" y2="48" stroke="#22d3ee" strokeWidth="1" strokeDasharray="2 2" opacity="0.55" />
              </>
            ) : (
              <>
                <line x1="29" y1="48" x2="100" y2="48" stroke="#38bdf8" strokeWidth="1" opacity="0.55" />
                <line x1="104" y1="48" x2="196" y2="48" stroke="#22d3ee" strokeWidth="1" strokeDasharray="2 2" opacity="0.55" />
              </>
            )}

            {/* Slit Barrier */}
            {slitCount === 2 ? (
              <>
                <rect x="100" y="10" width="4" height="21" fill="#64748b" />
                <rect x="100" y="39" width="4" height="18" fill="#64748b" />
                <rect x="100" y="65" width="4" height="21" fill="#64748b" />
              </>
            ) : (
              <>
                <rect x="100" y="10" width="4" height="34" fill="#64748b" />
                <rect x="100" y="52" width="4" height="34" fill="#64748b" />
              </>
            )}
            <text x="102" y="93" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
              {slitCount === 2 ? `d=${slitSeparationUm}µm` : `a=${slitWidthUm}µm`}
            </text>

            {/* Detection Screen */}
            <rect x="196" y="10" width="4" height="76" fill="#22d3ee" opacity="0.7" />
            <text x="196" y="93" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
              L={screenDistanceM.toFixed(1)}m
            </text>
          </svg>
        </div>

        {/* Accumulated Particle Detection Screen */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-2.5">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                Simulated Detection Screen (x ∈ [−{xMaxMm}, +{xMaxMm}] mm)
              </span>
              <span className="ml-2 text-[10px] text-slate-500">
                Inverse-CDF Monte Carlo samples (not real apparatus data)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => emitDetections(doubleSlitBatchSize)}
                className="inline-flex items-center gap-1 rounded border border-sky-500/45 bg-sky-500/15 px-2 py-1 text-[10px] font-medium text-sky-200 hover:bg-sky-500/25"
              >
                <Sparkles className="h-3 w-3" />+{doubleSlitBatchSize} Particles
              </button>
              <button
                type="button"
                onClick={clearDetections}
                title="Clear Detection Screen"
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[10px] text-slate-300 hover:border-slate-700"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${svgW} 64`}
            className="w-full rounded border border-slate-800/80 bg-[#020408]"
            role="img"
            aria-label="Accumulated particle detections on screen"
          >
            {detectionHits.map((hit, idx) => (
              <circle
                key={idx}
                cx={xMetersToPx(hit.xMeters)}
                cy={8 + hit.yNorm * 48}
                r="1.35"
                fill="#38bdf8"
                opacity="0.78"
              />
            ))}
          </svg>
        </div>
      </div>

      <div className="space-y-3">
        {/* Graph 1: Complex Slit Amplitudes */}
        {(displayMode === 'both' || displayMode === 'wavefunction') && (
          <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-semibold text-slate-200">
                  Complex Slit Amplitudes (Re[Ψ])
                </span>
                <span className="text-sky-300">— Re[Ψ₁]</span>
                {slitCount === 2 && (
                  <>
                    <span className="text-amber-300">— Re[Ψ₂]</span>
                    {coherenceGamma > 0 && (
                      <span className="text-emerald-300">
                        — Coherent Sum Re[Ψ₁+Ψ₂]
                      </span>
                    )}
                  </>
                )}
              </div>
              <span className="text-slate-500">
                Visual Scale: {amplitudeVisualScale.toFixed(2)}× (display only)
              </span>
            </div>

            <svg viewBox={`0 0 ${svgW} ${ampH}`} className="w-full" role="img" aria-label="Slit amplitude curves">
              <line x1={padL} y1={ampZeroY} x2={padL + plotW} y2={ampZeroY} stroke="#334155" strokeWidth="1" />
              <text x={padL - 6} y={ampZeroY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                0
              </text>

              <path d={psi1Path} fill="none" stroke="#38bdf8" strokeWidth="1.4" opacity="0.75" />
              {slitCount === 2 && (
                <>
                  <path d={psi2Path} fill="none" stroke="#fbbf24" strokeWidth="1.4" opacity="0.75" />
                  {coherenceGamma > 0 && (
                    <path d={psiTotalPath} fill="none" stroke="#34d399" strokeWidth="1.9" opacity="0.9" />
                  )}
                </>
              )}

              <text x={padL} y={ampH - 5} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                −{xMaxMm} mm
              </text>
              <text x={padL + plotW / 2} y={ampH - 5} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                0 mm
              </text>
              <text x={padL + plotW} y={ampH - 5} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                +{xMaxMm} mm
              </text>
            </svg>
          </div>
        )}

        {/* Graph 2: Probability Density p(x) + Empirical Histogram */}
        {(displayMode === 'both' || displayMode === 'probability') && (
          <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[11px] font-semibold text-slate-200">
                  Normalized Probability Density p(x) vs. Accumulated Detections
                </span>
                <span className="text-cyan-300">— Theory p(x)</span>
                <span className="text-sky-400">▮ Empirical Histogram</span>
              </div>
              {hoverXMm !== null && (
                <span className="text-slate-300">x = {hoverXMm.toFixed(2)} mm</span>
              )}
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${probH}`}
              className="w-full"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = ((e.clientX - rect.left) / rect.width) * svgW;
                const xMm = ((relX - padL) / plotW) * (2 * xMaxMm) - xMaxMm;
                setHoverXMm(xMm >= -xMaxMm && xMm <= xMaxMm ? xMm : null);
              }}
              onPointerLeave={() => setHoverXMm(null)}
              role="img"
              aria-label="Probability density and empirical histogram"
            >
              {/* Empirical Histogram Bars */}
              {detectionHits.length > 0 &&
                comparison.empiricalFreq.map((freq, idx) => {
                  const density = freq / binWidthM;
                  const barH = Math.min(probPlotH, (density / maxDensity) * probPlotH);
                  const barW = plotW / comparison.empiricalFreq.length;
                  const bx = padL + idx * barW;
                  return (
                    <rect
                      key={idx}
                      x={bx + 0.5}
                      y={probBaseY - barH}
                      width={Math.max(1, barW - 1)}
                      height={barH}
                      fill="#38bdf8"
                      opacity="0.32"
                    />
                  );
                })}

              {/* Baseline */}
              <line x1={padL} y1={probBaseY} x2={padL + plotW} y2={probBaseY} stroke="#334155" strokeWidth="1.2" />
              <text x={padL - 6} y={probBaseY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                0
              </text>

              {/* Theoretical Probability Curve */}
              <path d={probCurvePath} fill="none" stroke="#22d3ee" strokeWidth="2.1" />

              <text x={padL} y={probH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                −{xMaxMm} mm
              </text>
              <text x={padL + plotW / 2} y={probH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                Screen Position x (mm)
              </text>
              <text x={padL + plotW} y={probH - 6} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                +{xMaxMm} mm
              </text>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
