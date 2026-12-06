import { create } from 'zustand';
import {
  GRAVITY_EXPERIMENTS,
  type GravityExperimentId,
  siPositionToVisual,
} from '../simulation/calculations/gravityPresets';
import {
  AU_METERS,
  type CelestialBodyInit,
  type CelestialBodyState,
  computeCircularVelocitySI,
  createNBodySimulation,
  EARTH_MASS_KG,
  type NBodyDiagnostics,
  SOLAR_MASS_KG,
  type Vec3,
} from '../simulation/calculations/nbodyEngine';

export type TeachingPrediction =
  | 'inward-ellipse'
  | 'circular'
  | 'outward-ellipse'
  | 'escape';

const MAX_TRAIL_POINTS = 480;

function buildInitialSnapshot(
  bodies: CelestialBodyInit[],
  dtSeconds: number,
  metersPerUnit: number
): {
  liveBodies: CelestialBodyState[];
  diagnostics: NBodyDiagnostics;
  trails: Record<string, Vec3[]>;
} {
  const sim = createNBodySimulation(bodies, dtSeconds);
  const trails: Record<string, Vec3[]> = {};
  for (const b of sim.bodies) {
    trails[b.id] = [siPositionToVisual(b.positionMeters, metersPerUnit)];
  }
  return {
    liveBodies: sim.bodies,
    diagnostics: sim.diagnostics,
    trails,
  };
}

const defaultPreset = GRAVITY_EXPERIMENTS['earth-sun'];
const defaultBodies = defaultPreset.buildBodies();
const defaultSnapshot = buildInitialSnapshot(
  defaultBodies,
  defaultPreset.defaultDtSeconds,
  defaultPreset.metersPerUnit
);

export interface GravityStoreState {
  experimentId: GravityExperimentId;
  runId: number;
  dtSeconds: number;
  initialBodies: CelestialBodyInit[];
  liveBodies: CelestialBodyState[];
  diagnostics: NBodyDiagnostics;
  trails: Record<string, Vec3[]>;
  workerError: string | null;

  showTrajectories: boolean;
  showVelocityVectors: boolean;
  showAccelerationVectors: boolean;

  // Teaching Mode (Earth-Sun guided experiment)
  teachingModeOpen: boolean;
  teachingVelocityFactor: number;
  teachingPrediction: TeachingPrediction | null;
  teachingRunStarted: boolean;

  selectExperiment: (id: GravityExperimentId) => void;
  resetExperiment: () => void;
  setDtSeconds: (dtSeconds: number) => void;
  updateBodyInitial: (
    bodyId: string,
    patch: Partial<Pick<CelestialBodyInit, 'massKg' | 'positionMeters' | 'velocityMps' | 'name'>>
  ) => void;
  setBodyTangentialVelocity: (bodyId: string, speedMps: number) => void;
  addBody: () => void;
  removeBody: (bodyId: string) => void;

  applyWorkerOutput: (
    runId: number,
    bodies: CelestialBodyState[],
    diagnostics: NBodyDiagnostics
  ) => void;
  setWorkerError: (error: string | null) => void;

  toggleTrajectories: () => void;
  toggleVelocityVectors: () => void;
  toggleAccelerationVectors: () => void;

  setTeachingModeOpen: (open: boolean) => void;
  setTeachingVelocityFactor: (factor: number) => void;
  setTeachingPrediction: (prediction: TeachingPrediction | null) => void;
  markTeachingRunStarted: () => void;
  resetTeachingLesson: () => void;
}

