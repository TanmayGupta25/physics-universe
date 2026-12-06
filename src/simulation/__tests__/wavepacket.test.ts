import { describe, expect, it } from 'vitest';
import { fft1d } from '../calculations/fft1d';
import {
  ELEMENTARY_CHARGE_C,
  HBAR_SI,
  NM_TO_METERS,
} from '../calculations/quantumWell';
import {
  computeAnalyticalFreeGaussianDensity,
  createDefaultWavepacketParams,
  createWavepacketSimulation,
  stepWavepacket,
} from '../calculations/wavepacketEngine';
import { useQuantumStore } from '../../state/quantumStore';

describe('1D Radix-2 FFT', () => {
  it('satisfies round-trip identity and Parseval theorem', () => {
    const n = 256;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    let energyTime = 0;

    for (let i = 0; i < n; i++) {
      re[i] = Math.exp(-((i - 128) ** 2) / 200) * Math.cos(0.3 * i);
      im[i] = Math.exp(-((i - 128) ** 2) / 200) * Math.sin(0.3 * i);
      energyTime += re[i] * re[i] + im[i] * im[i];
    }

    const origRe = new Float64Array(re);
    const origIm = new Float64Array(im);

    fft1d(re, im, false);
    let energyFreq = 0;
    for (let i = 0; i < n; i++) {
      energyFreq += re[i] * re[i] + im[i] * im[i];
    }
    expect(energyFreq / n).toBeCloseTo(energyTime, 10);

    fft1d(re, im, true);
    for (let i = 0; i < n; i++) {
      expect(re[i]).toBeCloseTo(origRe[i], 10);
      expect(im[i]).toBeCloseTo(origIm[i], 10);
    }
  });
});

describe('Wavepacket TDSE — Initial State & Validation', () => {
  it('initializes normalized Gaussian wavepacket with expected center and energy', () => {
    const params = createDefaultWavepacketParams({ potentialType: 'free' });
    const sim = createWavepacketSimulation(params);

    expect(sim.xGrid.length).toBe(params.gridSize);
    expect(sim.diagnostics.norm).toBeCloseTo(1.0, 10);

    // Expectation <x> ~ x0
    let meanX = 0;
    for (let i = 0; i < sim.xGrid.length; i++) {
      const rho = sim.psiRe[i] ** 2 + sim.psiIm[i] ** 2;
      meanX += sim.xGrid[i] * rho * sim.dxMeters;
    }
    expect(meanX / NM_TO_METERS).toBeCloseTo(params.x0Meters / NM_TO_METERS, 4);

    // Central kinetic energy E0 = hbar^2 k0^2 / (2m) is <= <H> (since finite sigma_x adds momentum variance)
    expect(sim.diagnostics.totalEnergyExpectationJ).toBeGreaterThan(
      sim.diagnostics.centralKineticEnergyJ
    );
  });

  it('rejects invalid gridSize, non-positive dt, mass, or sigmaX', () => {
    expect(() =>
      createWavepacketSimulation(createDefaultWavepacketParams({ gridSize: 300 }))
    ).toThrow();
    expect(() =>
      createWavepacketSimulation(createDefaultWavepacketParams({ dtSeconds: 0 }))
    ).toThrow();
    expect(() =>
      createWavepacketSimulation(createDefaultWavepacketParams({ massKg: -1 }))
    ).toThrow();
    expect(() =>
      createWavepacketSimulation(createDefaultWavepacketParams({ sigmaXMeters: 0 }))
    ).toThrow();
  });
});

describe('Wavepacket TDSE — Free Propagation & Analytical Benchmark', () => {
  it('conserves norm and energy in closed domain and matches analytical free Gaussian', () => {
    const params = createDefaultWavepacketParams({
      potentialType: 'free',
      useAbsorber: false,
      gridSize: 512,
      dtSeconds: 0.05e-15,
      x0Meters: -3.0 * NM_TO_METERS,
      sigmaXMeters: 0.5 * NM_TO_METERS,
    });
    const sim = createWavepacketSimulation(params);

    // Compute initial RMS width
    const measureVariance = () => {
      let mean = 0;
      let mean2 = 0;
      for (let i = 0; i < sim.xGrid.length; i++) {
        const rho = sim.psiRe[i] ** 2 + sim.psiIm[i] ** 2;
        mean += sim.xGrid[i] * rho * sim.dxMeters;
        mean2 += sim.xGrid[i] ** 2 * rho * sim.dxMeters;
      }
      return Math.sqrt(Math.max(0, mean2 - mean * mean));
    };
    const std0 = measureVariance();

    // Evolve for 60 steps = 3.0 fs (packet stays well inside [-8, 8] nm)
    stepWavepacket(sim, 60);
    const stdT = measureVariance();

    // Wavepacket spreads
    expect(stdT).toBeGreaterThan(std0 * 1.15);

    // Closed-domain norm and energy conservation
    expect(Math.abs(sim.diagnostics.norm - 1.0)).toBeLessThan(1e-10);
    expect(Math.abs(sim.diagnostics.energyDriftRelative!)).toBeLessThan(1e-10);

    // Quantitative comparison against exact analytical free Gaussian density
    let maxRelErr = 0;
    let peakAnalytical = 0;
    for (let i = 0; i < sim.xGrid.length; i++) {
      const exact = computeAnalyticalFreeGaussianDensity(
        sim.xGrid[i],
        sim.timeSeconds,
        params.x0Meters,
        params.sigmaXMeters,
        params.k0PerMeter,
        params.massKg
      );
      peakAnalytical = Math.max(peakAnalytical, exact);
      const num = sim.psiRe[i] ** 2 + sim.psiIm[i] ** 2;
      maxRelErr = Math.max(maxRelErr, Math.abs(num - exact));
    }
    expect(maxRelErr / peakAnalytical).toBeLessThan(1e-3);
  });
});

