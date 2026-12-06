import { CheckCircle2, GraduationCap, RotateCcw } from 'lucide-react';
import {
  NOISE_CHSH_ACTIVITIES,
  useQuantumDensityStore,
} from '../state/quantumDensityStore';
import {
  TWO_QUBIT_ACTIVITIES,
  useQuantumEntanglementStore,
} from '../state/quantumEntanglementStore';
import {
  ALGORITHMS_ACTIVITIES,
  useQuantumAlgorithmsStore,
} from '../state/quantumAlgorithmsStore';
import {
  THREE_QUBIT_ACTIVITIES,
  useQuantumThreeQubitStore,
} from '../state/quantumThreeQubitStore';
import { useQuantumInfoStore } from '../state/quantumInfoStore';

interface QInfoActivity {
  id: string;
  topic: string;
  doStep: string;
  predictPrompt: string;
  correctOptionId: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  explanation: string;
}

const QINFO_ACTIVITIES: ReadonlyArray<QInfoActivity> = [
  {
    id: 'x-gate',
    topic: '1. X Gate',
    doStep: 'Start with |0⟩ and apply the Pauli-X gate.',
    predictPrompt: 'Where does X map the North Pole state |0⟩?',
    correctOptionId: 'to-one',
    options: [
      { id: 'to-one', label: 'Flips to South Pole |1⟩ (bit flip)' },
      { id: 'to-plus', label: 'Moves to Equator |+⟩' },
      { id: 'stays', label: 'Leaves |0⟩ unchanged' },
    ],
    explanation:
      'Pauli-X acts as a 180° rotation about the Bloch X-axis, swapping |0⟩ and |1⟩.',
  },
  {
    id: 'hadamard',
    topic: '2. Superposition',
    doStep: 'Start with |0⟩ and apply the Hadamard gate H.',
    predictPrompt: 'What state and measurement probabilities result from H|0⟩?',
    correctOptionId: 'plus-50',
    options: [
      { id: 'plus-50', label: 'Equal superposition |+⟩ with P(0) = P(1) = 50%' },
      { id: 'one-100', label: 'Basis state |1⟩ with P(1) = 100%' },
      { id: 'plus-i', label: 'Circular state |+i⟩' },
    ],
    explanation:
      'Hadamard maps |0⟩ to (|0⟩ + |1⟩)/√2 = |+⟩ on the Bloch equator, giving 50%/50% Z-basis probabilities.',
  },
  {
    id: 'h-twice',
    topic: '3. H² = I',
    doStep: 'Start with |0⟩, apply H, then apply H a second time.',
    predictPrompt: 'What happens after applying H twice?',
    correctOptionId: 'recovers',
    options: [
      { id: 'recovers', label: 'Recovers |0⟩ via constructive/destructive interference' },
      { id: 'random', label: 'Remains a 50/50 superposition' },
      { id: 'flips', label: 'Always lands on |1⟩' },
    ],
    explanation:
      'Because H is its own inverse (H² = I), the two paths to |1⟩ cancel destructively while paths to |0⟩ add constructively.',
  },
  {
    id: 'global-phase',
    topic: '4. Global Phase',
    doStep: 'Adjust Global Phase γ in the Parameters drawer.',
    predictPrompt: 'How does multiplying |ψ⟩ by e^(iγ) affect Bloch vector and P(0), P(1)?',
    correctOptionId: 'no-change',
    options: [
      { id: 'no-change', label: 'Bloch vector and all probabilities remain identical' },
      { id: 'rotates-z', label: 'Rotates the Bloch vector around the Z-axis' },
      { id: 'changes-p0', label: 'Shifts P(0) by cos²(γ)' },
    ],
    explanation:
      'Global phase cancels in |e^(iγ)α|² = |α|² and α*β, so states differing only by e^(iγ) are physically equivalent.',
  },
  {
    id: 'relative-phase',
    topic: '5. Relative Phase',
    doStep: 'Open Measurement & Phase tab and vary φ for H(|0⟩ + e^(iφ)|1⟩)/√2.',
    predictPrompt: 'What happens at φ = 180° (π) after applying H?',
    correctOptionId: 'p1-100',
    options: [
      { id: 'p1-100', label: 'State interferes to |1⟩ with P(1) = 100%' },
      { id: 'still-50', label: 'P(0) and P(1) stay 50%/50%' },
      { id: 'p0-100', label: 'Always gives P(0) = 100%' },
    ],
    explanation:
      'At φ = π, (|0⟩ − |1⟩)/√2 = |−⟩, which H maps to |1⟩. Relative phase drives basis-changed interference.',
  },
  {
    id: 'z-gate',
    topic: '6. Z Gate',
    doStep: 'Prepare |+⟩ and apply the Pauli-Z gate.',
    predictPrompt: 'How does Z transform |+⟩ = (|0⟩ + |1⟩)/√2?',
    correctOptionId: 'to-minus',
    options: [
      { id: 'to-minus', label: 'Flips relative phase to |−⟩ = (|0⟩ − |1⟩)/√2' },
      { id: 'to-zero', label: 'Collapses to |0⟩' },
      { id: 'no-effect', label: 'Has no effect on |+⟩' },
    ],
    explanation:
      'Z rotates the Bloch vector by 180° about the Z-axis, mapping +X (|+⟩) to −X (|−⟩).',
  },
  {
    id: 'repeated-shots',
    topic: '7. Shot Noise',
    doStep: 'Prepare |+⟩ and measure with 10 shots vs. 10,000 shots.',
    predictPrompt: 'How do empirical frequencies behave as shot count grows?',
    correctOptionId: 'converges',
    options: [
      { id: 'converges', label: 'Statistical fluctuations shrink and frequencies approach 50%/50%' },
      { id: 'exact-always', label: '10 shots always yields an exact 5/5 split' },
      { id: 'diverges', label: 'Frequencies drift away from P(0)' },
    ],
    explanation:
      'Finite-sample frequencies fluctuate by ~1/√N; increasing shots narrows the gap between empirical frequency and theoretical Born probability.',
  },
  {
    id: 'rotations',
    topic: '8. Rotations',
    doStep: 'Prepare |0⟩ and apply Rx(90°) or Ry(90°).',
    predictPrompt: 'What does Ry(90°) do to |0⟩?',
    correctOptionId: 'equator',
    options: [
      { id: 'equator', label: 'Rotates 90° around Y-axis onto the Bloch equator (|+⟩)' },
      { id: 'south', label: 'Flips directly to |1⟩' },
      { id: 'stays', label: 'Leaves |0⟩ fixed' },
    ],
    explanation:
      'Ry(ϑ) rotates the Bloch vector by angle ϑ around the Y-axis; ϑ = 90° takes +Z (|0⟩) to +X (|+⟩).',
  },
];

