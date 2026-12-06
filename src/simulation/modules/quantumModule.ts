import type { SimulationModuleDefinition } from '../types';

export const quantumModule: SimulationModuleDefinition = {
  id: 'quantum-mechanics',
  title: 'Quantum Mechanics',
  shortTitle: 'Quantum Mechanics',
  domain: 'Quantum Physics',
  status: 'implemented',
  scientificClassification: 'scientifically-calculated',
  classificationNote:
    'Analytical & Numerical Quantum Models: Infinite Well (Exp A), Barrier Tunnelling (Exp B), Double-Slit (Exp C), and Harmonic Oscillator (Exp E) use exact analytical expressions (with independent numerical diagnostics). Wavepacket Dynamics (Exp D) is a numerical 2nd-order Strang Split-Operator Fourier TDSE solver.',
  shortExplanation:
    'Explore bound states (Exp A), tunnelling (Exp B), double-slit interference (Exp C), numerical wavepacket propagation (Exp D), and the 1D Quantum Harmonic Oscillator (Exp E).',
  parameters: [],
  equations: [
    {
      id: 'harmonic-oscillator',
      label: 'Quantum Harmonic Oscillator (Exp E)',
      latex: 'V(x) = \\frac{1}{2}m\\omega^2 x^2, \\quad E_n = \\hbar\\omega\\!\\left(n + \\frac{1}{2}\\right), \\quad a_{\\mathrm{ho}} = \\sqrt{\\frac{\\hbar}{m\\omega}}',
      description:
        'Equally spaced eigenstates with nonzero ground-state energy E₀ = ½ħω and Hermite-Gaussian wavefunctions.',
    },
    {
      id: 'tdse',
      label: 'Time-Dependent Schrödinger Equation (Exp D)',
      latex: 'i\\hbar\\frac{\\partial\\psi(x,t)}{\\partial t} = -\\frac{\\hbar^2}{2m}\\frac{\\partial^2\\psi}{\\partial x^2} + V(x)\\psi(x,t)',
      description:
        'Numerical evolution via 2nd-order Strang splitting: exp(−iVΔt/2ħ) · exp(−iTΔt/ħ) · exp(−iVΔt/2ħ).',
    },
    {
      id: 'tise',
      label: 'Time-Independent Schrödinger Equation',
      latex: '-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi(x) = E\\psi(x)',
      description:
        'Governing eigenvalue / scattering equation for stationary quantum states in a 1D potential V(x).',
    },
    {
      id: 'well-wavefunction',
      label: 'Infinite Well: Stationary Wavefunction & Energy',
      latex: '\\psi_n(x) = \\sqrt{\\frac{2}{L}}\\sin\\left(\\frac{n\\pi x}{L}\\right), \\quad E_n = \\frac{n^2\\pi^2\\hbar^2}{2mL^2}',
      description:
        'Exact bound-state eigenfunctions and eigenvalues for V = 0 on (0, L).',
    },
    {
      id: 'tunnel-transmission',
      label: 'Rectangular Barrier: Transmission (E < V₀)',
      latex: 'T = \\left[1 + \\frac{V_0^2 \\sinh^2(\\kappa a)}{4E(V_0 - E)}\\right]^{-1}, \\quad \\kappa = \\frac{\\sqrt{2m(V_0 - E)}}{\\hbar}',
      description:
        'Exact below-barrier transmission probability for a rectangular barrier of height V₀ and width a.',
    },
    {
      id: 'double-slit-interference',
      label: 'Double-Slit: Complex Amplitude & Coherence',
      latex: '\\Psi_{\\text{total}} = \\Psi_1 + \\Psi_2, \\quad P(x) = |\\Psi_1|^2 + |\\Psi_2|^2 + 2\\gamma\\operatorname{Re}(\\Psi_1^*\\Psi_2)',
      description:
        'Far-field phase difference Δφ = (2π/λ) d sinθ with finite-slit sinc envelope and coherence γ ∈ [0, 1].',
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
    'Exp A–C use idealized 1D stationary/far-field analytical solutions; Exp D solves the 1D TDSE numerically on a finite periodic FFT grid.',
    'Periodic FFT boundaries wrap outgoing waves around unless the optional Complex Absorbing Potential (CAP) is enabled, which removes outgoing probability near edges.',
    'Single non-relativistic, spinless particle with no inter-particle interactions.',
    'Visual amplitude and potential scaling in plots affect display height only and never alter physical quantities.',
  ],
  unitsSummary:
    'Internal SI units: meters (m), kilograms (kg), Joules (J); displayed in nanometers (nm) and electronvolts (eV).',
  diagnosticsPlaceholder: 'Analytical quantum diagnostics active.',
  cameraPreset: {
    position: [0, 0, 10],
    target: [0, 0, 0],
    fov: 45,
  },
  selectableObjects: [],
};
