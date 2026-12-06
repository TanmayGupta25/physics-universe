import { CheckCircle2, GraduationCap, Info, RotateCcw } from 'lucide-react';
import { useQuantumStore } from '../state/quantumStore';

interface HarmonicActivity {
  id: string;
  topic: string;
  prompt: string;
  correctOptionId: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  explanation: string;
}

const HARMONIC_ACTIVITIES: ReadonlyArray<HarmonicActivity> = [
  {
    id: 'n0-vs-n1',
    topic: '1. n=0 vs n=1',
    prompt: 'Compare n = 0 and n = 1. Where is the particle most likely to be found at n = 1?',
    correctOptionId: 'two-lobes',
    options: [
      { id: 'center', label: 'At the center x = 0' },
      { id: 'two-lobes', label: 'In two symmetric peaks away from x = 0 (node at x = 0)' },
      { id: 'uniform', label: 'Uniformly across the well' },
    ],
    explanation:
      'For n = 1, ψ₁(x) ∝ ξ e^(−ξ²/2) has 1 node at x = 0, so |ψ₁(0)|² = 0 and probability concentrates in two symmetric off-center lobes.',
  },
  {
    id: 'increase-n',
    topic: '2. Higher n',
    prompt: 'As quantum number n increases, how do the node count and turning-point range change?',
    correctOptionId: 'more-nodes-wider',
    options: [
      { id: 'more-nodes-wider', label: 'Node count equals n and turning points ±x_max widen' },
      { id: 'fewer-nodes', label: 'Nodes decrease while energy rises' },
      { id: 'fixed-width', label: 'Turning points stay fixed regardless of n' },
    ],
    explanation:
      'State n has exactly n spatial nodes and energy Eₙ = ħω(n + ½), pushing classical turning points outward as x_max ∝ √(n + ½).',
  },
  {
    id: 'double-omega',
    topic: '3. Double ω',
    prompt: 'If angular frequency ω is doubled (3.0 → 6.0×10¹⁴ rad/s), what happens to level spacing ΔE?',
    correctOptionId: 'doubles',
    options: [
      { id: 'doubles', label: 'Level spacing ΔE = ħω doubles' },
      { id: 'quadruples', label: 'Level spacing quadruples' },
      { id: 'halves', label: 'Level spacing halves' },
    ],
    explanation:
      'Harmonic oscillator levels are equally spaced with ΔE = ħω, so doubling ω doubles both E₀ and every level spacing ΔE.',
  },
  {
    id: 'increase-mass',
    topic: '4. Mass m',
    prompt: 'When particle mass m increases at fixed ω, how does the oscillator length a_ho change?',
    correctOptionId: 'shrinks',
    options: [
      { id: 'shrinks', label: 'a_ho = √(ħ / (mω)) shrinks, localizing the wavefunction more tightly' },
      { id: 'grows', label: 'a_ho increases proportionally to m' },
      { id: 'unchanged', label: 'a_ho is independent of mass' },
    ],
    explanation:
      'Because a_ho = √(ħ / (mω)), heavier particles have a smaller characteristic length and are more tightly confined near the potential minimum.',
  },
  {
    id: 'classical-compare',
    topic: '5. Classical',
    prompt: 'At n = 16, how does quantum |ψ₁₆(x)|² compare with classical time-sampled P_cl(x)?',
    correctOptionId: 'envelope',
    options: [
      { id: 'envelope', label: 'Rapid quantum oscillations average around the U-shaped classical envelope' },
      { id: 'identical', label: 'They become pointwise identical' },
      { id: 'zero-edges', label: 'Quantum probability peaks at x = 0 while classical vanishes there' },
    ],
    explanation:
      'At high n, the averaged quantum envelope rises toward the turning points where a classical oscillator slows down, illustrating the correspondence limit.',
  },
  {
    id: 'uncertainty',
    topic: '6. Uncertainty',
    prompt: 'Which harmonic oscillator eigenstate saturates the Heisenberg lower bound Δx·Δp = ħ/2?',
    correctOptionId: 'ground',
    options: [
      { id: 'ground', label: 'Only the ground state n = 0' },
      { id: 'all', label: 'All eigenstates n = 0, 1, 2, …' },
      { id: 'none', label: 'No eigenstate reaches ħ/2' },
    ],
    explanation:
      'Since Δx·Δp = (n + ½)ħ, only the Gaussian ground state (n = 0) achieves the minimum uncertainty product ħ/2.',
  },
];

