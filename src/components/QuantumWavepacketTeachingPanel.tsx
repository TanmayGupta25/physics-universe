import { CheckCircle2, GraduationCap, RotateCcw } from 'lucide-react';
import { useQuantumStore } from '../state/quantumStore';

interface WavepacketActivity {
  id: string;
  topic: string;
  prompt: string;
  correctOptionId: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  explanation: string;
}

const WAVEPACKET_ACTIVITIES: ReadonlyArray<WavepacketActivity> = [
  {
    id: 'free-spreading',
    topic: '1. Spreading',
    prompt: 'As a free Gaussian wavepacket propagates in V(x) = 0, what happens to its spatial width?',
    correctOptionId: 'spreads',
    options: [
      { id: 'spreads', label: 'It spreads wider over time (dispersion)' },
      { id: 'shrinks', label: 'It narrows to a point' },
      { id: 'constant', label: 'Its shape stays rigid' },
    ],
    explanation:
      'Numerical TDSE: Different k-components travel at different phase/group speeds (ω = ħk²/2m), causing the packet width σ(t) to grow while conserving norm and energy.',
  },
  {
    id: 'initial-width',
    topic: '2. Width σ_x',
    prompt: 'How does making the initial packet narrower (smaller σ_x) affect its dispersion rate?',
    correctOptionId: 'faster-spread',
    options: [
      { id: 'faster-spread', label: 'Spreads faster due to broader momentum uncertainty Δp' },
      { id: 'slower-spread', label: 'Spreads slower' },
      { id: 'no-effect', label: 'No effect on spreading' },
    ],
    explanation:
      'Heisenberg uncertainty (σ_x σ_p ≥ ħ/2): narrower spatial localization requires a wider spread of momenta k, so faster and slower components separate more rapidly.',
  },
  {
    id: 'central-momentum',
    topic: '3. Momentum k₀',
    prompt: 'What happens when central wave number k₀ increases?',
    correctOptionId: 'faster-group',
    options: [
      { id: 'faster-group', label: 'Group velocity v_g = ħk₀/m increases' },
      { id: 'slower-group', label: 'Packet slows down' },
      { id: 'stationary', label: 'Packet stays at x₀' },
    ],
    explanation:
      'Numerical TDSE: The packet center translates at the group velocity v_g = ħk₀/m while internal phase ripples oscillate faster.',
  },
  {
    id: 'particle-mass',
    topic: '4. Mass m',
    prompt: 'If particle mass m is doubled at fixed k₀, how does evolution change?',
    correctOptionId: 'slower',
    options: [
      { id: 'slower', label: 'Both group speed (ħk₀/m) and spreading rate decrease' },
      { id: 'faster', label: 'Packet moves and spreads twice as fast' },
      { id: 'unchanged', label: 'Mass has no effect' },
    ],
    explanation:
      'Both kinetic energy T = ħ²k²/(2m) and group velocity ħk₀/m scale inversely with mass m, so heavier particles move and disperse more slowly.',
  },
  {
    id: 'tunnelling',
    topic: '5. Tunnelling',
    prompt: 'When a wavepacket with E₀ < V₀ hits a finite barrier, what does the TDSE predict?',
    correctOptionId: 'split',
    options: [
      { id: 'split', label: 'Packet splits into reflected and transmitted sub-packets' },
      { id: 'all-reflect', label: '100% reflects with zero transmitted density' },
      { id: 'all-pass', label: '100% passes unchanged' },
    ],
    explanation:
      'Numerical TDSE: While most of the packet reflects, an evanescent tail penetrates the barrier and emerges as a smaller transmitted wavepacket.',
  },
  {
    id: 'barrier-width',
    topic: '6. Barrier Width',
    prompt: 'How does widening the potential barrier affect transmitted probability P_right?',
    correctOptionId: 'less-t',
    options: [
      { id: 'less-t', label: 'Transmitted probability drops sharply' },
      { id: 'more-t', label: 'Transmitted probability increases' },
      { id: 'same-t', label: 'Transmitted probability is independent of width' },
    ],
    explanation:
      'A wider barrier attenuates the evanescent modes more strongly before they reach x₂, reducing P_right and increasing reflected probability P_left.',
  },
  {
    id: 'energy-dist',
    topic: '7. Energy Spread',
    prompt: 'Why does a wavepacket not match a single stationary plane-wave transmission T(E₀) exactly?',
    correctOptionId: 'superposition',
    options: [
      { id: 'superposition', label: 'A localized packet is a superposition of many k and E components' },
      { id: 'violation', label: 'Energy conservation fails in 1D' },
      { id: 'fft-bug', label: 'Only because of numerical rounding' },
    ],
    explanation:
      'By Fourier decomposition, a finite-width Gaussian contains a distribution of momenta around k₀, so total transmission is an energy-weighted average over T(E).',
  },
  {
    id: 'resolution',
    topic: '8. Resolution',
    prompt: 'How do grid size N and timestep Δt affect the Split-Operator FFT solver?',
    correctOptionId: 'accuracy',
    options: [
      { id: 'accuracy', label: 'Finer Δx and smaller Δt reduce splitting and aliasing errors' },
      { id: 'worse', label: 'Smaller Δt increases error' },
      { id: 'irrelevant', label: 'Resolution has no effect on ⟨H⟩ drift' },
    ],
    explanation:
      'Second-order Strang splitting has local error O(Δt³) and global error O(Δt²), while FFT requires Δx small enough to resolve the largest k-modes without aliasing.',
  },
];

