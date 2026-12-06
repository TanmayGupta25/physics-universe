/**
 * Controlled Physics Sandbox Engine.
 *
 * Reuses existing validated scientific solvers with zero arbitrary code execution:
 * - Projectile Motion -> classicalMechanics.ts (simulateProjectile)
 * - Harmonic Oscillator -> classicalMechanics.ts (simulateOscillator)
 * - Nonlinear Pendulum -> classicalMechanics.ts (simulatePendulum)
 * - Lorentz Charged Particle -> electromagnetism.ts (simulateLorentzTrajectory)
 * - Two-Body Gravity -> nbodyEngine.ts (createNBodySimulation + stepVelocityVerlet)
 */

import {
  simulateOscillator,
  simulatePendulum,
  simulateProjectile,
  STANDARD_GRAVITY_MPS2,
} from './classicalMechanics';
import { simulateLorentzTrajectory } from './electromagnetism';
import {
  AU_METERS,
  createNBodySimulation,
  DAY_SECONDS,
  EARTH_MASS_KG,
  G_SI,
  SOLAR_MASS_KG,
  stepVelocityVerlet,
} from './nbodyEngine';

export type SandboxExperimentId =
  | 'projectile'
  | 'oscillator'
  | 'pendulum'
  | 'lorentz'
  | 'two-body';

export interface SandboxParams {
  experimentId: SandboxExperimentId;
  // Projectile
  projSpeedMps: number;
  projAngleDeg: number;
  projGravityMps2: number;
  projDrag: number;
  // Oscillator
  oscSpringK: number;
  oscDampingB: number;
  oscDriveAmpN: number;
  // Pendulum
  pendLengthM: number;
  pendTheta0Deg: number;
  // Lorentz
  emBzT: number;
  emExVm: number;
  emV0xMps: number;
  // Two-body gravity
  gravStarSolar: number;
  gravSpeedFactor: number;
}

export interface SandboxPoint {
  t: number;
  x: number;
  y: number;
  speed: number;
  energyJ: number;
}

export interface SandboxResult {
  engineSource: string;
  xLabel: string;
  yLabel: string;
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  energyDriftRel: number | null;
  points: SandboxPoint[];
}

export const DEFAULT_SANDBOX_PARAMS: SandboxParams = {
  experimentId: 'projectile',
  projSpeedMps: 28,
  projAngleDeg: 45,
  projGravityMps2: STANDARD_GRAVITY_MPS2,
  projDrag: 0.02,
  oscSpringK: 16,
  oscDampingB: 0.25,
  oscDriveAmpN: 0,
  pendLengthM: 1.5,
  pendTheta0Deg: 40,
  emBzT: 1.2,
  emExVm: 0.15,
  emV0xMps: 2.0,
  gravStarSolar: 1.0,
  gravSpeedFactor: 1.0,
};

export const SANDBOX_EXPERIMENTS: Record<
  SandboxExperimentId,
  { label: string; description: string }
> = {
  projectile: {
    label: '2D Projectile',
    description: 'Analytical vacuum or RK4 quadratic-drag trajectory.',
  },
  oscillator: {
    label: 'Harmonic Oscillator',
    description: 'Damped & driven spring-mass oscillator (RK4).',
  },
  pendulum: {
    label: 'Nonlinear Pendulum',
    description: 'Large-angle pendulum via symplectic Velocity-Verlet.',
  },
  lorentz: {
    label: 'Lorentz Particle',
    description: 'Charged particle in crossed E and B fields (RK4).',
  },
  'two-body': {
    label: 'Two-Body Gravity',
    description: 'Keplerian two-body orbit via symplectic N-body Velocity-Verlet.',
  },
};

