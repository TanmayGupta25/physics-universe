# Physics Universe — Development Progress & Release Readiness

## Implemented Laboratories (12 Active + 1 Prototype = 13 Modules)
1. **Black Hole Laboratory** (`black-holes-gr`, Prototype): Conceptual 3D black hole visualization + Schwarzschild reference metrics.
2. **Gravity & Orbital Mechanics** (`gravity-orbits`, Active): Symplectic Velocity-Verlet N-body simulator (Web Worker), Earth–Sun, Elliptical, Three-Body, energy/angular-momentum diagnostics.
3. **Quantum Physics** (`quantum-mechanics`, Active): Exp A Infinite Well, Exp B Rectangular Barrier Tunnelling, Exp C Double-Slit, Exp D Split-Operator FFT Wavepacket TDSE (Web Worker), Exp E Harmonic Oscillator.
4. **Quantum Information** (`quantum-information`, Active): Single-Qubit Bloch, Two-Qubit Entanglement, Mixed States/Kraus Noise/CHSH, 3-Qubit/QEC/Teleportation, Configurable `n`-Qubit Simulator & Algorithms (Deutsch, Bernstein–Vazirani, Grover, QFT/QFT†).
5. **Special Relativity** (`special-relativity`, Active): Minkowski `(1+1)D` diagram, Lorentz boost, invariant interval `s²`, time dilation, length contraction, velocity addition, energy–momentum kinematics.
6. **Classical Mechanics** (`classical-mechanics`, Active): 2D projectile (analytical & RK4 drag), damped/driven oscillator (RK4), symplectic nonlinear pendulum, 1D collisions.
7. **Electromagnetism** (`electromagnetism`, Active): Source-calculated Coulomb vector field & potential, RK4 Lorentz trajectories, Faraday induction.
8. **Quantum Fields Explorer** (`quantum-fields`, Active, Simplified Model): Klein–Gordon dispersion `ω_k = √(k²+m²)`, Fock occupation energy `E_n = (n+1/2)ω_k`, classical wave profile.
9. **Higgs Field Laboratory** (`higgs-field`, Active): Mexican-hat potential `V(φ)`, spontaneous symmetry breaking `v`, Higgs mass `m_H`, Yukawa fermion mass.
10. **Particle Physics** (`particle-physics`, Active): PDG reference spectrum, conservation-law checker (`Q, B, L_e, L_μ`, `Q`-value), invariant mass.
11. **Gravitational Waves Laboratory** (`gravitational-waves`, Active, Simplified Model): Leading-order (0PN) quadrupole inspiral simulator (BBH, BNS, NS–BH), chirp mass `ℳ_c`, ISCO frequency `f_ISCO`, strain polarizations `h₊(t)` and `h×(t)`, and orbital decay visualization.
12. **Cosmology Laboratory** (`cosmology`, Active): FLRW Friedmann integrator (`ΛCDM`, Einstein–de Sitter, de Sitter), scale factor `a(t)`, cosmic age `t₀`, lookback time `t_L(z)`, comoving distance `χ(z)`, critical density `ρ_c`, cosmological redshift `1 + z = 1/a`, and low-z Hubble law `v = H₀d`.
13. **Physics Sandbox** (`physics-sandbox`, Active): Controlled multi-experiment workspace reusing validated solvers (`classicalMechanics.ts`, `electromagnetism.ts`, `nbodyEngine.ts`) with zero arbitrary code execution and conservation diagnostics.

## Latest Release Candidate Verification
- **Oxlint**: `0` warnings, `0` errors across `147` files.
- **TypeScript (`tsc -b`)**: Clean.
- **Vitest**: `141/141` tests passed across `19` test files.
- **Production Bundle (`vite build`)**: `dist/assets/index-D3SUpCid.js` (`878.41 kB`), `dist/assets/three-vendor-EcAsieCH.js` (`964.32 kB`), `dist/assets/katex-vendor-BXviZcbl.js` (`259.05 kB`), `dist/assets/index-C--MeMhG.css` (`80.71 kB`).
- **Dependency Audit (`npm audit`)**: `0` vulnerabilities.
- **Browser QA (`vite preview` @ `1440×900` & `390×844`)**: Verified all 13 modules, interactive controls/presets for Gravitational Waves, Cosmology, and Physics Sandbox, zero console/runtime errors, zero mobile horizontal overflow.