export function QuantumWavepacketTeachingPanel() {
  const wpTeachingOpen = useQuantumStore((s) => s.wpTeachingOpen);
  const wpQuestionIndex = useQuantumStore((s) => s.wpQuestionIndex);
  const wpPrediction = useQuantumStore((s) => s.wpPrediction);
  const wpEvaluated = useQuantumStore((s) => s.wpEvaluated);

  const setWpTeachingOpen = useQuantumStore((s) => s.setWpTeachingOpen);
  const selectWpQuestion = useQuantumStore((s) => s.selectWpQuestion);
  const setWpPrediction = useQuantumStore((s) => s.setWpPrediction);
  const evaluateWpQuestion = useQuantumStore((s) => s.evaluateWpQuestion);
  const resetWpTeachingState = useQuantumStore((s) => s.resetWpTeachingState);

  const setWpPotentialType = useQuantumStore((s) => s.setWpPotentialType);
  const setWpSigmaNm = useQuantumStore((s) => s.setWpSigmaNm);
  const setWpK0InvNm = useQuantumStore((s) => s.setWpK0InvNm);
  const setWpPotentialWidthNm = useQuantumStore((s) => s.setWpPotentialWidthNm);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);

  const q = WAVEPACKET_ACTIVITIES[wpQuestionIndex] ?? WAVEPACKET_ACTIVITIES[0];
  const isCorrect = wpPrediction === q.correctOptionId;

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Wavepacket Activities (1–8)</span>
        </div>
        <button
          type="button"
          onClick={() => setWpTeachingOpen(!wpTeachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {wpTeachingOpen ? 'Collapse' : 'Start Activities'}
        </button>
      </div>

      {!wpTeachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          8 prediction-first activities exploring dispersion, uncertainty, momentum,
          mass, tunnelling, and numerical resolution in the TDSE solver.
        </p>
      ) : (
        <div className="mt-2.5 space-y-2.5 text-[11px]">
          <div className="grid grid-cols-4 gap-1">
            {WAVEPACKET_ACTIVITIES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectWpQuestion(idx)}
                className={`rounded border px-1 py-1 text-[9px] font-medium ${
                  wpQuestionIndex === idx
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.topic}
              </button>
            ))}
          </div>

          <p className="font-medium leading-relaxed text-slate-200">{q.prompt}</p>

          <div className="space-y-1">
            {q.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWpPrediction(opt.id)}
                className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                  wpPrediction === opt.id
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full border ${
                    wpPrediction === opt.id
                      ? 'border-indigo-300 bg-indigo-400'
                      : 'border-slate-600'
                  }`}
                />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5">
            <span className="text-[10px] text-slate-400">Load preset setup:</span>
            <button
              type="button"
              onClick={() => {
                if (q.id === 'free-spreading') setWpPotentialType('free');
                else if (q.id === 'initial-width') {
                  setWpPotentialType('free');
                  setWpSigmaNm(0.25);
                } else if (q.id === 'central-momentum') {
                  setWpPotentialType('free');
                  setWpK0InvNm(10.0);
                } else if (q.id === 'particle-mass') {
                  setMassMultiplierMe(2.0);
                } else if (q.id === 'barrier-width') {
                  setWpPotentialType('barrier');
                  setWpPotentialWidthNm(1.2);
                } else {
                  setWpPotentialType('barrier');
                }
              }}
              className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
            >
              Apply Setup
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!wpPrediction}
              onClick={evaluateWpQuestion}
              className="inline-flex flex-1 items-center justify-center rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Check Prediction
            </button>
            <button
              type="button"
              onClick={resetWpTeachingState}
              title="Reset Activity"
              className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {wpEvaluated && wpPrediction && (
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
                <span>{isCorrect ? 'Correct!' : 'Review the Physics'}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                {q.explanation}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
