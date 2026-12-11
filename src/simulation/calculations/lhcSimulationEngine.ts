/**
 * Large Hadron Collider (LHC) Educational Simulation Engine.
 *
 * Scientific reference values (CERN):
 * - Ring circumference: 26.659 km (~27 km)
 * - Superconducting magnet temperature: ~1.9 K (superfluid helium)
 * - Operating scenarios: Run 1 (4.0 TeV/beam, 8 TeV CoM), Run 2 (6.5 TeV/beam, 13 TeV CoM),
 *   Run 3 (6.8 TeV/beam, 13.6 TeV CoM)
 * - Relativistic invariant mass: M = sqrt((sum E)^2 - |sum p|^2) in natural units (c = 1, GeV)
 *
 * All collision events and particle tracks are illustrative/simulated educational representations.
 */

export type LhcViewMode = 'overview' | 'beams' | 'detector' | 'collision' | 'higgs';
export type LhcScenarioId = 'run1-2012' | 'run2' | 'run3';
export type LhcDecayChannelId = 'h-gamma-gamma' | 'h-zz-4l' | 'background-qcd';

export type LhcComponentId =
  | 'dipole-magnets'
  | 'quadrupole-magnets'
  | 'rf-cavities'
  | 'cryogenics'
  | 'beam-pipes'
  | 'injection-extraction'
  | 'interaction-point';

export type LhcDetectorLayerId =
  | 'beam-pipe'
  | 'inner-tracker'
  | 'ecal'
  | 'hcal'
  | 'solenoid'
  | 'muon-system'
  | 'outer-structure';

export interface LhcScenarioSpec {
  id: LhcScenarioId;
  label: string;
  period: string;
  beamEnergyTeV: number;
  centerOfMassTeV: number;
  dipoleFieldT: number;
  note: string;
}

export const LHC_SCENARIOS: Record<LhcScenarioId, LhcScenarioSpec> = {
  'run1-2012': {
    id: 'run1-2012',
    label: 'Run 1 (2012 Discovery)',
    period: '2012',
    beamEnergyTeV: 4.0,
    centerOfMassTeV: 8.0,
    dipoleFieldT: 4.76,
    note: '2012 Higgs boson discovery operating energy (4.0 TeV per proton beam, √s = 8 TeV).',
  },
  run2: {
    id: 'run2',
    label: 'Run 2 (2015–2018)',
    period: '2015–2018',
    beamEnergyTeV: 6.5,
    centerOfMassTeV: 13.0,
    dipoleFieldT: 7.74,
    note: 'LHC Run 2 energy (6.5 TeV per beam, √s = 13 TeV).',
  },
  run3: {
    id: 'run3',
    label: 'Run 3 (2022–Present)',
    period: '2022–Present',
    beamEnergyTeV: 6.8,
    centerOfMassTeV: 13.6,
    dipoleFieldT: 8.09,
    note: 'LHC Run 3 energy (6.8 TeV per beam, √s = 13.6 TeV).',
  },
};

export interface LhcComponentInfo {
  id: LhcComponentId;
  name: string;
  purpose: string;
  operatingPrinciple: string;
  referenceSpec: string;
}

