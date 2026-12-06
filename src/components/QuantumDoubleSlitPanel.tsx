import { type QuantumDisplayMode, useQuantumStore } from '../state/quantumStore';

export function QuantumDoubleSlitPanel() {
  const slitCount = useQuantumStore((s) => s.slitCount);
  const slitSeparationUm = useQuantumStore((s) => s.slitSeparationUm);
  const slitWidthUm = useQuantumStore((s) => s.slitWidthUm);
  const wavelengthNm = useQuantumStore((s) => s.wavelengthNm);
  const screenDistanceM = useQuantumStore((s) => s.screenDistanceM);
  const coherenceGamma = useQuantumStore((s) => s.coherenceGamma);
  const doubleSlitBatchSize = useQuantumStore((s) => s.doubleSlitBatchSize);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);

  const setSlitCount = useQuantumStore((s) => s.setSlitCount);
  const setSlitSeparationUm = useQuantumStore((s) => s.setSlitSeparationUm);
  const setSlitWidthUm = useQuantumStore((s) => s.setSlitWidthUm);
  const setWavelengthNm = useQuantumStore((s) => s.setWavelengthNm);
  const setScreenDistanceM = useQuantumStore((s) => s.setScreenDistanceM);
  const setCoherenceGamma = useQuantumStore((s) => s.setCoherenceGamma);
  const setDoubleSlitBatchSize = useQuantumStore((s) => s.setDoubleSlitBatchSize);
  const setDisplayMode = useQuantumStore((s) => s.setDisplayMode);
  const setAmplitudeVisualScale = useQuantumStore((s) => s.setAmplitudeVisualScale);
  const emitDetections = useQuantumStore((s) => s.emitDetections);
  const clearDetections = useQuantumStore((s) => s.clearDetections);

  return (
    <div className="space-y-3">
      {/* Slit Count & Coherence */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <span className="block text-[11px] text-slate-300">Aperture Mode</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setSlitCount(1)}
              aria-pressed={slitCount === 1}
              className={`rounded border px-2 py-1 text-[11px] font-medium ${
                slitCount === 1
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              1 Slit (Diffraction)
            </button>
            <button
              type="button"
              onClick={() => setSlitCount(2)}
              aria-pressed={slitCount === 2}
              className={`rounded border px-2 py-1 text-[11px] font-medium ${
                slitCount === 2
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              2 Slits (Interference)
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="ds-gamma" className="text-slate-300">
              Path Coherence (γ)
            </label>
            <span className="font-mono text-indigo-300">
              {coherenceGamma.toFixed(2)}
            </span>
          </div>
          <input
            id="ds-gamma"
            type="range"
            className="lab-slider w-full"
            disabled={slitCount === 1}
            min={0}
            max={1}
            step={0.05}
            value={coherenceGamma}
            onChange={(e) => setCoherenceGamma(Number(e.target.value))}
          />
          <p className="text-[10px] text-slate-500">
            γ = 1 coherent; γ = 0 complete which-path decoherence.
          </p>
        </div>
      </div>

      {/* Slit Separation d & Slit Width a */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="ds-d" className="text-slate-300">
              Slit Separation (d)
            </label>
            <span className="font-mono text-sky-300">{slitSeparationUm} µm</span>
          </div>
          <input
            id="ds-d"
            type="range"
            className="lab-slider w-full"
            disabled={slitCount === 1}
            min={40}
            max={400}
            step={5}
            value={slitSeparationUm}
            onChange={(e) => setSlitSeparationUm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="ds-a" className="text-slate-300">
              Slit Width (a)
            </label>
            <span className="font-mono text-sky-300">{slitWidthUm} µm</span>
          </div>
          <input
            id="ds-a"
            type="range"
            className="lab-slider w-full"
            min={5}
            max={80}
            step={1}
            value={slitWidthUm}
            onChange={(e) => setSlitWidthUm(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Wavelength lambda & Screen Distance L */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="ds-lambda" className="text-slate-300">
              Wavelength (λ)
            </label>
            <span className="font-mono text-cyan-300">{wavelengthNm} nm</span>
          </div>
          <input
            id="ds-lambda"
            type="range"
            className="lab-slider w-full"
            min={380}
            max={750}
            step={5}
            value={wavelengthNm}
            onChange={(e) => setWavelengthNm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="ds-L" className="text-slate-300">
              Screen Distance (L)
            </label>
            <span className="font-mono text-sky-300">{screenDistanceM.toFixed(2)} m</span>
          </div>
          <input
            id="ds-L"
            type="range"
            className="lab-slider w-full"
            min={0.5}
            max={3.0}
            step={0.1}
            value={screenDistanceM}
            onChange={(e) => setScreenDistanceM(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Detection Batch & Display Mode */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="ds-batch" className="text-slate-300">
              Detection Batch Size
            </label>
            <span className="font-mono text-sky-300">{doubleSlitBatchSize}</span>
          </div>
          <input
            id="ds-batch"
            type="range"
            className="lab-slider w-full"
            min={10}
            max={500}
            step={10}
            value={doubleSlitBatchSize}
            onChange={(e) => setDoubleSlitBatchSize(Number(e.target.value))}
          />
          <div className="flex gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => emitDetections(doubleSlitBatchSize)}
              className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-[10px] text-sky-200"
            >
              Emit Batch
            </button>
            <button
              type="button"
              onClick={clearDetections}
              className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300"
            >
              Reset Screen
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="grid grid-cols-3 gap-1">
            {(['both', 'wavefunction', 'probability'] as QuantumDisplayMode[]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDisplayMode(mode)}
                  className={`rounded border px-1.5 py-1 text-[10px] font-medium ${
                    displayMode === mode
                      ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  {mode === 'both' ? 'Both' : mode === 'wavefunction' ? 'Re[Ψ]' : 'p(x)'}
                </button>
              )
            )}
          </div>
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-400">Amplitude Visual Scale</span>
            <span className="font-mono text-slate-300">
              {amplitudeVisualScale.toFixed(2)}×
            </span>
          </div>
          <input
            type="range"
            aria-label="Amplitude visual scale"
            className="lab-slider w-full"
            min={0.5}
            max={2.0}
            step={0.05}
            value={amplitudeVisualScale}
            onChange={(e) => setAmplitudeVisualScale(Number(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}
