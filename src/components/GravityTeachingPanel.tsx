import { CheckCircle2, GraduationCap, Play, RotateCcw } from 'lucide-react';
import {
  computeTwoBodyEccentricity,
  type Vec3,
} from '../simulation/calculations/nbodyEngine';
import { type TeachingPrediction, useGravityStore } from '../state/gravityStore';
import { useSimulationStore } from '../state/simulationStore';

const PREDICTION_OPTIONS: ReadonlyArray<{
  id: TeachingPrediction;
  label: string;
}> = [
  {
    id: 'inward-ellipse',
    label: 'Inward elliptical orbit (falls closer to the Sun)',
  },
  {
    id: 'circular',
    label: 'Remains a circular orbit at 1.0 AU',
  },
  {
    id: 'outward-ellipse',
    label: 'Larger outward elliptical orbit (swings farther out)',
  },
  {
    id: 'escape',
    label: 'Escapes the Sun completely (unbound hyperbolic path)',
  },
];

function classifyActualOutcome(eccentricity: number, factor: number): TeachingPrediction {
  if (eccentricity >= 0.999) return 'escape';
  if (Math.abs(factor - 1.0) < 0.03 || eccentricity < 0.02) return 'circular';
  return factor < 1.0 ? 'inward-ellipse' : 'outward-ellipse';
}

export function GravityTeachingPanel() {
  const experimentId = useGravityStore((s) => s.experimentId);
  const teachingModeOpen = useGravityStore((s) => s.teachingModeOpen);
  const teachingVelocityFactor = useGravityStore((s) => s.teachingVelocityFactor);
  const teachingPrediction = useGravityStore((s) => s.teachingPrediction);
  const teachingRunStarted = useGravityStore((s) => s.teachingRunStarted);
  const liveBodies = useGravityStore((s) => s.liveBodies);

  const setTeachingModeOpen = useGravityStore((s) => s.setTeachingModeOpen);
  const setTeachingVelocityFactor = useGravityStore((s) => s.setTeachingVelocityFactor);
  const setTeachingPrediction = useGravityStore((s) => s.setTeachingPrediction);
  const markTeachingRunStarted = useGravityStore((s) => s.markTeachingRunStarted);
  const resetTeachingLesson = useGravityStore((s) => s.resetTeachingLesson);
  const setPlaying = useSimulationStore((s) => s.setPlaying);

  if (experimentId !== 'earth-sun') return null;

  const sun = liveBodies[0];
  const earth = liveBodies[1];
  let eccentricity = 0;
  if (sun && earth) {
    const relPos: Vec3 = [
      earth.positionMeters[0] - sun.positionMeters[0],
      earth.positionMeters[1] - sun.positionMeters[1],
      earth.positionMeters[2] - sun.positionMeters[2],
    ];
    const relVel: Vec3 = [
      earth.velocityMps[0] - sun.velocityMps[0],
      earth.velocityMps[1] - sun.velocityMps[1],
      earth.velocityMps[2] - sun.velocityMps[2],
    ];
    eccentricity = computeTwoBodyEccentricity(
      relPos,
      relVel,
      sun.massKg + earth.massKg
    );
  }

  const actualOutcome = classifyActualOutcome(eccentricity, teachingVelocityFactor);
  const predictionMatches =
    teachingPrediction !== null && teachingPrediction === actualOutcome;

  const handleRunLesson = () => {
    markTeachingRunStarted();
    setPlaying(true);
  };

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Guided Lesson: Orbital Velocity</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingModeOpen(!teachingModeOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingModeOpen ? 'Collapse' : 'Start Lesson'}
        </button>
      </div>

      {!teachingModeOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          Explore how changing Earth&apos;s tangential speed reshapes its orbit around
          the Sun—predict the outcome before running the simulation.
        </p>
      ) : (
        <div className="mt-2.5 space-y-3 text-[11px]">
          <div className="text-slate-300">
            <span className="font-mono text-indigo-300">1.</span> Observe the cyan
            1.0 AU reference circle in the 3D viewport.
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="teaching-vel-factor" className="text-slate-300">
                <span className="font-mono text-indigo-300">2.</span> Earth Tangential
                Velocity
              </label>
              <span className="font-mono text-sky-300">
                {(teachingVelocityFactor * 100).toFixed(0)}% of v_circ
              </span>
            </div>
            <input
              id="teaching-vel-factor"
              type="range"
              className="lab-slider w-full"
              min={0.5}
              max={1.45}
              step={0.05}
              value={teachingVelocityFactor}
              onChange={(e) => setTeachingVelocityFactor(Number(e.target.value))}
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-slate-300">
              <span className="font-mono text-indigo-300">3.</span> Predict what will
              happen when you run the simulation:
            </div>
            <div className="space-y-1">
              {PREDICTION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTeachingPrediction(opt.id)}
                  className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    teachingPrediction === opt.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full border ${
                      teachingPrediction === opt.id
                        ? 'border-indigo-300 bg-indigo-400'
                        : 'border-slate-600'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!teachingPrediction}
              onClick={handleRunLesson}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-3 w-3" />
              <span>Run Guided Experiment</span>
            </button>
            <button
              type="button"
              onClick={resetTeachingLesson}
              title="Reset Lesson"
              className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Feedback revealed ONLY after user runs the experiment */}
          {teachingRunStarted && teachingPrediction && (
            <div
              className={`rounded border p-2.5 ${
                predictionMatches
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-amber-500/40 bg-amber-500/10'
              }`}
            >
              <div className="flex items-center gap-1.5 font-medium text-slate-100">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    predictionMatches ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                />
                <span>
                  {predictionMatches
                    ? 'Correct Prediction!'
                    : 'Compare with Simulated Result'}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                Simulated eccentricity:{' '}
                <span className="font-mono text-sky-300">
                  e = {eccentricity.toFixed(3)}
                </span>
                .{' '}
                {actualOutcome === 'inward-ellipse' &&
                  'With less tangential speed than v_circ, gravity pulls Earth inward toward periapsis, trading potential energy for higher speed.'}
                {actualOutcome === 'circular' &&
                  'At v = v_circ, centripetal acceleration v²/r matches gravitational acceleration GM/r², sustaining a circular orbit.'}
                {actualOutcome === 'outward-ellipse' &&
                  'With more tangential speed than v_circ (but below escape speed √2·v_circ), Earth swings outward to a higher apoapsis.'}
                {actualOutcome === 'escape' &&
                  'Above escape velocity (√2·v_circ ≈ 141%), total mechanical energy becomes ≥ 0 and Earth escapes on an unbound trajectory.'}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
