import { useState } from 'react';
import {
  QC_DEMO_PRESETS,
  QUANTUM_HARDWARE_PARTS,
  type QcDemoId,
  type QuantumHardwarePartId,
} from '../simulation/calculations/quantumComputingEngine';
import { type GateId } from '../simulation/calculations/quantumInformation';
import { type CircuitInstruction } from '../simulation/calculations/quantumSimulator';
import { useQuantumComputingStore } from '../state/quantumComputingStore';
import { QuantumHardwareCanvas } from './quantumComputing/QuantumHardwareScene';

const SINGLE_GATES: GateId[] = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T'];

function formatInstructionLabel(inst: CircuitInstruction): string {
  if (inst.kind === 'measure') {
    return `Measure Q${inst.target}`;
  }
  const op = inst.op;
  if (op.kind === 'single') return `${op.gateId} (Q${op.target})`;
  if (op.kind === 'cnot') return `CNOT (ctrl Q${op.control} → Q${op.target})`;
  if (op.kind === 'cz') return `CZ (ctrl Q${op.control} → Q${op.target})`;
  return op.kind.toUpperCase();
}

export function QuantumComputingWorkspace() {
  const {
    activeTab,
    selectedHardwarePart,
    explodedHardware,
    thetaRad,
    phiRad,
    blochState,
    lastSingleMeasurement,
    demoId,
    numQubits,
    instructions,
    seed,
    circuitOutput,
    setActiveTab,
    selectHardwarePart,
    setExplodedHardware,
    setBlochAngles,
    measureSingleQubit,
    loadDemo,
    addInstruction,
    removeInstruction,
    moveInstruction,
    runShotsWithNewSeed,
  } = useQuantumComputingStore();

  const hwPart = QUANTUM_HARDWARE_PARTS[selectedHardwarePart];
  const [targetQubit, setTargetQubit] = useState(1);
  const safeTarget = Math.min(numQubits, Math.max(1, targetQubit));

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Header + Sub-Tabs */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              QUANTUM COMPUTING — FROM QUBITS TO QUANTUM CIRCUITS
            </h2>
            <p className="text-[11px] text-slate-400">
              Superconducting dilution refrigerator schematic + exact classical state-vector simulator
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['hardware', '1. 3D Cryo Hardware'],
                ['bloch', '2. Qubit & Bloch Explorer'],
                ['circuit', '3. Circuit Lab & Demos'],
                ['apps', '4. Applications & Limits'],
              ] as Array<[typeof activeTab, string]>
            ).map(([tid, label]) => (
              <button
                key={tid}
                type="button"
                onClick={() => setActiveTab(tid)}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] ${
                  activeTab === tid
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* TAB 1: 3D Hardware */}
      {activeTab === 'hardware' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <section className="relative h-80 overflow-hidden rounded-lg border border-slate-800/90 bg-[#03050a] lg:col-span-2">
            <QuantumHardwareCanvas />
            <div className="pointer-events-none absolute left-2.5 top-2.5 rounded border border-slate-700/80 bg-[#060a14]/85 px-2 py-1 font-mono text-[10px] text-amber-200">
              EDUCATIONAL HARDWARE SCHEMATIC (NOT A PHYSICAL QUANTUM COMPUTER)
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                Hardware Component Inspector
              </span>
              <button
                type="button"
                onClick={() => setExplodedHardware(!explodedHardware)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                  explodedHardware
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {explodedHardware ? 'Collapse' : 'Exploded View'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(QUANTUM_HARDWARE_PARTS) as QuantumHardwarePartId[]).map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => selectHardwarePart(pid)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                    selectedHardwarePart === pid
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {pid.replace('-', ' ')}
                </button>
              ))}
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5 space-y-1 text-[11px]">
              <div className="font-semibold text-sky-200">{hwPart.name}</div>
              <div className="font-mono text-[10px] text-emerald-300">Stage: {hwPart.temperature}</div>
              <p className="text-slate-300">{hwPart.purpose}</p>
              <p className="text-slate-400">{hwPart.detail}</p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Single-Qubit Bloch Explorer */}
      {activeTab === 'bloch' && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
            <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
              Single-Qubit State Controls
            </div>
            <p className="text-[11px] text-slate-400">
              Unlike a classical bit (strictly 0 or 1), a qubit exists in a coherent superposition α|0⟩ + β|1⟩ until measured.
            </p>
            <div>
              <div className="flex justify-between"><label htmlFor="qc-theta">Polar θ (rad)</label><span className="font-mono">{thetaRad.toFixed(2)}</span></div>
              <input id="qc-theta" type="range" className="lab-slider w-full" min={0} max={Math.PI} step={0.05} value={thetaRad} onChange={(e) => setBlochAngles(Number(e.target.value), phiRad)} />
            </div>
            <div>
              <div className="flex justify-between"><label htmlFor="qc-phi">Azimuth φ (rad)</label><span className="font-mono">{phiRad.toFixed(2)}</span></div>
              <input id="qc-phi" type="range" className="lab-slider w-full" min={0} max={2 * Math.PI} step={0.05} value={phiRad} onChange={(e) => setBlochAngles(thetaRad, Number(e.target.value))} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setBlochAngles(0, 0)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-200">|0⟩</button>
              <button type="button" onClick={() => setBlochAngles(Math.PI, 0)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-200">|1⟩</button>
              <button type="button" onClick={() => setBlochAngles(Math.PI / 2, 0)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-200">|+⟩</button>
              <button type="button" onClick={() => setBlochAngles(Math.PI / 2, Math.PI / 2)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-200">|+i⟩</button>
              <button type="button" onClick={measureSingleQubit} className="rounded border border-pink-400/70 bg-pink-500/20 px-2.5 py-1 font-mono text-[10px] text-pink-200">
                Sample Measurement
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
            <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              State Vector &amp; Born Probabilities
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2 font-mono text-[11px] text-sky-200">
              |ψ⟩ = {blochState.alphaRe.toFixed(3)}|0⟩ + ({blochState.betaRe.toFixed(3)} {blochState.betaIm >= 0 ? '+' : '−'} {Math.abs(blochState.betaIm).toFixed(3)}i)|1⟩
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-slate-400">P(0) = |α|²</div>
                <div className="text-sky-300">{(blochState.p0 * 100).toFixed(1)}%</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2">
                <div className="text-slate-400">P(1) = |β|²</div>
                <div className="text-pink-300">{(blochState.p1 * 100).toFixed(1)}%</div>
              </div>
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              Bloch Vector (x, y, z) = ({blochState.blochX.toFixed(2)}, {blochState.blochY.toFixed(2)}, {blochState.blochZ.toFixed(2)})
            </div>
            {lastSingleMeasurement !== null && (
              <div className="rounded border border-pink-500/40 bg-pink-500/15 p-2 font-mono text-[11px] text-pink-200">
                Sampled outcome: |{lastSingleMeasurement}⟩ (one measurement does not reveal the full state!)
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: Quantum Circuit Editor & Demonstrations */}
      {activeTab === 'circuit' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(QC_DEMO_PRESETS) as QcDemoId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => loadDemo(id)}
                  className={`rounded border px-2.5 py-1 font-mono text-[10px] ${
                    demoId === id
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300'
                  }`}
                >
                  {QC_DEMO_PRESETS[id].label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-300">{QC_DEMO_PRESETS[demoId].explanation}</p>
          </section>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  Gate Editor ({numQubits} Qubits)
                </span>
                <div className="flex items-center gap-1 font-mono text-[10px]">
                  <span className="text-slate-400">Target:</span>
                  {Array.from({ length: numQubits }, (_, idx) => idx + 1).map((q) => (
                    <button
                      key={`tq-${q}`}
                      type="button"
                      onClick={() => setTargetQubit(q)}
                      className={`rounded border px-1.5 py-0.5 ${
                        safeTarget === q
                          ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      Q{q}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {SINGLE_GATES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      addInstruction({
                        id: `usr-${Date.now()}-${g}`,
                        kind: 'gate',
                        op: { kind: 'single', target: safeTarget, gateId: g },
                      })
                    }
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-200 hover:border-sky-500"
                  >
                    + {g}(Q{safeTarget})
                  </button>
                ))}
                {numQubits >= 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      addInstruction({
                        id: `usr-${Date.now()}-cnot`,
                        kind: 'gate',
                        op: {
                          kind: 'cnot',
                          control: safeTarget,
                          target: safeTarget === 1 ? 2 : 1,
                        },
                      })
                    }
                    className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-200"
                  >
                    + CNOT({safeTarget}→{safeTarget === 1 ? 2 : 1})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    addInstruction({
                      id: `usr-${Date.now()}-meas`,
                      kind: 'measure',
                      target: safeTarget,
                    })
                  }
                  className="rounded border border-pink-500/40 bg-pink-500/15 px-2 py-0.5 font-mono text-[10px] text-pink-200"
                >
                  + Measure(Q{safeTarget})
                </button>
              </div>

              <div className="max-h-44 space-y-1 overflow-y-auto">
                {instructions.map((inst, idx) => (
                  <div key={inst.id} className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2 py-1 font-mono text-[10px]">
                    <span className="text-slate-200">
                      {idx + 1}. {formatInstructionLabel(inst)}
                    </span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveInstruction(idx, -1)} className="rounded border border-slate-700 px-1.5 text-slate-300">↑</button>
                      <button type="button" onClick={() => moveInstruction(idx, 1)} className="rounded border border-slate-700 px-1.5 text-slate-300">↓</button>
                      <button type="button" onClick={() => removeInstruction(idx)} className="rounded border border-rose-500/40 px-1.5 text-rose-300">×</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                  Exact Probabilities &amp; Seeded Shots (seed={seed})
                </span>
                <button
                  type="button"
                  onClick={runShotsWithNewSeed}
                  className="rounded border border-sky-500/50 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] text-sky-200"
                >
                  Resample Shots
                </button>
              </div>
              <div className="space-y-1 font-mono text-[10px]">
                {circuitOutput.basisLabels.map((label, i) => {
                  const p = circuitOutput.execution.probabilities[i] ?? 0;
                  const count = circuitOutput.histogram.counts.get(i) ?? 0;
                  return (
                    <div key={label} className="flex items-center gap-2">
                      <span className="w-12 text-slate-300">{label}</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded bg-slate-900">
                        <div className="h-full bg-sky-400" style={{ width: `${(p * 100).toFixed(1)}%` }} />
                      </div>
                      <span className="w-28 text-right text-slate-300">
                        {(p * 100).toFixed(1)}% ({count})
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: Applications & Limitations */}
      {activeTab === 'apps' && (
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
          <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
            Applications, Noise &amp; Honest Limitations
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
              <div className="font-semibold text-emerald-300">Target Application Domains</div>
              <ul className="mt-1 list-disc pl-4 text-[11px] text-slate-300 space-y-0.5">
                <li>Quantum simulation of many-body physics &amp; quantum chemistry</li>
                <li>Selected cryptographic algorithms (Shor factoring, Grover search)</li>
                <li>Combinatorial optimization research &amp; fundamental physics tests</li>
              </ul>
            </div>
            <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5">
              <div className="font-semibold text-amber-300">Hardware Constraints &amp; Scope</div>
              <ul className="mt-1 list-disc pl-4 text-[11px] text-slate-300 space-y-0.5">
                <li>Real qubits suffer decoherence, gate infidelity, and readout errors</li>
                <li>Quantum error correction requires large physical-to-logical qubit overhead</li>
                <li>Quantum computers do not outperform classical CPUs on every everyday task</li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
