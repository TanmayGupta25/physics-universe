import {
  AU_METERS,
  type CelestialBodyInit,
  computeCircularVelocitySI,
  DAY_SECONDS,
  EARTH_MASS_KG,
  G_SI,
  SOLAR_MASS_KG,
  type Vec3,
} from './nbodyEngine';
import type { CameraPreset } from '../types';

export type GravityExperimentId = 'earth-sun' | 'elliptical-orbit' | 'three-body';

export interface GravityExperimentPreset {
  id: GravityExperimentId;
  title: string;
  subtitle: string;
  description: string;
  scientificNotes: string;
  defaultDtSeconds: number;
  /** Physical seconds simulated per 1 real second at 1x speed. */
  physicalSecondsPerRealSecond: number;
  /** Visual conversion: 1 Three.js scene unit = metersPerUnit meters. */
  metersPerUnit: number;
  cameraPreset: CameraPreset;
  buildBodies: () => CelestialBodyInit[];
}

// Standard visual conversion: 1 AU = 5.0 scene units
export const STANDARD_METERS_PER_UNIT = AU_METERS / 5.0;

export function siPositionToVisual(
  posMeters: Vec3,
  metersPerUnit: number = STANDARD_METERS_PER_UNIT
): Vec3 {
  return [
    posMeters[0] / metersPerUnit,
    posMeters[1] / metersPerUnit,
    posMeters[2] / metersPerUnit,
  ];
}

export function formatScientific(value: number, digits: number = 3): string {
  if (!Number.isFinite(value)) return 'N/A';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e-3 && abs < 1e4) {
    return value.toPrecision(digits);
  }
  return value.toExponential(digits - 1);
}

export function formatDurationDaysOrYears(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0.0 d';
  const days = seconds / DAY_SECONDS;
  if (days < 365.25) {
    return `${days.toFixed(1)} d`;
  }
  const years = days / 365.25;
  return `${years.toFixed(2)} yr`;
}

