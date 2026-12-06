import type { WorkerRequest, WorkerResponse } from './simulationWorker';

/**
 * Lightweight typed client for managing a module's Web Worker lifecycle
 * with automatic cleanup on unmount.
 */
export class SimulationWorkerClient {
  private worker: Worker | null = null;
  private pending = new Map<
    string,
    { resolve: (value: WorkerResponse) => void; reject: (err: Error) => void }
  >();

  public start(): boolean {
    if (typeof Worker === 'undefined') {
      return false;
    }
    if (this.worker) {
      return true;
    }
    this.worker = new Worker(new URL('./simulationWorker.ts', import.meta.url), {
      type: 'module',
    });
    this.worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
      const entry = this.pending.get(event.data.id);
      if (!entry) return;
      this.pending.delete(event.data.id);
      entry.resolve(event.data);
    });
    this.worker.addEventListener('error', (event) => {
      const err = new Error(event.message || 'Simulation worker error');
      for (const entry of this.pending.values()) {
        entry.reject(err);
      }
      this.pending.clear();
    });
    return true;
  }

  public ping(): Promise<WorkerResponse> {
    if (!this.worker && !this.start()) {
      return Promise.reject(new Error('Web Workers are not supported in this environment.'));
    }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker?.postMessage({ id, type: 'PING' } satisfies WorkerRequest);
    });
  }

  public dispose(): void {
    for (const entry of this.pending.values()) {
      entry.reject(new Error('Simulation worker disposed'));
    }
    this.pending.clear();
    this.worker?.terminate();
    this.worker = null;
  }
}
