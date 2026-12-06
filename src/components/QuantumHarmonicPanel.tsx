import {
  angularToOrdinaryFrequencyHz,
  MAX_SUPPORTED_HARMONIC_N,
} from '../simulation/calculations/harmonicOscillator';
import { ELECTRON_MASS_KG } from '../simulation/calculations/quantumWell';
import {
  getEffectiveMassKg,
  type HarmonicPresetId,
  type QuantumDisplayMode,
  useQuantumStore,
} from '../state/quantumStore';

const HARMONIC_PRESETS: ReadonlyArray<{ id: HarmonicPresetId; label: string }> = [
  { id: 'ground-state', label: 'Ground (n=0)' },
  { id: 'first-excited', label: 'First (n=1)' },
  { id: 'higher-excited', label: 'Excited (n=6)' },
  { id: 'nanoscale-electron', label: 'Nanoscale e⁻' },
  { id: 'heavy-particle', label: 'Heavy (4 mₑ)' },
  { id: 'classical-correspondence', label: 'Classical (n=16)' },
];

export function QuantumHarmonicPanel() {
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
  const setHoOmega1e14 = useQuantumStore((s) => s.setHoOmega1e14);
  const setHoXMaxNm = useQuantumStore((s) => s.setHoXMaxNm);
  const setHoGridSize = useQuantumStore((s) => s.setHoGridSize);
  const setHoShowPotential = useQuantumStore((s) => s.setHoShowPotential);
  const setHoShowClassical = useQuantumStore((s) => s.setHoShowClassical);
  const setHoShowNodes = useQuantumStore((s) => s.setHoShowNodes);
  const setHoShowEnergyLevels = useQuantumStore((s) => s.setHoShowEnergyLevels);
  const setParticlePreset = useQuantumStore((s) => s.setParticlePreset);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);
  const setDisplayMode = useQuantumStore((s) => s.setDisplayMode);
  const setAmplitudeVisualScale = useQuantumStore((s) => s.setAmplitudeVisualScale);
  const applyHarmonicPreset = useQuantumStore((s) => s.applyHarmonicPreset);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const freqThz = angularToOrdinaryFrequencyHz(hoOmega1e14 * 1e14) / 1e12;

  return (
    <div className="space-y-3">
      {/* Presets */}
      <div>
        <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
          Illustrative Oscillator Presets
        </span>
        <div className="grid grid-cols-3 gap-1">
          {HARMONIC_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyHarmonicPreset(p.id)}
              className="rounded border border-slate-800 bg-slate-900/80 px-1.5 py-1 text-[10px] text-slate-300 hover:border-sky-500/40 hover:text-sky-200"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quantum Number n & Angular Frequency omega */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="ho-n" className="text-slate-300">
              Quantum Number (n)
            </label>
            <span className="font-mono text-sky-300">n = {hoQuantumNumber}</span>
          </div>
          <input
            id="ho-n"
            type="range"
            className="lab-slider w-full"
            min={0}
            max={MAX_SUPPORTED_HARMONIC_N}
            step={1}
            value={hoQuantumNumber}
            onChange={(e) => setHoQuantumNumber(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="ho-omega" className="text-slate-300">
              Angular Freq (ω)
            </label>
            <span className="font-mono text-cyan-300">
              {hoOmega1e14.toFixed(1)}×10¹⁴ rad/s ({freqThz.toFixed(1)} THz)
            </span>
          </div>
          <input
            id="ho-omega"
            type="range"
            className="lab-slider w-full"
            min={0.5}
            max={10.0}
            step={0.1}
            value={hoOmega1e14}
            onChange={(e) => setHoOmega1e14(Number(e.target.value))}
          />
        </div>
      </div>

      {/* Spatial Range & Grid Resolution */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="ho-xmax" className="text-slate-300">
              Domain (±x_max)
            </label>
            <span className="font-mono text-sky-300">±{hoXMaxNm.toFixed(1)} nm</span>
          </div>
          <input
            id="ho-xmax"
            type="range"
            className="lab-slider w-full"
            min={1.5}
            max={8.0}
            step={0.5}
            value={hoXMaxNm}
            onChange={(e) => setHoXMaxNm(Number(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300">Grid Resolution</span>
            <div className="flex gap-1">
              {[201, 401, 801].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setHoGridSize(g)}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                    hoGridSize === g
                      ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 pt-1">
            {(['both', 'wavefunction', 'probability'] as QuantumDisplayMode[]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDisplayMode(mode)}
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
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
        </div>
      </div>

      {/* Overlay Toggles & Visual Scale */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setHoShowPotential(!hoShowPotential)}
            aria-pressed={hoShowPotential}
            className={`rounded border px-2 py-0.5 text-[10px] ${
              hoShowPotential
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            V(x)
          </button>
          <button
            type="button"
            onClick={() => setHoShowClassical(!hoShowClassical)}
            aria-pressed={hoShowClassical}
            className={`rounded border px-2 py-0.5 text-[10px] ${
              hoShowClassical
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Classical P_cl
          </button>
          <button
            type="button"
            onClick={() => setHoShowNodes(!hoShowNodes)}
            aria-pressed={hoShowNodes}
            className={`rounded border px-2 py-0.5 text-[10px] ${
              hoShowNodes
                ? 'border-pink-500/40 bg-pink-500/15 text-pink-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Nodes
          </button>
          <button
            type="button"
            onClick={() => setHoShowEnergyLevels(!hoShowEnergyLevels)}
            aria-pressed={hoShowEnergyLevels}
            className={`rounded border px-2 py-0.5 text-[10px] ${
              hoShowEnergyLevels
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Levels
          </button>
        </div>

        <div className="flex items-center gap-2 text-[10px]">
          <span className="text-slate-400">Visual Scale:</span>
          <input
            type="range"
            aria-label="Wavefunction visual scale"
            className="lab-slider w-20"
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

      {/* Particle Mass */}
      <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-300">
            Mass: <span className="font-mono text-sky-300">{massKg.toExponential(3)} kg</span>
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setParticlePreset('electron')}
              className={`rounded border px-2 py-0.5 text-[10px] ${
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
              className={`rounded border px-2 py-0.5 text-[10px] ${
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
            <div className="flex justify-between text-[10px]">
              <label htmlFor="ho-mass" className="text-slate-400">
                Multiplier (mₑ = {ELECTRON_MASS_KG.toExponential(2)} kg)
              </label>
              <span className="font-mono text-sky-300">{massMultiplierMe.toFixed(2)} mₑ</span>
            </div>
            <input
              id="ho-mass"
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
