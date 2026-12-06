/**
 * Gravitational Waves Inspiral Calculation Engine (SI Units).
 *
 * Implements leading-order (0PN) quadrupole inspiral dynamics for compact binaries:
 * - Chirp mass, symmetric mass ratio, and ISCO frequency
 * - Inspiral frequency evolution f_gw(t) and time to coalescence
 * - Orbital separation r(t) via Keplerian inspiral relation
 * - Quadrupole strain polarizations h_+(t) and h_×(t) with inclination ι
 * - Gravitational-wave luminosity L_GW
 *
 * Scientific scope:
 * - Valid for the inspiral regime up to the Schwarzschild ISCO frequency.
 * - Does not model full numerical-relativity merger/ringdown or real detector noise.
 */

export const GW_G_SI = 6.6743e-11; // m^3 kg^-1 s^-2
export const GW_C_SI = 299792458; // m/s
export const GW_SOLAR_MASS_KG = 1.98847e30; // kg
export const GW_MPC_METERS = 3.085677581491367e22; // m

export type GwPresetId = 'bbh' | 'bns' | 'nsbh';

export interface GwInspiralParams {
  m1Solar: number;
  m2Solar: number;
  distanceMpc: number;
  inclinationDeg: number;
  fStartHz: number;
}

export interface GwSummary {
  totalMassSolar: number;
  reducedMassSolar: number;
  chirpMassSolar: number;
  symmetricMassRatio: number;
  iscoFreqHz: number;
  coalescenceTimeSec: number;
  initialStrainPeak: number;
  iscoStrainPeak: number;
  initialSeparationKm: number;
  iscoSeparationKm: number;
  iscoLuminosityW: number;
}

export interface GwWaveformSample {
  timeSec: number;
  frequencyHz: number;
  strainAmplitude: number;
  hPlus: number;
  hCross: number;
  orbitalPhaseRad: number;
  separationKm: number;
}

export const GW_PRESETS: Record<
  GwPresetId,
  { label: string; description: string; params: GwInspiralParams }
> = {
  bbh: {
    label: 'Binary Black Hole (BBH)',
    description: 'GW150914-scale 36 M☉ + 29 M☉ binary at 410 Mpc.',
    params: {
      m1Solar: 36,
      m2Solar: 29,
      distanceMpc: 410,
      inclinationDeg: 0,
      fStartHz: 35,
    },
  },
  bns: {
    label: 'Binary Neutron Star (BNS)',
    description: 'GW170817-scale 1.4 M☉ + 1.4 M☉ binary at 40 Mpc.',
    params: {
      m1Solar: 1.4,
      m2Solar: 1.4,
      distanceMpc: 40,
      inclinationDeg: 25,
      fStartHz: 80,
    },
  },
  nsbh: {
    label: 'NS–BH Binary',
    description: 'Asymmetric 10 M☉ + 1.4 M☉ compact binary at 200 Mpc.',
    params: {
      m1Solar: 10,
      m2Solar: 1.4,
      distanceMpc: 200,
      inclinationDeg: 15,
      fStartHz: 50,
    },
  },
};

export function computeChirpMassSolar(m1Solar: number, m2Solar: number): number {
  const m1 = Math.max(0.1, m1Solar);
  const m2 = Math.max(0.1, m2Solar);
  return Math.pow(m1 * m2, 0.6) / Math.pow(m1 + m2, 0.2);
}

export function computeIscoFrequencyHz(totalMassSolar: number): number {
  const totalMassKg = Math.max(0.2, totalMassSolar) * GW_SOLAR_MASS_KG;
  return (GW_C_SI ** 3) / (Math.pow(6, 1.5) * Math.PI * GW_G_SI * totalMassKg);
}

export function computeCoalescenceTimeSec(chirpMassSolar: number, fStartHz: number): number {
  const mcKg = Math.max(0.1, chirpMassSolar) * GW_SOLAR_MASS_KG;
  const f0 = Math.max(1, fStartHz);
  const tUnit = (GW_G_SI * mcKg) / (GW_C_SI ** 3);
  return (5 / 256) * Math.pow(tUnit, -5 / 3) * Math.pow(Math.PI * f0, -8 / 3);
}

export function computeStrainAmplitude(
  chirpMassSolar: number,
  distanceMpc: number,
  frequencyHz: number,
): number {
  const mcKg = Math.max(0.1, chirpMassSolar) * GW_SOLAR_MASS_KG;
  const dMeters = Math.max(1, distanceMpc) * GW_MPC_METERS;
  const f = Math.max(1, frequencyHz);
  const rSchwarzschildLike = (GW_G_SI * mcKg) / (GW_C_SI ** 2);
  return (
    (4 / dMeters) *
    Math.pow(rSchwarzschildLike, 5 / 3) *
    Math.pow((Math.PI * f) / GW_C_SI, 2 / 3)
  );
}

