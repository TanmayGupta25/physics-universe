import { ArrowDown, ArrowUp, Play, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  type BellStateId,
  classifyPureEntanglement,
  computeBellCorrelations,
  computeJointProbabilities,
  computePureStateConcurrence,
  formatTwoQubitOpLabel,
  type TwoQubitBasisId,
} from '../simulation/calculations/quantumEntanglement';
import type { GateId } from '../simulation/calculations/quantumInformation';
import {
  type TwoQubitShotOption,
  useQuantumEntanglementStore,
} from '../state/quantumEntanglementStore';

type TwoQubitTab = 'state' | 'circuit' | 'measure';

const BASIS_STATES: TwoQubitBasisId[] = ['00', '01', '10', '11'];
const BELL_STATES: Array<{ id: BellStateId; label: string }> = [
  { id: 'Phi+', label: '|Φ⁺⟩' },
  { id: 'Phi-', label: '|Φ⁻⟩' },
  { id: 'Psi+', label: '|Ψ⁺⟩' },
  { id: 'Psi-', label: '|Ψ⁻⟩' },
];
const SINGLE_GATES: GateId[] = ['X', 'Y', 'Z', 'H', 'S', 'T'];
const SHOT_OPTIONS: TwoQubitShotOption[] = [10, 100, 1000, 10000];

