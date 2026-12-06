import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  GRAVITY_EXPERIMENT_LIST,
  type GravityExperimentId,
} from '../simulation/calculations/gravityPresets';
import {
  AU_METERS,
  EARTH_MASS_KG,
  SOLAR_MASS_KG,
  vec3Norm,
} from '../simulation/calculations/nbodyEngine';
import { useGravityStore } from '../state/gravityStore';
import { useSimulationStore } from '../state/simulationStore';

export function GravityParameterPanel() {
  const experimentId = useGravityStore((s) => s.experimentId);
  const dtSeconds = useGravityStore((s) => s.dtSeconds);
  const initialBodies = useGravityStore((s) => s.initialBodies);
  const showTrajectories = useGravityStore((s) => s.showTrajectories);
  const showVelocityVectors = useGravityStore((s) => s.showVelocityVectors);
  const showAccelerationVectors = useGravityStore((s) => s.showAccelerationVectors);

  const selectExperiment = useGravityStore((s) => s.selectExperiment);
  const setDtSeconds = useGravityStore((s) => s.setDtSeconds);
  const updateBodyInitial = useGravityStore((s) => s.updateBodyInitial);
  const setBodyTangentialVelocity = useGravityStore((s) => s.setBodyTangentialVelocity);
  const addBody = useGravityStore((s) => s.addBody);
  const removeBody = useGravityStore((s) => s.removeBody);
  const toggleTrajectories = useGravityStore((s) => s.toggleTrajectories);
  const toggleVelocityVectors = useGravityStore((s) => s.toggleVelocityVectors);
  const toggleAccelerationVectors = useGravityStore((s) => s.toggleAccelerationVectors);
  const selectObject = useSimulationStore((s) => s.selectObject);

  const [editingBodyId, setEditingBodyId] = useState<string>(
    initialBodies[1]?.id ?? initialBodies[0]?.id ?? ''
  );

  const activeBody =
    initialBodies.find((b) => b.id === editingBodyId) ?? initialBodies[0];

  const handleSelectPreset = (id: GravityExperimentId) => {
    selectExperiment(id);
    const nextBodies = useGravityStore.getState().initialBodies;
    setEditingBodyId(nextBodies[1]?.id ?? nextBodies[0]?.id ?? '');
    selectObject(null);
  };

  const isStar = activeBody?.category === 'star';
  const massUnitLabel = isStar ? 'M☉' : 'M⊕';
  const massScale = isStar ? SOLAR_MASS_KG : EARTH_MASS_KG;
  const massInUnits = activeBody ? activeBody.massKg / massScale : 1;

  const posXAu = activeBody ? activeBody.positionMeters[0] / AU_METERS : 0;
  const posZAu = activeBody ? activeBody.positionMeters[2] / AU_METERS : 0;
  const velXKms = activeBody ? activeBody.velocityMps[0] / 1000 : 0;
  const velZKms = activeBody ? activeBody.velocityMps[2] / 1000 : 0;
  const speedKms = activeBody ? vec3Norm(activeBody.velocityMps) / 1000 : 0;

  return (
    <div className="space-y-3">
      {/* Experiment Preset Selector */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Experiment Preset
          </span>
          <span className="font-mono text-[9px] text-slate-500">
            Restarts simulation
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {GRAVITY_EXPERIMENT_LIST.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`rounded border px-2 py-1.5 text-left transition-colors ${
                experimentId === preset.id
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="truncate text-[11px] font-medium">
                {preset.id === 'earth-sun'
                  ? 'Earth & Sun'
                  : preset.id === 'elliptical-orbit'
                    ? 'Elliptical'
                    : 'Three-Body'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Immediate Controls: Visibility & Timestep */}
      <div className="grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <label htmlFor="gravity-dt" className="text-slate-300">
              Timestep (Δt)
            </label>
            <span className="font-mono text-sky-300">
              {(dtSeconds / 3600).toFixed(2)} hr
            </span>
          </div>
          <input
            id="gravity-dt"
            type="range"
            className="lab-slider w-full"
            min={300}
            max={21600}
            step={300}
            value={dtSeconds}
            onChange={(e) => setDtSeconds(Number(e.target.value))}
          />
          <p className="text-[10px] text-slate-500">
            Applies immediately to future steps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTrajectories}
            aria-pressed={showTrajectories}
            className={`rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
              showTrajectories
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Trajectories
          </button>
          <button
            type="button"
            onClick={toggleVelocityVectors}
            aria-pressed={showVelocityVectors}
            className={`rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
              showVelocityVectors
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Velocity Vec
          </button>
          <button
            type="button"
            onClick={toggleAccelerationVectors}
            aria-pressed={showAccelerationVectors}
            className={`rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
              showAccelerationVectors
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            Accel Vec
          </button>
        </div>
      </div>

      {/* Body Initial Condition Editor */}
      {activeBody && (
        <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {initialBodies.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setEditingBodyId(b.id)}
                  className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-medium ${
                    activeBody.id === b.id
                      ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: b.color }}
                  />
                  {b.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={addBody}
                disabled={initialBodies.length >= 6}
                title="Add Planet"
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-slate-700 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
              <button
                type="button"
                onClick={() => removeBody(activeBody.id)}
                disabled={initialBodies.length <= 2}
                title="Remove Selected Body"
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] text-rose-300 hover:border-rose-500/40 disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {/* Mass */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="body-mass" className="text-slate-300">
                  Mass ({massUnitLabel})
                </label>
                <span className="font-mono text-sky-300">
                  {massInUnits.toFixed(2)} {massUnitLabel}
                </span>
              </div>
              <input
                id="body-mass"
                type="range"
                className="lab-slider w-full"
                min={0.1}
                max={isStar ? 3.0 : 500}
                step={isStar ? 0.05 : 0.5}
                value={Math.min(isStar ? 3.0 : 500, Math.max(0.1, massInUnits))}
                onChange={(e) =>
                  updateBodyInitial(activeBody.id, {
                    massKg: Number(e.target.value) * massScale,
                  })
                }
              />
            </div>

            {/* Tangential Velocity */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="body-vtan" className="text-slate-300">
                  Tangential Speed
                </label>
                <span className="font-mono text-sky-300">
                  {speedKms.toFixed(2)} km/s
                </span>
              </div>
              <input
                id="body-vtan"
                type="range"
                className="lab-slider w-full"
                min={0}
                max={55}
                step={0.5}
                value={Math.min(55, speedKms)}
                onChange={(e) =>
                  setBodyTangentialVelocity(
                    activeBody.id,
                    Number(e.target.value) * 1000
                  )
                }
              />
            </div>

            {/* Initial Position (x, z) in AU */}
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="w-16 shrink-0 text-slate-400">Pos (AU)</span>
              <input
                type="number"
                step={0.1}
                aria-label="Initial X position in AU"
                value={Number(posXAu.toFixed(2))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    updateBodyInitial(activeBody.id, {
                      positionMeters: [
                        val * AU_METERS,
                        activeBody.positionMeters[1],
                        activeBody.positionMeters[2],
                      ],
                    });
                  }
                }}
                className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
              />
              <input
                type="number"
                step={0.1}
                aria-label="Initial Z position in AU"
                value={Number(posZAu.toFixed(2))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    updateBodyInitial(activeBody.id, {
                      positionMeters: [
                        activeBody.positionMeters[0],
                        activeBody.positionMeters[1],
                        val * AU_METERS,
                      ],
                    });
                  }
                }}
                className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
              />
            </div>

            {/* Initial Velocity (vx, vz) in km/s */}
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="w-16 shrink-0 text-slate-400">Vel (km/s)</span>
              <input
                type="number"
                step={1}
                aria-label="Initial X velocity in km/s"
                value={Number(velXKms.toFixed(2))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    updateBodyInitial(activeBody.id, {
                      velocityMps: [
                        val * 1000,
                        activeBody.velocityMps[1],
                        activeBody.velocityMps[2],
                      ],
                    });
                  }
                }}
                className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
              />
              <input
                type="number"
                step={1}
                aria-label="Initial Z velocity in km/s"
                value={Number(velZKms.toFixed(2))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    updateBodyInitial(activeBody.id, {
                      velocityMps: [
                        activeBody.velocityMps[0],
                        activeBody.velocityMps[1],
                        val * 1000,
                      ],
                    });
                  }
                }}
                className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