export function runSandboxExperiment(params: SandboxParams): SandboxResult {
  switch (params.experimentId) {
    case 'projectile': {
      const res = simulateProjectile({
        massKg: 1,
        speedMps: params.projSpeedMps,
        angleDeg: params.projAngleDeg,
        gravityMps2: params.projGravityMps2,
        dragCoeff: params.projDrag,
      });
      const e0 = res.points[0]?.energyJ ?? 0;
      const eEnd = res.points[res.points.length - 1]?.energyJ ?? 0;
      const drift = e0 > 1e-12 ? (eEnd - e0) / e0 : null;
      return {
        engineSource:
          params.projDrag === 0
            ? 'classicalMechanics.ts (Exact Analytical)'
            : 'classicalMechanics.ts (RK4 Quadratic Drag)',
        xLabel: 'x (m)',
        yLabel: 'y (m)',
        primaryLabel: 'Range',
        primaryValue: `${res.rangeM.toFixed(2)} m`,
        secondaryLabel: 'Max Height',
        secondaryValue: `${res.maxHeightM.toFixed(2)} m`,
        energyDriftRel: drift,
        points: [...res.points],
      };
    }

    case 'oscillator': {
      const res = simulateOscillator({
        massKg: 1,
        springK: params.oscSpringK,
        dampingB: params.oscDampingB,
        driveAmpN: params.oscDriveAmpN,
        driveOmega: Math.sqrt(params.oscSpringK),
        x0: 1.0,
        v0: 0,
        durationS: 10,
      });
      const e0 = res.points[0]?.energyJ ?? 0;
      const drift = e0 > 1e-12 ? (res.finalEnergyJ - e0) / e0 : null;
      return {
        engineSource: 'classicalMechanics.ts (RK4 Oscillator)',
        xLabel: 't (s)',
        yLabel: 'x (m)',
        primaryLabel: 'Natural ω₀',
        primaryValue: `${res.omega0.toFixed(2)} rad/s`,
        secondaryLabel: 'Final Energy',
        secondaryValue: `${res.finalEnergyJ.toFixed(3)} J`,
        energyDriftRel: drift,
        points: res.points.map((p) => ({
          t: p.t,
          x: p.t,
          y: p.x,
          speed: Math.abs(p.v),
          energyJ: p.energyJ,
        })),
      };
    }

    case 'pendulum': {
      const res = simulatePendulum({
        lengthM: params.pendLengthM,
        massKg: 1,
        theta0Deg: params.pendTheta0Deg,
        gravityMps2: params.projGravityMps2,
        durationS: 10,
      });
      return {
        engineSource: 'classicalMechanics.ts (Symplectic Velocity-Verlet)',
        xLabel: 't (s)',
        yLabel: 'θ (°)',
        primaryLabel: 'Small-Angle T₀',
        primaryValue: `${res.smallAnglePeriodS.toFixed(3)} s`,
        secondaryLabel: 'Max |ΔE/E₀|',
        secondaryValue: res.energyDriftRel.toExponential(2),
        energyDriftRel: res.energyDriftRel,
        points: res.points.map((p) => ({
          t: p.t,
          x: p.t,
          y: p.thetaDeg,
          speed: Math.abs(p.omega),
          energyJ: p.energyJ,
        })),
      };
    }

    case 'lorentz': {
      const res = simulateLorentzTrajectory({
        qC: 1,
        mKg: 1,
        v0x: params.emV0xMps,
        v0y: 0,
        ex: params.emExVm,
        ey: 0,
        bz: params.emBzT,
        durationS: 8,
      });
      const e0 = 0.5 * params.emV0xMps * params.emV0xMps;
      const last = res.points[res.points.length - 1];
      const eEnd = last ? 0.5 * last.speed * last.speed : e0;
      return {
        engineSource: 'electromagnetism.ts (RK4 Lorentz Solver)',
        xLabel: 'x (m)',
        yLabel: 'y (m)',
        primaryLabel: 'Cyclotron r_c',
        primaryValue:
          res.cyclotronRadiusM !== null ? `${res.cyclotronRadiusM.toFixed(2)} m` : '∞',
        secondaryLabel: 'ω_c = |q|B/m',
        secondaryValue: `${res.cyclotronOmegaRadS.toFixed(2)} rad/s`,
        energyDriftRel: e0 > 1e-12 ? (eEnd - e0) / e0 : null,
        points: res.points.map((p) => ({
          t: p.t,
          x: p.x,
          y: p.y,
          speed: p.speed,
          energyJ: 0.5 * p.speed * p.speed,
        })),
      };
    }

    case 'two-body': {
      const starMassKg = params.gravStarSolar * SOLAR_MASS_KG;
      const r0 = AU_METERS;
      const vCirc = Math.sqrt((G_SI * starMassKg) / r0);
      const v0 = vCirc * params.gravSpeedFactor;

      let state = createNBodySimulation(
        [
          {
            id: 'star',
            name: 'Star',
            category: 'star',
            massKg: starMassKg,
            physicalRadiusMeters: 6.96e8,
            visualRadius: 0.2,
            color: '#fbbf24',
            positionMeters: [0, 0, 0],
            velocityMps: [0, 0, 0],
          },
          {
            id: 'planet',
            name: 'Planet',
            category: 'planet',
            massKg: EARTH_MASS_KG,
            physicalRadiusMeters: 6.371e6,
            visualRadius: 0.08,
            color: '#38bdf8',
            positionMeters: [r0, 0, 0],
            velocityMps: [0, v0, 0],
          },
        ],
        DAY_SECONDS,
      );

      const points: SandboxPoint[] = [];
      const totalDays = 365;
      for (let step = 0; step <= totalDays; step++) {
        if (step % 2 === 0) {
          const planet = state.bodies[1];
          points.push({
            t: step,
            x: planet.positionMeters[0] / AU_METERS,
            y: planet.positionMeters[1] / AU_METERS,
            speed: Math.hypot(planet.velocityMps[0], planet.velocityMps[1]) / 1000,
            energyJ: state.diagnostics.totalEnergyJ,
          });
        }
        if (step < totalDays) {
          state = stepVelocityVerlet(state);
        }
      }

      return {
        engineSource: 'nbodyEngine.ts (Symplectic Velocity-Verlet)',
        xLabel: 'x (AU)',
        yLabel: 'y (AU)',
        primaryLabel: 'Initial v₀',
        primaryValue: `${(v0 / 1000).toFixed(2)} km/s`,
        secondaryLabel: 'Energy Drift',
        secondaryValue:
          state.diagnostics.relativeEnergyDrift !== null
            ? state.diagnostics.relativeEnergyDrift.toExponential(2)
            : 'N/A',
        energyDriftRel: state.diagnostics.relativeEnergyDrift,
        points,
      };
    }
  }
}
