import { AlertTriangle, CheckCircle2, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { evaluateChshExperiment } from '../simulation/calculations/chshBell';
import {
  analyzeDensityMatrix,
  computeMixedStateConcurrence,
  type NoiseChannelType,
} from '../simulation/calculations/quantumDensityMatrix';
import type { BellStateId } from '../simulation/calculations/quantumEntanglement';
import {
  type ChshShotOption,
  useQuantumDensityStore,
} from '../state/quantumDensityStore';

type MixedTab = 'density' | 'noise' | 'chsh';

const BASIS_LABELS = ['|00⟩', '|01⟩', '|10⟩', '|11⟩'] as const;
const BELL_IDS: BellStateId[] = ['Phi+', 'Phi-', 'Psi+', 'Psi-'];
const CHSH_SHOTS: ChshShotOption[] = [100, 1000, 10000];

const CHANNEL_INFO: Record<
  NoiseChannelType,
  { name: string; formula: string; note: string }
> = {
  'bit-flip': {
    name: 'Bit-Flip',
    formula: 'E(ρ) = (1−p)ρ + p XρX',
    note: 'Applies X error with probability p on the selected qubit.',
  },
  'phase-flip': {
    name: 'Phase-Flip',
    formula: 'E(ρ) = (1−p)ρ + p ZρZ',
    note: 'Applies Z phase-flip with probability p; damps off-diagonal coherence.',
  },
  depolarizing: {
    name: 'Depolarizing',
    formula: 'E(ρ) = (1−p)ρ + (p/3)(XρX + YρY + ZρZ)',
    note: 'Applies X, Y, or Z error each with probability p/3 (total error probability p).',
  },
  'amplitude-damping': {
    name: 'Amplitude Damping',
    formula: 'K₀ = diag(1, √(1−γ)), K₁ = √γ |0⟩⟨1|',
    note: 'Models energy relaxation |1⟩ → |0⟩ with damping probability γ ∈ [0, 1].',
  },
};

export function MixedChshWorkspaceTabs() {
  const [activeTab, setActiveTab] = useState<MixedTab>('density');
  const [wernerP, setWernerP] = useState(0.2);

  const rho = useQuantumDensityStore((s) => s.rho);
  const stateLabel = useQuantumDensityStore((s) => s.stateLabel);
  const history = useQuantumDensityStore((s) => s.history);
  const validationError = useQuantumDensityStore((s) => s.validationError);

  const channelType = useQuantumDensityStore((s) => s.channelType);
  const targetQubit = useQuantumDensityStore((s) => s.targetQubit);
  const noiseProb = useQuantumDensityStore((s) => s.noiseProb);

  const chshAnglesDeg = useQuantumDensityStore((s) => s.chshAnglesDeg);
  const chshShots = useQuantumDensityStore((s) => s.chshShots);
  const lastFiniteShot = useQuantumDensityStore((s) => s.lastFiniteShot);

  const loadBasisState = useQuantumDensityStore((s) => s.loadBasisState);
  const loadBellState = useQuantumDensityStore((s) => s.loadBellState);
  const loadBellViaCircuit = useQuantumDensityStore((s) => s.loadBellViaCircuit);
  const loadMaximallyMixed = useQuantumDensityStore((s) => s.loadMaximallyMixed);
  const loadSeparableMixed = useQuantumDensityStore((s) => s.loadSeparableMixed);
  const loadBellWhiteNoise = useQuantumDensityStore((s) => s.loadBellWhiteNoise);
  const loadNoisePreset = useQuantumDensityStore((s) => s.loadNoisePreset);

  const setChannelType = useQuantumDensityStore((s) => s.setChannelType);
  const setTargetQubit = useQuantumDensityStore((s) => s.setTargetQubit);
  const setNoiseProb = useQuantumDensityStore((s) => s.setNoiseProb);
  const applyNoiseChannel = useQuantumDensityStore((s) => s.applyNoiseChannel);

  const setChshAngle = useQuantumDensityStore((s) => s.setChshAngle);
  const restoreDefaultChshAngles = useQuantumDensityStore(
    (s) => s.restoreDefaultChshAngles,
  );
  const setChshShots = useQuantumDensityStore((s) => s.setChshShots);
  const runFiniteShotChsh = useQuantumDensityStore((s) => s.runFiniteShotChsh);
  const resetDensityLab = useQuantumDensityStore((s) => s.resetDensityLab);

  const analysis = analyzeDensityMatrix(rho);
  const concurrence = computeMixedStateConcurrence(rho);
  const chsh = evaluateChshExperiment(rho, chshAnglesDeg);

  return (
    <div className="space-y-3">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060a14]/90 p-1.5">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: 'density', label: 'Density Matrix Explorer' },
              { id: 'noise', label: 'Quantum Noise Lab' },
              { id: 'chsh', label: 'CHSH Bell Experiment' },
            ] as Array<{ id: MixedTab; label: string }>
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
        <span className="font-mono text-[10px] text-amber-300">
          {analysis.isPure ? 'PURE' : 'MIXED'} • Tr(ρ²)={analysis.purity.toFixed(3)} • |S|=
          {chsh.absS.toFixed(3)}
        </span>
      </div>

      {validationError && (
        <div className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {validationError}
        </div>
      )}

      {/* TAB 1: Density Matrix Explorer */}
      {activeTab === 'density' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Pure &amp; Mixed Two-Qubit States ({stateLabel})
              </span>
              <button
                type="button"
                onClick={loadBellViaCircuit}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200 hover:bg-emerald-500/25"
              >
                <Sparkles className="h-3 w-3" />
                Prepare |Φ⁺⟩ via H₁+CNOT₁₂
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              <button
                type="button"
                onClick={() => loadBasisState('00')}
                className="rounded border border-slate-800 bg-slate-900/80 py-1 font-mono text-[11px] text-slate-200 hover:border-sky-500/45"
              >
                |00⟩
              </button>
              {BELL_IDS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => loadBellState(b)}
                  className="rounded border border-indigo-500/35 bg-indigo-500/10 py-1 font-mono text-[11px] text-indigo-200 hover:bg-indigo-500/20"
                >
                  |{b === 'Phi+' ? 'Φ⁺' : b === 'Phi-' ? 'Φ⁻' : b === 'Psi+' ? 'Ψ⁺' : 'Ψ⁻'}⟩
                </button>
              ))}
              <button
                type="button"
                onClick={loadMaximallyMixed}
                className="rounded border border-amber-500/35 bg-amber-500/10 py-1 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20"
              >
                I/4
              </button>
              <button
                type="button"
                onClick={loadSeparableMixed}
                className="rounded border border-slate-700 bg-slate-900 py-1 font-mono text-[10px] text-slate-300 hover:border-slate-500"
              >
                Sep Mix
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2 text-[11px]">
              <label htmlFor="werner-p" className="text-slate-300">
                Werner Mix (1−p)|Φ⁺⟩⟨Φ⁺| + p I/4:
              </label>
              <input
                id="werner-p"
                type="range"
                className="lab-slider flex-1"
                min={0}
                max={1}
                step={0.05}
                value={wernerP}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setWernerP(val);
                  loadBellWhiteNoise('Phi+', val);
                }}
              />
              <span className="font-mono text-cyan-300">p = {wernerP.toFixed(2)}</span>
            </div>
          </section>

          {/* 4x4 Density Matrix Table (Re and Im explicitly separated) */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                4×4 Density Matrix ρ (Basis: |00⟩, |01⟩, |10⟩, |11⟩)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Re (top) / Im (bottom)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[340px] border-collapse font-mono text-[10px]">
                <thead>
                  <tr>
                    <th className="p-1 text-left text-slate-500">ρ</th>
                    {BASIS_LABELS.map((lbl) => (
                      <th key={lbl} className="p-1 text-center text-sky-300">
                        {lbl}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rho.map((row, i) => (
                    <tr key={BASIS_LABELS[i]} className="border-t border-slate-800/80">
                      <td className="p-1 font-semibold text-sky-300">{BASIS_LABELS[i]}</td>
                      {row.map((cell, j) => {
                        const mag = Math.hypot(cell.re, cell.im);
                        const alphaBg = Math.min(0.38, mag * 0.65);
                        return (
                          <td
                            key={`${i}-${j}`}
                            className="border border-slate-800/70 p-1.5 text-center"
                            style={{
                              backgroundColor: `rgba(56, 189, 248, ${alphaBg.toFixed(3)})`,
                            }}
                          >
                            <div className="text-slate-100">{cell.re.toFixed(3)}</div>
                            <div className="text-[9px] text-indigo-300">
                              {cell.im >= 0 ? '+' : '−'}
                              {Math.abs(cell.im).toFixed(3)}i
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Eigenvalue Spectrum */}
            <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-2.5">
              <div className="flex justify-between font-mono text-[10px] text-slate-300">
                <span>Hermitian Eigenvalues (λ₁..λ₄ ≥ 0)</span>
                <span>
                  Tr={analysis.trace.toFixed(4)} • S(ρ)={analysis.vonNeumannEntropyBits.toFixed(4)} bits
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {analysis.eigenvalues.map((lam, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-slate-800 bg-slate-950/70 p-1.5 font-mono text-[10px]"
                  >
                    <div className="flex justify-between text-slate-400">
                      <span>λ{idx + 1}</span>
                      <span className="text-cyan-300">{lam.toFixed(3)}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full bg-cyan-400"
                        style={{ width: `${Math.max(0, Math.min(100, lam * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Quantum Noise Lab */}
      {activeTab === 'noise' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
              Bell + Noise Presets
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {(
                [
                  ['ideal-bell', 'Ideal |Φ⁺⟩'],
                  ['bell-bit-flip', 'Bit-Flip (0.25)'],
                  ['bell-phase-flip', 'Phase-Flip (0.25)'],
                  ['bell-depolarizing', 'Depolarizing (0.40)'],
                  ['bell-amp-damping', 'Amp-Damp (0.50)'],
                  ['sequential-noise', 'Sequential Noise'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => loadNoisePreset(id)}
                  className="rounded border border-slate-800 bg-slate-900/80 px-2 py-1.5 text-[11px] text-slate-200 hover:border-sky-500/45"
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Apply Kraus Channel E(ρ) = Σ Kₖ ρ Kₖ†
              </span>
              <button
                type="button"
                onClick={resetDensityLab}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300"
              >
                <RotateCcw className="h-3 w-3" />
                Reset |Φ⁺⟩
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(['bit-flip', 'phase-flip', 'depolarizing', 'amplitude-damping'] as const).map(
                (ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelType(ch)}
                    className={`rounded border px-2 py-1 text-[11px] font-medium ${
                      channelType === ch
                        ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {CHANNEL_INFO[ch].name}
                  </button>
                ),
              )}
            </div>

            <div className="rounded border border-slate-800/80 bg-slate-950/70 p-2 text-[11px]">
              <div className="font-mono text-cyan-300">
                {CHANNEL_INFO[channelType].formula}
              </div>
              <div className="mt-0.5 text-slate-400">
                {CHANNEL_INFO[channelType].note}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 text-[11px]">
                <span className="text-slate-400">Target:</span>
                {([1, 2] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setTargetQubit(q)}
                    className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                      targetQubit === q
                        ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    q{q}
                  </button>
                ))}
              </div>

              <div className="flex flex-1 items-center gap-2 text-[11px]">
                <label htmlFor="noise-prob" className="text-slate-300">
                  {channelType === 'amplitude-damping' ? 'γ:' : 'p:'}
                </label>
                <input
                  id="noise-prob"
                  type="range"
                  className="lab-slider flex-1"
                  min={0}
                  max={1}
                  step={0.05}
                  value={noiseProb}
                  onChange={(e) => setNoiseProb(Number(e.target.value))}
                />
                <span className="font-mono text-cyan-300">{noiseProb.toFixed(2)}</span>
              </div>

              <button
                type="button"
                onClick={applyNoiseChannel}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/45 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
              >
                <Play className="h-3 w-3" />
                Apply Channel
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-1.5">
            <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span>Sequential Operation History</span>
              <span>Current C(ρ)={concurrence.toFixed(3)} • |S|={chsh.absS.toFixed(3)}</span>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                No channels applied yet. Click Apply Channel above to evolve ρ sequentially.
              </p>
            ) : (
              <div className="space-y-1">
                {history.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2.5 py-1 font-mono text-[10px]"
                  >
                    <span className="text-sky-200">
                      #{idx + 1} {item.label}
                    </span>
                    <span className="text-slate-400">
                      Tr(ρ²): {item.purityBefore.toFixed(3)}→{item.purityAfter.toFixed(3)} •
                      C(ρ): {item.concurrenceBefore.toFixed(3)}→{item.concurrenceAfter.toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: CHSH Bell Experiment */}
      {activeTab === 'chsh' && (
        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                CHSH Bell Inequality: A(θ) = cos(θ)Z + sin(θ)X
              </span>
              <button
                type="button"
                onClick={restoreDefaultChshAngles}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300 hover:border-slate-700"
              >
                <RotateCcw className="h-3 w-3" />
                Default Angles (0°,90°,45°,−45°)
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  ['a', 'Qubit 1 Angle a'],
                  ['aPrime', 'Qubit 1 Angle a′'],
                  ['b', 'Qubit 2 Angle b'],
                  ['bPrime', 'Qubit 2 Angle b′'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-0.5 text-[11px]">
                  <div className="flex justify-between">
                    <label htmlFor={`chsh-${key}`} className="text-slate-300">
                      {label}
                    </label>
                    <span className="font-mono text-cyan-300">
                      {chshAnglesDeg[key].toFixed(0)}°
                    </span>
                  </div>
                  <input
                    id={`chsh-${key}`}
                    type="range"
                    className="lab-slider w-full"
                    min={-180}
                    max={180}
                    step={5}
                    value={chshAnglesDeg[key]}
                    onChange={(e) => setChshAngle(key, Number(e.target.value))}
                  />
                </div>
              ))}
            </div>

            {/* Four Correlations */}
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] sm:grid-cols-4">
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">E(a, b)</div>
                <div className="text-sky-300">{chsh.eAB.toFixed(4)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">E(a, b′)</div>
                <div className="text-sky-300">{chsh.eABPrime.toFixed(4)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">E(a′, b)</div>
                <div className="text-sky-300">{chsh.eAPrimeB.toFixed(4)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">−E(a′, b′)</div>
                <div className="text-indigo-300">{(-chsh.eAPrimeBPrime).toFixed(4)}</div>
              </div>
            </div>

            {/* Result Classification (text + icon, never color alone) */}
            <div
              className={`rounded border p-2.5 text-xs ${
                chsh.violatesClassical
                  ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-100'
                  : 'border-slate-700 bg-slate-900/80 text-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold">
                  {chsh.violatesClassical ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  )}
                  <span>
                    {chsh.classification === 'quantum-maximum'
                      ? 'QUANTUM TSIRELSON MAXIMUM (|S| ≈ 2√2)'
                      : chsh.classification === 'bell-violation'
                        ? 'CLASSICAL BOUND VIOLATED (|S| > 2)'
                        : 'AT OR BELOW CLASSICAL BOUND (|S| ≤ 2)'}
                  </span>
                </div>
                <span className="font-mono text-sm font-bold text-cyan-300">
                  S = {chsh.sValue.toFixed(6)} (|S| = {chsh.absS.toFixed(6)})
                </span>
              </div>
              <div className="mt-1 flex flex-wrap justify-between font-mono text-[10px] text-slate-300">
                <span>Classical LHV Bound: |S| ≤ 2.0000</span>
                <span>Quantum Tsirelson Bound: 2√2 ≈ {chsh.quantumBound.toFixed(6)}</span>
                <span>C(ρ) = {concurrence.toFixed(4)}</span>
              </div>
            </div>
          </section>

          {/* Finite-Shot CHSH Sampling */}
          <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Finite-Shot CHSH Sampling (Born Rule)
              </span>
              <div className="flex items-center gap-1">
                {CHSH_SHOTS.map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setChshShots(sc)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      chshShots === sc
                        ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {sc.toLocaleString()}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={runFiniteShotChsh}
                  className="ml-1 rounded border border-cyan-500/45 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                >
                  Sample CHSH ({chshShots})
                </button>
              </div>
            </div>

            {lastFiniteShot && (
              <div className="rounded border border-slate-800/80 bg-slate-950/70 p-2 font-mono text-[11px] space-y-1">
                <div className="flex justify-between text-cyan-300">
                  <span>Empirical S ({lastFiniteShot.shotsPerSetting} shots/setting):</span>
                  <span>
                    {lastFiniteShot.empiricalS.toFixed(4)} (|S_emp| ={' '}
                    {lastFiniteShot.absEmpiricalS.toFixed(4)})
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>E_emp(a,b)={lastFiniteShot.ab.empiricalE.toFixed(3)}</span>
                  <span>E_emp(a,b′)={lastFiniteShot.abPrime.empiricalE.toFixed(3)}</span>
                  <span>E_emp(a′,b)={lastFiniteShot.aPrimeB.empiricalE.toFixed(3)}</span>
                  <span>E_emp(a′,b′)={lastFiniteShot.aPrimeBPrime.empiricalE.toFixed(3)}</span>
                </div>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-slate-400">
              A CHSH violation (|S| &gt; 2) rules out local hidden-variable models
              satisfying measurement independence and locality; it does not allow
              faster-than-light communication.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
