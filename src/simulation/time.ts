const MAX_FRAME_DELTA_SECONDS = 0.05;

/**
 * Clamps frame delta time to prevent numerical or visual jumps when a tab loses focus.
 */
export function clampDeltaTime(deltaSeconds: number): number {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return 0;
  }
  return Math.min(deltaSeconds, MAX_FRAME_DELTA_SECONDS);
}

/**
 * Advances simulation time given playback state, speed multiplier, and frame delta.
 */
export function advanceSimulationTime(
  currentTime: number,
  deltaSeconds: number,
  isPlaying: boolean,
  speed: number
): number {
  if (!isPlaying || speed <= 0) {
    return currentTime;
  }
  const safeDelta = clampDeltaTime(deltaSeconds);
  return currentTime + safeDelta * speed;
}

/**
 * Formats simulation time in seconds for compact scientific telemetry display.
 */
export function formatSimulationTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0.00 s';
  }
  return `${seconds.toFixed(2)} s`;
}