export const useGravityStore = create<GravityStoreState>((set, get) => ({
  experimentId: 'earth-sun',
  runId: 1,
  dtSeconds: defaultPreset.defaultDtSeconds,
  initialBodies: defaultBodies,
  liveBodies: defaultSnapshot.liveBodies,
  diagnostics: defaultSnapshot.diagnostics,
  trails: defaultSnapshot.trails,
  workerError: null,

  showTrajectories: true,
  showVelocityVectors: true,
  showAccelerationVectors: false,

  teachingModeOpen: false,
  teachingVelocityFactor: 1.0,
  teachingPrediction: null,
  teachingRunStarted: false,

  selectExperiment: (id) => {
    const preset = GRAVITY_EXPERIMENTS[id];
    const bodies = preset.buildBodies();
    const snap = buildInitialSnapshot(
      bodies,
      preset.defaultDtSeconds,
      preset.metersPerUnit
    );
    set((state) => ({
      experimentId: id,
      runId: state.runId + 1,
      dtSeconds: preset.defaultDtSeconds,
      initialBodies: bodies,
      liveBodies: snap.liveBodies,
      diagnostics: snap.diagnostics,
      trails: snap.trails,
      workerError: null,
      teachingModeOpen: id === 'earth-sun' ? state.teachingModeOpen : false,
      teachingVelocityFactor: 1.0,
      teachingPrediction: null,
      teachingRunStarted: false,
    }));
  },

  resetExperiment: () => {
    const { experimentId, initialBodies, dtSeconds, runId } = get();
    const preset = GRAVITY_EXPERIMENTS[experimentId];
    const snap = buildInitialSnapshot(initialBodies, dtSeconds, preset.metersPerUnit);
    set({
      runId: runId + 1,
      liveBodies: snap.liveBodies,
      diagnostics: snap.diagnostics,
      trails: snap.trails,
      workerError: null,
    });
  },

  setDtSeconds: (dtSeconds) => {
    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
    const clamped = Math.max(60, Math.min(86400, dtSeconds));
    set((state) => ({
      dtSeconds: clamped,
      diagnostics: { ...state.diagnostics, dtSeconds: clamped },
    }));
  },

  updateBodyInitial: (bodyId, patch) => {
    const { experimentId, initialBodies, dtSeconds, runId } = get();
    const preset = GRAVITY_EXPERIMENTS[experimentId];

    const nextInitial = initialBodies.map((b) => {
      if (b.id !== bodyId) return b;
      const nextMass =
        patch.massKg !== undefined && Number.isFinite(patch.massKg) && patch.massKg > 0
          ? patch.massKg
          : b.massKg;
      const nextPos = patch.positionMeters ?? b.positionMeters;
      const nextVel = patch.velocityMps ?? b.velocityMps;
      return {
        ...b,
        name: patch.name ?? b.name,
        massKg: nextMass,
        positionMeters: nextPos,
        velocityMps: nextVel,
      };
    });

    try {
      const snap = buildInitialSnapshot(nextInitial, dtSeconds, preset.metersPerUnit);
      set({
        runId: runId + 1,
        initialBodies: nextInitial,
        liveBodies: snap.liveBodies,
        diagnostics: snap.diagnostics,
        trails: snap.trails,
        workerError: null,
      });
    } catch (err) {
      set({
        workerError: err instanceof Error ? err.message : 'Invalid body parameters',
      });
    }
  },

  setBodyTangentialVelocity: (bodyId, speedMps) => {
    if (!Number.isFinite(speedMps)) return;
    const { initialBodies, updateBodyInitial } = get();
    const target = initialBodies.find((b) => b.id === bodyId);
    if (!target) return;

    const [rx, , rz] = target.positionMeters;
    const rPlanar = Math.hypot(rx, rz);
    if (rPlanar <= 0) {
      updateBodyInitial(bodyId, { velocityMps: [0, 0, speedMps] });
      return;
    }
    // Tangential unit vector in x-z plane: (-z/r, 0, x/r)
    const tx = -rz / rPlanar;
    const tz = rx / rPlanar;
    updateBodyInitial(bodyId, {
      velocityMps: [tx * speedMps, 0, tz * speedMps],
    });
  },

  addBody: () => {
    const { experimentId, initialBodies, dtSeconds, runId } = get();
    if (initialBodies.length >= 6) return;
    const preset = GRAVITY_EXPERIMENTS[experimentId];

    const index = initialBodies.length + 1;
    const radiusAu = 0.65 + (index - 2) * 0.35;
    const r = radiusAu * AU_METERS;
    const centralMass = initialBodies[0]?.massKg ?? SOLAR_MASS_KG;
    const vCirc = computeCircularVelocitySI(centralMass, r);
    const angle = (index * 1.1) % (Math.PI * 2);

    const palette = ['#34d399', '#fb7185', '#c084fc', '#22d3ee'];
    const newBody: CelestialBodyInit = {
      id: `body-${Date.now()}-${index}`,
      name: `Planet ${index - 1}`,
      category: 'planet',
      massKg: EARTH_MASS_KG,
      physicalRadiusMeters: 6.371e6,
      visualRadius: 0.2,
      color: palette[(index - 1) % palette.length],
      positionMeters: [r * Math.cos(angle), 0, r * Math.sin(angle)],
      velocityMps: [-vCirc * Math.sin(angle), 0, vCirc * Math.cos(angle)],
    };

    const nextInitial = [...initialBodies, newBody];
    const snap = buildInitialSnapshot(nextInitial, dtSeconds, preset.metersPerUnit);
    set({
      runId: runId + 1,
      initialBodies: nextInitial,
      liveBodies: snap.liveBodies,
      diagnostics: snap.diagnostics,
      trails: snap.trails,
      workerError: null,
    });
  },

  removeBody: (bodyId) => {
    const { experimentId, initialBodies, dtSeconds, runId } = get();
    if (initialBodies.length <= 2) return;
    const preset = GRAVITY_EXPERIMENTS[experimentId];

    const nextInitial = initialBodies.filter((b) => b.id !== bodyId);
    const snap = buildInitialSnapshot(nextInitial, dtSeconds, preset.metersPerUnit);
    set({
      runId: runId + 1,
      initialBodies: nextInitial,
      liveBodies: snap.liveBodies,
      diagnostics: snap.diagnostics,
      trails: snap.trails,
      workerError: null,
    });
  },

  applyWorkerOutput: (runId, bodies, diagnostics) => {
    const state = get();
    if (runId !== state.runId) return;

    const preset = GRAVITY_EXPERIMENTS[state.experimentId];
    const nextTrails: Record<string, Vec3[]> = { ...state.trails };

    for (const b of bodies) {
      const visPos = siPositionToVisual(b.positionMeters, preset.metersPerUnit);
      const prevTrail = state.trails[b.id] ?? [];
      const lastPt = prevTrail[prevTrail.length - 1];

      // Only append if moved visibly to keep trail crisp and memory-bounded
      const distSq = lastPt
        ? (visPos[0] - lastPt[0]) ** 2 +
          (visPos[1] - lastPt[1]) ** 2 +
          (visPos[2] - lastPt[2]) ** 2
        : 1;

      if (distSq > 0.0025) {
        const updated =
          prevTrail.length >= MAX_TRAIL_POINTS
            ? [...prevTrail.slice(prevTrail.length - MAX_TRAIL_POINTS + 1), visPos]
            : [...prevTrail, visPos];
        nextTrails[b.id] = updated;
      }
    }

    set({
      liveBodies: bodies,
      diagnostics,
      trails: nextTrails,
    });
  },

  setWorkerError: (error) => set({ workerError: error }),
  toggleTrajectories: () =>
    set((state) => ({ showTrajectories: !state.showTrajectories })),
  toggleVelocityVectors: () =>
    set((state) => ({ showVelocityVectors: !state.showVelocityVectors })),
  toggleAccelerationVectors: () =>
    set((state) => ({ showAccelerationVectors: !state.showAccelerationVectors })),

  setTeachingModeOpen: (open) => set({ teachingModeOpen: open }),

  setTeachingVelocityFactor: (factor) => {
    const clamped = Math.max(0.5, Math.min(1.5, factor));
    const preset = GRAVITY_EXPERIMENTS['earth-sun'];
    const baseBodies = preset.buildBodies();
    const totalMass = SOLAR_MASS_KG + EARTH_MASS_KG;
    const vCirc = computeCircularVelocitySI(totalMass, AU_METERS);
    const vEarth = vCirc * (SOLAR_MASS_KG / totalMass) * clamped;
    const vSun = -vCirc * (EARTH_MASS_KG / totalMass) * clamped;

    const modifiedBodies = baseBodies.map((b) => {
      if (b.id === 'earth') {
        return { ...b, velocityMps: [0, 0, vEarth] as Vec3 };
      }
      if (b.id === 'sun') {
        return { ...b, velocityMps: [0, 0, vSun] as Vec3 };
      }
      return b;
    });

    const snap = buildInitialSnapshot(
      modifiedBodies,
      preset.defaultDtSeconds,
      preset.metersPerUnit
    );
    set((state) => ({
      experimentId: 'earth-sun',
      runId: state.runId + 1,
      dtSeconds: preset.defaultDtSeconds,
      initialBodies: modifiedBodies,
      liveBodies: snap.liveBodies,
      diagnostics: snap.diagnostics,
      trails: snap.trails,
      teachingVelocityFactor: clamped,
      teachingRunStarted: false,
      workerError: null,
    }));
  },

  setTeachingPrediction: (prediction) => set({ teachingPrediction: prediction }),
  markTeachingRunStarted: () => set({ teachingRunStarted: true }),

  resetTeachingLesson: () => {
    const preset = GRAVITY_EXPERIMENTS['earth-sun'];
    const bodies = preset.buildBodies();
    const snap = buildInitialSnapshot(
      bodies,
      preset.defaultDtSeconds,
      preset.metersPerUnit
    );
    set((state) => ({
      experimentId: 'earth-sun',
      runId: state.runId + 1,
      dtSeconds: preset.defaultDtSeconds,
      initialBodies: bodies,
      liveBodies: snap.liveBodies,
      diagnostics: snap.diagnostics,
      trails: snap.trails,
      teachingVelocityFactor: 1.0,
      teachingPrediction: null,
      teachingRunStarted: false,
      workerError: null,
    }));
  },
}));