export const GRAVITY_EXPERIMENTS: Record<GravityExperimentId, GravityExperimentPreset> = {
  'earth-sun': {
    id: 'earth-sun',
    title: 'Experiment A: Earth & Sun',
    subtitle: 'Two-body circular orbit',
    description:
      'Simulates Earth orbiting the Sun in SI units using mutual Newtonian gravitation and Velocity-Verlet integration. The near-circular orbit emerges from the initial tangential velocity without forcing a prescribed path.',
    scientificNotes:
      'Barycentric momentum compensation is applied to the Sun so the center of mass remains stationary at the origin. Physical radii are not to scale with orbital distances (1 AU = 5 scene units).',
    defaultDtSeconds: 3600, // 1 hour
    physicalSecondsPerRealSecond: 30 * DAY_SECONDS, // ~12.2 real sec per Earth year at 1x
    metersPerUnit: STANDARD_METERS_PER_UNIT,
    cameraPreset: {
      position: [0, 10.5, 9.5],
      target: [0, 0, 0],
      fov: 45,
    },
    buildBodies: () => {
      const r0 = AU_METERS;
      // Exact two-body circular speed around barycenter: v_rel = sqrt(G*(M_sun + M_earth)/r0)
      const vRel = computeCircularVelocitySI(SOLAR_MASS_KG + EARTH_MASS_KG, r0);
      const totalMass = SOLAR_MASS_KG + EARTH_MASS_KG;
      const vEarth = vRel * (SOLAR_MASS_KG / totalMass);
      const vSun = -vRel * (EARTH_MASS_KG / totalMass);

      return [
        {
          id: 'sun',
          name: 'Sun',
          category: 'star',
          massKg: SOLAR_MASS_KG,
          physicalRadiusMeters: 6.9634e8,
          visualRadius: 0.62,
          color: '#fbbf24',
          positionMeters: [-r0 * (EARTH_MASS_KG / totalMass), 0, 0],
          velocityMps: [0, 0, vSun],
        },
        {
          id: 'earth',
          name: 'Earth',
          category: 'planet',
          massKg: EARTH_MASS_KG,
          physicalRadiusMeters: 6.371e6,
          visualRadius: 0.24,
          color: '#38bdf8',
          positionMeters: [r0 * (SOLAR_MASS_KG / totalMass), 0, 0],
          velocityMps: [0, 0, vEarth],
        },
      ];
    },
  },

  'elliptical-orbit': {
    id: 'elliptical-orbit',
    title: 'Experiment B: Elliptical Orbit',
    subtitle: 'Eccentric two-body trajectory',
    description:
      'Initializes a planet at 1.0 AU with a sub-circular tangential velocity (22,500 m/s), producing a bound elliptical orbit (e ≈ 0.43) where speed increases near periapsis and decreases near apoapsis.',
    scientificNotes:
      'Adjusting the initial tangential velocity directly changes specific orbital energy and eccentricity: v < v_circ yields an inward ellipse, v = v_circ yields a circle, and v >= sqrt(2)*v_circ yields parabolic/hyperbolic escape.',
    defaultDtSeconds: 3600,
    physicalSecondsPerRealSecond: 25 * DAY_SECONDS,
    metersPerUnit: STANDARD_METERS_PER_UNIT,
    cameraPreset: {
      position: [0, 9.5, 8.5],
      target: [0, 0, 0],
      fov: 45,
    },
    buildBodies: () => {
      const r0 = AU_METERS;
      const v0 = 22500; // sub-circular (~0.755 * v_circ) -> e ~ 0.43
      // Exact zero-momentum barycentric compensation: M_star * v_star + M_planet * v_planet = 0
      const vSun = -v0 * (EARTH_MASS_KG / SOLAR_MASS_KG);

      return [
        {
          id: 'central-star',
          name: 'Central Star',
          category: 'star',
          massKg: SOLAR_MASS_KG,
          physicalRadiusMeters: 6.9634e8,
          visualRadius: 0.58,
          color: '#f59e0b',
          positionMeters: [0, 0, 0],
          velocityMps: [0, 0, vSun],
        },
        {
          id: 'orbiting-planet',
          name: 'Eccentric Planet',
          category: 'planet',
          massKg: EARTH_MASS_KG,
          physicalRadiusMeters: 6.371e6,
          visualRadius: 0.23,
          color: '#a78bfa',
          positionMeters: [r0, 0, 0],
          velocityMps: [0, 0, v0],
        },
      ];
    },
  },

  'three-body': {
    id: 'three-body',
    title: 'Experiment C: Three-Body System',
    subtitle: 'Choreographic figure-eight',
    description:
      'Three equal-mass solar-type stars initialized in the Chenciner–Montgomery figure-eight configuration. All mutual gravitational forces are integrated simultaneously.',
    scientificNotes:
      'Three-body systems are generally non-integrable and sensitive to initial conditions. Perturbing a mass or velocity can transition this periodic choreography into chaotic ejection or binary capture—this sensitivity is real physics, not necessarily numerical error.',
    defaultDtSeconds: 1800, // 30 minutes for tighter 3-body close approaches
    physicalSecondsPerRealSecond: 25 * DAY_SECONDS,
    metersPerUnit: STANDARD_METERS_PER_UNIT,
    cameraPreset: {
      position: [0, 11.0, 9.0],
      target: [0, 0, 0],
      fov: 45,
    },
    buildBodies: () => {
      const L0 = AU_METERS;
      const M0 = SOLAR_MASS_KG;
      const V0 = Math.sqrt((G_SI * M0) / L0);

      // Chenciner & Montgomery (2000) figure-eight initial conditions in x-z plane
      const x1 = -0.97000436 * L0;
      const z1 = 0.24308753 * L0;
      const vx3 = -0.93240737 * V0;
      const vz3 = -0.86473146 * V0;

      return [
        {
          id: 'star-alpha',
          name: 'Star Alpha',
          category: 'star',
          massKg: M0,
          physicalRadiusMeters: 6.9634e8,
          visualRadius: 0.42,
          color: '#38bdf8',
          positionMeters: [x1, 0, z1],
          velocityMps: [-vx3 * 0.5, 0, -vz3 * 0.5],
        },
        {
          id: 'star-beta',
          name: 'Star Beta',
          category: 'star',
          massKg: M0,
          physicalRadiusMeters: 6.9634e8,
          visualRadius: 0.42,
          color: '#fbbf24',
          positionMeters: [-x1, 0, -z1],
          velocityMps: [-vx3 * 0.5, 0, -vz3 * 0.5],
        },
        {
          id: 'star-gamma',
          name: 'Star Gamma',
          category: 'star',
          massKg: M0,
          physicalRadiusMeters: 6.9634e8,
          visualRadius: 0.42,
          color: '#f472b6',
          positionMeters: [0, 0, 0],
          velocityMps: [vx3, 0, vz3],
        },
      ];
    },
  },
};

export const GRAVITY_EXPERIMENT_LIST: ReadonlyArray<GravityExperimentPreset> = [
  GRAVITY_EXPERIMENTS['earth-sun'],
  GRAVITY_EXPERIMENTS['elliptical-orbit'],
  GRAVITY_EXPERIMENTS['three-body'],
];
