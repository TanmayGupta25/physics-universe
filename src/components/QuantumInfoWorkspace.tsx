import { ArrowDown, ArrowUp, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Viewport3D } from '../rendering/Viewport3D';
import {
  analyzeDensityMatrix,
  computeMixedStateConcurrence,
} from '../simulation/calculations/quantumDensityMatrix';
import {
  analyzeReducedDensityMatrix,
  computePureStateConcurrence,
  computeReducedDensityMatrices,
} from '../simulation/calculations/quantumEntanglement';
import {
  applyGateToState,
  type BasisPresetId,
  computeMeasurementProbabilities,
  createQubitFromAngles,
  formatGateLabel,
  type GateId,
  stateToBlochVector,
} from '../simulation/calculations/quantumInformation';
import { useQuantumDensityStore } from '../state/quantumDensityStore';
import { useQuantumEntanglementStore } from '../state/quantumEntanglementStore';
import { type ShotCountOption, useQuantumInfoStore } from '../state/quantumInfoStore';
import { MixedChshWorkspaceTabs } from './MixedChshWorkspaceTabs';
import { QuantumAlgorithmsWorkspaceTabs } from './QuantumAlgorithmsWorkspaceTabs';
import { ThreeQubitWorkspaceTabs } from './ThreeQubitWorkspaceTabs';
import { TwoQubitWorkspaceTabs } from './TwoQubitWorkspaceTabs';

type LabTab = 'gates' | 'circuit' | 'measure';

const BASIS_PRESETS: ReadonlyArray<{ id: BasisPresetId; label: string }> = [
  { id: '0', label: '|0⟩' },
  { id: '1', label: '|1⟩' },
  { id: '+', label: '|+⟩' },
  { id: '-', label: '|−⟩' },
  { id: '+i', label: '|+i⟩' },
  { id: '-i', label: '|−i⟩' },
];

const FIXED_GATES: ReadonlyArray<GateId> = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T'];
const ROTATION_GATES: ReadonlyArray<GateId> = ['RX', 'RY', 'RZ'];
const SHOT_OPTIONS: ReadonlyArray<ShotCountOption> = [1, 10, 100, 1000, 10000];

