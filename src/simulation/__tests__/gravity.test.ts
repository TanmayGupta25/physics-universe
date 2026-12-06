import { describe, expect, it } from 'vitest';
import { GRAVITY_EXPERIMENTS } from '../calculations/gravityPresets';
import {
  advanceNBodyWithAccumulator,
  AU_METERS,
  computeAccelerations,
  computeCircularVelocitySI,
  computeMechanicalQuantities,
  computeTwoBodyEccentricity,
  computeTwoBodyPeriodSI,
  createNBodySimulation,
  EARTH_MASS_KG,
  G_SI,
  SOLAR_MASS_KG,
  stepVelocityVerlet,
  vec3Norm,
  YEAR_SECONDS,
} from '../calculations/nbodyEngine';
import { getModuleById } from '../registry';
import { useGravityStore } from '../../state/gravityStore';
import { GravityWorkerClient, type GravityStepOutput } from '../../workers/gravityWorkerClient';

describe('Phase 1 & 3: Exact Analytical Checks', () => {
  it('computes gravitational acceleration with exact direction and magnitude', () => {
    const r = AU_METERS;
    const bodies = [
      { massKg: SOLAR_MASS_KG, positionMeters: [0, 0, 0] as [number, number, number] },
      { massKg: EARTH_MASS_KG, positionMeters: [r, 0, 0] as [number, number, number] },
    ];

    const acc = computeAccelerations(bodies, 0);
    const expectedMagEarth = (G_SI * SOLAR_MASS_KG) / (r * r);

    expect(acc[1][0]).toBeCloseTo(-expectedMagEarth, 8);
    expect(acc[1][1]).toBe(0);
    expect(acc[1][2]).toBe(0);
  });

  it("satisfies Newton's third law pairwise force symmetry for asymmetric 3-body positions", () => {
    const bodies = [
      { massKg: 2.0e30, positionMeters: [1.0e11, 0.2e11, -0.5e11] as [number, number, number] },
      { massKg: 1.5e30, positionMeters: [-0.8e11, 0.4e11, 0.9e11] as [number, number, number] },
      { massKg: 0.7e30, positionMeters: [0.3e11, -0.6e11, 0.2e11] as [number, number, number] },
    ];
    const acc = computeAccelerations(bodies, 0);

    // Total net force sum(m_i * a_i) must vanish to IEEE-754 precision (~1e-15 relative to individual forces)
    const netFx = bodies.reduce((s, b, i) => s + b.massKg * acc[i][0], 0);
    const netFy = bodies.reduce((s, b, i) => s + b.massKg * acc[i][1], 0);
    const netFz = bodies.reduce((s, b, i) => s + b.massKg * acc[i][2], 0);
    const forceScale = Math.max(
      ...bodies.map((b, i) => b.massKg * vec3Norm(acc[i]))
    );

    expect(Math.abs(netFx) / forceScale).toBeLessThan(1e-14);
    expect(Math.abs(netFy) / forceScale).toBeLessThan(1e-14);
    expect(Math.abs(netFz) / forceScale).toBeLessThan(1e-14);
  });

  it('computes pairwise potential energy without double-counting', () => {
    const d = 1.0e11;
    const m = 1.0e30;
    const bodies = [
      { massKg: m, positionMeters: [0, 0, 0] as [number, number, number], velocityMps: [0, 0, 0] as [number, number, number] },
      { massKg: m, positionMeters: [d, 0, 0] as [number, number, number], velocityMps: [0, 0, 0] as [number, number, number] },
      { massKg: m, positionMeters: [0, d, 0] as [number, number, number], velocityMps: [0, 0, 0] as [number, number, number] },
    ];

    const q = computeMechanicalQuantities(bodies, 0);
    const expectedU =
      -(G_SI * m * m) / d -
      (G_SI * m * m) / d -
      (G_SI * m * m) / (Math.SQRT2 * d);

    expect(q.potentialEnergyJ).toBeCloseTo(expectedU, 6);
    expect(q.kineticEnergyJ).toBe(0);
  });

  it('initializes all presets with zero net linear momentum', () => {
    for (const id of ['earth-sun', 'elliptical-orbit', 'three-body'] as const) {
      const bodies = GRAVITY_EXPERIMENTS[id].buildBodies();
      const px = bodies.reduce((s, b) => s + b.massKg * b.velocityMps[0], 0);
      const py = bodies.reduce((s, b) => s + b.massKg * b.velocityMps[1], 0);
      const pz = bodies.reduce((s, b) => s + b.massKg * b.velocityMps[2], 0);
      const totalMomScale = bodies.reduce(
        (s, b) => s + b.massKg * vec3Norm(b.velocityMps),
        0
      );
      expect(Math.hypot(px, py, pz) / totalMomScale).toBeLessThan(1e-12);
    }
  });

  it('handles coincident bodies and near-zero energy/angular-momentum safely', () => {
    const coincident = [
      { massKg: SOLAR_MASS_KG, positionMeters: [0, 0, 0] as [number, number, number] },
      { massKg: EARTH_MASS_KG, positionMeters: [0, 0, 0] as [number, number, number] },
    ];
    const acc = computeAccelerations(coincident);
    expect(Number.isFinite(acc[0][0])).toBe(true);
    expect(acc[0][0]).toBe(0);

    // Three-body figure-eight has L0 ~ 0 -> relativeAngularMomentumDrift must be null, not Infinity/NaN
    const threeBodySim = createNBodySimulation(
      GRAVITY_EXPERIMENTS['three-body'].buildBodies(),
      1800
    );
    expect(threeBodySim.diagnostics.angularMomentumMag).toBeLessThan(1e30);
    expect(threeBodySim.diagnostics.relativeAngularMomentumDrift).toBeNull();
  });

  it('rejects invalid inputs (non-positive mass, NaN, invalid dt)', () => {
    expect(() =>
      createNBodySimulation(
        [
          {
            id: 'a',
            name: 'Invalid',
            category: 'star',
            massKg: -10,
            physicalRadiusMeters: 1,
            visualRadius: 1,
            color: '#fff',
            positionMeters: [0, 0, 0],
            velocityMps: [0, 0, 0],
          },
        ],
        3600
      )
    ).toThrow();

    expect(() =>
      createNBodySimulation(GRAVITY_EXPERIMENTS['earth-sun'].buildBodies(), 0)
    ).toThrow();
  });
});