export const LHC_COMPONENTS: Record<LhcComponentId, LhcComponentInfo> = {
  'dipole-magnets': {
    id: 'dipole-magnets',
    name: 'Superconducting Dipole Magnets',
    purpose: 'Bend the two counter-rotating proton beams around the ~27 km circular tunnel.',
    operatingPrinciple:
      'NbTi superconducting coils carry ~11,850 A (at 7 TeV design) to generate up to ~8.3 T vertical magnetic fields with zero electrical resistance.',
    referenceSpec: '1,232 main dipoles cooled to ~1.9 K',
  },
  'quadrupole-magnets': {
    id: 'quadrupole-magnets',
    name: 'Quadrupole Focusing Magnets',
    purpose: 'Focus and squeeze proton bunches so they stay tight and collide with high luminosity.',
    operatingPrinciple:
      'Four-pole magnetic gradients focus the beam in one transverse plane while defocusing in the orthogonal plane; alternating gradients produce net focusing.',
    referenceSpec: '392 main quadrupoles + inner-triplet final focus',
  },
  'rf-cavities': {
    id: 'rf-cavities',
    name: 'Radiofrequency (RF) Accelerating Cavities',
    purpose: 'Accelerate protons to multi-TeV energy and keep bunches synchronized.',
    operatingPrinciple:
      'Oscillating 400 MHz electromagnetic fields inside superconducting niobium cavities transfer energy to protons on each pass.',
    referenceSpec: '8 cavities per beam (2 MV per cavity)',
  },
  cryogenics: {
    id: 'cryogenics',
    name: 'Cryogenic Cooling Infrastructure',
    purpose: 'Maintain superconducting magnets below their critical temperature.',
    operatingPrinciple:
      'Superfluid helium-4 at ~1.9 K (-271.3 °C) removes heat efficiently, colder than outer space (~2.7 K).',
    referenceSpec: '~1.9 K superfluid He distribution',
  },
  'beam-pipes': {
    id: 'beam-pipes',
    name: 'Ultrahigh Vacuum Beam Pipes',
    purpose: 'Provide twin isolated paths for counter-rotating proton beams.',
    operatingPrinciple:
      'Ultrahigh vacuum (~10⁻¹⁰ mbar) minimizes collisions with residual gas molecules so beams can circulate for hours.',
    referenceSpec: 'Twin beam pipes in shared magnet cryostat',
  },
  'injection-extraction': {
    id: 'injection-extraction',
    name: 'Injection & Beam-Dump Extraction',
    purpose: 'Inject 450 GeV protons from the SPS and safely extract beams at run end.',
    operatingPrinciple:
      'Fast kicker and septum magnets steer incoming bunches into the LHC ring or divert full-energy beams onto graphite absorbers.',
    referenceSpec: '450 GeV injection from Super Proton Synchrotron',
  },
  'interaction-point': {
    id: 'interaction-point',
    name: 'Collision Point (ATLAS-Inspired IP)',
    purpose: 'Bring opposing focused proton bunches into head-on crossing inside the detector.',
    operatingPrinciple:
      'Bunches cross every ~25 ns; only a tiny fraction of collisions produce rare heavy bosons such as the Higgs.',
    referenceSpec: '4 major interaction points (ATLAS, CMS, ALICE, LHCb)',
  },
};

export interface LhcDetectorLayerInfo {
  id: LhcDetectorLayerId;
  name: string;
  measures: string;
  identifies: string;
  principle: string;
}

export const LHC_DETECTOR_LAYERS: ReadonlyArray<LhcDetectorLayerInfo> = [
  {
    id: 'beam-pipe',
    name: 'Beam Pipe & Interaction Point',
    measures: 'Houses the ultrahigh-vacuum crossing point.',
    identifies: 'Defines the primary collision vertex.',
    principle: 'Thin beryllium wall minimizes scattering before particles enter the tracker.',
  },
  {
    id: 'inner-tracker',
    name: 'Inner Tracking Detector',
    measures: 'Curved 3D trajectories (hits) of charged particles.',
    identifies: 'Electrons, pions, protons, and muons (neutral particles leave no track).',
    principle: 'Lorentz force in the axial magnetic field bends charged tracks; curvature gives momentum.',
  },
  {
    id: 'ecal',
    name: 'Electromagnetic Calorimeter (ECAL)',
    measures: 'Total energy deposited by electromagnetic showers.',
    identifies: 'Photons (γ) and electrons/positrons (e±).',
    principle: 'Photons have no inner-tracker track but deposit a sharp energy cluster in the ECAL.',
  },
  {
    id: 'hcal',
    name: 'Hadronic Calorimeter (HCAL)',
    measures: 'Energy of strongly interacting particles.',
    identifies: 'Pions, kaons, protons, and neutrons (jets).',
    principle: 'Dense absorber + active sampling layers stop hadrons via nuclear interactions.',
  },
  {
    id: 'solenoid',
    name: 'Superconducting Solenoid Magnet',
    measures: 'Does not detect particles directly; bends charged trajectories.',
    identifies: 'Enables charge-sign and transverse-momentum measurement.',
    principle: 'Produces an axial magnetic field (~2–4 T class in ATLAS/CMS designs).',
  },
  {
    id: 'muon-system',
    name: 'Muon Detection System',
    measures: 'Tracks of minimum-ionizing particles escaping the calorimeters.',
    identifies: 'Muons (μ±).',
    principle: 'Muons penetrate the ECAL and HCAL with minimal energy loss, reaching outer chambers.',
  },
  {
    id: 'outer-structure',
    name: 'Outer Detector Structure & Toroid Frame',
    measures: 'Structural support and outer magnetic return/toroid framing.',
    identifies: 'Frames the multi-layer cylindrical ATLAS-inspired architecture.',
    principle: 'Encloses the detector cavern and aligns outer muon stations.',
  },
];

