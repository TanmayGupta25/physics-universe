import { HBAR_SI, NM_TO_METERS } from '../simulation/calculations/quantumWell';
import { type WavepacketPotentialType } from '../simulation/calculations/wavepacketEngine';
import {
  getEffectiveMassKg,
  type QuantumDisplayMode,
  useQuantumStore,
} from '../state/quantumStore';

export function QuantumWavepacketPanel() {
  const wpGridSize = useQuantumStore((s) => s.wpGridSize);
  const wpDtFs = useQuantumStore((s) => s.wpDtFs);
  const wpX0Nm = useQuantumStore((s) => s.wpX0Nm);
  const wpSigmaNm = useQuantumStore((s) => s.wpSigmaNm);
  const wpK0InvNm = useQuantumStore((s) => s.wpK0InvNm);
  const wpPotentialType = useQuantumStore((s) => s.wpPotentialType);
  const wpPotentialStrengthEv = useQuantumStore((s) => s.wpPotentialStrengthEv);
  const wpPotentialWidthNm = useQuantumStore((s) => s.wpPotentialWidthNm);
  const wpPotentialCenterNm = useQuantumStore((s) => s.wpPotentialCenterNm);
  const wpUseAbsorber = useQuantumStore((s) => s.wpUseAbsorber);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const displayMode = useQuantumStore((s) => s.displayMode);
  const amplitudeVisualScale = useQuantumStore((s) => s.amplitudeVisualScale);

  const setWpGridSize = useQuantumStore((s) => s.setWpGridSize);
  const setWpDtFs = useQuantumStore((s) => s.setWpDtFs);
  const setWpX0Nm = useQuantumStore((s) => s.setWpX0Nm);
  const setWpSigmaNm = useQuantumStore((s) => s.setWpSigmaNm);
  const setWpK0InvNm = useQuantumStore((s) => s.setWpK0InvNm);
  const setWpPotentialType = useQuantumStore((s) => s.setWpPotentialType);
  const setWpPotentialStrengthEv = useQuantumStore((s) => s.setWpPotentialStrengthEv);
  const setWpPotentialWidthNm = useQuantumStore((s) => s.setWpPotentialWidthNm);
  const setWpPotentialCenterNm = useQuantumStore((s) => s.setWpPotentialCenterNm);
  const setWpUseAbsorber = useQuantumStore((s) => s.setWpUseAbsorber);
  const setParticlePreset = useQuantumStore((s) => s.setParticlePreset);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);
  const setDisplayMode = useQuantumStore((s) => s.setDisplayMode);
  const setAmplitudeVisualScale = useQuantumStore((s) => s.setAmplitudeVisualScale);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const k0Si = wpK0InvNm / NM_TO_METERS;
  const centralKinEv = (HBAR_SI * HBAR_SI * k0Si * k0Si) / (2 * massKg * 1.602176634e-19);

  return (
    <div className="space-y-3">
      {/* Potential Configuration */}
      <div className="space-y-2">
        <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-400">
          Potential Landscape V(x)
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'free', label: 'Free (V = 0)' },
              { id: 'barrier', label: 'Barrier (+V₀)' },
              { id: 'well', label: 'Finite Well (−V₀)' },
            ] as Array<{ id: WavepacketPotentialType; label: string }>
          ).map((pot) => (
            <button
              key={pot.id}
              type="button"
              onClick={() => setWpPotentialType(pot.id)}
              aria-pressed={wpPotentialType === pot.id}
              className={`rounded border px-2 py-1 text-[10px] font-medium ${
                wpPotentialType === pot.id
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              {pot.label}
            </button>
          ))}
        </div>

        {wpPotentialType !== 'free' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <label htmlFor="wp-v0" className="text-slate-300">
                  {wpPotentialType === 'barrier' ? 'Height V₀' : 'Depth V₀'}
                </label>
                <span className="font-mono text-amber-300">
                  {wpPotentialStrengthEv.toFixed(2)} eV
                </span>
              </div>
              <input
                id="wp-v0"
                type="range"
                className="lab-slider w-full"
                min={0.2}
                max={5.0}
                step={0.1}
                value={wpPotentialStrengthEv}
                onChange={(e) => setWpPotentialStrengthEv(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <label htmlFor="wp-pw" className="text-slate-300">
                  Width
                </label>
                <span className="font-mono text-sky-300">
                  {wpPotentialWidthNm.toFixed(2)} nm
                </span>
              </div>
              <input
                id="wp-pw"
                type="range"
                className="lab-slider w-full"
                min={0.2}
                max={2.5}
                step={0.1}
                value={wpPotentialWidthNm}
                onChange={(e) => setWpPotentialWidthNm(Number(e.target.value))}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <label htmlFor="wp-pc" className="text-slate-300">
                  Center
                </label>
                <span className="font-mono text-sky-300">
                  {wpPotentialCenterNm.toFixed(1)} nm
                </span>
              </div>
              <input
                id="wp-pc"
                type="range"
                className="lab-slider w-full"
                min={-2.0}
                max={3.5}
                step={0.1}
                value={wpPotentialCenterNm}
                onChange={(e) => setWpPotentialCenterNm(Number(e.target.value))}
              />
            </div>
          </div>
        )}
      </div>

      {/* Initial Gaussian Wavepacket */}
      <div className="grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-2.5 sm:grid-cols-3">
        <div className="space-y-1">
          <div className="flex justify-between text-[10px]">
            <label htmlFor="wp-x0" className="text-slate-300">
              Center x₀
            </label>
            <span className="font-mono text-sky-300">{wpX0Nm.toFixed(1)} nm</span>
          </div>
          <input
            id="wp-x0"
            type="range"
            className="lab-slider w-full"
            min={-5.5}
            max={2.0}
            step={0.1}
            value={wpX0Nm}
            onChange={(e) => setWpX0Nm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px]">
            <label htmlFor="wp-sigma" className="text-slate-300">
              Width σ_x
            </label>
            <span className="font-mono text-sky-300">{wpSigmaNm.toFixed(2)} nm</span>
          </div>
          <input
            id="wp-sigma"
            type="range"
            className="lab-slider w-full"
            min={0.2}
            max={1.2}
            step={0.05}
            value={wpSigmaNm}
            onChange={(e) => setWpSigmaNm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px]">
            <label htmlFor="wp-k0" className="text-slate-300">
              k₀ ({centralKinEv.toFixed(2)} eV)
            </label>
            <span className="font-mono text-cyan-300">{wpK0InvNm.toFixed(2)} nm⁻¹</span>
          </div>
          <input
            id="wp-k0"
            type="range"
            className="lab-slider w-full"
            min={-12.0}
            max={12.0}
            step={0.2}
            value={wpK0InvNm}
            onChange={(e) => setWpK0InvNm(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Numerical Solver & Mass Controls */}
      <div className="grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-300">Grid Points (N)</span>
            <div className="flex gap-1">
              {[256, 512, 1024].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setWpGridSize(n)}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                    wpGridSize === n
                      ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between text-[10px]">
            <label htmlFor="wp-dt" className="text-slate-300">
              Time Step (Δt)
            </label>
            <span className="font-mono text-sky-300">{wpDtFs.toFixed(2)} fs</span>
          </div>
          <input
            id="wp-dt"
            type="range"
            className="lab-slider w-full"
            min={0.01}
            max={0.2}
            step={0.01}
            value={wpDtFs}
            onChange={(e) => setWpDtFs(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between rounded border border-slate-800/80 bg-slate-900/50 px-2 py-1 text-[10px]">
            <label htmlFor="wp-abs" className="text-slate-300">
              Absorbing Boundary (CAP)
            </label>
            <input
              id="wp-abs"
              type="checkbox"
              checked={wpUseAbsorber}
              onChange={(e) => setWpUseAbsorber(e.target.checked)}
              className="h-3.5 w-3.5 accent-sky-400"
            />
          </div>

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
                  {mode === 'both' ? 'Both' : mode === 'wavefunction' ? 'ψ(x,t)' : '|ψ|²'}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Mass & Visual Amplitude Scale */}
      <div className="grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-2 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="text-slate-300">
            Mass: {particlePreset === 'electron' ? '1.0 mₑ' : `${massMultiplierMe.toFixed(1)} mₑ`}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setParticlePreset('electron')}
              className={`rounded border px-1.5 py-0.5 ${
                particlePreset === 'electron'
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              Electron
            </button>
            <button
              type="button"
              onClick={() => setMassMultiplierMe(particlePreset === 'electron' ? 2.0 : massMultiplierMe)}
              className={`rounded border px-1.5 py-0.5 ${
                particlePreset === 'custom'
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              2× Mass
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px]">
          <span className="shrink-0 text-slate-400">Visual Scale:</span>
          <input
            type="range"
            aria-label="Wavefunction visual scale"
            className="lab-slider w-full"
            min={0.5}
            max={2.0}
            step={0.05}
            value={amplitudeVisualScale}
            onChange={(e) => setAmplitudeVisualScale(Number(e.target.value))}
          />
          <span className="font-mono text-slate-300">
            {amplitudeVisualScale.toFixed(2)}×
          </span>
        </div>
      </div>
    </div>
  );
}