export function QuantumInfoWorkspace() {
  const [activeTab, setActiveTab] = useState<LabTab>('gates');
  const [phaseExpDeg, setPhaseExpDeg] = useState(0);

  const labMode = useQuantumInfoStore((s) => s.labMode);
  const setLabMode = useQuantumInfoStore((s) => s.setLabMode);
  const currentState = useQuantumInfoStore((s) => s.currentState);
  const twoQubitState = useQuantumEntanglementStore((s) => s.currentState);
  const densityRho = useQuantumDensityStore((s) => s.rho);
  const rotationAngleDeg = useQuantumInfoStore((s) => s.rotationAngleDeg);
  const gateHistory = useQuantumInfoStore((s) => s.gateHistory);
  const validationError = useQuantumInfoStore((s) => s.validationError);
  const circuit = useQuantumInfoStore((s) => s.circuit);
  const circuitTrace = useQuantumInfoStore((s) => s.circuitTrace);
  const shotCount = useQuantumInfoStore((s) => s.shotCount);
  const collapseOnMeasure = useQuantumInfoStore((s) => s.collapseOnMeasure);
  const lastMeasurement = useQuantumInfoStore((s) => s.lastMeasurement);

  const prepareBasisPreset = useQuantumInfoStore((s) => s.prepareBasisPreset);
  const setRotationAngleDeg = useQuantumInfoStore((s) => s.setRotationAngleDeg);
  const applyGate = useQuantumInfoStore((s) => s.applyGate);
  const setShotCount = useQuantumInfoStore((s) => s.setShotCount);
  const setCollapseOnMeasure = useQuantumInfoStore((s) => s.setCollapseOnMeasure);
  const runMeasurement = useQuantumInfoStore((s) => s.runMeasurement);
  const addCircuitStep = useQuantumInfoStore((s) => s.addCircuitStep);
  const moveCircuitStep = useQuantumInfoStore((s) => s.moveCircuitStep);
  const removeCircuitStep = useQuantumInfoStore((s) => s.removeCircuitStep);
  const clearCircuit = useQuantumInfoStore((s) => s.clearCircuit);
  const executeCircuit = useQuantumInfoStore((s) => s.executeCircuit);

  const bloch = stateToBlochVector(currentState);
  const probs = computeMeasurementProbabilities(currentState);

  const twoQubitConcurrence = computePureStateConcurrence(twoQubitState);
  const { rho1, rho2 } = computeReducedDensityMatrices(twoQubitState);
  const reducedA1 = analyzeReducedDensityMatrix(rho1);
  const reducedA2 = analyzeReducedDensityMatrix(rho2);

  const densityAnalysis = analyzeDensityMatrix(densityRho);
  const densityConcurrence = computeMixedStateConcurrence(densityRho);

  // Relative-phase interference calculation via actual matrix multiplication: H * |psi_phi>
  const phaseState = createQubitFromAngles(Math.PI / 2, (phaseExpDeg * Math.PI) / 180);
  const afterHadamard = applyGateToState(phaseState, 'H').state;
  const interferenceProbs = computeMeasurementProbabilities(afterHadamard);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#03050a] lg:flex-row">
      {/* Left/Top: Interactive 3D Bloch Sphere */}
      <div className="relative h-64 min-h-[240px] w-full shrink-0 border-b border-slate-800/80 lg:h-full lg:w-[46%] lg:border-b-0 lg:border-r">
        <Viewport3D />

        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2">
          {labMode === 'single-qubit' ? (
            <>
              <span className="rounded border border-emerald-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300 backdrop-blur-sm">
                Pure State (|r| = {bloch.magnitude.toFixed(3)})
              </span>
              <span className="rounded border border-slate-800 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] text-slate-300 backdrop-blur-sm">
                ({bloch.rx.toFixed(2)}, {bloch.ry.toFixed(2)}, {bloch.rz.toFixed(2)})
              </span>
            </>
          ) : labMode === 'two-qubit' ? (
            <>
              <span className="rounded border border-emerald-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300 backdrop-blur-sm">
                Pure Global (|ψ|²=1) • C={twoQubitConcurrence.toFixed(2)}
              </span>
              <span className="rounded border border-amber-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] text-amber-200 backdrop-blur-sm">
                Tr(ρ₁²)={reducedA1.purity.toFixed(2)} • Tr(ρ₂²)={reducedA2.purity.toFixed(2)}
              </span>
            </>
          ) : labMode === 'mixed-chsh' ? (
            <>
              <span className="rounded border border-amber-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-200 backdrop-blur-sm">
                {densityAnalysis.isPure ? 'Pure' : 'Mixed'} ρ • Tr(ρ²)={densityAnalysis.purity.toFixed(2)}
              </span>
              <span className="rounded border border-cyan-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] text-cyan-200 backdrop-blur-sm">
                C(ρ)={densityConcurrence.toFixed(2)} • S={densityAnalysis.vonNeumannEntropyBits.toFixed(2)}b
              </span>
            </>
          ) : labMode === 'three-qubit' ? (
            <span className="rounded border border-sky-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sky-200 backdrop-blur-sm">
              3 Reduced Bloch Spheres (q₁, q₂, q₃) • Local Projections
            </span>
          ) : (
            <span className="rounded border border-cyan-500/35 bg-[#060a14]/90 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-200 backdrop-blur-sm">
              Classical State-Vector Simulator • Up to 16 Qubits
            </span>
          )}
        </div>
      </div>

      {/* Right/Bottom: State Explorer, Circuit Builder & Measurement Lab */}
      <div className="lab-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-24 pt-3">
        {/* Lab Mode Switcher */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setLabMode('single-qubit')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                labMode === 'single-qubit'
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Single-Qubit Bloch
            </button>
            <button
              type="button"
              onClick={() => setLabMode('two-qubit')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                labMode === 'two-qubit'
                  ? 'bg-indigo-500/25 text-indigo-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Two-Qubit Entanglement
            </button>
            <button
              type="button"
              onClick={() => setLabMode('mixed-chsh')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                labMode === 'mixed-chsh'
                  ? 'bg-amber-500/25 text-amber-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Mixed, Noise &amp; CHSH
            </button>
            <button
              type="button"
              onClick={() => setLabMode('three-qubit')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                labMode === 'three-qubit'
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              3-Qubit, QEC &amp; Teleport
            </button>
            <button
              type="button"
              onClick={() => setLabMode('algorithms')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                labMode === 'algorithms'
                  ? 'bg-sky-500/25 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Algorithms &amp; Simulator
            </button>
          </div>
          <span className="font-mono text-[10px] text-slate-500">
            {labMode === 'single-qubit'
              ? '1 Qubit (SU(2))'
              : labMode === 'two-qubit'
                ? '2 Qubits (SU(4), q₁⊗q₂)'
                : labMode === 'mixed-chsh'
                  ? 'Density ρ ∈ ℂ⁴ˣ⁴ & CHSH'
                  : labMode === 'three-qubit'
                    ? '3 Qubits (ℂ⁸, QEC & Teleport)'
                    : 'n-Qubit Algorithms'}
          </span>
        </div>

        {labMode === 'algorithms' ? (
          <QuantumAlgorithmsWorkspaceTabs />
        ) : labMode === 'three-qubit' ? (
          <ThreeQubitWorkspaceTabs />
        ) : labMode === 'mixed-chsh' ? (
          <MixedChshWorkspaceTabs />
        ) : labMode === 'two-qubit' ? (
          <TwoQubitWorkspaceTabs />
        ) : (
          <>
        {/* Sub-navigation Tabs */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
          <div className="flex gap-1">
            {(
              [
                { id: 'gates', label: 'State & Gates' },
                { id: 'circuit', label: 'Circuit Builder' },
                { id: 'measure', label: 'Measurement & Phase' },
              ] as Array<{ id: LabTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] text-slate-400">
            P(0)={(probs.p0 * 100).toFixed(1)}% • P(1)={(probs.p1 * 100).toFixed(1)}%
          </span>
        </div>

        {validationError && (
          <div className="mb-3 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {validationError}
          </div>
        )}

        {/* TAB 1: State Preparation & Single-Qubit Gates */}
        {activeTab === 'gates' && (
          <div className="space-y-3">
            {/* State Preparation */}
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                  State Preparation (Resets Gate History)
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  Pure Single Qubit
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {BASIS_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => prepareBasisPreset(p.id)}
                    className="rounded border border-slate-800 bg-slate-900/80 py-1.5 font-mono text-xs text-slate-200 transition-colors hover:border-sky-500/45 hover:bg-sky-500/10"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Standard Quantum Gates */}
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Unitary Gates (|ψ′⟩ = U|ψ⟩)
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {FIXED_GATES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => applyGate(g)}
                    className="rounded border border-sky-500/30 bg-sky-500/10 py-1.5 font-mono text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/20"
                  >
                    {g}
                  </button>
                ))}
              </div>

              {/* Parameterized Rotations */}
              <div className="mt-3 space-y-2 border-t border-slate-800/80 pt-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <label htmlFor="qi-rot-angle" className="text-slate-300">
                    Rotation Angle (ϑ)
                  </label>
                  <span className="font-mono text-cyan-300">
                    {rotationAngleDeg.toFixed(0)}°
                  </span>
                </div>
                <input
                  id="qi-rot-angle"
                  type="range"
                  className="lab-slider w-full"
                  min={-180}
                  max={180}
                  step={15}
                  value={rotationAngleDeg}
                  onChange={(e) => setRotationAngleDeg(Number(e.target.value))}
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {ROTATION_GATES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => applyGate(g)}
                      className="rounded border border-indigo-500/35 bg-indigo-500/10 py-1.5 font-mono text-xs text-indigo-200 hover:bg-indigo-500/20"
                    >
                      {g}({rotationAngleDeg}°)
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Gate History */}
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Recent Operations
              </div>
              <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                {gateHistory.length === 0 ? (
                  <span className="text-slate-500">Initial state |0⟩</span>
                ) : (
                  gateHistory.map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-slate-300"
                    >
                      {item}
                    </span>
                  ))
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: Ordered Quantum Circuit Builder */}
        {activeTab === 'circuit' && (
          <div className="space-y-3">
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                  Add Gate / Measurement to Circuit
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={executeCircuit}
                    className="inline-flex items-center gap-1 rounded border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <Play className="h-3 w-3" />
                    Execute Circuit
                  </button>
                  <button
                    type="button"
                    onClick={clearCircuit}
                    className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-700"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {(['X', 'Y', 'Z', 'H', 'S', 'T'] as GateId[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => addCircuitStep({ type: 'gate', gateId: g })}
                    className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[11px] text-sky-200 hover:border-sky-500/40"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    {g}
                  </button>
                ))}
                {ROTATION_GATES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      addCircuitStep({
                        type: 'gate',
                        gateId: g,
                        angleRad: (rotationAngleDeg * Math.PI) / 180,
                      })
                    }
                    className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[11px] text-indigo-200 hover:border-indigo-500/40"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    {g}({rotationAngleDeg}°)
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => addCircuitStep({ type: 'measure' })}
                  className="inline-flex items-center gap-0.5 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20"
                >
                  <Plus className="h-2.5 w-2.5" />
                  Measure
                </button>
              </div>
            </section>

            {/* Ordered Circuit List + Intermediate Trace */}
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Circuit Order (q₀: Left → Right, U_N…U₁|ψ₀⟩)
              </div>
              {circuit.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Circuit is empty. Add gates above to build a sequence.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {circuit.map((step, idx) => {
                    const tr = circuitTrace[idx];
                    const label =
                      step.type === 'measure'
                        ? 'Measure (Z-basis)'
                        : formatGateLabel(step.gateId, step.angleRad);
                    return (
                      <div
                        key={step.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-500">
                            #{idx + 1}
                          </span>
                          <span className="font-mono font-semibold text-sky-200">
                            {label}
                          </span>
                        </div>
                        {tr && (
                          <span className="font-mono text-[10px] text-slate-400">
                            P(0)={(tr.p0 * 100).toFixed(1)}% • r=(
                            {tr.blochAfter.rx.toFixed(2)}, {tr.blochAfter.ry.toFixed(2)},{' '}
                            {tr.blochAfter.rz.toFixed(2)})
                          </span>
                        )}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveCircuitStep(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move gate earlier"
                            className="rounded border border-slate-800 p-0.5 text-slate-400 hover:text-slate-200 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveCircuitStep(idx, 1)}
                            disabled={idx === circuit.length - 1}
                            aria-label="Move gate later"
                            className="rounded border border-slate-800 p-0.5 text-slate-400 hover:text-slate-200 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCircuitStep(idx)}
                            aria-label="Remove gate"
                            className="rounded border border-slate-800 p-0.5 text-rose-400 hover:border-rose-500/40"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: Measurement Laboratory & Relative-Phase Interference */}
        {activeTab === 'measure' && (
          <div className="space-y-3">
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                  Computational-Basis Measurement
                </span>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={collapseOnMeasure}
                    onChange={(e) => setCollapseOnMeasure(e.target.checked)}
                    className="h-3.5 w-3.5 accent-sky-400"
                  />
                  Collapse State
                </label>
              </div>

              {/* Born Rule Bars */}
              <div className="space-y-2 text-xs">
                <div>
                  <div className="mb-0.5 flex justify-between font-mono text-[11px]">
                    <span className="text-sky-300">P(0) = |α|²</span>
                    <span>{(probs.p0 * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${probs.p0 * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-0.5 flex justify-between font-mono text-[11px]">
                    <span className="text-pink-300">P(1) = |β|²</span>
                    <span>{(probs.p1 * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-pink-400"
                      style={{ width: `${probs.p1 * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Shot Selection & Measure */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                <div className="flex items-center gap-1">
                  {SHOT_OPTIONS.map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setShotCount(sc)}
                      className={`rounded border px-2 py-1 font-mono text-[10px] ${
                        shotCount === sc
                          ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                          : 'border-slate-800 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {sc.toLocaleString()}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={runMeasurement}
                  className="rounded border border-cyan-500/45 bg-cyan-500/15 px-3 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
                >
                  Measure ({shotCount} shots)
                </button>
              </div>

              {lastMeasurement && (
                <div className="mt-2.5 space-y-1 rounded border border-slate-800/80 bg-slate-950/70 p-2.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Outcome 0:</span>
                    <span className="text-sky-300">
                      {lastMeasurement.counts0}/{lastMeasurement.shots} (
                      {(lastMeasurement.freq0 * 100).toFixed(2)}%, Δ{' '}
                      {(lastMeasurement.diff0 * 100).toFixed(2)}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Outcome 1:</span>
                    <span className="text-pink-300">
                      {lastMeasurement.counts1}/{lastMeasurement.shots} (
                      {(lastMeasurement.freq1 * 100).toFixed(2)}%, Δ{' '}
                      {(lastMeasurement.diff1 * 100).toFixed(2)}%)
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Relative-Phase Interference Experiment */}
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-indigo-300">
                  Phase Interference: H · (|0⟩ + e^(iφ)|1⟩)/√2
                </span>
                <span className="font-mono text-[11px] text-indigo-200">
                  φ = {phaseExpDeg}°
                </span>
              </div>
              <input
                type="range"
                aria-label="Relative phase phi for interference experiment"
                className="lab-slider w-full"
                min={0}
                max={360}
                step={15}
                value={phaseExpDeg}
                onChange={(e) => setPhaseExpDeg(Number(e.target.value))}
              />
              <div className="mt-2 flex justify-between font-mono text-[11px]">
                <span className="text-sky-300">
                  After H → P(0) = {(interferenceProbs.p0 * 100).toFixed(1)}%
                </span>
                <span className="text-pink-300">
                  P(1) = {(interferenceProbs.p1 * 100).toFixed(1)}%
                </span>
              </div>
              <p className="mt-1 text-[10px] text-slate-400">
                Before H, P(0)=P(1)=50% for all φ. Applying H interferes the two
                amplitudes, turning relative phase φ into measurable probabilities.
              </p>
            </section>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
