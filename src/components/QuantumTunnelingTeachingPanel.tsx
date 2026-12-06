import { CheckCircle2, GraduationCap, Info, RotateCcw } from 'lucide-react';
import {
  createElectronTunnelingParams,
  solveRectangularBarrier,
} from '../simulation/calculations/quantumTunneling';
import { useQuantumStore } from '../state/quantumStore';

interface TunnelingQuestion {
  id: string;
  topic: string;
  prompt: string;
  instruction: string;
  correctOptionId: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  explanation: string;
}

const TUNNELING_QUESTIONS: ReadonlyArray<TunnelingQuestion> = [
  {
    id: 'width-increase',
    topic: 'Width a',
    prompt:
      'What happens to transmission probability T when barrier width a is doubled (0.50 nm → 1.00 nm) with E < V₀?',
    instruction: 'Predict first, then set Barrier Width a = 1.00 nm and compare.',
    correctOptionId: 'drops-exp',
    options: [
      { id: 'drops-exp', label: 'Decreases sharply (exponential suppression)' },
      { id: 'drops-linear', label: 'Decreases by exactly 1/2' },
      { id: 'increases', label: 'Increases' },
      { id: 'unchanged', label: 'Remains unchanged' },
    ],
    explanation:
      'Inside the barrier (E < V₀), the wavefunction decays exponentially as e^(−κx). Doubling width a doubles κa, causing transmission T ∝ e^(−2κa) to drop exponentially.',
  },
  {
    id: 'energy-increase',
    topic: 'Energy E',
    prompt:
      'As incident energy E increases toward V₀ (while staying E < V₀), how does transmission T change?',
    instruction: 'Predict first, then raise E from 1.20 eV to 1.75 eV (V₀ = 2.00 eV).',
    correctOptionId: 'increases',
    options: [
      { id: 'increases', label: 'Increases significantly' },
      { id: 'decreases', label: 'Decreases toward zero' },
      { id: 'unchanged', label: 'Stays constant until E > V₀' },
      { id: 'zero', label: 'Drops to zero at E = V₀' },
    ],
    explanation:
      'Increasing E reduces V₀ − E, which shrinks κ = √(2m(V₀ − E))/ħ and weakens the exponential decay inside the barrier, raising T.',
  },
  {
    id: 'mass-compare',
    topic: 'Mass m',
    prompt:
      'If particle mass m is doubled (1.0 mₑ → 2.0 mₑ) for E < V₀, what happens to tunnelling?',
    instruction: 'Predict first, then switch to Editable Mass and set 2.0 mₑ.',
    correctOptionId: 'decreases',
    options: [
      { id: 'decreases', label: 'Transmission T decreases' },
      { id: 'increases', label: 'Transmission T increases' },
      { id: 'unchanged', label: 'Mass cancels out and T is unchanged' },
      { id: 'oscillates', label: 'T becomes 100%' },
    ],
    explanation:
      'Since κ = √(2m(V₀ − E))/ħ ∝ √m, heavier particles have a larger decay constant κ and therefore tunnel far less readily than lighter particles like electrons.',
  },
  {
    id: 'above-vs-below',
    topic: 'E > V₀',
    prompt:
      'When particle energy exceeds the barrier (E > V₀), is transmission always 100% in quantum mechanics?',
    instruction: 'Predict first, then set E = 2.60 eV (above V₀ = 2.00 eV) and check R & T.',
    correctOptionId: 'partial-ref',
    options: [
      { id: 'always-100', label: 'Yes, T = 100% for all E > V₀' },
      { id: 'partial-ref', label: 'No, partial reflection usually occurs (R > 0 except at resonances)' },
      { id: 'always-0', label: 'No, reflection is 100%' },
      { id: 'forbidden', label: 'Wavefunction vanishes for E > V₀' },
    ],
    explanation:
      'Unlike a classical particle (which always passes with T = 100% when E > V₀), a quantum wave partially reflects at potential steps—reaching T = 100% only at constructive-interference resonances k′a = nπ.',
  },
];