describe('Wavepacket TDSE — Barrier & Finite Well Potentials', () => {
  it('constructs barrier (+V0) and finite well (-V0) potentials accurately', () => {
    const barrier = createWavepacketSimulation(
      createDefaultWavepacketParams({ potentialType: 'barrier' })
    );
    const well = createWavepacketSimulation(
      createDefaultWavepacketParams({ potentialType: 'well' })
    );

    const maxV = Math.max(...barrier.potentialJ);
    const minV = Math.min(...well.potentialJ);
    expect(maxV).toBeCloseTo(2.4 * ELEMENTARY_CHARGE_C, 12);
    expect(minV).toBeCloseTo(-2.4 * ELEMENTARY_CHARGE_C, 12);
  });

  it('conserves probability without absorber and tracks absorbed probability with CAP', () => {
    // Closed barrier
    const closed = createWavepacketSimulation(
      createDefaultWavepacketParams({
        potentialType: 'barrier',
        useAbsorber: false,
      })
    );
    expect(closed.diagnostics.scatteringPhase).toBe('pre-interaction');
    stepWavepacket(closed, 80);
    expect(Math.abs(closed.diagnostics.norm - 1.0)).toBeLessThan(1e-10);
    expect(closed.diagnostics.absorbedProbability).toBe(0);

    // Absorbing boundary CAP: norm + absorbedProbability remains close to 1
    const open = createWavepacketSimulation(
      createDefaultWavepacketParams({
        potentialType: 'barrier',
        useAbsorber: true,
        x0Meters: -2.0 * NM_TO_METERS,
      })
    );
    stepWavepacket(open, 240);
    expect(open.diagnostics.absorbedProbability).toBeGreaterThan(0.01);
    expect(open.diagnostics.norm + open.diagnostics.absorbedProbability).toBeCloseTo(
      1.0,
      2
    );
  });

  it('shows reduced transmitted probability for a wider barrier and converges with smaller dt', () => {
    const k0 = Math.sqrt(2 * 9.1093837015e-31 * 1.8 * ELEMENTARY_CHARGE_C) / HBAR_SI;

    const narrow = createWavepacketSimulation(
      createDefaultWavepacketParams({
        potentialType: 'barrier',
        k0PerMeter: k0,
        potentialStrengthJ: 2.6 * ELEMENTARY_CHARGE_C,
        potentialWidthMeters: 0.3 * NM_TO_METERS,
        useAbsorber: false,
      })
    );
    const wide = createWavepacketSimulation(
      createDefaultWavepacketParams({
        potentialType: 'barrier',
        k0PerMeter: k0,
        potentialStrengthJ: 2.6 * ELEMENTARY_CHARGE_C,
        potentialWidthMeters: 1.0 * NM_TO_METERS,
        useAbsorber: false,
      })
    );

    stepWavepacket(narrow, 120);
    stepWavepacket(wide, 120);
    expect(wide.diagnostics.rightProbability).toBeLessThan(
      narrow.diagnostics.rightProbability
    );

    // Smaller dt improves energy conservation on barrier interaction
    const coarse = createWavepacketSimulation(
      createDefaultWavepacketParams({ dtSeconds: 0.2e-15, useAbsorber: false })
    );
    const fine = createWavepacketSimulation(
      createDefaultWavepacketParams({ dtSeconds: 0.05e-15, useAbsorber: false })
    );
    stepWavepacket(coarse, 25); // 5 fs
    stepWavepacket(fine, 100); // 5 fs
    expect(Math.abs(fine.diagnostics.energyDriftRelative!)).toBeLessThan(
      Math.abs(coarse.diagnostics.energyDriftRelative!)
    );
  });

  it('resets cleanly via quantumStore without stale state', () => {
    const store = useQuantumStore.getState();
    store.stepWavepacketSim(10);
    expect(useQuantumStore.getState().wpState.stepCount).toBe(10);

    store.resetWavepacketSim();
    expect(useQuantumStore.getState().wpState.stepCount).toBe(0);
    expect(useQuantumStore.getState().wpState.timeSeconds).toBe(0);
    expect(useQuantumStore.getState().wpState.diagnostics.norm).toBeCloseTo(1.0, 10);
  });
});
