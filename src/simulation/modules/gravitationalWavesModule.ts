import type { SimulationModuleDefinition } from '../types';

export const gravitationalWavesModule: SimulationModuleDefinition = {
  id: 'gravitational-waves',
  title: 'Gravitational Waves Laboratory',
  shortTitle: 'Gravitational Waves',
  domain: 'Relativistic Astrophysics',
  status: 'implemented',
  scientificClassification: 'simplified-model',
  classificationNote:
    'Leading-order (0PN) quadrupole inspiral approximation up to the Schwarzschild ISCO frequency. Does not include full numerical-relativity merger/ringdown or real LIGO/Virgo/KAGRA strain data.',
  shortExplanation:
    'Explore compact binary inspiral (BBH, BNS, NS–BH), chirp mass scaling, orbital decay, and quadrupole gravitational-wave polarizations h₊ and h×.',
  equations: [
    {
      id: 'gw-chirp-mass',
      label: 'Chirp Mass',
      latex: '\\mathcal{M}_c = \\frac{(m_1 m_2)^{3/5}}{(m_1 + m_2)^{1/5}}',
      description: 'Mass combination governing leading-order inspiral frequency and amplitude evolution.',
    },
    {
      id: 'gw-strain',
      label: 'Quadrupole Strain Amplitude',
      latex: 'h_0(f) = \\frac{4}{d_L}\\left(\\frac{G\\mathcal{M}_c}{c^2}\\right)^{5/3}\\left(\\frac{\\pi f_{\\text{GW}}}{c}\\right)^{2/3}',
      description: 'Characteristic gravitational-wave strain at luminosity distance d_L and GW frequency f_GW.',
    },
    {
      id: 'gw-isco',
      label: 'ISCO Frequency',
      latex: 'f_{\\text{ISCO}} = \\frac{c^3}{6^{3/2}\\pi G (m_1 + m_2)}',
      description: 'Schwarzschild test-mass innermost stable circular orbit frequency marking the end of inspiral.',
    },
  ],
  scientificAssumptions: [
    'Quasi-circular inspiral driven by leading-order quadrupole radiation reaction (0PN).',
    'Orbital separation uses Keplerian relation r = [GM / (π f_GW)²]^(1/3) up to f_ISCO.',
    'Cosmological redshift on chirp mass is neglected; luminosity distance d_L scales strain directly.',
  ],
  unitsSummary: 'Masses in M☉, distance in Mpc, frequency in Hz, strain h dimensionless (~10⁻²¹).',
  diagnosticsPlaceholder: 'Chirp mass, ISCO frequency, inspiral duration, peak strain, and GW luminosity.',
  parameters: [],
  controls: {
    supportsPlayPause: true,
    supportsReset: true,
    supportsSpeedControl: true,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  cameraPreset: { position: [0, 0, 10], target: [0, 0, 0], fov: 45 },
  selectableObjects: [],
};
