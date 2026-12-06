import {
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  HBAR_SI,
  NM_TO_METERS,
} from './quantumWell';

/**
 * Exact Stationary Scattering Model:
 * 1D Non-Relativistic Particle Incident on a Rectangular Potential Barrier:
 *   V(x) = V0  for 0 <= x <= a
 *   V(x) = 0   otherwise
 *
 * Internal Units: SI (m, kg, s, J), with helpers for nm and eV.
 * Uses overflow-free factored complex exponentials for E < V0 so large kappa*a
 * never produces NaN or Infinity.
 */

export interface Complex {
  re: number;
  im: number;
}

export type ScatteringRegime =
  | 'zero-barrier'
  | 'below-barrier'
  | 'critical-edge'
  | 'above-barrier';

export interface TunnelingParameters {
  energyJ: number; // E > 0
  barrierHeightJ: number; // V0 >= 0
  barrierWidthMeters: number; // a > 0
  massKg: number; // m > 0
}

export interface TunnelingSolution {
  regime: ScatteringRegime;
  kOutside: number; // sqrt(2*m*E)/hbar [m^-1]
  kappaOrKPrime: number; // kappa (below), 0 (critical/zero), or k' (above) [m^-1]
  transmissionCoeff: number; // T in [0, 1]
  reflectionCoeff: number; // R in [0, 1]
  rAmplitude: Complex; // reflected wave complex amplitude
  tAmplitude: Complex; // transmitted wave complex amplitude (coeff of e^{ikx} for x > a)
  incidentFlux: number; // J_inc = hbar * k / m
  reflectedFluxMag: number; // |J_ref| = J_inc * R
  transmittedFlux: number; // J_trans = J_inc * T
  numericalFluxRatio: number; // J_numerical(x > a) / J_inc
}

export interface TunnelingSamplePoint {
  xMeters: number;
  xNm: number;
  potentialEv: number;
  psiReal: number;
  psiImag: number;
  probabilityDensity: number; // |psi(x)|^2
  incidentReal: number;
  reflectedReal: number;
}

function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

function cDiv(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom <= 0) {
    throw new Error('Complex division by zero in scattering solver.');
  }
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

function cExpI(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) };
}

function cAbs2(z: Complex): number {
  return z.re * z.re + z.im * z.im;
}

export function validateTunnelingParameters(params: TunnelingParameters): void {
  if (!Number.isFinite(params.energyJ) || params.energyJ <= 0) {
    throw new Error(`Incident energy E must be finite and > 0 (received ${params.energyJ}).`);
  }
  if (!Number.isFinite(params.barrierHeightJ) || params.barrierHeightJ < 0) {
    throw new Error(
      `Barrier height V0 must be finite and >= 0 (received ${params.barrierHeightJ}).`
    );
  }
  if (!Number.isFinite(params.barrierWidthMeters) || params.barrierWidthMeters <= 0) {
    throw new Error(
      `Barrier width a must be finite and > 0 (received ${params.barrierWidthMeters}).`
    );
  }
  if (!Number.isFinite(params.massKg) || params.massKg <= 0) {
    throw new Error(`Particle mass m must be finite and > 0 (received ${params.massKg}).`);
  }
}

/**
 * Evaluates the exact stationary scattering wavefunction psi(x) and its spatial
 * derivative dpsi/dx at any position x in (-inf, +inf) with unit incident amplitude.
 */
