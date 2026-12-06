import { Activity, AlertTriangle, Crosshair, X } from 'lucide-react';
import {
  formatDurationDaysOrYears,
  formatScientific,
  GRAVITY_EXPERIMENTS,
} from '../simulation/calculations/gravityPresets';
import {
  AU_METERS,
  computeDominantCentralPeriodSI,
  computeTwoBodyEccentricity,
  computeTwoBodyPeriodSI,
  vec3Norm,
  type Vec3,
} from '../simulation/calculations/nbodyEngine';
import { useGravityStore } from '../state/gravityStore';
import { useSimulationStore } from '../state/simulationStore';

export function GravityDiagnosticsSection() {
  const experimentId = useGravityStore((s) => s.experimentId);
  const initialBodies = useGravityStore((s) => s.initialBodies);
  const liveBodies = useGravityStore((s) => s.liveBodies);
  const diagnostics = useGravityStore((s) => s.diagnostics);
  const workerError = useGravityStore((s) => s.workerError);

  const selectedObjectId = useSimulationStore((s) => s.selectedObjectId);
  const selectObject = useSimulationStore((s) => s.selectObject);

  const preset = GRAVITY_EXPERIMENTS[experimentId];
  const selectedBody = liveBodies.find((b) => b.id === selectedObjectId);

  // Compute two-body reference metrics when 2 bodies are present
  const isTwoBody = liveBodies.length === 2;
  const primary = liveBodies[0];
  const secondary = liveBodies[1];
  const initPrimary = initialBodies[0];
  const initSecondary = initialBodies[1];

  let twoBodyMetrics: {
    initialRadiusAu: number;
    initialSpeedKms: number;
    currentSpeedKms: number;
    dominantPeriodDays: number;
    twoBodyPeriodDays: number;
    eccentricity: number;
  } | null = null;

  if (isTwoBody && primary && secondary && initPrimary && initSecondary) {
    const initRelPos: Vec3 = [
      initSecondary.positionMeters[0] - initPrimary.positionMeters[0],
      initSecondary.positionMeters[1] - initPrimary.positionMeters[1],
      initSecondary.positionMeters[2] - initPrimary.positionMeters[2],
    ];
    const initR = vec3Norm(initRelPos);
    const relPos: Vec3 = [
      secondary.positionMeters[0] - primary.positionMeters[0],
      secondary.positionMeters[1] - primary.positionMeters[1],
      secondary.positionMeters[2] - primary.positionMeters[2],
    ];
    const relVel: Vec3 = [
      secondary.velocityMps[0] - primary.velocityMps[0],
      secondary.velocityMps[1] - primary.velocityMps[1],
      secondary.velocityMps[2] - primary.velocityMps[2],
    ];
    const ecc = computeTwoBodyEccentricity(
      relPos,
      relVel,
      primary.massKg + secondary.massKg
    );
    const tDom = computeDominantCentralPeriodSI(primary.massKg, initR);
    const tTwo = computeTwoBodyPeriodSI(primary.massKg, secondary.massKg, initR);

    twoBodyMetrics = {
      initialRadiusAu: initR / AU_METERS,
      initialSpeedKms: vec3Norm(initSecondary.velocityMps) / 1000,
      currentSpeedKms: vec3Norm(secondary.velocityMps) / 1000,
      dominantPeriodDays: tDom / 86400,
      twoBodyPeriodDays: tTwo / 86400,
      eccentricity: ecc,
    };
  }

  const driftPercent =
    diagnostics.relativeEnergyDrift !== null
      ? `${(diagnostics.relativeEnergyDrift * 100).toExponential(2)}%`
      : 'N/A (E₀ ≈ 0)';

  const angularDriftPercent =
    diagnostics.relativeAngularMomentumDrift !== null
      ? `${(diagnostics.relativeAngularMomentumDrift * 100).toExponential(2)}%`
      : 'N/A (L₀ ≈ 0)';

  return (
    <div className="space-y-4">
      {/* Active Experiment Summary */}
      <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
          {preset.title}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
          {preset.scientificNotes}
        </p>
      </section>

      {workerError && (
        <section className="rounded-md border border-rose-500/40 bg-rose-500/10 p-2.5 text-[11px] text-rose-200">
          <div className="flex items-center gap-1.5 font-medium">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Simulation Warning</span>
          </div>
          <p className="mt-1">{workerError}</p>
        </section>
      )}

      {/* Selected Celestial Body Telemetry */}
      {selectedBody && (
        <section className="rounded-md border border-sky-500/35 bg-sky-500/8 p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
              <Crosshair className="h-3.5 w-3.5" />
              <span>Selected Body</span>
            </div>
            <button
              type="button"
              onClick={() => selectObject(null)}
              aria-label="Clear body selection"
              className="text-slate-400 hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-100">
            {selectedBody.name}
          </div>
          <div className="mt-1.5 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Mass</span>
              <span className="font-mono text-slate-200">
                {formatScientific(selectedBody.massKg)} kg
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Position (x, z)</span>
              <span className="font-mono text-slate-200">
                ({(selectedBody.positionMeters[0] / AU_METERS).toFixed(3)},{' '}
                {(selectedBody.positionMeters[2] / AU_METERS).toFixed(3)}) AU
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Speed</span>
              <span className="font-mono text-sky-300">
                {(vec3Norm(selectedBody.velocityMps) / 1000).toFixed(2)} km/s
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">|Acceleration|</span>
              <span className="font-mono text-slate-200">
                {formatScientific(vec3Norm(selectedBody.accelerationMps2))} m/s²
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Two-Body Orbital Parameters */}
      {twoBodyMetrics && primary && secondary && (
        <section>
          <h2 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Two-Body Orbital Telemetry
          </h2>
          <div className="divide-y divide-slate-800/70 rounded-md border border-slate-800/80 bg-slate-950/60 text-[11px]">
            <div className="flex justify-between px-2.5 py-1.5">
              <span className="text-slate-400">{primary.name} Mass</span>
              <span className="font-mono text-slate-200">
                {formatScientific(primary.massKg)} kg
              </span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5">
              <span className="text-slate-400">{secondary.name} Mass</span>
              <span className="font-mono text-slate-200">
                {formatScientific(secondary.massKg)} kg
              </span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5">
              <span className="text-slate-400">Initial Radius</span>
              <span className="font-mono text-slate-200">
                {twoBodyMetrics.initialRadiusAu.toFixed(3)} AU
              </span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5">
              <span className="text-slate-400">Current Speed</span>
              <span className="font-mono text-sky-300">
                {twoBodyMetrics.currentSpeedKms.toFixed(2)} km/s
              </span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5">
              <span className="text-slate-400">Eccentricity (e)</span>
              <span className="font-mono text-sky-300">
                {twoBodyMetrics.eccentricity.toFixed(4)}
              </span>
            </div>
            <div className="flex justify-between px-2.5 py-1.5">
              <span className="text-slate-400">Period (2-Body)</span>
              <span className="font-mono text-slate-200">
                {twoBodyMetrics.twoBodyPeriodDays.toFixed(2)} d
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Conservation Diagnostics */}
      <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
            <Activity className="h-3.5 w-3.5 text-cyan-400" />
            <span>Conservation Diagnostics</span>
          </div>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${
              diagnostics.integrationStatus === 'nominal'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : diagnostics.integrationStatus === 'warning-large-dt'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {diagnostics.integrationStatus === 'nominal'
              ? 'Nominal'
              : diagnostics.integrationStatus === 'warning-large-dt'
                ? 'Large Δt Drift'
                : 'Invalid State'}
          </span>
        </div>

        <div className="space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-400">Simulated Time</span>
            <span className="font-mono text-slate-200">
              {formatDurationDaysOrYears(diagnostics.physicalTimeSeconds)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Kinetic Energy (K)</span>
            <span className="font-mono text-slate-200">
              {formatScientific(diagnostics.kineticEnergyJ)} J
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Potential Energy (U)</span>
            <span className="font-mono text-slate-200">
              {formatScientific(diagnostics.potentialEnergyJ)} J
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Total Energy (E)</span>
            <span className="font-mono text-sky-300">
              {formatScientific(diagnostics.totalEnergyJ)} J
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Angular Momentum |L|</span>
            <span className="font-mono text-slate-200">
              {formatScientific(diagnostics.angularMomentumMag)} kg·m²/s
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Rel. Energy Drift</span>
            <span className="font-mono text-cyan-300">{driftPercent}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Rel. L Drift</span>
            <span className="font-mono text-cyan-300">{angularDriftPercent}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Timestep / Bodies</span>
            <span className="font-mono text-slate-300">
              {(diagnostics.dtSeconds / 3600).toFixed(2)} hr / {diagnostics.bodyCount}
            </span>
          </div>
        </div>

        <p className="mt-2 border-t border-slate-800/80 pt-2 text-[10px] leading-relaxed text-slate-500">
          Discrete fixed-timestep integration introduces small truncation errors.
          Smaller Δt improves conservation accuracy at higher computational cost;
          increasing Δt makes drift visible here.
        </p>
      </section>
    </div>
  );
}