export function TwoQubitWorkspaceTabs() {
  const [activeTab, setActiveTab] = useState<TwoQubitTab>('state');

  const currentState = useQuantumEntanglementStore((s) => s.currentState);
  const partialThetaDeg = useQuantumEntanglementStore((s) => s.partialThetaDeg);
  const cpAngleDeg = useQuantumEntanglementStore((s) => s.cpAngleDeg);
  const opHistory = useQuantumEntanglementStore((s) => s.opHistory);
  const validationError = useQuantumEntanglementStore((s) => s.validationError);

  const circuit = useQuantumEntanglementStore((s) => s.circuit);
  const circuitTrace = useQuantumEntanglementStore((s) => s.circuitTrace);

  const shotCount = useQuantumEntanglementStore((s) => s.shotCount);
  const collapseOnMeasure = useQuantumEntanglementStore((s) => s.collapseOnMeasure);
  const lastMeasurement = useQuantumEntanglementStore((s) => s.lastMeasurement);

  const prepareBasis = useQuantumEntanglementStore((s) => s.prepareBasis);
  const prepareProductPresets = useQuantumEntanglementStore((s) => s.prepareProductPresets);
  const prepareBellPreset = useQuantumEntanglementStore((s) => s.prepareBellPreset);
  const setPartialThetaDeg = useQuantumEntanglementStore((s) => s.setPartialThetaDeg);
  const setCpAngleDeg = useQuantumEntanglementStore((s) => s.setCpAngleDeg);
  const applyOp = useQuantumEntanglementStore((s) => s.applyOp);
  const preparePhiPlusViaCircuit = useQuantumEntanglementStore(
    (s) => s.preparePhiPlusViaCircuit,
  );

  const setShotCount = useQuantumEntanglementStore((s) => s.setShotCount);
  const setCollapseOnMeasure = useQuantumEntanglementStore((s) => s.setCollapseOnMeasure);
  const runJointMeasurement = useQuantumEntanglementStore((s) => s.runJointMeasurement);

  const addCircuitStep = useQuantumEntanglementStore((s) => s.addCircuitStep);
  const moveCircuitStep = useQuantumEntanglementStore((s) => s.moveCircuitStep);
  const removeCircuitStep = useQuantumEntanglementStore((s) => s.removeCircuitStep);
  const clearCircuit = useQuantumEntanglementStore((s) => s.clearCircuit);
  const executeCircuit = useQuantumEntanglementStore((s) => s.executeCircuit);
  const resetEntanglementLab = useQuantumEntanglementStore((s) => s.resetEntanglementLab);

  const probs = computeJointProbabilities(currentState);
  const concurrence = computePureStateConcurrence(currentState);
  const entClass = classifyPureEntanglement(concurrence);
  const correlations = computeBellCorrelations(currentState);

  return (
    <div className="space-y-3">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'state', label: 'State & Bell Lab' },
              { id: 'circuit', label: 'Two-Qubit Circuit' },
              { id: 'measure', label: 'Measurement & Correlations' },
            ] as Array<{ id: TwoQubitTab; label: string }>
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
        <span className="font-mono text-[10px] text-cyan-300">
          C = {concurrence.toFixed(3)} ({entClass})
        </span>
      </div>

      {validationError && (
        <div className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {validationError}
        </div>
      )}

      {/* TAB 1: State & Bell Lab */}
      {activeTab === 'state' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Basis & Product States (q₁ ⊗ q₂)
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                (|00⟩,|01⟩,|10⟩,|11⟩)
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {BASIS_STATES.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => prepareBasis(b)}
                  className="rounded border border-slate-800 bg-slate-900/80 py-1.5 font-mono text-xs text-slate-200 hover:border-sky-500/45 hover:bg-sky-500/10"
                >
                  |{b}⟩
                </button>
              ))}
              <button
                type="button"
                onClick={() => prepareProductPresets('+', '0')}
                className="rounded border border-slate-800 bg-slate-900/80 py-1.5 font-mono text-xs text-cyan-200 hover:border-sky-500/45"
              >
                |+0⟩
              </button>
              <button
                type="button"
                onClick={() => prepareProductPresets('+', '+')}
                className="rounded border border-slate-800 bg-slate-900/80 py-1.5 font-mono text-xs text-cyan-200 hover:border-sky-500/45"
              >
                |++⟩
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Bell States (Direct Educational Presets)
              </span>
              <button
                type="button"
                onClick={preparePhiPlusViaCircuit}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200 hover:bg-emerald-500/25"
              >
                <Sparkles className="h-3 w-3" />
                Prepare |Φ⁺⟩ via H₁ + CNOT₁₂
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {BELL_STATES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => prepareBellPreset(b.id)}
                  className="rounded border border-indigo-500/35 bg-indigo-500/10 py-1.5 font-mono text-xs text-indigo-200 hover:bg-indigo-500/20"
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="tq-partial-theta" className="text-slate-300">
                  Partial Entanglement |ψ(θ)⟩ = cosθ|00⟩ + sinθ|11⟩
                </label>
                <span className="font-mono text-cyan-300">
                  θ = {partialThetaDeg.toFixed(0)}°
                </span>
              </div>
              <input
                id="tq-partial-theta"
                type="range"
                className="lab-slider w-full"
                min={0}
                max={90}
                step={5}
                value={partialThetaDeg}
                onChange={(e) => setPartialThetaDeg(Number(e.target.value))}
              />
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              Single-Qubit Gates (U₁ = U⊗I, U₂ = I⊗U)
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="w-8 font-mono text-[10px] text-sky-300">q₁:</span>
                <div className="grid flex-1 grid-cols-6 gap-1">
                  {SINGLE_GATES.map((g) => (
                    <button
                      key={`q1-${g}`}
                      type="button"
                      onClick={() => applyOp({ kind: 'single', target: 1, gateId: g })}
                      className="rounded border border-sky-500/30 bg-sky-500/10 py-1 font-mono text-[11px] text-sky-200 hover:bg-sky-500/20"
                    >
                      {g}₁
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-8 font-mono text-[10px] text-pink-300">q₂:</span>
                <div className="grid flex-1 grid-cols-6 gap-1">
                  {SINGLE_GATES.map((g) => (
                    <button
                      key={`q2-${g}`}
                      type="button"
                      onClick={() => applyOp({ kind: 'single', target: 2, gateId: g })}
                      className="rounded border border-pink-500/30 bg-pink-500/10 py-1 font-mono text-[11px] text-pink-200 hover:bg-pink-500/20"
                    >
                      {g}₂
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-2.5">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Controlled Two-Qubit Gates
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyOp({ kind: 'cnot12' })}
                  className="rounded border border-emerald-500/35 bg-emerald-500/10 py-1.5 font-mono text-[11px] text-emerald-200 hover:bg-emerald-500/20"
                >
                  CNOT (1→2)
                </button>
                <button
                  type="button"
                  onClick={() => applyOp({ kind: 'cnot21' })}
                  className="rounded border border-emerald-500/35 bg-emerald-500/10 py-1.5 font-mono text-[11px] text-emerald-200 hover:bg-emerald-500/20"
                >
                  CNOT (2→1)
                </button>
                <button
                  type="button"
                  onClick={() => applyOp({ kind: 'cz' })}
                  className="rounded border border-amber-500/35 bg-amber-500/10 py-1.5 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20"
                >
                  CZ
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyOp({ kind: 'cp', angleRad: (cpAngleDeg * Math.PI) / 180 })
                  }
                  className="rounded border border-indigo-500/35 bg-indigo-500/10 py-1.5 font-mono text-[11px] text-indigo-200 hover:bg-indigo-500/20"
                >
                  CP({cpAngleDeg}°)
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400">
                <label htmlFor="tq-cp-angle">CP Phase φ:</label>
                <input
                  id="tq-cp-angle"
                  type="range"
                  className="lab-slider flex-1"
                  min={0}
                  max={360}
                  step={15}
                  value={cpAngleDeg}
                  onChange={(e) => setCpAngleDeg(Number(e.target.value))}
                />
                <span className="font-mono text-indigo-300">{cpAngleDeg}°</span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Recent Two-Qubit Operations
            </div>
            {opHistory.length === 0 ? (
              <p className="text-xs text-slate-500">
                State initialized at |00⟩. Apply gates or select a preset above.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {opHistory.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Two-Qubit Circuit Builder */}
      {activeTab === 'circuit' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Two-Qubit Circuit Builder (q₁, q₂)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={executeCircuit}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Play className="h-3 w-3" />
                  Run Circuit
                </button>
                <button
                  type="button"
                  onClick={resetEntanglementLab}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-700"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset |00⟩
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
              {(['X', 'Z', 'H', 'S'] as GateId[]).map((g) => (
                <button
                  key={`c1-${g}`}
                  type="button"
                  onClick={() =>
                    addCircuitStep({
                      type: 'gate',
                      op: { kind: 'single', target: 1, gateId: g },
                    })
                  }
                  className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[11px] text-sky-200"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {g}₁
                </button>
              ))}
              {(['X', 'Z', 'H', 'S'] as GateId[]).map((g) => (
                <button
                  key={`c2-${g}`}
                  type="button"
                  onClick={() =>
                    addCircuitStep({
                      type: 'gate',
                      op: { kind: 'single', target: 2, gateId: g },
                    })
                  }
                  className="inline-flex items-center gap-0.5 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[11px] text-pink-200"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {g}₂
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  addCircuitStep({ type: 'gate', op: { kind: 'cnot12' } })
                }
                className="inline-flex items-center gap-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 font-mono text-[11px] text-emerald-200"
              >
                <Plus className="h-2.5 w-2.5" />
                CNOT(1→2)
              </button>
              <button
                type="button"
                onClick={() =>
                  addCircuitStep({ type: 'gate', op: { kind: 'cnot21' } })
                }
                className="inline-flex items-center gap-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 font-mono text-[11px] text-emerald-200"
              >
                <Plus className="h-2.5 w-2.5" />
                CNOT(2→1)
              </button>
              <button
                type="button"
                onClick={() => addCircuitStep({ type: 'gate', op: { kind: 'cz' } })}
                className="inline-flex items-center gap-0.5 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-mono text-[11px] text-amber-200"
              >
                <Plus className="h-2.5 w-2.5" />
                CZ
              </button>
              <button
                type="button"
                onClick={() =>
                  addCircuitStep({
                    type: 'gate',
                    op: { kind: 'cp', angleRad: (cpAngleDeg * Math.PI) / 180 },
                  })
                }
                className="inline-flex items-center gap-0.5 rounded border border-indigo-500/35 bg-indigo-500/10 px-2 py-1 font-mono text-[11px] text-indigo-200"
              >
                <Plus className="h-2.5 w-2.5" />
                CP({cpAngleDeg}°)
              </button>
              <button
                type="button"
                onClick={() => addCircuitStep({ type: 'measure' })}
                className="inline-flex items-center gap-0.5 rounded border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-mono text-[11px] text-amber-200"
              >
                <Plus className="h-2.5 w-2.5" />
                Measure
              </button>
            </div>
          </section>

          {/* Two-Wire Visual Diagram */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Two-Wire Schematic & Intermediate Entanglement Trace
            </div>
            {circuit.length === 0 ? (
              <p className="text-xs text-slate-500">
                Circuit is empty. Add gates above to build a two-qubit circuit.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="overflow-x-auto rounded border border-slate-800/80 bg-slate-950/70 p-2.5 font-mono text-[11px]">
                  <div className="flex items-center gap-2 pb-1.5">
                    <span className="w-7 text-sky-300">q₁:</span>
                    <div className="flex flex-1 items-center gap-2 border-b border-slate-700 pb-1">
                      {circuit.map((step, idx) => {
                        let cell = '───';
                        if (step.type === 'measure') cell = '[M]';
                        else if (step.op.kind === 'single' && step.op.target === 1) {
                          cell = `[${step.op.gateId}]`;
                        } else if (step.op.kind === 'cnot12') cell = '[●]';
                        else if (step.op.kind === 'cnot21') cell = '[⊕]';
                        else if (step.op.kind === 'cz' || step.op.kind === 'cp') {
                          cell = '[●]';
                        }
                        return (
                          <span
                            key={`w1-${step.id}-${idx}`}
                            className="min-w-[54px] text-center text-sky-200"
                          >
                            {cell}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="w-7 text-pink-300">q₂:</span>
                    <div className="flex flex-1 items-center gap-2">
                      {circuit.map((step, idx) => {
                        let cell = '───';
                        if (step.type === 'measure') cell = '[M]';
                        else if (step.op.kind === 'single' && step.op.target === 2) {
                          cell = `[${step.op.gateId}]`;
                        } else if (step.op.kind === 'cnot12') cell = '[⊕]';
                        else if (step.op.kind === 'cnot21') cell = '[●]';
                        else if (step.op.kind === 'cz') cell = '[Z]';
                        else if (step.op.kind === 'cp') cell = '[P]';
                        return (
                          <span
                            key={`w2-${step.id}-${idx}`}
                            className="min-w-[54px] text-center text-pink-200"
                          >
                            {cell}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {circuit.map((step, idx) => {
                  const tr = circuitTrace[idx];
                  const label =
                    step.type === 'measure'
                      ? 'Measure (q₁, q₂)'
                      : formatTwoQubitOpLabel(step.op);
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
                          C={tr.concurrence.toFixed(2)} • Tr(ρ₁²)={tr.purity1.toFixed(2)} •
                          P(00)={(tr.probabilities.p00 * 100).toFixed(0)}% P(11)=
                          {(tr.probabilities.p11 * 100).toFixed(0)}%
                        </span>
                      )}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveCircuitStep(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move step earlier"
                          className="rounded border border-slate-800 p-0.5 text-slate-400 hover:text-slate-200 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCircuitStep(idx, 1)}
                          disabled={idx === circuit.length - 1}
                          aria-label="Move step later"
                          className="rounded border border-slate-800 p-0.5 text-slate-400 hover:text-slate-200 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCircuitStep(idx)}
                          aria-label="Remove step"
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

      {/* TAB 3: Joint Measurement & Correlations */}
      {activeTab === 'measure' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Joint Computational-Basis Measurement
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

            <div className="space-y-2 text-xs">
              {(
                [
                  { id: '00' as const, p: probs.p00, color: 'bg-sky-400' },
                  { id: '01' as const, p: probs.p01, color: 'bg-indigo-400' },
                  { id: '10' as const, p: probs.p10, color: 'bg-cyan-400' },
                  { id: '11' as const, p: probs.p11, color: 'bg-pink-400' },
                ] as const
              ).map((item) => (
                <div key={item.id}>
                  <div className="mb-0.5 flex justify-between font-mono text-[11px]">
                    <span className="text-slate-300">P({item.id})</span>
                    <span className="text-slate-200">{(item.p * 100).toFixed(2)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className={`h-full ${item.color}`}
                      style={{ width: `${item.p * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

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
                onClick={runJointMeasurement}
                className="rounded border border-cyan-500/45 bg-cyan-500/15 px-3 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                Measure Joint ({shotCount} shots)
              </button>
            </div>

            {lastMeasurement && (
              <div className="mt-2.5 space-y-1 rounded border border-slate-800/80 bg-slate-950/70 p-2.5 font-mono text-[11px]">
                {BASIS_STATES.map((b) => (
                  <div key={b} className="flex justify-between">
                    <span className="text-slate-400">Outcome {b}:</span>
                    <span className="text-sky-300">
                      {lastMeasurement.counts[b]}/{lastMeasurement.shots} (Emp{' '}
                      {(lastMeasurement.frequencies[b] * 100).toFixed(1)}% vs Theory{' '}
                      {(lastMeasurement.probabilities[`p${b}`] * 100).toFixed(1)}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              Pauli Correlations (⟨X⊗X⟩, ⟨Y⊗Y⟩, ⟨Z⊗Z⟩)
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono text-xs">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">⟨X⊗X⟩</div>
                <div className="text-sky-300">{correlations.xx.toFixed(3)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">⟨Y⊗Y⟩</div>
                <div className="text-indigo-300">{correlations.yy.toFixed(3)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">⟨Z⊗Z⟩</div>
                <div className="text-cyan-300">{correlations.zz.toFixed(3)}</div>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Observing correlated outcomes in a single computational basis (e.g., 00/11 for
              |Φ⁺⟩) demonstrates classical-like correlation in that basis; proving Bell
              nonlocality requires multi-setting measurements (such as CHSH).
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