export function evaluateScatteringWavefunction(
  xMeters: number,
  params: TunnelingParameters,
  solution?: TunnelingSolution
): { psi: Complex; dPsiDx: Complex; incident: Complex; reflected: Complex } {
  validateTunnelingParameters(params);
  const sol = solution ?? solveRectangularBarrier(params);
  const { barrierWidthMeters: a, energyJ: E, barrierHeightJ: V0, massKg: m } = params;
  const k = sol.kOutside;

  if (xMeters < 0) {
    const inc = cExpI(k * xMeters);
    const ref = cMul(sol.rAmplitude, cExpI(-k * xMeters));
    const psi = cAdd(inc, ref);
    const dInc = cMul({ re: 0, im: k }, inc);
    const dRef = cMul({ re: 0, im: -k }, ref);
    return { psi, dPsiDx: cAdd(dInc, dRef), incident: inc, reflected: ref };
  }

  if (xMeters > a) {
    const trans = cMul(sol.tAmplitude, cExpI(k * xMeters));
    const dTrans = cMul({ re: 0, im: k }, trans);
    return {
      psi: trans,
      dPsiDx: dTrans,
      incident: { re: 0, im: 0 },
      reflected: { re: 0, im: 0 },
    };
  }

  // Inside barrier 0 <= x <= a
  if (sol.regime === 'zero-barrier') {
    const inc = cExpI(k * xMeters);
    return {
      psi: inc,
      dPsiDx: cMul({ re: 0, im: k }, inc),
      incident: inc,
      reflected: { re: 0, im: 0 },
    };
  }

  if (sol.regime === 'critical-edge') {
    // psi_II(x) = C + D*x where D = i*k * t*e^{ika}, C = (1 - i*k*a) * t*e^{ika}
    const tEika = cMul(sol.tAmplitude, cExpI(k * a));
    const D = cMul({ re: 0, im: k }, tEika);
    const C = cMul({ re: 1, im: -k * a }, tEika);
    const psi = cAdd(C, { re: D.re * xMeters, im: D.im * xMeters });
    return {
      psi,
      dPsiDx: D,
      incident: { re: 0, im: 0 },
      reflected: { re: 0, im: 0 },
    };
  }

  if (sol.regime === 'below-barrier') {
    const kappa = Math.sqrt(2 * m * (V0 - E)) / HBAR_SI;
    const ka = kappa * a;
    // Overflow-free factored form:
    // t*e^{ika}*e^{ka} = 2 / [ (1 + e^{-2ka}) - i * ((k^2 - kappa^2)/(2*k*kappa)) * (1 - e^{-2ka}) ]
    const expNeg2Ka = Math.exp(-2 * ka);
    const alpha = (k * k - kappa * kappa) / (2 * k * kappa);
    const denomFactored: Complex = {
      re: 1 + expNeg2Ka,
      im: -alpha * (1 - expNeg2Ka),
    };
    const tScaled = cDiv({ re: 2, im: 0 }, denomFactored); // = t * e^{ika} * e^{ka}

    const halfPlus = { re: 0.5, im: (0.5 * k) / kappa };
    const halfMinus = { re: 0.5, im: (-0.5 * k) / kappa };

    // C * e^{kappa*x} = halfPlus * tScaled * e^{-kappa*(2a - x)}
    // D * e^{-kappa*x} = halfMinus * tScaled * e^{-kappa*x}
    const decayC = Math.exp(-kappa * (2 * a - xMeters));
    const decayD = Math.exp(-kappa * xMeters);

    const termCBase = cMul(halfPlus, tScaled);
    const termDBase = cMul(halfMinus, tScaled);

    const termC: Complex = { re: termCBase.re * decayC, im: termCBase.im * decayC };
    const termD: Complex = { re: termDBase.re * decayD, im: termDBase.im * decayD };

    const psi = cAdd(termC, termD);
    const dPsiDx: Complex = {
      re: kappa * (termC.re - termD.re),
      im: kappa * (termC.im - termD.im),
    };
    return {
      psi,
      dPsiDx,
      incident: { re: 0, im: 0 },
      reflected: { re: 0, im: 0 },
    };
  }

  // Above barrier: E > V0
  const kPrime = sol.kappaOrKPrime;
  const tEika = cMul(sol.tAmplitude, cExpI(k * a));
  const halfPlus: Complex = { re: 0.5 + (0.5 * k) / kPrime, im: 0 };
  const halfMinus: Complex = { re: 0.5 - (0.5 * k) / kPrime, im: 0 };
  const C = cMul(halfPlus, cMul(tEika, cExpI(-kPrime * a)));
  const D = cMul(halfMinus, cMul(tEika, cExpI(kPrime * a)));

  const termC = cMul(C, cExpI(kPrime * xMeters));
  const termD = cMul(D, cExpI(-kPrime * xMeters));
  const psi = cAdd(termC, termD);
  const dPsiDx = cAdd(
    cMul({ re: 0, im: kPrime }, termC),
    cMul({ re: 0, im: -kPrime }, termD)
  );
  return {
    psi,
    dPsiDx,
    incident: { re: 0, im: 0 },
    reflected: { re: 0, im: 0 },
  };
}