describe('Phase 2 & 3: Numerical Orbital Benchmarks', () => {
  it('validates Earth-Sun circular orbit period, bounded radius, and low drift', () => {
    const preset = GRAVITY_EXPERIMENTS['earth-sun'];
    let sim = createNBodySimulation(preset.buildBodies(), preset.defaultDtSeconds);

    const analyticalPeriod = computeTwoBodyPeriodSI(
      SOLAR_MASS_KG,
      EARTH_MASS_KG,
      AU_METERS
    );
    expect(analyticalPeriod / YEAR_SECONDS).toBeCloseTo(1.0, 2);

    const stepsPerYear = Math.round(analyticalPeriod / preset.defaultDtSeconds);
    let minR = Number.POSITIVE_INFINITY;
    let maxR = 0;

    for (let i = 0; i < stepsPerYear; i++) {
      sim = stepVelocityVerlet(sim);
      const sun = sim.bodies[0];
      const earth = sim.bodies[1];
      const r = Math.hypot(
        earth.positionMeters[0] - sun.positionMeters[0],
        earth.positionMeters[1] - sun.positionMeters[1],
        earth.positionMeters[2] - sun.positionMeters[2]
      );
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
    }

    // Bounded near 1 AU within 0.1%
    expect(minR / AU_METERS).toBeGreaterThan(0.999);
    expect(maxR / AU_METERS).toBeLessThan(1.001);

    // Returns to starting phase within 2% of 1 AU
    const earthFinal = sim.bodies[1];
    expect(earthFinal.positionMeters[0] / AU_METERS).toBeGreaterThan(0.99);
    expect(Math.abs(earthFinal.positionMeters[2]) / AU_METERS).toBeLessThan(0.02);

    // Energy and angular momentum drift < 1e-6
    expect(Math.abs(sim.diagnostics.relativeEnergyDrift!)).toBeLessThan(1e-6);
    expect(sim.diagnostics.relativeAngularMomentumDrift!).toBeLessThan(1e-6);
  });

  it('validates Elliptical Orbit eccentricity, periapsis speedup, and bound motion', () => {
    const preset = GRAVITY_EXPERIMENTS['elliptical-orbit'];
    const bodies = preset.buildBodies();
    let sim = createNBodySimulation(bodies, preset.defaultDtSeconds);

    const ecc = computeTwoBodyEccentricity(
      [
        bodies[1].positionMeters[0] - bodies[0].positionMeters[0],
        bodies[1].positionMeters[1] - bodies[0].positionMeters[1],
        bodies[1].positionMeters[2] - bodies[0].positionMeters[2],
      ],
      [
        bodies[1].velocityMps[0] - bodies[0].velocityMps[0],
        bodies[1].velocityMps[1] - bodies[0].velocityMps[1],
        bodies[1].velocityMps[2] - bodies[0].velocityMps[2],
      ],
      bodies[0].massKg + bodies[1].massKg
    );
    expect(ecc).toBeGreaterThan(0.35);
    expect(ecc).toBeLessThan(0.5);

    let minR = Number.POSITIVE_INFINITY;
    let maxR = 0;
    let maxSpeed = 0;
    let minSpeed = Number.POSITIVE_INFINITY;

    // Integrate 220 days (past periapsis)
    const steps = Math.round((220 * 86400) / preset.defaultDtSeconds);
    for (let i = 0; i < steps; i++) {
      sim = stepVelocityVerlet(sim);
      const r = vec3Norm(sim.bodies[1].positionMeters);
      const v = vec3Norm(sim.bodies[1].velocityMps);
      minR = Math.min(minR, r);
      maxR = Math.max(maxR, r);
      maxSpeed = Math.max(maxSpeed, v);
      minSpeed = Math.min(minSpeed, v);
    }

    // Apoapsis ~ 1.0 AU, Periapsis < 0.45 AU, and Kepler's 2nd law: v_max > v_min
    expect(maxR / AU_METERS).toBeCloseTo(1.0, 2);
    expect(minR / AU_METERS).toBeLessThan(0.45);
    expect(maxSpeed).toBeGreaterThan(minSpeed * 2.0);
    expect(Math.abs(sim.diagnostics.relativeEnergyDrift!)).toBeLessThan(1e-5);
  });

  it('validates Chenciner-Montgomery Figure-Eight Three-Body periodicity and conservation', () => {
    const preset = GRAVITY_EXPERIMENTS['three-body'];
    const initialBodies = preset.buildBodies();
    const dt = preset.defaultDtSeconds; // 1800 s
    let sim = createNBodySimulation(initialBodies, dt);

    // Dimensionless period T* = 6.32591398; T_SI = T* * sqrt(L0^3 / (G * M0))
    const timeScale = Math.sqrt(AU_METERS ** 3 / (G_SI * SOLAR_MASS_KG));
    const figureEightPeriodSI = 6.32591398 * timeScale;
    const stepsPerPeriod = Math.round(figureEightPeriodSI / dt);

    let maxRadiusFromOrigin = 0;
    for (let i = 0; i < stepsPerPeriod; i++) {
      sim = stepVelocityVerlet(sim);
      for (const b of sim.bodies) {
        maxRadiusFromOrigin = Math.max(
          maxRadiusFromOrigin,
          vec3Norm(b.positionMeters) / AU_METERS
        );
      }
    }

    // All three stars remain bounded (outer lobes reach ~1.081 AU)
    expect(maxRadiusFromOrigin).toBeLessThan(1.12);

    // After 1 full figure-eight period, every star returns close to its initial position
    for (let i = 0; i < 3; i++) {
      const dx = sim.bodies[i].positionMeters[0] - initialBodies[i].positionMeters[0];
      const dz = sim.bodies[i].positionMeters[2] - initialBodies[i].positionMeters[2];
      const posErrAu = Math.hypot(dx, dz) / AU_METERS;
      expect(posErrAu).toBeLessThan(0.02);
    }

    // Energy drift remains tightly bounded over full figure-eight cycle
    expect(sim.diagnostics.relativeEnergyDrift).not.toBeNull();
    expect(Math.abs(sim.diagnostics.relativeEnergyDrift!)).toBeLessThan(1e-5);
  });

  it('demonstrates smaller energy drift with smaller integration timestep dt', () => {
    const bodies = GRAVITY_EXPERIMENTS['elliptical-orbit'].buildBodies();
    const duration = 120 * 86400; // 120 days

    const coarse = advanceNBodyWithAccumulator(
      createNBodySimulation(bodies, 43200), // 12 hr
      0,
      duration,
      5000
    );
    const fine = advanceNBodyWithAccumulator(
      createNBodySimulation(bodies, 900), // 15 min
      0,
      duration,
      20000
    );

    const coarseDrift = Math.abs(coarse.state.diagnostics.relativeEnergyDrift!);
    const fineDrift = Math.abs(fine.state.diagnostics.relativeEnergyDrift!);
    expect(fineDrift).toBeLessThan(coarseDrift);
  });
});

