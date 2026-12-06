import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { QecErrorType } from '../simulation/calculations/quantumErrorCorrection';
import type { BasisPresetId, GateId } from '../simulation/calculations/quantumInformation';
import type { TeleportationOutcomeBits } from '../simulation/calculations/quantumTeleportation';
import {
  analyzeThreeQubitReducedStates,
  computeThreeQubitPauliExpectation,
  computeThreeQubitProbabilities,
  THREE_QUBIT_BASIS_IDS,
  threeQubitNormSquared,
  type QubitIndex3,
} from '../simulation/calculations/quantumThreeQubit';
import {
  type ThreeQubitSubTab,
  useQuantumThreeQubitStore,
} from '../state/quantumThreeQubitStore';

const SINGLE_GATES: GateId[] = ['X', 'Y', 'Z', 'H', 'S', 'T'];
const QEC_ERRORS: Array<{ id: QecErrorType; label: string }> = [
  { id: 'none', label: 'No Error' },
  { id: 'X1', label: 'X₁ (Bit-Flip q₁)' },
  { id: 'X2', label: 'X₂ (Bit-Flip q₂)' },
  { id: 'X3', label: 'X₃ (Bit-Flip q₃)' },
  { id: 'Z1', label: 'Z₁ (Phase-Flip Limit)' },
];
const TP_PRESETS: Array<{ id: BasisPresetId; label: string }> = [
  { id: '0', label: '|0⟩' },
  { id: '1', label: '|1⟩' },
  { id: '+', label: '|+⟩' },
  { id: '-', label: '|−⟩' },
  { id: '+i', label: '|+i⟩' },
];
const TP_BRANCHES: Array<'auto' | TeleportationOutcomeBits> = [
  'auto',
  '00',
  '01',
  '10',
  '11',
];