/**
 * Solves the 1D rectangular barrier scattering problem analytically with
 * numerically stable (overflow-free) expressions across all regimes.
 */
export function solveRectangularBarrier(
  params: TunnelingParameters
): TunnelingSolution {
  validateTunnelingParameters(params);
  const { energyJ: E, barrierHeightJ: V0, barrierWidthMeters: a, massKg: m } = params;

  const k = Math.sqrt(2 * m * E) / HBAR_SI;
  const incidentFlux = (HBAR_SI * k) / m;

  // Special case: V0 = 0 (free particle)
  if (V0 === 0) {
    return {
      regime: 'zero-barrier',
      kOutside: k,
      kappaOrKPrime: 0,
      transmissionCoeff: 1,
      reflectionCoeff: 0,
      rAmplitude: { re: 0, im: 0 },
      tAmplitude: { re: 1, im: 0 },
      incidentFlux,
      reflectedFluxMag: 0,
      transmittedFlux: incidentFlux,
      numericalFluxRatio: 1,
    };
  }

  // Treat |E - V0| <= 1e-12 * V0 analytically as E = V0 critical limit
  const relDiff = Math.abs(E - V0) / V0;
  let regime: ScatteringRegime;
  let kappaOrKPrime = 0;
  let rAmplitude: Complex;
  let tAmplitude: Complex;
  let T: number;
  let R: number;

  if (relDiff <= 1e-12) {
    regime = 'critical-edge';
    const halfKa = 0.5 * k * a;
    const denom: Complex = { re: 1, im: -halfKa };
    const tEika = cDiv({ re: 1, im: 0 }, denom);
    tAmplitude = cMul(tEika, cExpI(-k * a));
    rAmplitude = cDiv({ re: 0, im: -halfKa }, denom);
    T = 1 / (1 + halfKa * halfKa);
    R = (halfKa * halfKa) / (1 + halfKa * halfKa);
  } else if (E < V0) {
    regime = 'below-barrier';
    const kappa = Math.sqrt(2 * m * (V0 - E)) / HBAR_SI;
    kappaOrKPrime = kappa;
    const ka = kappa * a;

    // Overflow-free reflection & transmission using e^{-2*kappa*a}
    const expNeg2Ka = Math.exp(-2 * ka);
    const alpha = (k * k - kappa * kappa) / (2 * k * kappa);
    const beta = (k * k + kappa * kappa) / (2 * k * kappa);

    const denomFactored: Complex = {
      re: 1 + expNeg2Ka,
      im: -alpha * (1 - expNeg2Ka),
    };
    const rNumerFactored: Complex = {
      re: 0,
      im: -beta * (1 - expNeg2Ka),
    };
    rAmplitude = cDiv(rNumerFactored, denomFactored);

    // t = 2 * e^{-ka} * e^{-ika} / denomFactored
    const tMagCoeff = 2 * Math.exp(-ka);
    const tEika = cDiv({ re: tMagCoeff, im: 0 }, denomFactored);
    tAmplitude = cMul(tEika, cExpI(-k * a));

    // Analytical transmission formula: T = 1 / [1 + V0^2 * sinh^2(ka) / (4*E*(V0 - E))]
    // Evaluated via e^{-ka} to prevent sinh overflow when ka > 350
    if (ka > 350) {
      T = 0;
    } else {
      const denomAbs2 = cAbs2(denomFactored);
      T = Math.min(1, Math.max(0, (4 * Math.exp(-2 * ka)) / denomAbs2));
    }
    R = Math.min(1, Math.max(0, cAbs2(rAmplitude)));
  } else {
    regime = 'above-barrier';
    const kPrime = Math.sqrt(2 * m * (E - V0)) / HBAR_SI;
    kappaOrKPrime = kPrime;

    const sinKpA = Math.sin(kPrime * a);
    const cosKpA = Math.cos(kPrime * a);
    const alpha = (k * k + kPrime * kPrime) / (2 * k * kPrime);
    const beta = (k * k - kPrime * kPrime) / (2 * k * kPrime);

    const denom: Complex = {
      re: cosKpA,
      im: -alpha * sinKpA,
    };
    const tEika = cDiv({ re: 1, im: 0 }, denom);
    tAmplitude = cMul(tEika, cExpI(-k * a));
    rAmplitude = cDiv({ re: 0, im: -beta * sinKpA }, denom);

    T = Math.min(1, Math.max(0, cAbs2(tAmplitude)));
    R = Math.min(1, Math.max(0, cAbs2(rAmplitude)));
  }

  const partialSol: TunnelingSolution = {
    regime,
    kOutside: k,
    kappaOrKPrime,
    transmissionCoeff: T,
    reflectionCoeff: R,
    rAmplitude,
    tAmplitude,
    incidentFlux,
    reflectedFluxMag: incidentFlux * R,
    transmittedFlux: incidentFlux * T,
    numericalFluxRatio: T,
  };

  // Independent numerical probability-current verification in transmitted region x > a:
  // J(x) = (hbar/m) * Im(psi* * dpsi/dx)
  const xProbe = a + 0.15 * NM_TO_METERS;
  const h = Math.min(a * 1e-4, 1e-14);
  const left = evaluateScatteringWavefunction(xProbe - h, params, partialSol).psi;
  const center = evaluateScatteringWavefunction(xProbe, params, partialSol).psi;
  const right = evaluateScatteringWavefunction(xProbe + h, params, partialSol).psi;
  const dPsiApprox: Complex = {
    re: (right.re - left.re) / (2 * h),
    im: (right.im - left.im) / (2 * h),
  };
  const imProd = center.re * dPsiApprox.im - center.im * dPsiApprox.re;
  const jNumerical = (HBAR_SI / m) * imProd;

  return {
    ...partialSol,
    numericalFluxRatio: Math.min(1, Math.max(0, jNumerical / incidentFlux)),
  };
}

