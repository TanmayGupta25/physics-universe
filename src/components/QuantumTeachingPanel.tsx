import { CheckCircle2, GraduationCap, RotateCcw } from 'lucide-react';
import {
  computeInfiniteWellEnergyJ,
  joulesToEv,
  NM_TO_METERS,
} from '../simulation/calculations/quantumWell';
import { getEffectiveMassKg, useQuantumStore } from '../state/quantumStore';

interface GuidedQuestion {
  id: string;
  topic: string;
  prompt: string;
  instruction: string;
  correctOptionId: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  explanation: string;
}

const GUIDED_QUESTIONS: ReadonlyArray<GuidedQuestion> = [
  {
    id: 'width-doubling',
    topic: 'Box Width L',
    prompt:
      'What happens to the ground-state energy E₁ when the box width L is doubled (from 1.0 nm to 2.0 nm)?',
    instruction: 'Predict first, then set Box Width L = 2.0 nm and check the calculated energy.',
    correctOptionId: 'quarter',
    options: [
      { id: 'quadruple', label: 'Increases to 4× the original energy' },
      { id: 'half', label: 'Drops to 1/2 of the original energy' },
      { id: 'quarter', label: 'Drops to 1/4 of the original energy' },
      { id: 'unchanged', label: 'Stays unchanged' },
    ],
    explanation:
      'Because E₁ = π²ħ² / (2mL²) ∝ 1/L², doubling the width L increases L² by 4, reducing the ground-state energy to 1/4 (25%) of its original value.',
  },
  {
    id: 'mass-doubling',
    topic: 'Particle Mass m',
    prompt:
      'What happens to the ground-state energy E₁ when the particle mass m is doubled (from 1.0 mₑ to 2.0 mₑ)?',
    instruction: 'Predict first, then switch to Editable Mass, set 2.0 mₑ, and check the result.',
    correctOptionId: 'half',
    options: [
      { id: 'double', label: 'Doubles (2× the original energy)' },
      { id: 'half', label: 'Drops to 1/2 of the original energy' },
      { id: 'quarter', label: 'Drops to 1/4 of the original energy' },
      { id: 'unchanged', label: 'Stays unchanged' },
    ],
    explanation:
      'Because Eₙ = n²π²ħ² / (2mL²) ∝ 1/m, doubling the particle mass m reduces every energy eigenvalue to 1/2 (50%) of its original value.',
  },
  {
    id: 'quantum-number-3',
    topic: 'Quantum Number n',
    prompt:
      'How does the energy of excited state n = 3 compare to the ground-state energy E₁?',
    instruction: 'Predict first, then select state n = 3 in the Energy Levels diagram or controls.',
    correctOptionId: 'nine-times',
    options: [
      { id: 'three-times', label: '3 × E₁' },
      { id: 'six-times', label: '6 × E₁' },
      { id: 'nine-times', label: '9 × E₁' },
      { id: 'one-ninth', label: 'E₁ / 9' },
    ],
    explanation:
      'Energy eigenvalues scale quadratically with the quantum number: Eₙ = n²E₁. For n = 3, E₃ = 3²E₁ = 9E₁.',
  },
];

export function QuantumTeachingPanel() {
  const quantumNumber = useQuantumStore((s) => s.quantumNumber);
  const widthNm = useQuantumStore((s) => s.widthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const teachingOpen = useQuantumStore((s) => s.teachingOpen);
  const activeQuestionIndex = useQuantumStore((s) => s.activeQuestionIndex);
  const selectedPrediction = useQuantumStore((s) => s.selectedPrediction);
  const baselineEnergyEv = useQuantumStore((s) => s.baselineEnergyEv);
  const hasEvaluated = useQuantumStore((s) => s.hasEvaluated);

  const setTeachingOpen = useQuantumStore((s) => s.setTeachingOpen);
  const selectTeachingQuestion = useQuantumStore((s) => s.selectTeachingQuestion);
  const setSelectedPrediction = useQuantumStore((s) => s.setSelectedPrediction);
  const evaluateTeachingQuestion = useQuantumStore((s) => s.evaluateTeachingQuestion);
  const resetTeachingState = useQuantumStore((s) => s.resetTeachingState);
  const setWidthNm = useQuantumStore((s) => s.setWidthNm);
  const setMassMultiplierMe = useQuantumStore((s) => s.setMassMultiplierMe);
  const setQuantumNumber = useQuantumStore((s) => s.setQuantumNumber);

  const q = GUIDED_QUESTIONS[activeQuestionIndex] ?? GUIDED_QUESTIONS[0];
  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const currentEnergyEv = joulesToEv(
    computeInfiniteWellEnergyJ(quantumNumber, massKg, widthNm * NM_TO_METERS)
  );
  const ratio =
    baselineEnergyEv && baselineEnergyEv > 0 ? currentEnergyEv / baselineEnergyEv : 1;

  const isCorrect = selectedPrediction === q.correctOptionId;

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Educational Mode</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingOpen(!teachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingOpen ? 'Collapse' : 'Start Guided Quiz'}
        </button>
      </div>

      {!teachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          Predict how box width, particle mass, and quantum number affect quantized
          energy levels before testing with the exact analytical solver.
        </p>
      ) : (
        <div className="mt-2.5 space-y-2.5 text-[11px]">
          {/* Question Tabs */}
          <div className="grid grid-cols-3 gap-1">
            {GUIDED_QUESTIONS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTeachingQuestion(idx)}
                className={`rounded border px-1.5 py-1 text-[10px] font-medium ${
                  activeQuestionIndex === idx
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

          {/* Prediction choices */}
          <div className="space-y-1">
            {q.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedPrediction(opt.id)}
                className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                  selectedPrediction === opt.id
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full border ${
                    selectedPrediction === opt.id
                      ? 'border-indigo-300 bg-indigo-400'
                      : 'border-slate-600'
                  }`}
                />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Quick Parameter Apply Helper */}
          <div className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5">
            <span className="text-[10px] text-slate-400">
              Current ratio: <span className="font-mono text-sky-300">{ratio.toFixed(3)}×</span>{' '}
              baseline
            </span>
            <button
              type="button"
              onClick={() => {
                if (q.id === 'width-doubling') setWidthNm(2.0);
                else if (q.id === 'mass-doubling') setMassMultiplierMe(2.0);
                else setQuantumNumber(3);
              }}
              className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
            >
              {q.id === 'width-doubling'
                ? 'Set L = 2.0 nm'
                : q.id === 'mass-doubling'
                  ? 'Set m = 2.0 mₑ'
                  : 'Set n = 3'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!selectedPrediction}
              onClick={evaluateTeachingQuestion}
              className="inline-flex flex-1 items-center justify-center rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Compare Prediction &amp; Result
            </button>
            <button
              type="button"
              onClick={resetTeachingState}
              title="Reset Question"
              className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {hasEvaluated && selectedPrediction && (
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
                <span>{isCorrect ? 'Correct!' : 'Review the Scaling Law'}</span>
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
