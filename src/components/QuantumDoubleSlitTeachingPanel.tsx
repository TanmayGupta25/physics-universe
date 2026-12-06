import { CheckCircle2, GraduationCap, Info, RotateCcw } from 'lucide-react';
import { useQuantumStore } from '../state/quantumStore';

interface DoubleSlitQuestion {
  id: string;
  topic: string;
  prompt: string;
  correctOptionId: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  explanation: string;
}

const DOUBLE_SLIT_QUESTIONS: ReadonlyArray<DoubleSlitQuestion> = [
  {
    id: 'slit-sep',
    topic: 'Separation d',
    prompt: 'What happens to the interference fringe spacing Δy when slit separation d increases?',
    correctOptionId: 'closer',
    options: [
      { id: 'wider', label: 'Fringes spread farther apart' },
      { id: 'closer', label: 'Fringes move closer together (Δy ∝ 1/d)' },
      { id: 'unchanged', label: 'Fringe spacing does not change' },
      { id: 'vanish', label: 'Interference disappears immediately' },
    ],
    explanation:
      'Because Δy ≈ λL / d, increasing slit separation d increases the phase gradient across the screen, packing bright and dark fringes closer together.',
  },
  {
    id: 'wavelength',
    topic: 'Wavelength λ',
    prompt: 'If wavelength λ increases (e.g. 450 nm → 700 nm), how does the fringe pattern change?',
    correctOptionId: 'wider',
    options: [
      { id: 'wider', label: 'Fringes spread farther apart (Δy ∝ λ)' },
      { id: 'closer', label: 'Fringes move closer together' },
      { id: 'single', label: 'Only a single peak remains' },
    ],
    explanation:
      'Longer wavelength requires a larger angle θ for the path difference d sinθ to reach one full wavelength λ, spreading fringes farther apart.',
  },
  {
    id: 'one-vs-two',
    topic: '1 vs 2 Slits',
    prompt: 'How does opening a second coherent slit change the screen distribution?',
    correctOptionId: 'fringes',
    options: [
      { id: 'sum-only', label: 'Simply doubles the single-slit curve everywhere' },
      { id: 'fringes', label: 'Produces alternating constructive and destructive interference fringes' },
      { id: 'narrower', label: 'Eliminates diffraction completely' },
    ],
    explanation:
      'With two coherent paths, amplitudes Ψ₁ and Ψ₂ add before squaring, creating interference fringes (including dark minima where Ψ₁ + Ψ₂ = 0).',
  },
  {
    id: 'sample-count',
    topic: 'Detections N',
    prompt: 'How does increasing the number of detected particles N affect the empirical histogram?',
    correctOptionId: 'converges',
    options: [
      { id: 'converges', label: 'Individual hits look random at first, then converge toward p(x)' },
      { id: 'no-pattern', label: 'Remains uniform regardless of N' },
      { id: 'one-spot', label: 'All particles hit the exact center' },
    ],
    explanation:
      'Each detection event is localized, but its probability is governed by p(x) = |Ψ|². As N grows, the empirical histogram converges to p(x) and TVD decreases.',
  },
  {
    id: 'coherence',
    topic: 'Coherence γ',
    prompt: 'What happens when which-path decoherence reduces coherence from γ = 1 toward γ = 0?',
    correctOptionId: 'washout',
    options: [
      { id: 'sharper', label: 'Interference fringes become sharper' },
      { id: 'washout', label: 'Interference cross-term vanishes, leaving |Ψ₁|² + |Ψ₂|²' },
      { id: 'shift', label: 'Fringes shift sideways without losing contrast' },
    ],
    explanation:
      'Loss of coherence between the two slit alternatives suppresses the 2γ Re(Ψ₁*Ψ₂) interference term—no conscious human observer is required, only physical path distinguishability/decoherence.',
  },
  {
    id: 'amplitudes-first',
    topic: 'Amplitudes',
    prompt: 'Why does quantum mechanics add complex amplitudes Ψ₁ + Ψ₂ before squaring?',
    correctOptionId: 'phase',
    options: [
      { id: 'phase', label: 'Relative phase produces constructive and destructive interference in |Ψ₁ + Ψ₂|²' },
      { id: 'conservation', label: 'To make probabilities exceed 1' },
      { id: 'classical', label: 'Because classical particles always interfere' },
    ],
    explanation:
      'Adding probabilities |Ψ₁|² + |Ψ₂|² discards relative phase. Adding complex amplitudes first preserves phase interference in the cross-term 2 Re(Ψ₁*Ψ₂).',
  },
];