/**
 * Samples the stationary scattering wavefunction and probability density across
 * [xMinNm, xMaxNm] with the barrier located at [0, barrierWidthNm].
 */
export function sampleTunnelingProfile(
  params: TunnelingParameters,
  xMinNm: number = -1.5,
  xMaxNm: number = 2.5,
  numPoints: number = 320
): { solution: TunnelingSolution; samples: TunnelingSamplePoint[] } {
  const solution = solveRectangularBarrier(params);
  const count = Math.max(40, Math.round(numPoints));
  const samples: TunnelingSamplePoint[] = [];
  const v0Ev = params.barrierHeightJ / ELEMENTARY_CHARGE_C;
  const widthNm = params.barrierWidthMeters / NM_TO_METERS;

  for (let i = 0; i <= count; i++) {
    const xNm = xMinNm + (i / count) * (xMaxNm - xMinNm);
    const xMeters = xNm * NM_TO_METERS;
    const { psi, incident, reflected } = evaluateScatteringWavefunction(
      xMeters,
      params,
      solution
    );
    samples.push({
      xMeters,
      xNm,
      potentialEv: xNm >= 0 && xNm <= widthNm ? v0Ev : 0,
      psiReal: psi.re,
      psiImag: psi.im,
      probabilityDensity: cAbs2(psi),
      incidentReal: incident.re,
      reflectedReal: reflected.re,
    });
  }

  return { solution, samples };
}

export function createElectronTunnelingParams(
  energyEv: number,
  barrierHeightEv: number,
  barrierWidthNm: number,
  massMultiplierMe: number = 1
): TunnelingParameters {
  return {
    energyJ: energyEv * ELEMENTARY_CHARGE_C,
    barrierHeightJ: barrierHeightEv * ELEMENTARY_CHARGE_C,
    barrierWidthMeters: barrierWidthNm * NM_TO_METERS,
    massKg: massMultiplierMe * ELECTRON_MASS_KG,
  };
}
