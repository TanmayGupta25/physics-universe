import { ArrowDown, ArrowUp, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { DeutschFunctionId } from '../simulation/calculations/quantumAlgorithms';
import type { GateId } from '../simulation/calculations/quantumInformation';
import {
  DEFAULT_RESOURCE_POLICY,
  formatSimulatorOpLabel,
  indexToBitString,
} from '../simulation/calculations/quantumSimulator';
import {
  type AlgorithmsTab,
  getSimMemorySummary,
  useQuantumAlgorithmsStore,
} from '../state/quantumAlgorithmsStore';
import { QuantumCircuitVisualizer } from './QuantumCircuitVisualizer';

const DEUTSCH_OPTIONS: Array<{ id: DeutschFunctionId; label: string }> = [
  { id: 'constant-0', label: 'Constant 0 (f=0)' },
  { id: 'constant-1', label: 'Constant 1 (f=1)' },
  { id: 'balanced-id', label: 'Balanced ID (f=x)' },
  { id: 'balanced-not', label: 'Balanced NOT (f=¬x)' },
];

const SIM_GATES: GateId[] = ['X', 'Y', 'Z', 'H', 'S', 'T'];

export function QuantumAlgorithmsWorkspaceTabs() {
  const [simTarget, setSimTarget] = useState(1);
  const [simControl, setSimControl] = useState(1);
  const [simCnotTarget, setSimCnotTarget] = useState(2);
  const [selectedStepIdx, setSelectedStepIdx] = useState<number | undefined>(
    undefined,
  );

  const activeTab = useQuantumAlgorithmsStore((s) => s.activeTab);
  const setActiveTab = useQuantumAlgorithmsStore((s) => s.setActiveTab);

  // Simulator state
  const simNumQubits = useQuantumAlgorithmsStore((s) => s.simNumQubits);
  const simInstructions = useQuantumAlgorithmsStore((s) => s.simInstructions);
  const simExecution = useQuantumAlgorithmsStore((s) => s.simExecution);
  const simShots = useQuantumAlgorithmsStore((s) => s.simShots);
  const simSampling = useQuantumAlgorithmsStore((s) => s.simSampling);
  const simError = useQuantumAlgorithmsStore((s) => s.simError);

  const setSimNumQubits = useQuantumAlgorithmsStore((s) => s.setSimNumQubits);
  const addSimInstruction = useQuantumAlgorithmsStore((s) => s.addSimInstruction);
  const addSimMeasure = useQuantumAlgorithmsStore((s) => s.addSimMeasure);
  const moveSimInstruction = useQuantumAlgorithmsStore((s) => s.moveSimInstruction);
  const removeSimInstruction = useQuantumAlgorithmsStore(
    (s) => s.removeSimInstruction,
  );
  const clearSimCircuit = useQuantumAlgorithmsStore((s) => s.clearSimCircuit);
  const runSimCircuit = useQuantumAlgorithmsStore((s) => s.runSimCircuit);
  const setSimShots = useQuantumAlgorithmsStore((s) => s.setSimShots);
  const sampleSimResult = useQuantumAlgorithmsStore((s) => s.sampleSimResult);

  // Deutsch
  const deutschFn = useQuantumAlgorithmsStore((s) => s.deutschFn);
  const deutschResult = useQuantumAlgorithmsStore((s) => s.deutschResult);
  const setDeutschFn = useQuantumAlgorithmsStore((s) => s.setDeutschFn);

  // Bernstein-Vazirani
  const bvHiddenBits = useQuantumAlgorithmsStore((s) => s.bvHiddenBits);
  const bvShots = useQuantumAlgorithmsStore((s) => s.bvShots);
  const bvError = useQuantumAlgorithmsStore((s) => s.bvError);
  const bvResult = useQuantumAlgorithmsStore((s) => s.bvResult);
  const setBvHiddenBits = useQuantumAlgorithmsStore((s) => s.setBvHiddenBits);
  const setBvShots = useQuantumAlgorithmsStore((s) => s.setBvShots);
  const rerunBv = useQuantumAlgorithmsStore((s) => s.rerunBv);

  // Grover
  const groverQubits = useQuantumAlgorithmsStore((s) => s.groverQubits);
  const groverMarked = useQuantumAlgorithmsStore((s) => s.groverMarked);
  const groverIterations = useQuantumAlgorithmsStore((s) => s.groverIterations);
  const groverError = useQuantumAlgorithmsStore((s) => s.groverError);
  const groverResult = useQuantumAlgorithmsStore((s) => s.groverResult);
  const setGroverParams = useQuantumAlgorithmsStore((s) => s.setGroverParams);

  // QFT
  const qftQubits = useQuantumAlgorithmsStore((s) => s.qftQubits);
  const qftPreset = useQuantumAlgorithmsStore((s) => s.qftPreset);
  const qftBasisIndex = useQuantumAlgorithmsStore((s) => s.qftBasisIndex);
  const qftInverse = useQuantumAlgorithmsStore((s) => s.qftInverse);
  const qftRoundTrip = useQuantumAlgorithmsStore((s) => s.qftRoundTrip);
  const qftError = useQuantumAlgorithmsStore((s) => s.qftError);
  const qftResult = useQuantumAlgorithmsStore((s) => s.qftResult);
  const setQftParams = useQuantumAlgorithmsStore((s) => s.setQftParams);

  const resetAlgorithmsLab = useQuantumAlgorithmsStore(
    (s) => s.resetAlgorithmsLab,
  );

  return (
    <div className="space-y-3">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'simulator', label: 'Circuit Simulator' },
              { id: 'deutsch', label: 'Deutsch' },
              { id: 'bv', label: 'Bernstein–Vazirani' },
              { id: 'grover', label: 'Grover Search' },
              { id: 'qft', label: 'QFT' },
            ] as Array<{ id: AlgorithmsTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                activeTab === t.id
                  ? 'bg-sky-500/20 text-sky-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={resetAlgorithmsLab}
          className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300 hover:border-slate-700"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Lab
        </button>
      </div>

      {/* TAB 1: CONFIGURABLE CIRCUIT SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Classical State-Vector Simulator (Limit: {DEFAULT_RESOURCE_POLICY.maxQubits} qubits)
              </span>
              <span className="font-mono text-[10px] text-cyan-300">
                2^{simNumQubits} = {(1 << simNumQubits).toLocaleString()} amps •{' '}
                {getSimMemorySummary(simNumQubits)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <label htmlFor="alg-sim-qubits" className="text-slate-300">
                Qubits (n):
              </label>
              <input
                id="alg-sim-qubits"
                type="range"
                className="lab-slider flex-1"
                min={1}
                max={12}
                step={1}
                value={simNumQubits}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setSimNumQubits(n);
                  setSimTarget(Math.min(simTarget, n));
                  setSimControl(Math.min(simControl, n));
                  setSimCnotTarget(Math.min(simCnotTarget, n));
                }}
              />
              <span className="font-mono text-sky-300">{simNumQubits}</span>
              <button
                type="button"
                onClick={() => setSimNumQubits(20)}
                className="rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-400 hover:text-slate-200"
                title="Test resource safeguard above 16-qubit limit"
              >
                Test 20Q Limit
              </button>
            </div>

            {simError && (
              <div className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                {simError}
              </div>
            )}

            <QuantumCircuitVisualizer
              numQubits={simNumQubits}
              instructions={simInstructions}
              activeStepIndex={selectedStepIdx}
            />

            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="text-slate-400">Target:</span>
              <select
                aria-label="Simulator target qubit"
                value={simTarget}
                onChange={(e) => setSimTarget(Number(e.target.value))}
                className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-slate-200"
              >
                {Array.from({ length: simNumQubits }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    q{i + 1}
                  </option>
                ))}
              </select>
              {SIM_GATES.map((g) => (
                <button
                  key={`sim-${g}`}
                  type="button"
                  onClick={() =>
                    addSimInstruction({ kind: 'single', target: simTarget, gateId: g })
                  }
                  className="inline-flex items-center gap-0.5 rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-sky-200"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {g}
                </button>
              ))}
              {simNumQubits >= 2 && (
                <>
                  <select
                    aria-label="Simulator CNOT control"
                    value={simControl}
                    onChange={(e) => setSimControl(Number(e.target.value))}
                    className="rounded border border-slate-800 bg-slate-900 px-1 py-0.5 font-mono text-slate-200"
                  >
                    {Array.from({ length: simNumQubits }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        c:q{i + 1}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Simulator CNOT target"
                    value={simCnotTarget}
                    onChange={(e) => setSimCnotTarget(Number(e.target.value))}
                    className="rounded border border-slate-800 bg-slate-900 px-1 py-0.5 font-mono text-slate-200"
                  >
                    {Array.from({ length: simNumQubits }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        t:q{i + 1}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      addSimInstruction({
                        kind: 'cnot',
                        control: simControl,
                        target: simCnotTarget,
                      })
                    }
                    className="rounded border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-emerald-200"
                  >
                    +CNOT
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => addSimMeasure(simTarget)}
                className="rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-amber-200"
              >
                +M(q{simTarget})
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={runSimCircuit}
                  className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
                >
                  <Play className="h-3 w-3" />
                  Run Circuit
                </button>
                <button
                  type="button"
                  onClick={clearSimCircuit}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Simulator shot count"
                  value={simShots}
                  onChange={(e) => setSimShots(Number(e.target.value))}
                  className="rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-200"
                >
                  <option value={100}>100 shots</option>
                  <option value={1000}>1,000 shots</option>
                  <option value={10000}>10,000 shots</option>
                </select>
                <button
                  type="button"
                  onClick={sampleSimResult}
                  className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200"
                >
                  Sample Born Rule
                </button>
              </div>
            </div>
          </section>

          {/* Circuit Instruction List + Top Probabilities */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex justify-between font-mono text-[10px] text-slate-400">
              <span>Instruction List &amp; Exact Probabilities</span>
              <span>
                ||ψ||²={simExecution.normSquared.toFixed(6)} •{' '}
                {simExecution.executionTimeMs.toFixed(2)} ms
              </span>
            </div>
            {simInstructions.length > 0 && (
              <div className="space-y-1">
                {simInstructions.map((instr, idx) => (
                  <div
                    key={instr.id}
                    onMouseEnter={() => setSelectedStepIdx(idx)}
                    onMouseLeave={() => setSelectedStepIdx(undefined)}
                    className="flex items-center justify-between rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1 font-mono text-[10px]"
                  >
                    <span className="text-sky-200">
                      #{idx + 1}{' '}
                      {instr.kind === 'measure'
                        ? `Measure q${instr.target}`
                        : formatSimulatorOpLabel(instr.op)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSimInstruction(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move instruction up"
                        className="rounded border border-slate-800 p-0.5 text-slate-400 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSimInstruction(idx, 1)}
                        disabled={idx === simInstructions.length - 1}
                        aria-label="Move instruction down"
                        className="rounded border border-slate-800 p-0.5 text-slate-400 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSimInstruction(idx)}
                        aria-label="Remove instruction"
                        className="rounded border border-slate-800 p-0.5 text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 font-mono text-[10px]">
              {Array.from(
                { length: Math.min(8, simExecution.probabilities.length) },
                (_, i) => {
                  const p = simExecution.probabilities[i];
                  return (
                    <div
                      key={i}
                      className="rounded border border-slate-800/80 bg-slate-950/70 p-1.5"
                    >
                      <div className="flex justify-between">
                        <span className="text-sky-300">
                          |{indexToBitString(i, simNumQubits)}⟩
                        </span>
                        <span>{(p * 100).toFixed(1)}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                        <div className="h-full bg-cyan-400" style={{ width: `${p * 100}%` }} />
                      </div>
                    </div>
                  );
                },
              )}
            </div>

            {simSampling && (
              <div className="rounded border border-slate-800/80 bg-slate-950/70 p-2 font-mono text-[10px]">
                <div className="mb-1 text-cyan-300">
                  Sampled Histogram ({simSampling.shots} shots):
                </div>
                <div className="flex flex-wrap gap-2">
                  {simSampling.topOutcomes.slice(0, 6).map((o) => (
                    <span key={o.index} className="text-slate-300">
                      |{o.bits}⟩: {o.count} ({(o.frequency * 100).toFixed(1)}% vs exact{' '}
                      {(o.theoreticalProb * 100).toFixed(1)}%)
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: DEUTSCH ALGORITHM */}
      {activeTab === 'deutsch' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              Select Boolean Function f: &#123;0, 1&#125; → &#123;0, 1&#125; (1 Oracle Query)
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {DEUTSCH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeutschFn(opt.id)}
                  className={`rounded border px-2 py-1.5 text-[11px] font-medium ${
                    deutschFn === opt.id
                      ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <QuantumCircuitVisualizer
              numQubits={2}
              instructions={deutschResult.instructions}
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">Oracle Truth Table</div>
                {deutschResult.truthTable.map((row) => (
                  <div key={row.x} className="text-slate-200">
                    f({row.x}) = {row.fx}
                  </div>
                ))}
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">Final q₁ Marginal</div>
                <div className="text-sky-300">
                  P(q₁=0) = {(deutschResult.pQubit1Zero * 100).toFixed(2)}%
                </div>
                <div className="text-pink-300">
                  P(q₁=1) = {(deutschResult.pQubit1One * 100).toFixed(2)}%
                </div>
              </div>
              <div className="rounded border border-emerald-500/35 bg-emerald-500/10 p-2">
                <div className="text-[10px] text-emerald-300">Classification</div>
                <div className="text-sm font-bold uppercase text-emerald-200">
                  {deutschResult.classification}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Phase kickback encodes (−1)^f(x) onto q₁ in superposition; the final H
              interferes |0⟩ and |1⟩ amplitudes so q₁ = 0 iff f(0) = f(1) (constant) and
              q₁ = 1 iff f(0) ≠ f(1) (balanced) using 1 oracle query instead of 2.
            </p>
          </section>
        </div>
      )}

      {/* TAB 3: BERNSTEIN–VAZIRANI */}
      {activeTab === 'bv' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Hidden String s ∈ &#123;0, 1&#125;ⁿ, f_s(x) = s·x mod 2
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  aria-label="Hidden bit string s"
                  value={bvHiddenBits}
                  onChange={(e) => setBvHiddenBits(e.target.value.trim())}
                  className="w-28 rounded border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-xs text-cyan-200"
                  placeholder="e.g. 101"
                />
                {['000', '101', '111', '1010'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBvHiddenBits(preset)}
                    className="rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {bvError && (
              <div className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                {bvError}
              </div>
            )}

            <QuantumCircuitVisualizer
              numQubits={bvResult.totalQubits}
              instructions={bvResult.instructions}
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">Hidden vs Recovered</div>
                <div className="text-slate-200">Hidden s: {bvResult.hiddenBits}</div>
                <div className="text-emerald-300">
                  Recovered: {bvResult.recoveredBits}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">Exact Theory</div>
                <div className="text-cyan-300">
                  P(s) = {bvResult.exactTargetProbability.toFixed(6)}
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Sampled ({bvShots} shots)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setBvShots(bvShots);
                      rerunBv();
                    }}
                    className="text-sky-300 underline"
                  >
                    Resample
                  </button>
                </div>
                <div className="text-sky-300">
                  Top: {bvResult.sampling.topOutcomes[0]?.bits.slice(0, bvResult.inputQubits)} (
                  {bvResult.sampling.topOutcomes[0]?.count}/{bvShots})
                </div>
              </div>
            </div>

            {bvResult.truthTableSample.length > 0 && (
              <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2 font-mono text-[10px] text-slate-300">
                <span className="text-slate-400">Truth Table f_s(x): </span>
                {bvResult.truthTableSample
                  .map((r) => `${r.x}→${r.fx}`)
                  .join(' • ')}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: GROVER SEARCH */}
      {activeTab === 'grover' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="gr-n" className="text-slate-300">Qubits n (N=2ⁿ)</label>
                  <span className="font-mono text-cyan-300">
                    {groverQubits} (N={1 << groverQubits})
                  </span>
                </div>
                <input
                  id="gr-n"
                  type="range"
                  className="lab-slider w-full"
                  min={2}
                  max={6}
                  step={1}
                  value={groverQubits}
                  onChange={(e) =>
                    setGroverParams({ numQubits: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="gr-marked" className="text-slate-300">Marked State</label>
                  <span className="font-mono text-sky-300">
                    |{groverResult.markedBits}⟩ ({groverMarked})
                  </span>
                </div>
                <input
                  id="gr-marked"
                  type="range"
                  className="lab-slider w-full"
                  min={0}
                  max={(1 << groverQubits) - 1}
                  step={1}
                  value={groverMarked}
                  onChange={(e) =>
                    setGroverParams({ markedIndex: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <label htmlFor="gr-iter" className="text-slate-300">
                    Iterations r (Rec: {groverResult.recommendedIterations})
                  </label>
                  <span className="font-mono text-emerald-300">{groverIterations}</span>
                </div>
                <input
                  id="gr-iter"
                  type="range"
                  className="lab-slider w-full"
                  min={0}
                  max={10}
                  step={1}
                  value={groverIterations}
                  onChange={(e) =>
                    setGroverParams({ iterations: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            {groverError && (
              <div className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                {groverError}
              </div>
            )}

            <QuantumCircuitVisualizer
              numQubits={groverQubits}
              instructions={groverResult.instructions}
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">Exact Simulated P(marked)</div>
                <div className="text-emerald-300">
                  {(groverResult.simulatedSuccessProb * 100).toFixed(3)}%
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">
                  Theoretical sin²((2r+1)θ)
                </div>
                <div className="text-cyan-300">
                  {(groverResult.theoreticalSuccessProb * 100).toFixed(3)}% (Δ=
                  {groverResult.discrepancy.toExponential(1)})
                </div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-[10px] text-slate-400">
                  Sampled ({groverResult.sampling.shots} shots)
                </div>
                <div className="text-sky-300">
                  |{groverResult.markedBits}⟩:{' '}
                  {groverResult.sampling.counts.get(groverMarked) ?? 0}/
                  {groverResult.sampling.shots}
                </div>
              </div>
            </div>

            {/* Amplitude Amplification Curve */}
            <div className="rounded border border-slate-800/80 bg-slate-950/70 p-2 space-y-1">
              <div className="font-mono text-[10px] text-slate-400">
                Amplitude Amplification Curve vs. Iteration r (Note over-rotation past r=
                {groverResult.recommendedIterations})
              </div>
              <div className="grid grid-cols-6 gap-1 sm:grid-cols-8 font-mono text-[10px]">
                {groverResult.iterationCurve.slice(0, 8).map((pt) => (
                  <div
                    key={pt.r}
                    className={`rounded border p-1 text-center ${
                      pt.r === groverIterations
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300'
                    }`}
                  >
                    <div>r={pt.r}</div>
                    <div className="text-cyan-300">
                      {(pt.simulatedProb * 100).toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: QUANTUM FOURIER TRANSFORM */}
      {activeTab === 'qft' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <label htmlFor="qft-n" className="text-slate-300">Qubits:</label>
                <select
                  id="qft-n"
                  value={qftQubits}
                  onChange={(e) => setQftParams({ numQubits: Number(e.target.value) })}
                  className="rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-slate-200"
                >
                  {[2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} qubits (N={1 << n})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['basis', 'Basis |x⟩'],
                    ['uniform', 'Uniform |+⟩⊗ⁿ'],
                    ['complex', 'Complex Superpos'],
                  ] as const
                ).map(([p, lbl]) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setQftParams({ preset: p })}
                    className={`rounded border px-2 py-1 text-[11px] ${
                      qftPreset === p
                        ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {qftPreset === 'basis' && (
              <div className="flex items-center gap-2 text-[11px]">
                <label htmlFor="qft-basis" className="text-slate-300">
                  Basis Input |x⟩:
                </label>
                <input
                  id="qft-basis"
                  type="range"
                  className="lab-slider flex-1"
                  min={0}
                  max={(1 << qftQubits) - 1}
                  step={1}
                  value={qftBasisIndex}
                  onChange={(e) =>
                    setQftParams({ basisIndex: Number(e.target.value) })
                  }
                />
                <span className="font-mono text-cyan-300">
                  |{indexToBitString(qftBasisIndex, qftQubits)}⟩ ({qftBasisIndex})
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={qftInverse}
                  onChange={(e) => setQftParams({ inverse: e.target.checked })}
                  className="h-3.5 w-3.5 accent-sky-400"
                />
                Inverse QFT (QFT†)
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={qftRoundTrip}
                  onChange={(e) =>
                    setQftParams({ applyInverseAfter: e.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-emerald-400"
                />
                Apply Inverse After (Round-Trip Verify)
              </label>
            </div>

            {qftError && (
              <div className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
                {qftError}
              </div>
            )}

            <QuantumCircuitVisualizer
              numQubits={qftQubits}
              instructions={qftResult.instructions}
            />

            <div className="flex flex-wrap justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/70 p-2 font-mono text-[11px]">
              <span className="text-slate-300">
                ||ψ||² = {qftResult.normSquared.toFixed(6)}
              </span>
              {qftResult.dftMaxError !== null && (
                <span className="text-cyan-300">
                  Max Error vs Direct DFT: {qftResult.dftMaxError.toExponential(2)}
                </span>
              )}
              {qftResult.roundTripEquivalent !== null && (
                <span
                  className={
                    qftResult.roundTripEquivalent
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }
                >
                  Round-Trip Recovered:{' '}
                  {qftResult.roundTripEquivalent ? 'YES (exact)' : 'NO'}
                </span>
              )}
            </div>

            <div className="overflow-x-auto max-h-48">
              <table className="w-full border-collapse font-mono text-[10px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="p-1 text-left">Basis</th>
                    <th className="p-1 text-right">In Prob</th>
                    <th className="p-1 text-right">Out Re + Im</th>
                    <th className="p-1 text-right">Out Prob</th>
                    <th className="p-1 text-right">Phase</th>
                  </tr>
                </thead>
                <tbody>
                  {qftResult.rows.slice(0, 16).map((row) => (
                    <tr key={row.index} className="border-t border-slate-800/60">
                      <td className="p-1 text-sky-300">|{row.bits}⟩</td>
                      <td className="p-1 text-right text-slate-400">
                        {(row.inProb * 100).toFixed(1)}%
                      </td>
                      <td className="p-1 text-right text-slate-200">
                        {row.outRe.toFixed(3)}
                        {row.outIm >= 0 ? '+' : '−'}
                        {Math.abs(row.outIm).toFixed(3)}i
                      </td>
                      <td className="p-1 text-right text-cyan-300">
                        {(row.outProb * 100).toFixed(1)}%
                      </td>
                      <td className="p-1 text-right text-indigo-300">
                        {row.outMag > 1e-4
                          ? `${((row.outPhaseRad * 180) / Math.PI).toFixed(0)}°`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-slate-400">
              QFT transforms quantum amplitudes and phases into the frequency domain; a
              single computational-basis measurement samples |b_y|² and does not expose
              all complex amplitudes simultaneously.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