export function QuantumDoubleSlitTeachingPanel() {
  const dsTeachingOpen = useQuantumStore((s) => s.dsTeachingOpen);
  const dsQuestionIndex = useQuantumStore((s) => s.dsQuestionIndex);
  const dsPrediction = useQuantumStore((s) => s.dsPrediction);
  const dsEvaluated = useQuantumStore((s) => s.dsEvaluated);

  const setDsTeachingOpen = useQuantumStore((s) => s.setDsTeachingOpen);
  const selectDsQuestion = useQuantumStore((s) => s.selectDsQuestion);
  const setDsPrediction = useQuantumStore((s) => s.setDsPrediction);
  const evaluateDsQuestion = useQuantumStore((s) => s.evaluateDsQuestion);
  const resetDsTeachingState = useQuantumStore((s) => s.resetDsTeachingState);

  const setSlitSeparationUm = useQuantumStore((s) => s.setSlitSeparationUm);
  const setWavelengthNm = useQuantumStore((s) => s.setWavelengthNm);
  const setSlitCount = useQuantumStore((s) => s.setSlitCount);
  const setCoherenceGamma = useQuantumStore((s) => s.setCoherenceGamma);
  const emitDetections = useQuantumStore((s) => s.emitDetections);

  const q = DOUBLE_SLIT_QUESTIONS[dsQuestionIndex] ?? DOUBLE_SLIT_QUESTIONS[0];
  const isCorrect = dsPrediction === q.correctOptionId;

  return (
    <div className="space-y-3">
      <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Double-Slit Guided Activities</span>
          </div>
          <button
            type="button"
            onClick={() => setDsTeachingOpen(!dsTeachingOpen)}
            className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
          >
            {dsTeachingOpen ? 'Collapse' : 'Start Activities'}
          </button>
        </div>

        {!dsTeachingOpen ? (
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
            6 prediction-first activities exploring fringe spacing, particle buildup,
            coherence/which-path loss, and complex amplitude addition.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5 text-[11px]">
            <div className="grid grid-cols-3 gap-1">
              {DOUBLE_SLIT_QUESTIONS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectDsQuestion(idx)}
                  className={`rounded border px-1 py-1 text-[9.5px] font-medium ${
                    dsQuestionIndex === idx
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Q{idx + 1}: {item.topic}
                </button>
              ))}
            </div>

            <p className="font-medium leading-relaxed text-slate-200">{q.prompt}</p>

            <div className="space-y-1">
              {q.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDsPrediction(opt.id)}
                  className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                    dsPrediction === opt.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full border ${
                      dsPrediction === opt.id
                        ? 'border-indigo-300 bg-indigo-400'
                        : 'border-slate-600'
                    }`}
                  />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5">
              <span className="text-[10px] text-slate-400">Test in apparatus:</span>
              <button
                type="button"
                onClick={() => {
                  if (q.id === 'slit-sep') setSlitSeparationUm(240);
                  else if (q.id === 'wavelength') setWavelengthNm(700);
                  else if (q.id === 'one-vs-two') setSlitCount(2);
                  else if (q.id === 'sample-count') emitDetections(500);
                  else if (q.id === 'coherence') setCoherenceGamma(0);
                  else setSlitCount(2);
                }}
                className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
              >
                Apply Test Setup
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!dsPrediction}
                onClick={evaluateDsQuestion}
                className="inline-flex flex-1 items-center justify-center rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Check Prediction
              </button>
              <button
                type="button"
                onClick={resetDsTeachingState}
                title="Reset Activity"
                className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {dsEvaluated && dsPrediction && (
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
          <span>Model Scope &amp; Assumptions</span>
        </div>
        <p>
          Uses the far-field Fraunhofer approximation (L ≫ d, a, λ) with a finite-slit
          sinc(β) envelope. Simulated detections are inverse-CDF samples from p(x), not
          real laboratory detector counts.
        </p>
      </section>
    </div>
  );
}