export const COLLISION_STAGES = [
  {
    stage: 1,
    id: 'beam-approach',
    title: 'Stage 1: Beam Approach',
    description:
      'Two counter-rotating proton bunches travel through separate ultrahigh-vacuum beam pipes toward the interaction point.',
  },
  {
    stage: 2,
    id: 'collision',
    title: 'Stage 2: Proton Bunch Crossing',
    description:
      'The focused bunches cross head-on at the interaction point. Protons are composite systems of quarks and gluons (shown schematically).',
  },
  {
    stage: 3,
    id: 'parton-interaction',
    title: 'Stage 3: Parton Hard Interaction',
    description:
      'At TeV energies, individual constituent partons (gluons or quarks) undergo the hard scattering interaction rather than the protons as solid spheres.',
  },
  {
    stage: 4,
    id: 'particle-production',
    title: 'Stage 4: Particle Production',
    description:
      'Energy from the hard interaction produces outgoing particles with particle-specific momenta, charges, and trajectories.',
  },
  {
    stage: 5,
    id: 'detector-response',
    title: 'Stage 5: Detector Layer Response',
    description:
      'Charged tracks curve in the tracker, photons/electrons shower in the ECAL, hadrons deposit energy in the HCAL, and muons reach the outer muon chambers.',
  },
  {
    stage: 6,
    id: 'event-interpretation',
    title: 'Stage 6: Event Interpretation',
    description:
      'Reconstructed tracks and calorimeter clusters are combined to infer short-lived parent candidates (such as H → γγ or H → ZZ* → 4ℓ).',
  },
] as const;

export const HIGGS_DISCOVERY_STEPS = [
  {
    step: 1,
    title: 'Step 1 — Proton–Proton Collisions',
    summary:
      'High-energy proton bunches collide millions of times per second inside ATLAS and CMS. Most collisions produce ordinary QCD jets, not Higgs bosons.',
  },
  {
    step: 2,
    title: 'Step 2 — Rare Higgs Production',
    summary:
      'A Higgs boson is produced in only a tiny fraction of collisions (roughly 1 in ~10⁹ inelastic pp collisions at Run 1 energies).',
  },
  {
    step: 3,
    title: 'Step 3 — Rapid Decay (~10⁻²² s)',
    summary:
      'The Higgs boson decays almost instantaneously (τ ≈ 1.6 × 10⁻²² s) before reaching even the innermost detector wall, so it is never observed directly as a track.',
  },
  {
    step: 4,
    title: 'Step 4 — Discovery Decay Channels',
    summary:
      'Physicists search for clean final states such as H → γγ (two high-energy ECAL photons) and H → ZZ* → 4ℓ (four charged leptons: electrons or muons).',
  },
  {
    step: 5,
    title: 'Step 5 — Invariant Mass Reconstruction',
    summary:
      'Using conservation of 4-momentum, M_inv = √((ΣE_i)² − |Σp_i|²) reconstructs the parent mass peak near 125 GeV/c² from the measured decay products.',
  },
  {
    step: 6,
    title: 'Step 6 — Statistical Discovery (July 2012)',
    summary:
      'On 4 July 2012, ATLAS and CMS announced a 5σ statistical excess over expected background across many collected events—not from any single collision.',
  },
] as const;

export interface FourMomentum {
  particleLabel: string;
  species: 'photon' | 'electron' | 'muon' | 'hadron';
  charge: -1 | 0 | 1;
  energyGeV: number;
  pxGeV: number;
  pyGeV: number;
  pzGeV: number;
  color: string;
}

export interface SimulatedLhcEvent {
  channelId: LhcDecayChannelId;
  title: string;
  isIllustrativeSynthetic: true;
  summary: string;
  products: FourMomentum[];
  invariantMassGeV: number;
}

