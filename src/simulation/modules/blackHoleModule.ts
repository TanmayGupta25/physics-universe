import { BlackHolePrototypeScene } from '../../rendering/scenes/BlackHolePrototypeScene';
import type { SimulationModuleDefinition } from '../types';

export const blackHoleModule: SimulationModuleDefinition = {
  id: 'black-holes-gr',
  title: 'Black Holes & General Relativity',
  shortTitle: 'Black Holes & GR',
  domain: 'Relativistic Astrophysics',
  status: 'prototype',
  scientificClassification: 'conceptual-visualization',
  classificationNote:
    'Visual Prototype: This initial demonstration renders a procedural accretion disk, Fresnel photon-ring halo, and spatial reference grid. Relativistic geodesic ray-tracing and Kerr metric solvers are planned for a future milestone.',
  shortExplanation:
    'Visual prototype illustrating the spatial scale and morphology of a black hole environment—event horizon, photon sphere halo, accretion disk, and equatorial reference frame. Reference radii in the information panel are computed from the Schwarzschild metric.',
  parameters: [
    {
      id: 'massSolar',
      label: 'Reference Mass',
      description: 'Sets Schwarzschild reference radii and illustrative horizon scale.',
      unit: 'M☉',
      type: 'number',
      min: 1,
      max: 100,
      step: 1,
      defaultValue: 10,
      group: 'primary',
    },
    {
      id: 'spinRate',
      label: 'Visual Swirl Rate',
      description: 'Controls procedural angular velocity of the illustrative accretion disk.',
      unit: '×',
      type: 'number',
      min: 0.1,
      max: 2.5,
      step: 0.05,
      defaultValue: 0.65,
      group: 'primary',
    },
    {
      id: 'diskIntensity',
      label: 'Accretion Luminance',
      description: 'Adjusts emissive intensity of the procedural plasma disk.',
      unit: 'rel',
      type: 'number',
      min: 0.3,
      max: 2.0,
      step: 0.05,
      defaultValue: 1.15,
      group: 'primary',
    },
    {
      id: 'starDensity',
      label: 'Starfield Density',
      description: 'Controls background stellar density for visual clarity.',
      unit: 'rel',
      type: 'number',
      min: 0.2,
      max: 1.5,
      step: 0.1,
      defaultValue: 1.0,
      group: 'advanced',
    },
    {
      id: 'showPolarJets',
      label: 'Polar Jet Aura',
      description: 'Toggles illustrative polar outflow cones along the spin axis.',
      type: 'boolean',
      defaultValue: true,
      group: 'advanced',
    },
  ],
  equations: [
    {
      id: 'schwarzschild-radius',
      label: 'Schwarzschild Radius (Reference)',
      latex: 'r_s = \\frac{2GM}{c^2}',
      description:
        'Characteristic radius of a non-rotating, uncharged black hole event horizon.',
    },
    {
      id: 'photon-sphere',
      label: 'Photon Sphere (Schwarzschild)',
      latex: 'r_{\\text{ph}} = \\frac{3}{2} r_s = \\frac{3GM}{c^2}',
      description: 'Unstable circular null-geodesic orbit for photons in Schwarzschild spacetime.',
    },
    {
      id: 'isco',
      label: 'Innermost Stable Circular Orbit',
      latex: 'r_{\\text{ISCO}} = 3 r_s = \\frac{6GM}{c^2}',
      description: 'Inner edge of stable circular timelike orbits around a non-rotating mass.',
    },
  ],
  controls: {
    supportsPlayPause: true,
    supportsReset: true,
    supportsSpeedControl: true,
    minSpeed: 0.25,
    maxSpeed: 4,
    defaultSpeed: 1,
  },
  scientificAssumptions: [
    '3D rendering uses procedural GLSL shaders and a Fresnel halo; it is NOT a general-relativistic ray-traced Kerr/Schwarzschild solver.',
    'Reference radii (r_s, r_ph, r_ISCO) assume an isolated, non-rotating (a = 0), uncharged Schwarzschild mass.',
    'Accretion disk temperature gradient is illustrative and does not solve magnetohydrodynamic (GRMHD) equations.',
  ],
  unitsSummary: 'Mass in solar masses (M☉); reference radii in kilometers (km); visual scene in normalized model units.',
  diagnosticsPlaceholder:
    'Future diagnostics will report null-geodesic integration residuals, redshift maps, and frame-dragging precession rates.',
  cameraPreset: {
    position: [7.5, 4.2, 10.5],
    target: [0, 0, 0],
    fov: 45,
  },
  selectableObjects: [
    {
      id: 'event-horizon',
      name: 'Event Horizon (Visual Prototype)',
      category: 'Spacetime Boundary',
      summary: 'Central absorbing sphere representing the causal boundary at r = r_s.',
      physicalNotes:
        'In general relativity, no future-directed null or timelike curve can escape from inside r_s.',
    },
    {
      id: 'photon-ring',
      name: 'Photon Ring Halo (Illustrative)',
      category: 'Optical Signature',
      summary: 'Fresnel rim shader approximating the luminous ring near the photon sphere.',
      physicalNotes:
        'A validated ray-traced model would integrate null geodesics through curved spacetime.',
    },
    {
      id: 'accretion-disk',
      name: 'Accretion Disk (Procedural)',
      category: 'Astrophysical Plasma',
      summary: 'Differentially swirling procedural plasma band with radial color gradient.',
      physicalNotes:
        'Real disks exhibit relativistic Doppler beaming, gravitational redshift, and MRI turbulence.',
    },
    {
      id: 'reference-grid',
      name: 'Equatorial Reference Frame',
      category: 'Coordinate System',
      summary: 'Polar rings and Cartesian grid providing spatial orientation in the 3D viewport.',
      physicalNotes:
        'Future spacetime embedding diagrams will deform this grid according to the spatial metric.',
    },
  ],
  visualizationComponent: BlackHolePrototypeScene,
};
