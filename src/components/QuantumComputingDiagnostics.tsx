import { useQuantumComputingStore } from '../state/quantumComputingStore';

export function QuantumComputingDiagnostics() {
  const { numQubits, instructions, circuitOutput, seed } = useQuantumComputingStore();
  let maxProb = -1;
  let maxIdx = 0;
  circuitOutput.execution.probabilities.forEach((p, idx) => {
    if (p > maxProb) {
      maxProb = p;
      maxIdx = idx;
    }
  });

  return (
    <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-2">
      <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
        Quantum Computing Diagnostics
      </div>
      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Register Size</div>
          <div className="text-sky-300">{numQubits} Qubits</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Gate Depth</div>
          <div className="text-slate-200">{instructions.length} Gates</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Dominant State</div>
          <div className="text-emerald-300">{circuitOutput.basisLabels[maxIdx]}</div>
        </div>
        <div className="rounded border border-slate-800 bg-slate-900/70 p-1.5">
          <div className="text-slate-400">Shot Seed</div>
          <div className="text-amber-300">#{seed}</div>
        </div>
      </div>
    </section>
  );
}