/**
 * Exact relativistic invariant mass M = sqrt((sum E)^2 - |sum p|^2) in GeV/c^2.
 */
export function computeInvariantMassGeV(products: ReadonlyArray<FourMomentum>): number {
  if (products.length === 0) return 0;
  let sumE = 0;
  let sumPx = 0;
  let sumPy = 0;
  let sumPz = 0;
  for (const p of products) {
    sumE += p.energyGeV;
    sumPx += p.pxGeV;
    sumPy += p.pyGeV;
    sumPz += p.pzGeV;
  }
  const m2 = sumE * sumE - (sumPx * sumPx + sumPy * sumPy + sumPz * sumPz);
  return Math.sqrt(Math.max(0, m2));
}

export function getSimulatedLhcEvent(channelId: LhcDecayChannelId): SimulatedLhcEvent {
  if (channelId === 'h-gamma-gamma') {
    // Two massless photons (E = |p|) whose invariant mass reconstructs ~125.2 GeV/c^2
    const p1 = { x: 48.0, y: 40.2, z: 10.0 };
    const p2 = { x: -48.0, y: -40.2, z: 10.0 };
    const e1 = Math.hypot(p1.x, p1.y, p1.z);
    const e2 = Math.hypot(p2.x, p2.y, p2.z);
    const products: FourMomentum[] = [
      {
        particleLabel: 'γ₁ (ECAL Photon)',
        species: 'photon',
        charge: 0,
        energyGeV: e1,
        pxGeV: p1.x,
        pyGeV: p1.y,
        pzGeV: p1.z,
        color: '#fbbf24',
      },
      {
        particleLabel: 'γ₂ (ECAL Photon)',
        species: 'photon',
        charge: 0,
        energyGeV: e2,
        pxGeV: p2.x,
        pyGeV: p2.y,
        pzGeV: p2.z,
        color: '#fbbf24',
      },
    ];
    return {
      channelId,
      title: 'Illustrative H → γγ Candidate',
      isIllustrativeSynthetic: true,
      summary:
        'Simulated diphoton event: two neutral photons leave no inner-tracker curves and deposit symmetric electromagnetic clusters in the ECAL.',
      products,
      invariantMassGeV: computeInvariantMassGeV(products),
    };
  }

  if (channelId === 'h-zz-4l') {
    // Four charged leptons (e+ e- mu+ mu-) with total invariant mass ~125.3 GeV/c^2
    const products: FourMomentum[] = [
      {
        particleLabel: 'e⁻ (ECAL + Tracker)',
        species: 'electron',
        charge: -1,
        energyGeV: 44.1,
        pxGeV: 35.0,
        pyGeV: 25.5,
        pzGeV: 8.3,
        color: '#38bdf8',
      },
      {
        particleLabel: 'e⁺ (ECAL + Tracker)',
        species: 'electron',
        charge: 1,
        energyGeV: 43.2,
        pxGeV: -34.0,
        pyGeV: -25.0,
        pzGeV: 8.1,
        color: '#7dd3fc',
      },
      {
        particleLabel: 'μ⁻ (Muon Chamber)',
        species: 'muon',
        charge: -1,
        energyGeV: 19.4,
        pxGeV: -12.0,
        pyGeV: 14.2,
        pzGeV: -5.5,
        color: '#f472b6',
      },
      {
        particleLabel: 'μ⁺ (Muon Chamber)',
        species: 'muon',
        charge: 1,
        energyGeV: 18.8,
        pxGeV: 11.0,
        pyGeV: -14.7,
        pzGeV: -4.2,
        color: '#f9a8d4',
      },
    ];
    return {
      channelId,
      title: 'Illustrative H → ZZ* → e⁺e⁻μ⁺μ⁻ Candidate',
      isIllustrativeSynthetic: true,
      summary:
        'Simulated four-lepton ("golden channel") event: electrons curve in the tracker and stop in the ECAL; muons penetrate through to the outer muon system.',
      products,
      invariantMassGeV: computeInvariantMassGeV(products),
    };
  }

  // Non-resonant background event (ordinary QCD hadrons + soft track)
  const products: FourMomentum[] = [
    {
      particleLabel: 'π⁺ (HCAL Hadron)',
      species: 'hadron',
      charge: 1,
      energyGeV: 24.0,
      pxGeV: 18.0,
      pyGeV: 14.5,
      pzGeV: 6.4,
      color: '#34d399',
    },
    {
      particleLabel: 'π⁻ (HCAL Hadron)',
      species: 'hadron',
      charge: -1,
      energyGeV: 21.5,
      pxGeV: -16.5,
      pyGeV: -12.0,
      pzGeV: 6.8,
      color: '#6ee7b7',
    },
  ];
  return {
    channelId,
    title: 'Illustrative Non-Higgs QCD Background',
    isIllustrativeSynthetic: true,
    summary:
      'Typical non-Higgs proton-proton collision producing charged hadrons (pions) that deposit energy in the HCAL.',
    products,
    invariantMassGeV: computeInvariantMassGeV(products),
  };
}

