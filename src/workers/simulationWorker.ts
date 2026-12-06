import {
  advanceNBodyWithAccumulator,
  type CelestialBodyInit,
  type CelestialBodyState,
  createNBodySimulation,
  type NBodyDiagnostics,
  type NBodySimulationState,
} from '../simulation/calculations/nbodyEngine';

/**
 * Web Worker entrypoint for computationally intensive browser-side physics simulations.
 * Keeps numerical integration and diagnostics off the UI thread.
 */

export type WorkerRequest =
  | { id: string; type: 'PING' }
  | {
      id: string;
      type: 'GRAVITY_INIT';
      runId: number;
      bodies: CelestialBodyInit[];
      dtSeconds: number;
      softeningMeters?: number;
    }
  | {
      id: string;
      type: 'GRAVITY_STEP';
      runId: number;
      targetPhysicalDeltaSeconds: number;
      maxSubsteps?: number;
    }
  | {
      id: string;
      type: 'GRAVITY_SET_DT';
      runId: number;
      dtSeconds: number;
    };

export type WorkerResponse =
  | { id: string; type: 'PONG'; payload: { ready: boolean; timestamp: number } }
  | {
      id: string;
      type: 'GRAVITY_STATE';
      runId: number;
      bodies: CelestialBodyState[];
      diagnostics: NBodyDiagnostics;
      stepsTaken: number;
    }
  | { id: string; type: 'ERROR'; runId?: number; error: string };

let activeRunId = 0;
let gravityState: NBodySimulationState | null = null;
let accumulatorSeconds = 0;

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
    self.postMessage({
      id: 'unknown',
      type: 'ERROR',
      error: 'Malformed worker message received.',
    } satisfies WorkerResponse);
    return;
  }

  try {
    if (msg.type === 'PING') {
      self.postMessage({
        id: msg.id,
        type: 'PONG',
        payload: { ready: true, timestamp: Date.now() },
      } satisfies WorkerResponse);
      return;
    }

    if (msg.type === 'GRAVITY_INIT') {
      activeRunId = msg.runId;
      accumulatorSeconds = 0;
      gravityState = createNBodySimulation(
        msg.bodies,
        msg.dtSeconds,
        msg.softeningMeters
      );
      self.postMessage({
        id: msg.id,
        type: 'GRAVITY_STATE',
        runId: activeRunId,
        bodies: gravityState.bodies,
        diagnostics: gravityState.diagnostics,
        stepsTaken: 0,
      } satisfies WorkerResponse);
      return;
    }

    if (msg.type === 'GRAVITY_SET_DT') {
      if (msg.runId !== activeRunId || !gravityState) return;
      if (!Number.isFinite(msg.dtSeconds) || msg.dtSeconds <= 0) {
        self.postMessage({
          id: msg.id,
          type: 'ERROR',
          runId: msg.runId,
          error: `Invalid timestep dtSeconds: ${msg.dtSeconds}`,
        } satisfies WorkerResponse);
        return;
      }
      gravityState = {
        ...gravityState,
        dtSeconds: msg.dtSeconds,
        diagnostics: {
          ...gravityState.diagnostics,
          dtSeconds: msg.dtSeconds,
        },
      };
      self.postMessage({
        id: msg.id,
        type: 'GRAVITY_STATE',
        runId: activeRunId,
        bodies: gravityState.bodies,
        diagnostics: gravityState.diagnostics,
        stepsTaken: 0,
      } satisfies WorkerResponse);
      return;
    }

    if (msg.type === 'GRAVITY_STEP') {
      // Ignore stale step requests from an older runId
      if (msg.runId !== activeRunId || !gravityState) {
        return;
      }
      const stepped = advanceNBodyWithAccumulator(
        gravityState,
        accumulatorSeconds,
        msg.targetPhysicalDeltaSeconds,
        msg.maxSubsteps ?? 400
      );
      gravityState = stepped.state;
      accumulatorSeconds = stepped.accumulatorSeconds;

      self.postMessage({
        id: msg.id,
        type: 'GRAVITY_STATE',
        runId: activeRunId,
        bodies: gravityState.bodies,
        diagnostics: gravityState.diagnostics,
        stepsTaken: stepped.stepsTaken,
      } satisfies WorkerResponse);
      return;
    }

    self.postMessage({
      id: (msg as { id?: string }).id ?? 'unknown',
      type: 'ERROR',
      error: `Unsupported worker message type.`,
    } satisfies WorkerResponse);
  } catch (err) {
    self.postMessage({
      id: msg.id,
      type: 'ERROR',
      runId: 'runId' in msg ? msg.runId : undefined,
      error: err instanceof Error ? err.message : 'Unknown simulation worker error',
    } satisfies WorkerResponse);
  }
});
