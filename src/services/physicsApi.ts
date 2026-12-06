/**
 * Service abstraction layer for Physics Universe.
 * Currently runs 100% client-side with zero backend dependency.
 * Future FastAPI simulation/compute endpoints can implement this interface
 * without restructuring UI or state management.
 */

export interface PhysicsBackendConfig {
  mode: 'local' | 'fastapi';
  baseUrl?: string;
}

export interface DiagnosticsSnapshot {
  source: 'local-client' | 'fastapi';
  status: 'idle' | 'ready' | 'offline';
  notes: string;
}

const DEFAULT_CONFIG: PhysicsBackendConfig = {
  mode: 'local',
};

export function getPhysicsServiceStatus(
  config: PhysicsBackendConfig = DEFAULT_CONFIG
): DiagnosticsSnapshot {
  if (config.mode === 'fastapi' && config.baseUrl) {
    return {
      source: 'fastapi',
      status: 'ready',
      notes: `Configured for remote compute endpoint: ${config.baseUrl}`,
    };
  }
  return {
    source: 'local-client',
    status: 'ready',
    notes: 'Running locally in browser (WebGL + Web Worker architecture ready; no backend required).',
  };
}