export function QuantumTunnelingTeachingPanel() {
  const tunnelEnergyEv = useQuantumStore((s) => s.tunnelEnergyEv);
  const barrierHeightEv = useQuantumStore((s) => s.barrierHeightEv);
  const barrierWidthNm = useQuantumStore((s) => s.barrierWidthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const tunnelTeachingOpen = useQuantumStore((s) => s.tunnelTeachingOpen);
  const tunnelQuestionIndex = useQuantumStore((s) => s.tunnelQuestionIndex);
  const tunnelPrediction = useQuantumStore((s) => s.tunnelPrediction);
  const tunnelBaselineT = useQuantumStore((s) => s.tunnelBaselineT);
  const tunnelEvaluated = useQuantumStore((s) => s.tunnelEvaluated);

  const setTunnelTeachingOpen = useQuantumStore((s) => s.setTunnelTeachingOpen);
  const selectTunnelQuestion = useQuantumStore((s) => s.selectTunnelQuestion);
  const setTunnelPrediction = useQuantumStore((s) => s.setTunnelPrediction);
  const evaluateTunnelQuestion = useQuantumStore((s) => s.evaluateTunnelQuestion);
  const resetTunnelTeachingState = useQuantumStore((s) => s.resetTunnelTeachingState);
  const setBarrierWidthNm = useQuantumStore((s) => s.setBarrierWidthNm);
  const setTunnelEnergyEv = useQuantumStore((s) => s.setTunnelEnergyEv);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);

  const q = TUNNELING_QUESTIONS[tunnelQuestionIndex] ?? TUNNELING_QUESTIONS[0];
  const massMult = particlePreset === 'electron' ? 1 : massMultiplierMe;
  const sol = solveRectangularBarrier(
    createElectronTunnelingParams(
      tunnelEnergyEv,
      barrierHeightEv,
      barrierWidthNm,
      massMult
    )
  );
  const isCorrect = tunnelPrediction === q.correctOptionId;

  return (
    <div className="space-y-3">
      {/* Guided Tunnelling Experiments */}
      <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Guided Tunnelling Experiments</span>
          </div>
          <button
            type="button"
            onClick={() => setTunnelTeachingOpen(!tunnelTeachingOpen)}
            className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
          >
            {tunnelTeachingOpen ? 'Collapse' : 'Start Guided Quiz'}
          </button>
        </div>

        {!tunnelTeachingOpen ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            Test 4 predictions on barrier width, incident energy, particle mass, and
            above-barrier reflection using the exact scattering solver.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5 text-[11px]">
            <div className="grid grid-cols-4 gap-1">
              {TUNNELING_QUESTIONS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTunnelQuestion(idx)}
                  className={`rounded border px-1 py-1 text-[9.5px] font-medium ${
                    tunnelQuestionIndex === idx
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Q{idx + 1}: {item.topic}
                </button>
              ))}
            </div>

            <p className="font-medium leading-relaxed text-slate-200">{q.prompt}</p>
            <p className="text-[10px] text-slate-400">{q.instruction}</p>

            <div className="space-y-1">
              {q.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTunnelPrediction(opt.id)}
                  className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    tunnelPrediction === opt.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full border ${
                      tunnelPrediction === opt.id
                        ? 'border-indigo-300 bg-indigo-400'
                        : 'border-slate-600'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5">
              <span className="text-[10px] text-slate-400">
                Base T: {((tunnelBaselineT ?? sol.transmissionCoeff) * 100).toFixed(2)}% →
                Now:{' '}
                <span className="font-mono text-cyan-300">
                  {(sol.transmissionCoeff * 100).toFixed(2)}%
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (q.id === 'width-increase') setBarrierWidthNm(1.0);
                  else if (q.id === 'energy-increase') setTunnelEnergyEv(1.75);
                  else if (q.id === 'mass-compare') setMassMultiplierMe(2.0);
                  else setTunnelEnergyEv(2.6);
                }}
                className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
              >
                Apply Test Value
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!tunnelPrediction}
                onClick={evaluateTunnelQuestion}
                className="inline-flex flex-1 items-center justify-center rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Compare Prediction &amp; Result
              </button>
              <button
                type="button"
                onClick={resetTunnelTeachingState}
                title="Reset Question"
                className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {tunnelEvaluated && tunnelPrediction && (
              <div
                className={`rounded border p-2.5 ${
                  isCorrect
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-amber-500/40 bg-amber-500/10'
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium text-slate-100">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      isCorrect ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  <span>{isCorrect ? 'Correct!' : 'Compare with Scattering Result'}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  {q.explanation}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Physical Concepts Card */}
      <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5 text-[11px] leading-relaxed text-slate-400">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Info className="h-3.5 w-3.5 text-sky-400" />
          <span>Physical Principles (1D Idealized Scattering)</span>
        </div>
        <ul className="list-disc space-y-1 pl-4">
          <li>
            <strong className="text-slate-200">Classical vs. Quantum:</strong> A classical
            particle with E &lt; V₀ has negative kinetic energy inside the barrier and is
            100% reflected. Quantum waves satisfy Schrödinger&apos;s equation with
            evanescent decay e^(−κx), yielding T &gt; 0.
          </li>
          <li>
            <strong className="text-slate-200">Energy Conservation:</strong> Tunnelling
            does not violate energy conservation—the transmitted particle has the exact
            same energy E as the incident particle; only the transmission probability
            amplitude is attenuated.
          </li>
          <li>
            <strong className="text-slate-200">Scope:</strong> Idealized 1D rectangular
            barrier; real alpha decay or semiconductor junctions involve 3D Coulomb/band
            potentials.
          </li>
        </ul>
      </section>
    </div>
  );
}
