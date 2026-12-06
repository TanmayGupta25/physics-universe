import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeInfiniteWellEnergyJ,
  computeIntervalProbability,
  computeNodesAndAntinodes,
  HBAR_SI,
  joulesToEv,
  NM_TO_METERS,
  sampleWavefunctionProfile,
} from '../simulation/calculations/quantumWell';
import { getEffectiveMassKg, useQuantumStore } from '../state/quantumStore';
import { useSimulationStore } from '../state/simulationStore';
import { QuantumEnergyLevels } from './QuantumEnergyLevels';

export function QuantumWellWorkspace() {
  const experimentId = useQuantumStore((s) => s.experimentId);
  const selectQuantumExperiment = useQuantumStore((s) => s.selectQuantumExperiment);
  const quantumNumber = useQuantumStore((s) => s.quantumNumber);
  const widthNm = useQuantumStore((s) => s.widthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const intervalANm = useQuantumStore((s) => s.intervalANm);
  const intervalBNm = useQuantumStore((s) => s.intervalBNm);

  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const simulationTime = useSimulationStore((s) => s.simulationTime);
  const advanceTime = useSimulationStore((s) => s.advanceTime);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  const [phaseRadians, setPhaseRadians] = useState(0);
  const [hoverXNm, setHoverXNm] = useState<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const widthMeters = widthNm * NM_TO_METERS;
  const energyJ = computeInfiniteWellEnergyJ(quantumNumber, massKg, widthMeters);
  const energyEv = joulesToEv(energyJ);

  const effectivePhase = simulationTime === 0 ? 0 : phaseRadians;

  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current !== null) {
        const dt = Math.min((now - lastFrameRef.current) / 1000, 0.05);
        advanceTime(dt);
        // Visual phase angular rate proportional to E_n / hbar (scaled to readable rad/s)
        const omegaVisual = 1.6 * (energyJ / Math.max(1e-22, HBAR_SI * 1e15));
        const clampedOmega = Math.min(12, Math.max(0.8, omegaVisual));
        setPhaseRadians((prev) => (prev + dt * speed * clampedOmega) % (Math.PI * 2));
      }
      lastFrameRef.current = now;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isPlaying, speed, reducedMotion, advanceTime, energyJ]);

  const samples = useMemo(
    () => sampleWavefunctionProfile(quantumNumber, widthMeters, 240, effectivePhase),
    [quantumNumber, widthMeters, effectivePhase]
  );

  const { interiorNodesMeters, antinodesMeters } = useMemo(
    () => computeNodesAndAntinodes(quantumNumber, widthMeters),
    [quantumNumber, widthMeters]
  );

  const intervalProb = useMemo(
    () =>
      computeIntervalProbability(
        intervalANm * NM_TO_METERS,
        intervalBNm * NM_TO_METERS,
        quantumNumber,
        widthMeters
      ),
    [intervalANm, intervalBNm, quantumNumber, widthMeters]
  );

  // SVG coordinate system for plots
  const svgW = 680;
  const svgH = 195;
  const padL = 56;
  const padR = 32;
  const padT = 18;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxPsi = Math.sqrt(2 / widthMeters);
  const maxRho = 2 / widthMeters;

  const xToPx = (xNm: number) => padL + (xNm / widthNm) * plotW;

  // Wavefunction path (centered at zero line)
  const psiZeroY = padT + plotH * 0.5;
  const psiHalfH = plotH * 0.42;

  const psiPath = useMemo(() => {
    if (samples.length === 0) return '';
    return samples
      .map((pt, i) => {
        const px = padL + (pt.xNm / widthNm) * plotW;
        const norm = (pt.psi / maxPsi) * amplitudeVisualScale;
        const py = psiZeroY - Math.max(-1.08, Math.min(1.08, norm)) * psiHalfH;
        return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
      })
      .join(' ');
  }, [samples, widthNm, plotW, maxPsi, amplitudeVisualScale, psiZeroY, psiHalfH]);

  const psiTimePath = useMemo(() => {
    if (samples.length === 0) return '';
    return samples
      .map((pt, i) => {
        const px = padL + (pt.xNm / widthNm) * plotW;
        const norm = (pt.psiTimeReal / maxPsi) * amplitudeVisualScale;
        const py = psiZeroY - Math.max(-1.08, Math.min(1.08, norm)) * psiHalfH;
        return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
      })
      .join(' ');
  }, [samples, widthNm, plotW, maxPsi, amplitudeVisualScale, psiZeroY, psiHalfH]);

  // Probability density path (baseline at bottom, strictly non-negative)
  const rhoBaseY = padT + plotH;
  const rhoPath = useMemo(() => {
    if (samples.length === 0) return '';
    return samples
      .map((pt, i) => {
        const px = padL + (pt.xNm / widthNm) * plotW;
        const norm = pt.probabilityDensity / maxRho;
        const py = rhoBaseY - norm * (plotH * 0.88);
        return `${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`;
      })
      .join(' ');
  }, [samples, widthNm, plotW, maxRho, rhoBaseY, plotH]);

  // Shaded interval area path for [a, b]
  const shadedIntervalPath = useMemo(() => {
    if (!intervalProb.valid || intervalBNm <= intervalANm || samples.length === 0) {
      return '';
    }
    const filtered = samples.filter(
      (pt) => pt.xNm >= intervalANm && pt.xNm <= intervalBNm
    );
    const startX = padL + (intervalANm / widthNm) * plotW;
    const endX = padL + (intervalBNm / widthNm) * plotW;
    const startPsi =
      Math.sqrt(2 / widthMeters) *
      Math.sin((quantumNumber * Math.PI * intervalANm * NM_TO_METERS) / widthMeters);
    const endPsi =
      Math.sqrt(2 / widthMeters) *
      Math.sin((quantumNumber * Math.PI * intervalBNm * NM_TO_METERS) / widthMeters);

    const pts: Array<[number, number]> = [
      [startX, rhoBaseY],
      [startX, rhoBaseY - ((startPsi * startPsi) / maxRho) * (plotH * 0.88)],
      ...filtered.map((pt): [number, number] => [
        padL + (pt.xNm / widthNm) * plotW,
        rhoBaseY - (pt.probabilityDensity / maxRho) * (plotH * 0.88),
      ]),
      [endX, rhoBaseY - ((endPsi * endPsi) / maxRho) * (plotH * 0.88)],
      [endX, rhoBaseY],
    ];

    return (
      pts
        .map(([px, py], idx) => `${idx === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`)
        .join(' ') + ' Z'
    );
  }, [
    intervalProb.valid,
    intervalANm,
    intervalBNm,
    samples,
    widthMeters,
    quantumNumber,
    rhoBaseY,
    maxRho,
    plotH,
    widthNm,
    plotW,
  ]);

  const hoveredSample = useMemo(() => {
    if (hoverXNm === null || samples.length === 0) return null;
    let closest = samples[0];
    let bestDist = Math.abs(closest.xNm - hoverXNm);
    for (const s of samples) {
      const d = Math.abs(s.xNm - hoverXNm);
      if (d < bestDist) {
        bestDist = d;
        closest = s;
      }
    }
    return closest;
  }, [hoverXNm, samples]);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgW;
    const xNm = ((relX - padL) / plotW) * widthNm;
    if (xNm >= 0 && xNm <= widthNm) {
      setHoverXNm(xNm);
    } else {
      setHoverXNm(null);
    }
  };

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 sm:px-6">
      {/* Instrument Telemetry Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 px-3.5 py-2.5">
        <div>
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
              Analytical Model
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[10px] text-slate-400">
            Particle: {particlePreset === 'electron' ? 'Electron (mₑ)' : `Custom (${massMultiplierMe.toFixed(2)} mₑ)`}{' '}
            • L = {widthNm.toFixed(2)} nm • State n = {quantumNumber} ({quantumNumber - 1} interior{' '}
            {quantumNumber - 1 === 1 ? 'node' : 'nodes'})
          </p>
        </div>

        <div className="flex items-center gap-4 text-right font-mono">
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-500">
              Eigenvalue E_{quantumNumber}
            </div>
            <div className="text-xs font-semibold text-sky-300">
              {energyEv >= 0.01 ? `${energyEv.toPrecision(4)} eV` : `${energyEv.toExponential(3)} eV`}
            </div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-wider text-slate-500">
              P([{intervalANm.toFixed(2)}, {intervalBNm.toFixed(2)}] nm)
            </div>
            <div className="text-xs font-semibold text-cyan-300">
              {intervalProb.valid ? `${intervalProb.percentage.toFixed(2)}%` : 'Invalid'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Plots + Energy Level Diagram */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_250px]">
        <div className="space-y-3">
          {/* Panel 1: Real Stationary-State Wavefunction psi_n(x) */}
          {(displayMode === 'both' || displayMode === 'wavefunction') && (
            <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] font-semibold text-slate-200">
                    Wavefunction ψ_{quantumNumber}(x)
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-sky-300">
                    <span className="h-0.5 w-3 bg-sky-400" /> Stationary ψₙ(x)
                  </span>
                  {isPlaying && !reducedMotion && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-indigo-300">
                      <span className="h-0.5 w-3 border-t border-dashed border-indigo-400" />{' '}
                      Re[Ψₙ(x,t)]
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  Visual Scale: {amplitudeVisualScale.toFixed(2)}× (display only)
                </span>
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full"
                onPointerMove={handleSvgPointerMove}
                onPointerLeave={() => setHoverXNm(null)}
                role="img"
                aria-label={`Wavefunction plot for quantum number n=${quantumNumber}`}
              >
                {/* Infinite potential wall regions */}
                <rect x="0" y={padT} width={padL} height={plotH} fill="#0f172a" opacity="0.7" />
                <rect
                  x={padL + plotW}
                  y={padT}
                  width={padR}
                  height={plotH}
                  fill="#0f172a"
                  opacity="0.7"
                />
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={padT + plotH}
                  stroke="#475569"
                  strokeWidth="2"
                />
                <line
                  x1={padL + plotW}
                  y1={padT}
                  x2={padL + plotW}
                  y2={padT + plotH}
                  stroke="#475569"
                  strokeWidth="2"
                />
                <text x={padL / 2} y={padT + 14} textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  V=∞
                </text>
                <text
                  x={padL + plotW + padR / 2}
                  y={padT + 14}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  V=∞
                </text>

                {/* Zero-amplitude horizontal axis */}
                <line
                  x1={padL}
                  y1={psiZeroY}
                  x2={padL + plotW}
                  y2={psiZeroY}
                  stroke="#334155"
                  strokeWidth="1"
                />
                <text x={padL - 6} y={psiZeroY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                  0
                </text>
                <text x={padL - 6} y={psiZeroY - psiHalfH + 3} textAnchor="end" fill="#64748b" fontSize="8.5" fontFamily="monospace">
                  +ψ
                </text>
                <text x={padL - 6} y={psiZeroY + psiHalfH + 3} textAnchor="end" fill="#64748b" fontSize="8.5" fontFamily="monospace">
                  −ψ
                </text>

                {/* Phase-animated Re[Psi(x,t)] */}
                {isPlaying && !reducedMotion && (
                  <path
                    d={psiTimePath}
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    opacity="0.85"
                  />
                )}

                {/* Stationary real wavefunction */}
                <path d={psiPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />

                {/* Antinodes (subtle markers) */}
                {antinodesMeters.map((xM, idx) => (
                  <line
                    key={`anti-${idx}`}
                    x1={xToPx(xM / NM_TO_METERS)}
                    y1={psiZeroY - 4}
                    x2={xToPx(xM / NM_TO_METERS)}
                    y2={psiZeroY + 4}
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    opacity="0.7"
                  />
                ))}

                {/* Interior nodes */}
                {interiorNodesMeters.map((xM, idx) => (
                  <circle
                    key={`node-${idx}`}
                    cx={xToPx(xM / NM_TO_METERS)}
                    cy={psiZeroY}
                    r="3.5"
                    fill="#060a14"
                    stroke="#f472b6"
                    strokeWidth="1.6"
                  />
                ))}

                {/* Hover crosshair */}
                {hoveredSample && (
                  <line
                    x1={xToPx(hoveredSample.xNm)}
                    y1={padT}
                    x2={xToPx(hoveredSample.xNm)}
                    y2={padT + plotH}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                )}

                {/* X-axis labels */}
                <text x={padL} y={svgH - 8} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  0 nm
                </text>
                <text x={padL + plotW / 2} y={svgH - 8} textAnchor="middle" fill="#64748b" fontSize="9.5" fontFamily="monospace">
                  Position x ({(widthNm / 2).toFixed(2)} nm)
                </text>
                <text x={padL + plotW} y={svgH - 8} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  L = {widthNm.toFixed(2)} nm
                </text>
              </svg>
            </div>
          )}

          {/* Panel 2: Probability Density |psi_n(x)|^2 */}
          {(displayMode === 'both' || displayMode === 'probability') && (
            <div className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] font-semibold text-slate-200">
                    Probability Density ρ_{quantumNumber}(x) = |ψ_{quantumNumber}(x)|² ≥ 0
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-cyan-300">
                    <span className="h-2 w-3 rounded-xs bg-cyan-400/35 ring-1 ring-cyan-400/70" />{' '}
                    Shaded P(a ≤ x ≤ b)
                  </span>
                </div>
                {hoveredSample && (
                  <span className="font-mono text-[10px] text-slate-300">
                    x = {hoveredSample.xNm.toFixed(3)} nm • |ψ|² ={' '}
                    {(hoveredSample.probabilityDensity * NM_TO_METERS).toFixed(3)} nm⁻¹
                  </span>
                )}
              </div>

              {!intervalProb.valid && intervalProb.error && (
                <div className="mb-2 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                  {intervalProb.error}
                </div>
              )}

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full"
                onPointerMove={handleSvgPointerMove}
                onPointerLeave={() => setHoverXNm(null)}
                role="img"
                aria-label={`Probability density plot for quantum number n=${quantumNumber}`}
              >
                {/* Infinite potential wall regions */}
                <rect x="0" y={padT} width={padL} height={plotH} fill="#0f172a" opacity="0.7" />
                <rect
                  x={padL + plotW}
                  y={padT}
                  width={padR}
                  height={plotH}
                  fill="#0f172a"
                  opacity="0.7"
                />
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={rhoBaseY}
                  stroke="#475569"
                  strokeWidth="2"
                />
                <line
                  x1={padL + plotW}
                  y1={padT}
                  x2={padL + plotW}
                  y2={rhoBaseY}
                  stroke="#475569"
                  strokeWidth="2"
                />

                {/* Baseline (rho = 0) */}
                <line
                  x1={padL}
                  y1={rhoBaseY}
                  x2={padL + plotW}
                  y2={rhoBaseY}
                  stroke="#334155"
                  strokeWidth="1.2"
                />
                <text x={padL - 6} y={rhoBaseY + 3} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">
                  0
                </text>
                <text x={padL - 6} y={padT + plotH * 0.14} textAnchor="end" fill="#64748b" fontSize="8.5" fontFamily="monospace">
                  2/L
                </text>

                {/* Shaded probability interval [a, b] */}
                {shadedIntervalPath && (
                  <path d={shadedIntervalPath} fill="#22d3ee" opacity="0.28" />
                )}

                {/* Interval boundary lines */}
                {intervalProb.valid && (
                  <>
                    <line
                      x1={xToPx(intervalANm)}
                      y1={padT}
                      x2={xToPx(intervalANm)}
                      y2={rhoBaseY}
                      stroke="#22d3ee"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1={xToPx(intervalBNm)}
                      y1={padT}
                      x2={xToPx(intervalBNm)}
                      y2={rhoBaseY}
                      stroke="#22d3ee"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  </>
                )}

                {/* Probability density curve */}
                <path d={rhoPath} fill="none" stroke="#22d3ee" strokeWidth="2.2" />

                {/* Hover crosshair */}
                {hoveredSample && (
                  <line
                    x1={xToPx(hoveredSample.xNm)}
                    y1={padT}
                    x2={xToPx(hoveredSample.xNm)}
                    y2={rhoBaseY}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                )}

                {/* X-axis labels */}
                <text x={padL} y={svgH - 8} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  0 nm
                </text>
                <text x={padL + plotW / 2} y={svgH - 8} textAnchor="middle" fill="#64748b" fontSize="9.5" fontFamily="monospace">
                  Position x (nm)
                </text>
                <text x={padL + plotW} y={svgH - 8} textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
                  L = {widthNm.toFixed(2)} nm
                </text>
              </svg>
            </div>
          )}
        </div>

        {/* Energy Level Diagram */}
        <QuantumEnergyLevels />
      </div>
    </div>
  );
}