describe('Phase 4: Store, Worker Client & Parameter Reliability', () => {
  it('ignores stale runId steps and stops callbacks after dispose', () => {
    const received: GravityStepOutput[] = [];
    const errors: string[] = [];
    const client = new GravityWorkerClient({
      onState: (out) => received.push(out),
      onError: (err) => errors.push(err),
    });

    const bodies = GRAVITY_EXPERIMENTS['earth-sun'].buildBodies();
    client.initialize(2, bodies, 3600);
    expect(received).toHaveLength(1);
    expect(received[0].runId).toBe(2);

    // Stale runId (1 !== 2) must be ignored
    client.step(1, 36000);
    expect(received).toHaveLength(1);

    // Current runId advances
    client.step(2, 36000);
    expect(received).toHaveLength(2);
    expect(received[1].diagnostics.stepCount).toBe(10);

    // After dispose, no further callbacks occur
    client.dispose();
    client.step(2, 36000);
    expect(received).toHaveLength(2);
    expect(errors).toHaveLength(0);
  });

  it('updates dynamics when mass/velocity change and restores defaults on reset', () => {
    const store = useGravityStore.getState();
    store.selectExperiment('earth-sun');
    const initialEarthSpeed = vec3Norm(
      useGravityStore.getState().initialBodies[1].velocityMps
    );
    const energyBefore = useGravityStore.getState().diagnostics.totalEnergyJ;

    store.setBodyTangentialVelocity(
      'earth',
      computeCircularVelocitySI(SOLAR_MASS_KG, AU_METERS) * 1.25
    );
    expect(useGravityStore.getState().diagnostics.totalEnergyJ).not.toBeCloseTo(
      energyBefore,
      5
    );

    store.selectExperiment('earth-sun');
    expect(
      vec3Norm(useGravityStore.getState().initialBodies[1].velocityMps)
    ).toBeCloseTo(initialEarthSpeed, 3);
  });

  it('registers Gravity & Orbital Mechanics as implemented & scientifically calculated', () => {
    const mod = getModuleById('gravity-orbits');
    expect(mod).toBeDefined();
    expect(mod?.status).toBe('implemented');
    expect(mod?.scientificClassification).toBe('scientifically-calculated');
  });
});
