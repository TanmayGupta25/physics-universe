import {
  advanceNBodyWithAccumulator,
  type CelestialBodyInit,
  type CelestialBodyState,
  createNBodySimulation,
  type NBodyDiagnostics,
  type NBodySimulationState,
} from '../simulation/calculations/nbodyEngine';
import type { WorkerRequest, WorkerResponse } from './simulationWorker';

export interface GravityStepOutput {
  runId: number;
  bodies: CelestialBodyState[];
  diagnostics: NBodyDiagnostics;
  stepsTaken: number;
}

export interface GravityWorkerCallbacks {
  onState: (output: GravityStepOutput) => void;
  onError: (message: string) => void;
}

/**
 * Manages the Gravity & Orbital Mechanics Web Worker lifecycle,
 * filtering stale responses by runId and falling back gracefully
 * to main-thread stepping if Web Workers are unavailable.
 */
export class GravityWorkerClient {
  private worker: Worker | null = null;
  private isDisposed = false;
  private currentRunId = 0;
  private stepInFlight = false;
  private useFallback = false;

  // Fallback state when Worker is unavailable or fails initialization
  private fallbackState: NBodySimulationState | null = null;
  private fallbackAccumulator = 0;
  private callbacks: GravityWorkerCallbacks;

  constructor(callbacks: GravityWorkerCallbacks) {
    this.callbacks = callbacks;
    this.initWorker();
  }

  private initWorker(): void {
    if (typeof Worker === 'undefined') {
      this.useFallback = true;
      return;
    }

    try {
      this.worker = new Worker(new URL('./simulationWorker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
        if (this.isDisposed) return;
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'GRAVITY_STATE') {
          this.stepInFlight = false;
          // Discard stale results from previous presets/resets
          if (msg.runId !== this.currentRunId) return;
          this.callbacks.onState({
            runId: msg.runId,
            bodies: msg.bodies,
            diagnostics: msg.diagnostics,
            stepsTaken: msg.stepsTaken,
          });
        } else if (msg.type === 'ERROR') {
          this.stepInFlight = false;
          if (msg.runId !== undefined && msg.runId !== this.currentRunId) return;
          this.callbacks.onError(msg.error);
        }
      });

      this.worker.addEventListener('error', (event) => {
        if (this.isDisposed) return;
        this.stepInFlight = false;
        this.useFallback = true;
        this.worker?.terminate();
        this.worker = null;
        this.callbacks.onError(
          event.message || 'Web Worker error; switched to local fallback.'
        );
      });
    } catch {
      this.useFallback = true;
      this.worker = null;
    }
  }

  public initialize(
    runId: number,
    bodies: CelestialBodyInit[],
    dtSeconds: number,
    softeningMeters?: number
  ): void {
    if (this.isDisposed) return;
    this.currentRunId = runId;
    this.stepInFlight = false;

    if (this.useFallback || !this.worker) {
      try {
        this.fallbackAccumulator = 0;
        this.fallbackState = createNBodySimulation(bodies, dtSeconds, softeningMeters);
        this.callbacks.onState({
          runId,
          bodies: this.fallbackState.bodies,
          diagnostics: this.fallbackState.diagnostics,
          stepsTaken: 0,
        });
      } catch (err) {
        this.callbacks.onError(
          err instanceof Error ? err.message : 'Failed to initialize simulation'
        );
      }
      return;
    }

    const req: WorkerRequest = {
      id: `init-${runId}`,
      type: 'GRAVITY_INIT',
      runId,
      bodies,
      dtSeconds,
      softeningMeters,
    };
    this.worker.postMessage(req);
  }

  public setDt(runId: number, dtSeconds: number): void {
    if (this.isDisposed || runId !== this.currentRunId) return;

    if (this.useFallback || !this.worker) {
      if (this.fallbackState && Number.isFinite(dtSeconds) && dtSeconds > 0) {
        this.fallbackState = {
          ...this.fallbackState,
          dtSeconds,
          diagnostics: { ...this.fallbackState.diagnostics, dtSeconds },
        };
      }
      return;
    }

    this.worker.postMessage({
      id: `dt-${Date.now()}`,
      type: 'GRAVITY_SET_DT',
      runId,
      dtSeconds,
    } satisfies WorkerRequest);
  }

  public step(runId: number, targetPhysicalDeltaSeconds: number): void {
    if (this.isDisposed || runId !== this.currentRunId) return;

    if (this.useFallback || !this.worker) {
      if (!this.fallbackState) return;
      try {
        const res = advanceNBodyWithAccumulator(
          this.fallbackState,
          this.fallbackAccumulator,
          targetPhysicalDeltaSeconds,
          400
        );
        this.fallbackState = res.state;
        this.fallbackAccumulator = res.accumulatorSeconds;
        this.callbacks.onState({
          runId,
          bodies: this.fallbackState.bodies,
          diagnostics: this.fallbackState.diagnostics,
          stepsTaken: res.stepsTaken,
        });
      } catch (err) {
        this.callbacks.onError(
          err instanceof Error ? err.message : 'Simulation step failed'
        );
      }
      return;
    }

    // Backpressure: skip sending another step while worker is still computing
    if (this.stepInFlight) return;
    this.stepInFlight = true;

    this.worker.postMessage({
      id: `step-${Date.now()}`,
      type: 'GRAVITY_STEP',
      runId,
      targetPhysicalDeltaSeconds,
      maxSubsteps: 400,
    } satisfies WorkerRequest);
  }

  public isUsingWorker(): boolean {
    return !this.useFallback && this.worker !== null;
  }

  public dispose(): void {
    this.isDisposed = true;
    this.stepInFlight = false;
    this.fallbackState = null;
    this.worker?.terminate();
    this.worker = null;
  }
}