export function computeOrbitalSeparationKm(totalMassSolar: number, gwFreqHz: number): number {
  const totalMassKg = Math.max(0.2, totalMassSolar) * GW_SOLAR_MASS_KG;
  const fOrb = Math.max(0.5, gwFreqHz / 2);
  const omega = 2 * Math.PI * fOrb;
  const rMeters = Math.cbrt((GW_G_SI * totalMassKg) / (omega * omega));
  return rMeters / 1000;
}

export function computeGwLuminosityW(chirpMassSolar: number, gwFreqHz: number): number {
  const mcKg = Math.max(0.1, chirpMassSolar) * GW_SOLAR_MASS_KG;
  const f = Math.max(1, gwFreqHz);
  const x = (GW_G_SI * mcKg * Math.PI * f) / (GW_C_SI ** 3);
  return (32 / 5) * ((GW_C_SI ** 5) / GW_G_SI) * Math.pow(x, 10 / 3);
}

export function analyzeGwBinary(params: GwInspiralParams): GwSummary {
  const m1 = Math.max(0.2, params.m1Solar);
  const m2 = Math.max(0.2, params.m2Solar);
  const totalMassSolar = m1 + m2;
  const reducedMassSolar = (m1 * m2) / totalMassSolar;
  const chirpMassSolar = computeChirpMassSolar(m1, m2);
  const symmetricMassRatio = (m1 * m2) / (totalMassSolar * totalMassSolar);
  const iscoFreqHz = computeIscoFrequencyHz(totalMassSolar);
  const fStart = Math.min(Math.max(5, params.fStartHz), iscoFreqHz * 0.9);
  const coalescenceTimeSec = computeCoalescenceTimeSec(chirpMassSolar, fStart);

  return {
    totalMassSolar,
    reducedMassSolar,
    chirpMassSolar,
    symmetricMassRatio,
    iscoFreqHz,
    coalescenceTimeSec,
    initialStrainPeak: computeStrainAmplitude(chirpMassSolar, params.distanceMpc, fStart),
    iscoStrainPeak: computeStrainAmplitude(chirpMassSolar, params.distanceMpc, iscoFreqHz),
    initialSeparationKm: computeOrbitalSeparationKm(totalMassSolar, fStart),
    iscoSeparationKm: computeOrbitalSeparationKm(totalMassSolar, iscoFreqHz),
    iscoLuminosityW: computeGwLuminosityW(chirpMassSolar, iscoFreqHz),
  };
}

export function simulateGwInspiralWaveform(
  params: GwInspiralParams,
  numSamples = 260,
): { summary: GwSummary; samples: GwWaveformSample[]; durationSec: number } {
  const summary = analyzeGwBinary(params);
  const count = Math.max(40, Math.min(1200, Math.round(numSamples)));
  const mcKg = summary.chirpMassSolar * GW_SOLAR_MASS_KG;
  const tUnit = (GW_G_SI * mcKg) / (GW_C_SI ** 3);
  const tau0 = summary.coalescenceTimeSec;
  const tauIsco = computeCoalescenceTimeSec(summary.chirpMassSolar, summary.iscoFreqHz);
  const durationSec = Math.max(1e-4, tau0 - tauIsco);

  const iotaRad = (params.inclinationDeg * Math.PI) / 180;
  const cosI = Math.cos(iotaRad);
  const plusFactor = 0.5 * (1 + cosI * cosI);
  const crossFactor = cosI;

  const phi0 = -2 * Math.pow(5 * tUnit, -5 / 8) * Math.pow(tau0, 5 / 8);
  const samples: GwWaveformSample[] = [];

  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const t = frac * durationSec;
    const tau = Math.max(tauIsco, tau0 - t);
    const freqHz = Math.min(
      summary.iscoFreqHz,
      (1 / Math.PI) * Math.pow(5 / (256 * tau), 3 / 8) * Math.pow(tUnit, -5 / 8),
    );
    const h0 = computeStrainAmplitude(summary.chirpMassSolar, params.distanceMpc, freqHz);
    const gwPhase = -2 * Math.pow(5 * tUnit, -5 / 8) * Math.pow(tau, 5 / 8) - phi0;

    samples.push({
      timeSec: t,
      frequencyHz: freqHz,
      strainAmplitude: h0,
      hPlus: h0 * plusFactor * Math.cos(gwPhase),
      hCross: h0 * crossFactor * Math.sin(gwPhase),
      orbitalPhaseRad: gwPhase / 2,
      separationKm: computeOrbitalSeparationKm(summary.totalMassSolar, freqHz),
    });
  }

  return { summary, samples, durationSec };
}
