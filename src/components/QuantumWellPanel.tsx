import {
  ELECTRON_MASS_KG,
} from '../simulation/calculations/quantumWell';
import {
  getEffectiveMassKg,
  type QuantumDisplayMode,
  useQuantumStore,
} from '../state/quantumStore';

export function QuantumWellPanel() {
  const quantumNumber = useQuantumStore((s) => s.quantumNumber);
  const widthNm = useQuantumStore((s) => s.widthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const intervalANm = useQuantumStore((s) => s.intervalANm);
  const intervalBNm = useQuantumStore((s) => s.intervalBNm);

  const setQuantumNumber = useQuantumStore((s) => s.setQuantumNumber);
  const setWidthNm = useQuantumStore((s) => s.setWidthNm);
  const setParticlePreset = useQuantumStore((s) => s.setParticlePreset);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);
  const setDisplayMode = useQuantumStore((s) => s.setDisplayMode);
  const setAmplitudeVisualScale = useQuantumStore((s) => s.setAmplitudeVisualScale);
  const setIntervalANm = useQuantumStore((s) => s.setIntervalANm);
  const setIntervalBNm = useQuantumStore((s) => s.setIntervalBNm);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);

  return (
    <div className="space-y-3">
      {/* Quantum Number & Display Mode */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="qm-n" className="text-slate-300">
              Quantum Number (n)
            </label>
            <span className="font-mono text-sky-300">n = {quantumNumber}</span>
          </div>
          <input
            id="qm-n"
            type="range"
            className="lab-slider w-full"
            min={1}
            max={8}
            step={1}
            value={quantumNumber}
            onChange={(e) => setQuantumNumber(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] text-slate-300">Display Mode</span>
          <div className="grid grid-cols-3 gap-1">
            {(['both', 'wavefunction', 'probability'] as QuantumDisplayMode[]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDisplayMode(mode)}
                  aria-pressed={displayMode === mode}
                  className={`rounded border px-1.5 py-1 text-[10px] font-medium capitalize transition-colors ${
                    displayMode === mode
                      ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode === 'both' ? 'Both' : mode === 'wavefunction' ? 'ψ(x)' : '|ψ|²'}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Box Width L & Visual Amplitude Scale */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="qm-width" className="text-slate-300">
              Box Width (L)
            </label>
            <span className="font-mono text-sky-300">{widthNm.toFixed(2)} nm</span>
          </div>
          <input
            id="qm-width"
            type="range"
            className="lab-slider w-full"
            min={0.2}
            max={4.0}
            step={0.1}
            value={widthNm}
            onChange={(e) => setWidthNm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="qm-scale" className="text-slate-300">
              ψ Display Scale
            </label>
            <span className="font-mono text-slate-300">
              {amplitudeVisualScale.toFixed(2)}×
            </span>
          </div>
          <input
            id="qm-scale"
            type="range"
            className="lab-slider w-full"
            min={0.5}
            max={2.0}
            step={0.05}
            value={amplitudeVisualScale}
            onChange={(e) => setAmplitudeVisualScale(Number(e.target.value))}
          />
          <p className="text-[10px] text-slate-500">
            Visual only; does not alter physical ψₙ(x) or probability.
          </p>
        </div>
      </div>

      {/* Particle Mass Selector */}
      <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-300">
            Particle Mass:{' '}
            <span className="font-mono text-sky-300">
              {massKg.toExponential(3)} kg
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setParticlePreset('electron')}
              className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                particlePreset === 'electron'
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              Electron (1 mₑ)
            </button>
            <button
              type="button"
              onClick={() => setParticlePreset('custom')}
              className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                particlePreset === 'custom'
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              Editable Mass
            </button>
          </div>
        </div>

        {particlePreset === 'custom' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="qm-mass" className="text-slate-400">
                Mass Multiplier (relative to mₑ = {ELECTRON_MASS_KG.toExponential(2)} kg)
              </label>
              <span className="font-mono text-sky-300">
                {massMultiplierMe.toFixed(2)} mₑ
              </span>
            </div>
            <input
              id="qm-mass"
              type="range"
              className="lab-slider w-full"
              min={0.2}
              max={10.0}
              step={0.1}
              value={Math.min(10, massMultiplierMe)}
              onChange={(e) => setMassMultiplierMe(Number(e.target.value))}
            />
          </div>
        )}
      </div>

      {/* Probability Interval [a, b] */}
      <div className="space-y-1.5 border-t border-slate-800/80 pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Probability Interval [a, b] (nm)
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setIntervalANm(0);
                setIntervalBNm(Number((widthNm / 2).toFixed(3)));
              }}
              className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 hover:border-slate-700"
            >
              [0, L/2]
            </button>
            <button
              type="button"
              onClick={() => {
                setIntervalANm(Number((widthNm * 0.25).toFixed(3)));
                setIntervalBNm(Number((widthNm * 0.75).toFixed(3)));
              }}
              className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 hover:border-slate-700"
            >
              [L/4, 3L/4]
            </button>
            <button
              type="button"
              onClick={() => {
                setIntervalANm(0);
                setIntervalBNm(widthNm);
              }}
              className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 hover:border-slate-700"
            >
              [0, L]
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1.5 text-[11px]">
            <label htmlFor="qm-a" className="text-slate-400">
              a:
            </label>
            <input
              id="qm-a"
              type="number"
              step={0.05}
              value={intervalANm}
              onChange={(e) => setIntervalANm(Number(e.target.value))}
              className="w-full rounded border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200"
            />
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <label htmlFor="qm-b" className="text-slate-400">
              b:
            </label>
            <input
              id="qm-b"
              type="number"
              step={0.05}
              value={intervalBNm}
              onChange={(e) => setIntervalBNm(Number(e.target.value))}
              className="w-full rounded border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
