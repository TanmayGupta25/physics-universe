# Physics Universe

Interactive scientific visualization and simulation laboratory built with React, TypeScript, Vite, Three.js / React Three Fiber, Zustand, and KaTeX.

---

## Completed Laboratories (All 13 Modules)

1. **Black Hole Laboratory** *(Visual Prototype)* — Conceptual 3D black-hole environment (event horizon, photon sphere halo, accretion disk) with Schwarzschild reference equations.
2. **Gravity & Orbital Mechanics** — Newtonian N-body symplectic Velocity-Verlet simulator with Earth–Sun, Elliptical, and Three-Body presets plus energy & angular-momentum conservation diagnostics.
3. **Quantum Physics Laboratories**:
   - **Exp A — 1D Infinite Potential Well**: Analytical eigenstates, probability densities, and energy-level diagrams.
   - **Exp B — 1D Rectangular Barrier Tunnelling**: Analytical scattering solver for below-, critical-, and above-barrier regimes (`R + T = 1`).
   - **Exp C — Double-Slit Quantum Experiment**: Far-field analytical interference & single-particle accumulation with tunable decoherence (`γ`).
   - **Exp D — Time-Dependent Wavepacket (TDSE)**: Numerical Split-Operator FFT solver in a Web Worker with norm & energy conservation diagnostics.
   - **Exp E — Quantum Harmonic Oscillator**: Analytical Hermite–Gaussian eigenstates, classical turning points, and uncertainty product (`ΔxΔp`).
4. **Quantum Information — Single-Qubit Bloch Lab** — Complex amplitudes, 3D Bloch sphere, unitary gates (`I, X, Y, Z, H, S, T, RX, RY, RZ`), Born-rule sampling, circuit builder, and 8 guided activities.
5. **Two-Qubit Entanglement & Density Matrices** — Pure two-qubit states, `CNOT₁₂`, `CNOT₂₁`, `CZ`, `CP(φ)`, dual reduced-state Bloch spheres (`ρ₁, ρ₂`), partial traces, purity, von Neumann entropy, pure-state concurrence, Pauli correlations (`⟨XX⟩, ⟨YY⟩, ⟨ZZ⟩`), and 8 guided activities.
6. **Bell Inequality, Mixed States & Quantum Noise** — General `4×4` density matrices (`ρ ∈ ℂ⁴ˣ⁴`), complex Jacobi Hermitian eigendecomposition, Wootters mixed-state concurrence, Kraus noise channels (`bit-flip`, `phase-flip`, `depolarizing`, `amplitude-damping`), CHSH Bell-inequality experiment (`|S| ≤ 2` vs `2√2`), finite-shot sampling, and 8 guided activities.
7. **Three-Qubit Entanglement, QEC & Teleportation** — `8`-amplitude 3-qubit states (`GHZ`, `W`, `|+⟩⊗³`), `Toffoli/SWAP` gates, 3-qubit bit-flip repetition code (with `Z₁` phase-flip limitation demo), 6-stage quantum teleportation across all 4 Bell branches, and 18 guided activities.
8. **Quantum Algorithms & Configurable Circuit Simulator** — `Float64Array`-backed `n`-qubit state-vector simulator (`O(2ⁿ)` local gates, up to 16 qubits default), SVG circuit schematic, **Deutsch**, **Bernstein–Vazirani**, **Grover Search**, **Quantum Fourier Transform (QFT / QFT†)**, and 12 guided activities.
9. **Special Relativity** — Minkowski `(1+1)D` spacetime diagram, Lorentz boosts, invariant interval `s²`, time dilation, length contraction, relativistic velocity addition, and energy–momentum kinematics.
10. **Classical Mechanics** — 2D projectile (analytical vacuum & RK4 quadratic drag), damped/driven oscillator (RK4), symplectic nonlinear pendulum, and 1D collisions.
11. **Electromagnetism** — Source-calculated Coulomb vector field & potential, RK4 Lorentz trajectories, and Faraday induction.
12. **Quantum Fields, Higgs Field & Particle Physics** — Klein–Gordon dispersion & Fock states, Higgs Mexican-hat potential & electroweak symmetry breaking (`v ≈ 246 GeV`), and PDG particle spectrum with conservation-law checker.
13. **Gravitational Waves, Cosmology & Physics Sandbox** — 0PN quadrupole binary inspiral (`h₊, h×`, chirp mass, `f_ISCO`), FLRW Friedmann integrator (`a(t)`, `t₀`, `t_L(z)`, `ρ_c`, Hubble law), and controlled multi-experiment Physics Sandbox reusing validated solvers.

---

## Technology Stack

- **UI & State:** React 19, TypeScript, Tailwind CSS v4, Zustand
- **3D & Math:** Three.js, React Three Fiber, Drei, KaTeX
- **Tooling & QA:** Vite, Oxlint, Vitest

---

## Development & Verification

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run linter (Oxlint)
npm run lint

# Run automated test suite (Vitest)
npm test

# Type-check and build production bundle
npm run build
```

---

## Scientific Scope & Limitations

- All quantum and classical simulations run **classically on your local CPU/browser**; results represent mathematical simulation rather than experiments on physical quantum hardware.
- State-vector simulation is bounded at **16 qubits** by default (`HARD_MAX_QUBITS = 18`) to keep memory and browser responsiveness safe on ordinary laptops.
- Black Hole Laboratory is explicitly labeled as a **conceptual visual prototype** (not a general-relativistic geodesic ray tracer).
- Gravitational Waves Laboratory uses a **leading-order (0PN) quadrupole inspiral approximation** up to `f_ISCO` (not full numerical-relativity merger/ringdown or real LIGO/Virgo/KAGRA data).
- Cosmology Laboratory models a homogeneous, isotropic FLRW background; the linear Hubble law `v = H₀d` is valid only at low redshift (`z ≪ 1`).
- The 3-qubit repetition code protects against single bit-flip (`X`) errors only and does not correct isolated phase-flip (`Z`) errors.

---

## License

This project is licensed under the [MIT License](LICENSE).
