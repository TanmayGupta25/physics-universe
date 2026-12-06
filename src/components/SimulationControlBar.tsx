import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { getModuleById } from '../simulation/registry';
import { formatSimulationTime } from '../simulation/time';
import { useGravityStore } from '../state/gravityStore';
import { useQuantumStore } from '../state/quantumStore';
import { useSimulationStore } from '../state/simulationStore';
import { GravityParameterPanel } from './GravityParameterPanel';
import { QuantumDoubleSlitPanel } from './QuantumDoubleSlitPanel';
import { QuantumHarmonicPanel } from './QuantumHarmonicPanel';
import { QuantumInfoPanel } from './QuantumInfoPanel';
import { QuantumTunnelingPanel } from './QuantumTunnelingPanel';
import { QuantumWavepacketPanel } from './QuantumWavepacketPanel';
import { QuantumWellPanel } from './QuantumWellPanel';

const SPEED_PRESETS = [0.25, 0.5, 1, 2, 4];

export function SimulationControlBar() {
  const activeModuleId = useSimulationStore((s) => s.activeModuleId);
  const quantumExperimentId = useQuantumStore((s) => s.experimentId);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const simulationTime = useSimulationStore((s) => s.simulationTime);
  const parametersByModule = useSimulationStore((s) => s.parametersByModule);
  const isSettingsExpanded = useSimulationStore((s) => s.isSettingsExpanded);

  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const setSpeed = useSimulationStore((s) => s.setSpeed);
  const resetSimulation = useSimulationStore((s) => s.resetSimulation);
  const setParameter = useSimulationStore((s) => s.setParameter);
  const resetParameters = useSimulationStore((s) => s.resetParameters);
  const toggleSettingsExpanded = useSimulationStore((s) => s.toggleSettingsExpanded);

  const activeModule = getModuleById(activeModuleId);
  if (!activeModule) return null;

  const { controls, parameters } = activeModule;
  const currentParams = parametersByModule[activeModule.id] ?? {};
  const isGravityLab = activeModule.id === 'gravity-orbits';
  const isQuantumLab = activeModule.id === 'quantum-mechanics';
  const isQuantumInfoLab = activeModule.id === 'quantum-information';
  const hasParameters =
    parameters.length > 0 || isGravityLab || isQuantumLab || isQuantumInfoLab;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex flex-col items-center px-3">
      {/* Expandable Experiment Settings Drawer */}
      {isSettingsExpanded && hasParameters && (
        <div
          role="region"
          aria-label="Experiment Parameters"
          className="pointer-events-auto mb-2.5 max-h-[55vh] w-full max-w-xl overflow-y-auto rounded-lg border border-slate-800 bg-[#060a14]/95 p-3.5 shadow-2xl backdrop-blur-md lab-scroll"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-800/80 pb-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-200">
              {isGravityLab
                ? 'Orbital & N-Body Controls'
                : isQuantumInfoLab
                  ? 'Bloch Angles & Custom Amplitudes'
                  : isQuantumLab
                    ? quantumExperimentId === 'tunneling-barrier'
                      ? 'Quantum Tunnelling Parameters'
                      : quantumExperimentId === 'double-slit'
                        ? 'Double-Slit Parameters'
                        : quantumExperimentId === 'wavepacket-tdse'
                          ? 'Wavepacket TDSE Parameters'
                          : quantumExperimentId === 'harmonic-oscillator'
                            ? 'Harmonic Oscillator Parameters'
                            : 'Quantum Well Parameters'
                    : 'Experiment Parameters'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (isGravityLab) {
                  const expId = useGravityStore.getState().experimentId;
                  useGravityStore.getState().selectExperiment(expId);
                  useSimulationStore.getState().resetSimulation();
                } else if (isQuantumLab || isQuantumInfoLab) {
                  useSimulationStore.getState().resetSimulation();
                } else {
                  resetParameters(activeModule.id);
                }
              }}
              className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
            >
              Restore Defaults
            </button>
          </div>

          {isGravityLab ? (
            <GravityParameterPanel />
          ) : isQuantumInfoLab ? (
            <QuantumInfoPanel />
          ) : isQuantumLab ? (
            quantumExperimentId === 'tunneling-barrier' ? (
              <QuantumTunnelingPanel />
            ) : quantumExperimentId === 'double-slit' ? (
              <QuantumDoubleSlitPanel />
            ) : quantumExperimentId === 'wavepacket-tdse' ? (
              <QuantumWavepacketPanel />
            ) : quantumExperimentId === 'harmonic-oscillator' ? (
              <QuantumHarmonicPanel />
            ) : (
              <QuantumWellPanel />
            )
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {parameters.map((param) => {
              const value = currentParams[param.id] ?? param.defaultValue;

              if (param.type === 'number') {
                const numVal = Number(value);
                return (
                  <div key={param.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor={`param-${param.id}`}
                        className="font-medium text-slate-300"
                        title={param.description}
                      >
                        {param.label}
                      </label>
                      <span className="font-mono text-[11px] text-sky-300">
                        {numVal.toFixed(param.step < 1 ? 2 : 0)}
                        {param.unit ? ` ${param.unit}` : ''}
                      </span>
                    </div>
                    <input
                      id={`param-${param.id}`}
                      type="range"
                      className="lab-slider w-full"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={numVal}
                      onChange={(e) =>
                        setParameter(activeModule.id, param.id, Number(e.target.value))
                      }
                    />
                  </div>
                );
              }

              if (param.type === 'boolean') {
                const boolVal = Boolean(value);
                return (
                  <div
                    key={param.id}
                    className="flex items-center justify-between rounded border border-slate-800/80 bg-slate-900/50 px-2.5 py-1.5"
                  >
                    <label
                      htmlFor={`param-${param.id}`}
                      className="text-xs font-medium text-slate-300"
                      title={param.description}
                    >
                      {param.label}
                    </label>
                    <input
                      id={`param-${param.id}`}
                      type="checkbox"
                      checked={boolVal}
                      onChange={(e) =>
                        setParameter(activeModule.id, param.id, e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-sky-400"
                    />
                  </div>
                );
              }

              return null;
            })}
            </div>
          )}
        </div>
      )}

      {/* Primary Transport & Speed Control Bar */}
      <div
        role="toolbar"
        aria-label="Simulation Controls"
        className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#060a14]/95 px-3 py-2 shadow-2xl backdrop-blur-md"
      >
        {/* Play / Pause */}
        <button
          type="button"
          disabled={!controls.supportsPlayPause}
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
          className={`inline-flex h-8 items-center gap-1.5 rounded border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            isPlaying
              ? 'border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/20'
              : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800'
          }`}
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>Play</span>
            </>
          )}
        </button>

        {/* Reset */}
        <button
          type="button"
          disabled={!controls.supportsReset}
          onClick={resetSimulation}
          aria-label="Reset simulation"
          className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-800 bg-slate-900/80 px-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <div className="h-4 w-px bg-slate-800" />

        {/* Simulation Speed */}
        <div className="flex items-center gap-1" role="group" aria-label="Simulation Speed">
          <span className="mr-1 hidden font-mono text-[10px] uppercase tracking-wider text-slate-500 sm:inline">
            Speed
          </span>
          {SPEED_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={!controls.supportsSpeedControl}
              onClick={() => setSpeed(preset)}
              aria-label={`Set simulation speed to ${preset}x`}
              aria-pressed={speed === preset}
              className={`h-7 rounded px-1.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                speed === preset
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              {preset}×
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-slate-800" />

        {/* Simulation Time Readout */}
        <div
          className="min-w-[68px] text-right font-mono text-[11px] text-slate-300"
          aria-label="Simulation elapsed time"
        >
          {formatSimulationTime(simulationTime)}
        </div>

        {/* Expandable Settings Button */}
        {hasParameters && (
          <>
            <div className="h-4 w-px bg-slate-800" />
            <button
              type="button"
              onClick={toggleSettingsExpanded}
              aria-expanded={isSettingsExpanded}
              aria-label="Toggle experiment parameters"
              className={`inline-flex h-8 items-center gap-1.5 rounded border px-2.5 text-xs font-medium transition-colors ${
                isSettingsExpanded
                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Parameters</span>
              {isSettingsExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