export interface LhcMetrics {
  beamEnergyGeV: number;
  centerOfMassGeV: number;
  lorentzGamma: number;
  revolutionFreqKHz: number;
  dipoleFieldT: number;
}

export function computeLhcBeamMetrics(scenarioId: LhcScenarioId): LhcMetrics {
  const spec = LHC_SCENARIOS[scenarioId];
  const protonMassGeV = 0.938272088;
  const beamEnergyGeV = spec.beamEnergyTeV * 1000;
  const lorentzGamma = beamEnergyGeV / protonMassGeV;
  const cKmS = 299792.458;
  const circumferenceKm = 26.659;
  const beta = Math.sqrt(1 - 1 / (lorentzGamma * lorentzGamma));
  const revolutionFreqKHz = (beta * cKmS) / circumferenceKm / 1000;

  return {
    beamEnergyGeV,
    centerOfMassGeV: spec.centerOfMassTeV * 1000,
    lorentzGamma,
    revolutionFreqKHz,
    dipoleFieldT: spec.dipoleFieldT,
  };
}

export interface LhcActivitySpec {
  id: string;
  title: string;
  instruction: string;
  principle: string;
}

export const LHC_GUIDED_ACTIVITIES: ReadonlyArray<LhcActivitySpec> = [
  {
    id: 'act-magnets',
    title: '1. Magnet Roles',
    instruction: 'Switch to Beam & Magnets and select both Dipole and Quadrupole magnets.',
    principle: 'Dipoles steer the circular orbit; quadrupoles focus bunches to maximize collision rate.',
  },
  {
    id: 'act-beam-trace',
    title: '2. Trace Opposing Beams',
    instruction: 'Enable both beam visibility and direction indicators in the Beams view.',
    principle: 'Two counter-rotating beams share magnet cryostats but travel in separate ultrahigh-vacuum pipes.',
  },
  {
    id: 'act-detector-layers',
    title: '3. Detector Architecture',
    instruction: 'Open Detector Cutaway, toggle Exploded View, and inspect ECAL, HCAL, and Muon chambers.',
    principle: 'Different particle species leave unique signatures across layered sub-detectors.',
  },
  {
    id: 'act-photon-vs-muon',
    title: '4. Photon vs. Muon Signature',
    instruction: 'Compare H → γγ (neutral photons in ECAL) with H → ZZ* → 4ℓ (penetrating muons).',
    principle: 'Photons leave no inner-tracker curve and stop in ECAL; muons curve and reach outer chambers.',
  },
  {
    id: 'act-collision-stages',
    title: '5. 6-Stage Collision Sequence',
    instruction: 'Step through Stages 1–6 in the Collision view.',
    principle: 'Hard collisions occur between constituent partons (quarks/gluons), not solid proton spheres.',
  },
  {
    id: 'act-higgs-2gamma',
    title: '6. Inspect H → γγ',
    instruction: 'Open Higgs Discovery and select the H → γγ decay channel.',
    principle: 'Short-lived Higgs bosons (~10⁻²² s) are inferred from decay products, never tracked directly.',
  },
  {
    id: 'act-higgs-4l',
    title: '7. Inspect H → ZZ* → 4ℓ & Mass',
    instruction: 'Select H → ZZ* → 4ℓ and inspect the reconstructed invariant mass (~125 GeV/c²).',
    principle: '4-momentum conservation yields an invariant mass peak near 125 GeV/c² over background.',
  },
];
