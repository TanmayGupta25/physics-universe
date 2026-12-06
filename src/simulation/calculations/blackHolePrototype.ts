/**
 * Pure reference calculations for the Black Hole visual prototype.
 * These compute standard Schwarzschild reference scales from solar-mass inputs
 * for display in the scientific information panel.
 *
 * NOTE: The accompanying 3D scene is a conceptual visual prototype and does NOT
 * perform relativistic geodesic ray-tracing or magnetohydrodynamic disk simulation.
 */

const SOLAR_SCHWARZSCHILD_RADIUS_KM = 2.95325; // 2 * G * M_sun / c^2 in km

export interface BlackHoleReferenceMetrics {
  massSolar: number;
  schwarzschildRadiusKm: number;
  photonSphereKm: number;
  iscoRadiusKm: number;
}

/**
 * Computes non-rotating (Schwarzschild) characteristic radii for a given mass in solar masses.
 */
export function computeSchwarzschildReference(massSolar: number): BlackHoleReferenceMetrics {
  const safeMass = Math.max(0.1, Number.isFinite(massSolar) ? massSolar : 10);
  const rs = safeMass * SOLAR_SCHWARZSCHILD_RADIUS_KM;
  return {
    massSolar: safeMass,
    schwarzschildRadiusKm: rs,
    photonSphereKm: 1.5 * rs,
    iscoRadiusKm: 3.0 * rs,
  };
}