export function QuantumHarmonicTeachingPanel() {
  const hoTeachingOpen = useQuantumStore((s) => s.hoTeachingOpen);
  const hoQuestionIndex = useQuantumStore((s) => s.hoQuestionIndex);
  const hoPrediction = useQuantumStore((s) => s.hoPrediction);
  const hoEvaluated = useQuantumStore((s) => s.hoEvaluated);

  const setHoTeachingOpen = useQuantumStore((s) => s.setHoTeachingOpen);
  const selectHoQuestion = useQuantumStore((s) => s.selectHoQuestion);
  const setHoPrediction = useQuantumStore((s) => s.setHoPrediction);
  const evaluateHoQuestion = useQuantumStore((s) => s.evaluateHoQuestion);
  const resetHoTeachingState = useQuantumStore((s) => s.resetHoTeachingState);
  const applyHarmonicPreset = useQuantumStore((s) => s.applyHarmonicPreset);
  const setHoOmega1e14 = useQuantumStore((s) => s.setHoOmega1e14);

  const q = HARMONIC_ACTIVITIES[hoQuestionIndex] ?? HARMONIC_ACTIVITIES[0];
  const isCorrect = hoPrediction === q.correctOptionId;

  return (
    <div className="space-y-3">
      <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Harmonic Oscillator Activities</span>
          </div>
          <button
            type="button"
            onClick={() => setHoTeachingOpen(!hoTeachingOpen)}
            className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
          >
            {hoTeachingOpen ? 'Collapse' : 'Start Activities'}
          </button>
        </div>

        {!hoTeachingOpen ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            6 prediction-first activities exploring zero-point energy, nodes, frequency
            spacing, oscillator length, uncertainty, and classical correspondence.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5 text-[11px]">
            <div className="grid grid-cols-3 gap-1">
              {HARMONIC_ACTIVITIES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectHoQuestion(idx)}
                  className={`rounded border px-1 py-1 text-[9px] font-medium ${
                    hoQuestionIndex === idx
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
                  onClick={() => setHoPrediction(opt.id)}
                  className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    hoPrediction === opt.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full border ${
                      hoPrediction === opt.id
                        ? 'border-indigo-300 bg-indigo-400'
                        : 'border-slate-600'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5">
              <span className="text-[10px] text-slate-400">Test setup:</span>
              <button
                type="button"
                onClick={() => {
                  if (q.id === 'n0-vs-n1') applyHarmonicPreset('first-excited');
                  else if (q.id === 'increase-n') applyHarmonicPreset('higher-excited');
                  else if (q.id === 'double-omega') setHoOmega1e14(6.0);
                  else if (q.id === 'increase-mass') applyHarmonicPreset('heavy-particle');
                  else if (q.id === 'classical-compare')
                    applyHarmonicPreset('classical-correspondence');
                  else applyHarmonicPreset('ground-state');
                }}
                className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
              >
                Apply Preset
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!hoPrediction}
                onClick={evaluateHoQuestion}
                className="inline-flex flex-1 items-center justify-center rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Check Prediction
              </button>
              <button
                type="button"
                onClick={resetHoTeachingState}
                title="Reset Activity"
                className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {hoEvaluated && hoPrediction && (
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

      <section className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5 text-[11px] leading-relaxed text-slate-400">
        <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Info className="h-3.5 w-3.5 text-sky-400" />
          <span>Key Concepts</span>
        </div>
        <p>
          A parabolic potential V(x) = ½mω²x² models small-amplitude restoring forces.
          Zero-point energy E₀ = ½ħω &gt; 0 is required by Δx·Δp ≥ ħ/2: localizing to x = 0
          would make Δp infinite.
        </p>
      </section>
    </div>
  );
}