function TwoQubitTeachingPanel() {
  const teachingOpen = useQuantumInfoStore((s) => s.teachingOpen);
  const activeIndex = useQuantumEntanglementStore((s) => s.activeActivityIndex);
  const prediction = useQuantumEntanglementStore((s) => s.prediction);
  const evaluated = useQuantumEntanglementStore((s) => s.evaluated);
  const selectActivity = useQuantumEntanglementStore((s) => s.selectActivity);
  const setPrediction = useQuantumEntanglementStore((s) => s.setPrediction);
  const evaluateActivity = useQuantumEntanglementStore((s) => s.evaluateActivity);
  const resetEntanglementLab = useQuantumEntanglementStore((s) => s.resetEntanglementLab);
  const prepareBasis = useQuantumEntanglementStore((s) => s.prepareBasis);
  const preparePhiPlusViaCircuit = useQuantumEntanglementStore(
    (s) => s.preparePhiPlusViaCircuit,
  );
  const prepareProductPresets = useQuantumEntanglementStore((s) => s.prepareProductPresets);
  const applyOp = useQuantumEntanglementStore((s) => s.applyOp);
  const setPartialThetaDeg = useQuantumEntanglementStore((s) => s.setPartialThetaDeg);
  const setTeachingOpen = useQuantumInfoStore((s) => s.setTeachingOpen);

  const q = TWO_QUBIT_ACTIVITIES[activeIndex] ?? TWO_QUBIT_ACTIVITIES[0];
  const isCorrect = prediction === String(q.correctIndex);

  const runSetup = () => {
    if (q.id === 'product-state') prepareBasis('00');
    else if (q.id === 'create-bell' || q.id === 'bell-measurement' || q.id === 'reduced-states') {
      preparePhiPlusViaCircuit();
    } else if (q.id === 'reverse-control') {
      prepareProductPresets('+', '0');
    } else if (q.id === 'controlled-z') {
      prepareProductPresets('+', '+');
      applyOp({ kind: 'cz' });
    } else if (q.id === 'partial-entanglement') {
      setPartialThetaDeg(30);
    } else {
      preparePhiPlusViaCircuit();
    }
  };

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Entanglement Activities (1–8)</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingOpen(!teachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingOpen ? 'Collapse' : 'Start Activities'}
        </button>
      </div>

      {!teachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          8 prediction-first experiments covering Bell states, concurrence,
          reduced density matrices, CNOT/CZ gates, and Pauli correlations.
        </p>
      ) : (
      <>

      <div className="mt-2.5 flex flex-wrap gap-1">
        {TWO_QUBIT_ACTIVITIES.map((act, idx) => (
          <button
            key={act.id}
            type="button"
            onClick={() => selectActivity(idx)}
            className={`rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
              idx === activeIndex
                ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            {act.title.split('.')[0]}
          </button>
        ))}
      </div>

      <div className="mt-3 space-y-2.5 text-xs">
        <div className="font-semibold text-slate-100">{q.title}</div>
        <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2 text-[11px] text-slate-300">
          <span className="font-semibold text-indigo-300">Do: </span>
          {q.action}
        </div>
        <p className="text-[11px] text-slate-200">{q.prompt}</p>

        <div className="space-y-1.5">
          {q.options.map((opt, idx) => (
            <button
              key={opt}
              type="button"
              onClick={() => setPrediction(String(idx))}
              className={`w-full rounded border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                prediction === String(idx)
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={runSetup}
            className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
          >
            Prepare Setup
          </button>
          <button
            type="button"
            onClick={evaluateActivity}
            disabled={prediction === null}
            className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
          >
            Check Prediction
          </button>
          <button
            type="button"
            onClick={resetEntanglementLab}
            className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        {evaluated && (
          <div
            className={`rounded border p-2 text-[11px] ${
              isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            <div className="mb-1 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCorrect ? 'Prediction matches calculation!' : 'Compare with calculation:'}
            </div>
            <div className="mb-1 text-slate-200">
              <span className="font-semibold">Observe:</span> {q.observe}
            </div>
            <p className="text-slate-300">{q.explanation}</p>
          </div>
        )}
      </div>
      </>
      )}
    </section>
  );
}

function MixedChshTeachingPanel() {
  const teachingOpen = useQuantumInfoStore((s) => s.teachingOpen);
  const setTeachingOpen = useQuantumInfoStore((s) => s.setTeachingOpen);
  const activeIndex = useQuantumDensityStore((s) => s.activeActivityIndex);
  const prediction = useQuantumDensityStore((s) => s.prediction);
  const evaluated = useQuantumDensityStore((s) => s.evaluated);
  const selectActivity = useQuantumDensityStore((s) => s.selectActivity);
  const setPrediction = useQuantumDensityStore((s) => s.setPrediction);
  const evaluateActivity = useQuantumDensityStore((s) => s.evaluateActivity);
  const resetDensityLab = useQuantumDensityStore((s) => s.resetDensityLab);
  const loadMaximallyMixed = useQuantumDensityStore((s) => s.loadMaximallyMixed);
  const loadBellState = useQuantumDensityStore((s) => s.loadBellState);
  const restoreDefaultChshAngles = useQuantumDensityStore(
    (s) => s.restoreDefaultChshAngles,
  );
  const setChshAngle = useQuantumDensityStore((s) => s.setChshAngle);
  const loadNoisePreset = useQuantumDensityStore((s) => s.loadNoisePreset);

  const q = NOISE_CHSH_ACTIVITIES[activeIndex] ?? NOISE_CHSH_ACTIVITIES[0];
  const isCorrect = prediction === String(q.correctIndex);

  const runSetup = () => {
    if (q.id === 'pure-vs-mixed') loadMaximallyMixed();
    else if (q.id === 'bell-correlations' || q.id === 'chsh-violation') {
      loadBellState('Phi+');
      restoreDefaultChshAngles();
    } else if (q.id === 'measurement-angles') {
      loadBellState('Phi+');
      restoreDefaultChshAngles();
      setChshAngle('b', 0);
    } else if (q.id === 'bit-flip-noise') loadNoisePreset('bell-bit-flip');
    else if (q.id === 'phase-flip-noise') loadNoisePreset('bell-phase-flip');
    else if (q.id === 'depolarizing-noise') loadNoisePreset('bell-depolarizing');
    else loadNoisePreset('bell-amp-damping');
  };

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Noise &amp; CHSH Activities (1–8)</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingOpen(!teachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingOpen ? 'Collapse' : 'Start Activities'}
        </button>
      </div>

      {!teachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          8 prediction-first experiments covering I/4 vs pure states, Bell
          correlations, CHSH violation, bit/phase-flip, depolarizing, and amplitude damping.
        </p>
      ) : (
        <div className="mt-2.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap gap-1">
            {NOISE_CHSH_ACTIVITIES.map((act, idx) => (
              <button
                key={act.id}
                type="button"
                onClick={() => selectActivity(idx)}
                className={`rounded border px-2 py-1 text-[10px] font-medium transition-colors ${
                  idx === activeIndex
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {act.title.split('.')[0]}
              </button>
            ))}
          </div>

          <div className="font-semibold text-slate-100">{q.title}</div>
          <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2 text-[11px] text-slate-300 space-y-1">
            <div><span className="font-semibold text-indigo-300">Objective:</span> {q.objective}</div>
            <div><span className="font-semibold text-cyan-300">Setup &amp; Action:</span> {q.setup}</div>
          </div>
          <p className="text-[11px] text-slate-200">{q.prompt}</p>

          <div className="space-y-1.5">
            {q.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => setPrediction(String(idx))}
                className={`w-full rounded border px-2.5 py-1.5 text-left text-[11px] transition-colors ${
                  prediction === String(idx)
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={runSetup}
              className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              Prepare Setup
            </button>
            <button
              type="button"
              onClick={evaluateActivity}
              disabled={prediction === null}
              className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
            >
              Check Prediction
            </button>
            <button
              type="button"
              onClick={resetDensityLab}
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {evaluated && (
            <div
              className={`rounded border p-2 text-[11px] ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
              }`}
            >
              <div className="mb-1 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isCorrect ? 'Prediction matches calculation!' : 'Compare with calculation:'}
              </div>
              <div className="mb-1 text-slate-200">
                <span className="font-semibold">Observed:</span> {q.observed}
              </div>
              <p className="text-slate-300">{q.explanation}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ThreeQubitTeachingPanel() {
  const teachingOpen = useQuantumInfoStore((s) => s.teachingOpen);
  const setTeachingOpen = useQuantumInfoStore((s) => s.setTeachingOpen);
  const activeIndex = useQuantumThreeQubitStore((s) => s.activeActivityIndex);
  const selectActivity = useQuantumThreeQubitStore((s) => s.selectActivity);
  const runActivitySetup = useQuantumThreeQubitStore((s) => s.runActivitySetup);
  const resetThreeQubitLab = useQuantumThreeQubitStore(
    (s) => s.resetThreeQubitLab,
  );

  const q = THREE_QUBIT_ACTIVITIES[activeIndex] ?? THREE_QUBIT_ACTIVITIES[0];

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>3-Qubit, QEC &amp; Teleport (1–18)</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingOpen(!teachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingOpen ? 'Collapse' : 'Start Activities'}
        </button>
      </div>

      {!teachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          18 guided experiments across 3-qubit GHZ/W states (1–6), bit-flip QEC &amp;
          phase-flip limit (7–12), and quantum teleportation (13–18).
        </p>
      ) : (
        <div className="mt-2.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap gap-1">
            {THREE_QUBIT_ACTIVITIES.map((act, idx) => (
              <button
                key={act.id}
                type="button"
                onClick={() => selectActivity(idx)}
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                  idx === activeIndex
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div className="font-semibold text-slate-100">
            [{q.section}] {q.title}
          </div>
          <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2 text-[11px] text-slate-300 space-y-1">
            <div><span className="font-semibold text-indigo-300">Objective:</span> {q.objective}</div>
            <div><span className="font-semibold text-slate-200">Initial:</span> {q.initial}</div>
            <div><span className="font-semibold text-cyan-300">Action:</span> {q.action}</div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runActivitySetup(activeIndex)}
              className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200"
            >
              Run Setup
            </button>
            <button
              type="button"
              onClick={resetThreeQubitLab}
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="rounded border border-emerald-500/35 bg-emerald-500/10 p-2 text-[11px] text-emerald-100 space-y-1">
            <div><strong>Expected:</strong> {q.observed}</div>
            <div className="text-slate-200">{q.explanation}</div>
          </div>
        </div>
      )}
    </section>
  );
}

function AlgorithmsTeachingPanel() {
  const teachingOpen = useQuantumInfoStore((s) => s.teachingOpen);
  const setTeachingOpen = useQuantumInfoStore((s) => s.setTeachingOpen);
  const activeIndex = useQuantumAlgorithmsStore((s) => s.activeActivityIndex);
  const selectActivity = useQuantumAlgorithmsStore((s) => s.selectActivity);
  const runActivitySetup = useQuantumAlgorithmsStore((s) => s.runActivitySetup);
  const resetAlgorithmsLab = useQuantumAlgorithmsStore(
    (s) => s.resetAlgorithmsLab,
  );

  const q = ALGORITHMS_ACTIVITIES[activeIndex] ?? ALGORITHMS_ACTIVITIES[0];

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Algorithm Activities (1–12)</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingOpen(!teachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingOpen ? 'Collapse' : 'Start Activities'}
        </button>
      </div>

      {!teachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          12 guided experiments across Deutsch (1–4), Bernstein–Vazirani (5–7),
          Grover search (8–10), and QFT / inverse QFT (11–12).
        </p>
      ) : (
        <div className="mt-2.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap gap-1">
            {ALGORITHMS_ACTIVITIES.map((act, idx) => (
              <button
                key={act.id}
                type="button"
                onClick={() => selectActivity(idx)}
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                  idx === activeIndex
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div className="font-semibold text-slate-100">
            [{q.section}] {q.title}
          </div>
          <div className="rounded border border-slate-800/80 bg-slate-950/60 p-2 text-[11px] text-slate-300 space-y-1">
            <div><span className="font-semibold text-indigo-300">Objective:</span> {q.objective}</div>
            <div><span className="font-semibold text-slate-200">Initial:</span> {q.initial}</div>
            <div><span className="font-semibold text-cyan-300">Action:</span> {q.action}</div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runActivitySetup(activeIndex)}
              className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200"
            >
              Run Setup
            </button>
            <button
              type="button"
              onClick={resetAlgorithmsLab}
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="rounded border border-emerald-500/35 bg-emerald-500/10 p-2 text-[11px] text-emerald-100 space-y-1">
            <div><strong>Expected:</strong> {q.observed}</div>
            <div className="text-slate-200">{q.explanation}</div>
          </div>
        </div>
      )}
    </section>
  );
}

export function QuantumInfoTeachingPanel() {
  const labMode = useQuantumInfoStore((s) => s.labMode);
  if (labMode === 'algorithms') {
    return <AlgorithmsTeachingPanel />;
  }
  if (labMode === 'three-qubit') {
    return <ThreeQubitTeachingPanel />;
  }
  if (labMode === 'mixed-chsh') {
    return <MixedChshTeachingPanel />;
  }
  if (labMode === 'two-qubit') {
    return <TwoQubitTeachingPanel />;
  }
  return <SingleQubitTeachingPanel />;
}

function SingleQubitTeachingPanel() {
  const teachingOpen = useQuantumInfoStore((s) => s.teachingOpen);
  const activeActivityIndex = useQuantumInfoStore((s) => s.activeActivityIndex);
  const prediction = useQuantumInfoStore((s) => s.prediction);
  const evaluated = useQuantumInfoStore((s) => s.evaluated);

  const setTeachingOpen = useQuantumInfoStore((s) => s.setTeachingOpen);
  const selectActivity = useQuantumInfoStore((s) => s.selectActivity);
  const setPrediction = useQuantumInfoStore((s) => s.setPrediction);
  const evaluateActivity = useQuantumInfoStore((s) => s.evaluateActivity);
  const resetQuantumInfo = useQuantumInfoStore((s) => s.resetQuantumInfo);
  const prepareBasisPreset = useQuantumInfoStore((s) => s.prepareBasisPreset);
  const applyGate = useQuantumInfoStore((s) => s.applyGate);

  const q = QINFO_ACTIVITIES[activeActivityIndex] ?? QINFO_ACTIVITIES[0];
  const isCorrect = prediction === q.correctOptionId;

  const runActivitySetup = () => {
    if (q.id === 'x-gate') {
      prepareBasisPreset('0');
      applyGate('X');
    } else if (q.id === 'hadamard') {
      prepareBasisPreset('0');
      applyGate('H');
    } else if (q.id === 'h-twice') {
      prepareBasisPreset('0');
      applyGate('H');
      applyGate('H');
    } else if (q.id === 'z-gate') {
      prepareBasisPreset('+');
      applyGate('Z');
    } else if (q.id === 'rotations') {
      prepareBasisPreset('0');
      applyGate('RY', 90);
    } else {
      prepareBasisPreset('+');
    }
  };

  return (
    <section className="rounded-md border border-indigo-500/35 bg-indigo-950/20 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Qubit Activities (1–8)</span>
        </div>
        <button
          type="button"
          onClick={() => setTeachingOpen(!teachingOpen)}
          className="font-mono text-[10px] text-indigo-300 hover:text-indigo-200"
        >
          {teachingOpen ? 'Collapse' : 'Start Activities'}
        </button>
      </div>

      {!teachingOpen ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          8 prediction-first experiments covering X/Z/H gates, global vs. relative
          phase, shot noise, and Bloch-sphere rotations.
        </p>
      ) : (
        <div className="mt-2.5 space-y-2.5 text-[11px]">
          <div className="grid grid-cols-4 gap-1">
            {QINFO_ACTIVITIES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectActivity(idx)}
                className={`rounded border px-1 py-1 text-[9px] font-medium ${
                  activeActivityIndex === idx
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.topic}
              </button>
            ))}
          </div>

          <div className="text-[10px] text-sky-300/90">{q.doStep}</div>
          <p className="font-medium leading-relaxed text-slate-200">{q.predictPrompt}</p>

          <div className="space-y-1">
            {q.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPrediction(opt.id)}
                className={`flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                  prediction === opt.id
                    ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full border ${
                    prediction === opt.id
                      ? 'border-indigo-300 bg-indigo-400'
                      : 'border-slate-600'
                  }`}
                />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 rounded border border-slate-800/80 bg-slate-950/60 px-2 py-1.5">
            <span className="text-[10px] text-slate-400">Run on Bloch sphere:</span>
            <button
              type="button"
              onClick={runActivitySetup}
              className="font-mono text-[10px] text-sky-400 hover:text-sky-300"
            >
              Execute Step
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!prediction}
              onClick={evaluateActivity}
              className="inline-flex flex-1 items-center justify-center rounded border border-indigo-400/50 bg-indigo-500/20 px-2.5 py-1.5 font-medium text-indigo-100 transition-colors hover:bg-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Check Prediction
            </button>
            <button
              type="button"
              onClick={resetQuantumInfo}
              title="Reset Qubit"
              className="inline-flex items-center justify-center rounded border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {evaluated && prediction && (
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
                <span>{isCorrect ? 'Correct!' : 'Review the Qubit Math'}</span>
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