export function ThreeQubitWorkspaceTabs() {
  const [targetQ, setTargetQ] = useState<QubitIndex3>(1);
  const [ctrlQ1, setCtrlQ1] = useState<QubitIndex3>(1);
  const [ctrlQ2, setCtrlQ2] = useState<QubitIndex3>(2);
  const [ctrlTarget, setCtrlTarget] = useState<QubitIndex3>(3);

  const subTab = useQuantumThreeQubitStore((s) => s.subTab);
  const setSubTab = useQuantumThreeQubitStore((s) => s.setSubTab);

  const amps = useQuantumThreeQubitStore((s) => s.amps);
  const stateLabel = useQuantumThreeQubitStore((s) => s.stateLabel);
  const circuit = useQuantumThreeQubitStore((s) => s.circuit);
  const circuitTrace = useQuantumThreeQubitStore((s) => s.circuitTrace);
  const lastMeasureText = useQuantumThreeQubitStore((s) => s.lastMeasureText);
  const validationError = useQuantumThreeQubitStore((s) => s.validationError);

  const loadBasis3 = useQuantumThreeQubitStore((s) => s.loadBasis3);
  const loadPreset3 = useQuantumThreeQubitStore((s) => s.loadPreset3);
  const applyGate3 = useQuantumThreeQubitStore((s) => s.applyGate3);
  const measureSubsystem3 = useQuantumThreeQubitStore((s) => s.measureSubsystem3);
  const addCircuitStep3 = useQuantumThreeQubitStore((s) => s.addCircuitStep3);
  const moveCircuitStep3 = useQuantumThreeQubitStore((s) => s.moveCircuitStep3);
  const removeCircuitStep3 = useQuantumThreeQubitStore((s) => s.removeCircuitStep3);
  const clearCircuit3 = useQuantumThreeQubitStore((s) => s.clearCircuit3);
  const executeCircuit3 = useQuantumThreeQubitStore((s) => s.executeCircuit3);

  const qecInputPreset = useQuantumThreeQubitStore((s) => s.qecInputPreset);
  const qecThetaDeg = useQuantumThreeQubitStore((s) => s.qecThetaDeg);
  const qecPhiDeg = useQuantumThreeQubitStore((s) => s.qecPhiDeg);
  const qecError = useQuantumThreeQubitStore((s) => s.qecError);
  const qecResult = useQuantumThreeQubitStore((s) => s.qecResult);
  const setQecPreset = useQuantumThreeQubitStore((s) => s.setQecPreset);
  const setQecAngles = useQuantumThreeQubitStore((s) => s.setQecAngles);
  const setQecError = useQuantumThreeQubitStore((s) => s.setQecError);

  const tpInputPreset = useQuantumThreeQubitStore((s) => s.tpInputPreset);
  const tpThetaDeg = useQuantumThreeQubitStore((s) => s.tpThetaDeg);
  const tpPhiDeg = useQuantumThreeQubitStore((s) => s.tpPhiDeg);
  const tpForcedBranch = useQuantumThreeQubitStore((s) => s.tpForcedBranch);
  const tpStageIndex = useQuantumThreeQubitStore((s) => s.tpStageIndex);
  const tpResult = useQuantumThreeQubitStore((s) => s.tpResult);
  const setTpPreset = useQuantumThreeQubitStore((s) => s.setTpPreset);
  const setTpAngles = useQuantumThreeQubitStore((s) => s.setTpAngles);
  const setTpForcedBranch = useQuantumThreeQubitStore((s) => s.setTpForcedBranch);
  const setTpStageIndex = useQuantumThreeQubitStore((s) => s.setTpStageIndex);
  const runTeleportation = useQuantumThreeQubitStore((s) => s.runTeleportation);
  const resetTeleportation = useQuantumThreeQubitStore((s) => s.resetTeleportation);

  const probs3 = computeThreeQubitProbabilities(amps);
  const norm2 = threeQubitNormSquared(amps);
  const reduced3 = analyzeThreeQubitReducedStates(amps);
  const xxxExp = computeThreeQubitPauliExpectation(amps, 'X', 'X', 'X');
  const zzzExp = computeThreeQubitPauliExpectation(amps, 'Z', 'Z', 'Z');

  const tpStage = tpResult.stages[tpStageIndex] ?? tpResult.stages[5];

  return (
    <div className="space-y-3">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'three-qubit', label: 'Three-Qubit Lab' },
              { id: 'qec', label: 'Quantum Error Correction' },
              { id: 'teleportation', label: 'Quantum Teleportation' },
            ] as Array<{ id: ThreeQubitSubTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                subTab === t.id
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] text-cyan-300">
          {subTab === 'three-qubit'
            ? `${stateLabel} • Σ|a|²=${norm2.toFixed(4)}`
            : subTab === 'qec'
              ? `Syndrome (${qecResult.syndrome.s1 > 0 ? '+1' : '−1'}, ${qecResult.syndrome.s2 > 0 ? '+1' : '−1'})`
              : `Stage ${tpStageIndex + 1}/6 • F=${tpResult.fidelityWithInput.toFixed(4)}`}
        </span>
      </div>

      {validationError && (
        <div className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {validationError}
        </div>
      )}

      {/* SUB-TAB 1: THREE-QUBIT LAB */}
      {subTab === 'three-qubit' && (
        <div className="space-y-3">
          {/* Presets & Basis States */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                3-Qubit States (q₁=MSB, q₂=Mid, q₃=LSB)
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                |000⟩ … |111⟩
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 sm:grid-cols-8">
              {THREE_QUBIT_BASIS_IDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => loadBasis3(b)}
                  className="rounded border border-slate-800 bg-slate-900/80 py-1 font-mono text-[10px] text-slate-200 hover:border-sky-500/45"
                >
                  |{b}⟩
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {(
                [
                  ['plus3', '|+⟩⊗³'],
                  ['ghz', '|GHZ⟩'],
                  ['w', '|W⟩'],
                  ['bell12', '|Φ⁺⟩₁₂⊗|0⟩'],
                  ['bell13', '|Φ⁺⟩₁₃⊗|0⟩'],
                  ['bell23', '|0⟩⊗|Φ⁺⟩₂₃'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => loadPreset3(id)}
                  className="rounded border border-indigo-500/35 bg-indigo-500/10 py-1 font-mono text-[10px] text-indigo-200 hover:bg-indigo-500/20"
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* 8 Basis Probability Bars & Amplitudes */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Computational-Basis Probabilities &amp; Amplitudes
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                ⟨XXX⟩={xxxExp.toFixed(2)} • ⟨ZZZ⟩={zzzExp.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-4">
              {THREE_QUBIT_BASIS_IDS.map((b, idx) => {
                const a = amps[idx];
                const p = probs3[idx];
                return (
                  <div key={b} className="rounded border border-slate-800/80 bg-slate-950/60 p-1.5 font-mono text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-sky-300">|{b}⟩</span>
                      <span className="text-slate-200">{(p * 100).toFixed(1)}%</span>
                    </div>
                    <div className="my-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                      <div className="h-full bg-cyan-400" style={{ width: `${p * 100}%` }} />
                    </div>
                    <div className="truncate text-[9px] text-slate-400">
                      {a.re.toFixed(2)}{a.im >= 0 ? '+' : '−'}{Math.abs(a.im).toFixed(2)}i
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[10px] font-mono text-slate-400">
              <span>
                Reduced |r₁|={reduced3.q1.blochVector.magnitude.toFixed(2)}, |r₂|=
                {reduced3.q2.blochVector.magnitude.toFixed(2)}, |r₃|=
                {reduced3.q3.blochVector.magnitude.toFixed(2)}
              </span>
              <span className="text-slate-500">
                Single-qubit Bloch vectors do not capture global 3-qubit entanglement.
              </span>
            </div>
          </section>

          {/* Gates & Measurements */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Apply Gates &amp; Subsystem Measurements
              </span>
              <div className="flex items-center gap-1 text-[10px]">
                <span className="text-slate-400">Target:</span>
                {([1, 2, 3] as QubitIndex3[]).map((q) => (
                  <button
                    key={`t-${q}`}
                    type="button"
                    onClick={() => setTargetQ(q)}
                    className={`rounded border px-1.5 py-0.5 font-mono ${
                      targetQ === q
                        ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    q{q}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {SINGLE_GATES.map((g) => (
                <button
                  key={`g3-${g}`}
                  type="button"
                  onClick={() => applyGate3({ kind: 'single', target: targetQ, gateId: g })}
                  className="rounded border border-sky-500/30 bg-sky-500/10 py-1 font-mono text-[11px] text-sky-200 hover:bg-sky-500/20"
                >
                  {g}(q{targetQ})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <label className="flex items-center gap-1 text-slate-400">
                c1:
                <select
                  aria-label="Control qubit 1"
                  value={ctrlQ1}
                  onChange={(e) => setCtrlQ1(Number(e.target.value) as QubitIndex3)}
                  className="rounded border border-slate-800 bg-slate-900 px-1 py-0.5 font-mono text-slate-200"
                >
                  <option value={1}>q1</option>
                  <option value={2}>q2</option>
                  <option value={3}>q3</option>
                </select>
              </label>
              <label className="flex items-center gap-1 text-slate-400">
                c2:
                <select
                  aria-label="Control qubit 2"
                  value={ctrlQ2}
                  onChange={(e) => setCtrlQ2(Number(e.target.value) as QubitIndex3)}
                  className="rounded border border-slate-800 bg-slate-900 px-1 py-0.5 font-mono text-slate-200"
                >
                  <option value={1}>q1</option>
                  <option value={2}>q2</option>
                  <option value={3}>q3</option>
                </select>
              </label>
              <label className="flex items-center gap-1 text-slate-400">
                tgt:
                <select
                  aria-label="Controlled target qubit"
                  value={ctrlTarget}
                  onChange={(e) => setCtrlTarget(Number(e.target.value) as QubitIndex3)}
                  className="rounded border border-slate-800 bg-slate-900 px-1 py-0.5 font-mono text-slate-200"
                >
                  <option value={1}>q1</option>
                  <option value={2}>q2</option>
                  <option value={3}>q3</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => applyGate3({ kind: 'cnot', control: ctrlQ1, target: ctrlTarget })}
                className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-emerald-200"
              >
                CNOT
              </button>
              <button
                type="button"
                onClick={() => applyGate3({ kind: 'cz', control: ctrlQ1, target: ctrlTarget })}
                className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-amber-200"
              >
                CZ
              </button>
              <button
                type="button"
                onClick={() => applyGate3({ kind: 'swap', qA: ctrlQ1, qB: ctrlTarget })}
                className="rounded border border-indigo-500/35 bg-indigo-500/10 px-2 py-0.5 font-mono text-indigo-200"
              >
                SWAP
              </button>
              <button
                type="button"
                onClick={() =>
                  applyGate3({
                    kind: 'toffoli',
                    control1: ctrlQ1,
                    control2: ctrlQ2,
                    target: ctrlTarget,
                  })
                }
                className="rounded border border-pink-500/35 bg-pink-500/10 px-2 py-0.5 font-mono text-pink-200"
              >
                Toffoli
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2">
              <button
                type="button"
                onClick={() => measureSubsystem3([1])}
                className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] text-cyan-200"
              >
                Measure q₁
              </button>
              <button
                type="button"
                onClick={() => measureSubsystem3([2])}
                className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] text-cyan-200"
              >
                Measure q₂
              </button>
              <button
                type="button"
                onClick={() => measureSubsystem3([3])}
                className="rounded border border-cyan-500/35 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] text-cyan-200"
              >
                Measure q₃
              </button>
              <button
                type="button"
                onClick={() => measureSubsystem3([1, 2, 3])}
                className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-200"
              >
                Measure All (q₁,q₂,q₃)
              </button>
              {lastMeasureText && (
                <span className="font-mono text-[10px] text-emerald-300">
                  {lastMeasureText}
                </span>
              )}
            </div>
          </section>

          {/* 3-Qubit Circuit Builder */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Three-Qubit Circuit Builder
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={executeCircuit3}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200"
                >
                  <Play className="h-3 w-3" />
                  Run 3Q Circuit
                </button>
                <button
                  type="button"
                  onClick={clearCircuit3}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() =>
                  addCircuitStep3({
                    type: 'gate',
                    op: { kind: 'single', target: targetQ, gateId: 'H' },
                  })
                }
                className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-sky-200"
              >
                <Plus className="h-2.5 w-2.5" /> H(q{targetQ})
              </button>
              <button
                type="button"
                onClick={() =>
                  addCircuitStep3({
                    type: 'gate',
                    op: { kind: 'single', target: targetQ, gateId: 'X' },
                  })
                }
                className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-sky-200"
              >
                <Plus className="h-2.5 w-2.5" /> X(q{targetQ})
              </button>
              <button
                type="button"
                onClick={() =>
                  addCircuitStep3({
                    type: 'gate',
                    op: { kind: 'cnot', control: ctrlQ1, target: ctrlTarget },
                  })
                }
                className="inline-flex items-center gap-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200"
              >
                <Plus className="h-2.5 w-2.5" /> CNOT(q{ctrlQ1}→q{ctrlTarget})
              </button>
              <button
                type="button"
                onClick={() =>
                  addCircuitStep3({
                    type: 'gate',
                    op: {
                      kind: 'toffoli',
                      control1: ctrlQ1,
                      control2: ctrlQ2,
                      target: ctrlTarget,
                    },
                  })
                }
                className="inline-flex items-center gap-0.5 rounded border border-pink-500/35 bg-pink-500/10 px-2 py-0.5 font-mono text-[10px] text-pink-200"
              >
                <Plus className="h-2.5 w-2.5" /> Toffoli
              </button>
            </div>

            {circuit.length > 0 && (
              <div className="space-y-1">
                {circuit.map((step, idx) => {
                  const tr = circuitTrace[idx];
                  return (
                    <div
                      key={step.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1 font-mono text-[10px]"
                    >
                      <span className="text-sky-200">
                        #{idx + 1} {tr?.label ?? 'Step'}
                      </span>
                      {tr && (
                        <span className="text-slate-400">
                          ||ψ||²={tr.normSquared.toFixed(4)} • P(000)={(tr.probabilities[0] * 100).toFixed(0)}%
                          P(111)={(tr.probabilities[7] * 100).toFixed(0)}%
                        </span>
                      )}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveCircuitStep3(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move 3Q gate earlier"
                          className="rounded border border-slate-800 p-0.5 text-slate-400 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCircuitStep3(idx, 1)}
                          disabled={idx === circuit.length - 1}
                          aria-label="Move 3Q gate later"
                          className="rounded border border-slate-800 p-0.5 text-slate-400 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCircuitStep3(idx)}
                          aria-label="Remove 3Q gate"
                          className="rounded border border-slate-800 p-0.5 text-rose-400"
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

      {/* SUB-TAB 2: QUANTUM ERROR CORRECTION */}
      {subTab === 'qec' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              1. Logical State |ψ_L⟩ = α|000⟩ + β|111⟩ (CNOT₁₂ + CNOT₁₃)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['0', '1', '+'] as BasisPresetId[]).map((p) => (
                <button
                  key={`qec-${p}`}
                  type="button"
                  onClick={() => setQecPreset(p)}
                  className={`rounded border px-2.5 py-1 font-mono text-xs ${
                    qecInputPreset === p
                      ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  |{p}_L⟩
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px]">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="qec-theta" className="text-slate-300">Logical θ</label>
                  <span className="font-mono text-cyan-300">{qecThetaDeg}°</span>
                </div>
                <input
                  id="qec-theta"
                  type="range"
                  className="lab-slider w-full"
                  min={0}
                  max={180}
                  step={15}
                  value={qecThetaDeg}
                  onChange={(e) => setQecAngles(Number(e.target.value), qecPhiDeg)}
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="qec-phi" className="text-slate-300">Logical φ</label>
                  <span className="font-mono text-cyan-300">{qecPhiDeg}°</span>
                </div>
                <input
                  id="qec-phi"
                  type="range"
                  className="lab-slider w-full"
                  min={0}
                  max={360}
                  step={15}
                  value={qecPhiDeg}
                  onChange={(e) => setQecAngles(qecThetaDeg, Number(e.target.value))}
                />
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              2. Inject Physical Error
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {QEC_ERRORS.map((err) => (
                <button
                  key={err.id}
                  type="button"
                  onClick={() => setQecError(err.id)}
                  className={`rounded border px-2 py-1 text-[11px] font-medium ${
                    qecError === err.id
                      ? err.id === 'Z1'
                        ? 'border-amber-500/50 bg-amber-500/20 text-amber-200'
                        : 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  {err.label}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              3. Stabilizer Syndrome (S₁=Z₁Z₂, S₂=Z₂Z₃) &amp; Recovery
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">Syndrome (S₁, S₂)</div>
                <div className="text-cyan-300">
                  ({qecResult.syndrome.s1 > 0 ? '+1' : '−1'},{' '}
                  {qecResult.syndrome.s2 > 0 ? '+1' : '−1'})
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">Recovery Gate</div>
                <div className="text-emerald-300">
                  {qecResult.syndrome.recommendedRecovery}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">Logical Fidelity F</div>
                <div
                  className={
                    qecResult.fidelityWithEncoded > 0.999
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }
                >
                  {qecResult.fidelityWithEncoded.toFixed(6)}
                </div>
              </div>
            </div>

            {qecError === 'Z1' ? (
              <div className="flex items-start gap-2 rounded border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <strong>Phase-Flip Limitation Exposed:</strong> Z₁ commutes with
                  both Z₁Z₂ and Z₂Z₃, so the syndrome stays (+1, +1) and no recovery is
                  applied! A computational-basis repetition code protects against
                  single bit-flips (X) only; protecting against phase flips (Z)
                  requires Hadamard-basis encoding or Shor’s 9-qubit code.
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded border border-emerald-500/35 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  Stabilizers S₁ and S₂ detect parity mismatches without measuring α or
                  β, preserving coherent superposition between |000⟩ and |111⟩ and
                  restoring F = {qecResult.fidelityWithEncoded.toFixed(6)}.
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 3: QUANTUM TELEPORTATION */}
      {subTab === 'teleportation' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Input State |ψ⟩₁ (Sender q₁ → Receiver q₃)
              </span>
              <div className="flex flex-wrap gap-1">
                {TP_PRESETS.map((p) => (
                  <button
                    key={`tp-${p.id}`}
                    type="button"
                    onClick={() => setTpPreset(p.id)}
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                      tpInputPreset === p.id
                        ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px]">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="tp-theta" className="text-slate-300">Input θ</label>
                  <span className="font-mono text-cyan-300">{tpThetaDeg}°</span>
                </div>
                <input
                  id="tp-theta"
                  type="range"
                  className="lab-slider w-full"
                  min={0}
                  max={180}
                  step={15}
                  value={tpThetaDeg}
                  onChange={(e) => setTpAngles(Number(e.target.value), tpPhiDeg)}
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="tp-phi" className="text-slate-300">Input φ</label>
                  <span className="font-mono text-cyan-300">{tpPhiDeg}°</span>
                </div>
                <input
                  id="tp-phi"
                  type="range"
                  className="lab-slider w-full"
                  min={0}
                  max={360}
                  step={15}
                  value={tpPhiDeg}
                  onChange={(e) => setTpAngles(tpThetaDeg, Number(e.target.value))}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px]">
              <div className="flex items-center gap-1">
                <span className="text-slate-400">Bell Outcome:</span>
                {TP_BRANCHES.map((br) => (
                  <button
                    key={`br-${br}`}
                    type="button"
                    onClick={() => setTpForcedBranch(br)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      tpForcedBranch === br
                        ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {br === 'auto' ? 'Auto' : br}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={runTeleportation}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
                >
                  <Play className="h-3 w-3" />
                  Run Complete Protocol
                </button>
                <button
                  type="button"
                  onClick={resetTeleportation}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>
          </section>

          {/* 6-Stage Timeline */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTpStageIndex(tpStageIndex - 1)}
                disabled={tpStageIndex === 0}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 disabled:opacity-35"
              >
                <ArrowLeft className="h-3 w-3" />
                Prev Stage
              </button>
              <span className="font-mono text-xs font-semibold text-sky-200">
                {tpStage.title}
              </span>
              <button
                type="button"
                onClick={() => setTpStageIndex(tpStageIndex + 1)}
                disabled={tpStageIndex === 5}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 disabled:opacity-35"
              >
                Next Stage
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <p className="rounded border border-slate-800/80 bg-slate-950/60 p-2 text-[11px] text-slate-300">
              {tpStage.description}
            </p>

            <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">Measured (m₁, m₂)</div>
                <div className="text-amber-300">{tpResult.measuredBits}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">q₃ Correction</div>
                <div className="text-sky-300">
                  {tpResult.appliedCorrections.join(' → ')}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">Receiver Fidelity</div>
                <div className="text-emerald-300">
                  {tpResult.fidelityWithInput.toFixed(6)}
                </div>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-400">
              Teleportation transfers the quantum state |ψ⟩ without moving a physical
              particle. Qubit 1 is consumed by the Bell measurement, and classical bits
              (m₁, m₂) must be transmitted before Qubit 3 recovers |ψ⟩ (no
              faster-than-light signaling).
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
