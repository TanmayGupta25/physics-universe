import { ELECTRON_MASS_KG } from '../simulation/calculations/quantumWell';
import {
  getEffectiveMassKg,
  type QuantumDisplayMode,
  useQuantumStore,
} from '../state/quantumStore';

export function QuantumTunnelingPanel() {
  const tunnelEnergyEv = useQuantumStore((s) => s.tunnelEnergyEv);
  const barrierHeightEv = useQuantumStore((s) => s.barrierHeightEv);
  const barrierWidthNm = useQuantumStore((s) => s.barrierWidthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);
  const tunnelShowImag = useQuantumStore((s) => s.tunnelShowImag);
  const tunnelShowComponents = useQuantumStore((s) => s.tunnelShowComponents);

  const setTunnelEnergyEv = useQuantumStore((s) => s.setTunnelEnergyEv);
  const setBarrierHeightEv = useQuantumStore((s) => s.setBarrierHeightEv);
  const setBarrierWidthNm = useQuantumStore((s) => s.setBarrierWidthNm);
  const setParticlePreset = useQuantumStore((s) => s.setParticlePreset);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);
  const setDisplayMode = useQuantumStore((s) => s.setDisplayMode);
  const setAmplitudeVisualScale = useQuantumStore((s) => s.setAmplitudeVisualScale);
  const setTunnelShowImag = useQuantumStore((s) => s.setTunnelShowImag);
  const setTunnelShowComponents = useQuantumStore((s) => s.setTunnelShowComponents);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);

  return (
    <div className="space-y-3">
      {/* Energy E & Barrier Height V0 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="tun-e" className="text-slate-300">
              Incident Energy (E)
            </label>
            <span className="font-mono text-emerald-300">
              {tunnelEnergyEv.toFixed(2)} eV
            </span>
          </div>
          <input
            id="tun-e"
            type="range"
            className="lab-slider w-full"
            min={0.1}
            max={5.0}
            step={0.05}
            value={tunnelEnergyEv}
            onChange={(e) => setTunnelEnergyEv(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="tun-v0" className="text-slate-300">
              Barrier Height (V₀)
            </label>
            <span className="font-mono text-amber-300">
              {barrierHeightEv.toFixed(2)} eV
            </span>
          </div>
          <input
            id="tun-v0"
            type="range"
            className="lab-slider w-full"
            min={0.0}
            max={5.0}
            step={0.05}
            value={barrierHeightEv}
            onChange={(e) => setBarrierHeightEv(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Barrier Width a & Visual Amplitude Scale */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="tun-a" className="text-slate-300">
              Barrier Width (a)
            </label>
            <span className="font-mono text-sky-300">
              {barrierWidthNm.toFixed(2)} nm
            </span>
          </div>
          <input
            id="tun-a"
            type="range"
            className="lab-slider w-full"
            min={0.1}
            max={2.0}
            step={0.05}
            value={barrierWidthNm}
            onChange={(e) => setBarrierWidthNm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="tun-scale" className="text-slate-300">
              ψ Display Scale
            </label>
            <span className="font-mono text-slate-300">
              {amplitudeVisualScale.toFixed(2)}×
            </span>
          </div>
          <input
            id="tun-scale"
            type="range"
            className="lab-slider w-full"
            min={0.5}
            max={2.0}
            step={0.05}
            value={amplitudeVisualScale}
            onChange={(e) => setAmplitudeVisualScale(Number(e.target.value))}
          />
          <p className="text-[10px] text-slate-500">
            Visual only; does not alter T, R, or physical ψ(x).
          </p>
        </div>
      </div>

      {/* Display Mode & Wave Components */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
        <div className="flex items-center gap-1">
          {(['both', 'wavefunction', 'probability'] as QuantumDisplayMode[]).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDisplayMode(mode)}
                className={`rounded border px-2 py-1 text-[10px] font-medium ${
                  displayMode === mode
                    ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                {mode === 'both' ? 'Both' : mode === 'wavefunction' ? 'ψ(x)' : '|ψ|²'}
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTunnelShowImag(!tunnelShowImag)}
            aria-pressed={tunnelShowImag}
            className={`rounded border px-2 py-1 text-[10px] font-medium ${
              tunnelShowImag
                ? 'border-indigo-500/45 bg-indigo-500/15 text-indigo-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Im[ψ]
          </button>
          <button
            type="button"
            onClick={() => setTunnelShowComponents(!tunnelShowComponents)}
            aria-pressed={tunnelShowComponents}
            className={`rounded border px-2 py-1 text-[10px] font-medium ${
              tunnelShowComponents
                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Inc/Ref Waves
          </button>
        </div>
      </div>

      {/* Particle Mass */}
      <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-300">
            Particle Mass:{' '}
            <span className="font-mono text-sky-300">{massKg.toExponential(3)} kg</span>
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
              <label htmlFor="tun-mass" className="text-slate-400">
                Mass Multiplier (mₑ = {ELECTRON_MASS_KG.toExponential(2)} kg)
              </label>
              <span className="font-mono text-sky-300">
                {massMultiplierMe.toFixed(2)} mₑ
              </span>
            </div>
            <input
              id="tun-mass"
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
    </div>
  );
}
