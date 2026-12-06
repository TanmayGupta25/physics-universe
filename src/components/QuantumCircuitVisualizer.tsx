import type { CircuitInstruction } from '../simulation/calculations/quantumSimulator';

interface QuantumCircuitVisualizerProps {
  numQubits: number;
  instructions: ReadonlyArray<CircuitInstruction>;
  activeStepIndex?: number;
  maxDisplayedCols?: number;
}

function getShortGateSymbol(instr: CircuitInstruction): string {
  if (instr.kind === 'measure') return 'M';
  const op = instr.op;
  switch (op.kind) {
    case 'single':
      return op.gateId;
    case 'cnot':
      return '⊕';
    case 'cz':
      return 'Z';
    case 'cp': {
      const denom = Math.round((2 * Math.PI) / Math.abs(op.angleRad));
      return denom > 0 && Number.isFinite(denom) ? `R${denom}` : 'P';
    }
    case 'swap':
      return '×';
    case 'toffoli':
      return '⊕';
    case 'oracle_phase':
      return 'O_f';
    case 'diffusion':
      return 'D';
  }
}

export function QuantumCircuitVisualizer({
  numQubits,
  instructions,
  activeStepIndex,
  maxDisplayedCols = 20,
}: QuantumCircuitVisualizerProps) {
  const displayQubits = Math.min(numQubits, 8);
  const cols = instructions.slice(0, maxDisplayedCols);
  const truncatedCols = instructions.length > maxDisplayedCols;

  const colW = 46;
  const rowH = 34;
  const leftPad = 36;
  const svgW = Math.max(240, leftPad + cols.length * colW + 16);
  const svgH = displayQubits * rowH + 14;

  return (
    <div className="rounded border border-slate-800/80 bg-slate-950/75 p-2">
      <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-slate-400">
        <span>
          Circuit Schematic ({numQubits} qubit{numQubits > 1 ? 's' : ''},{' '}
          {instructions.length} op{instructions.length !== 1 ? 's' : ''})
        </span>
        {truncatedCols && (
          <span className="text-amber-300">
            Showing first {maxDisplayedCols} of {instructions.length} ops
          </span>
        )}
      </div>
      <div className="overflow-x-auto">
        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`Quantum circuit diagram with ${numQubits} qubits and ${instructions.length} operations`}
          className="block"
        >
          {/* Qubit wires */}
          {Array.from({ length: displayQubits }, (_, qIdx) => {
            const y = 20 + qIdx * rowH;
            return (
              <g key={`wire-${qIdx}`}>
                <text
                  x={6}
                  y={y + 4}
                  fill="#7dd3fc"
                  fontSize="11"
                  fontFamily="monospace"
                >
                  q{qIdx + 1}
                </text>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={svgW - 8}
                  y2={y}
                  stroke="#334155"
                  strokeWidth={1.5}
                />
              </g>
            );
          })}

          {/* Gates */}
          {cols.map((instr, cIdx) => {
            const x = leftPad + cIdx * colW + colW / 2;
            const isActive = activeStepIndex === cIdx;
            const sym = getShortGateSymbol(instr);

            if (instr.kind === 'measure') {
              const q = instr.target;
              if (q > displayQubits) return null;
              const y = 20 + (q - 1) * rowH;
              return (
                <g key={instr.id}>
                  <rect
                    x={x - 13}
                    y={y - 11}
                    width={26}
                    height={22}
                    rx={4}
                    fill="#1e1b4b"
                    stroke={isActive ? '#38bdf8' : '#f59e0b'}
                    strokeWidth={1.4}
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill="#fde68a"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    M
                  </text>
                </g>
              );
            }

            const op = instr.op;
            if (op.kind === 'oracle_phase' || op.kind === 'diffusion') {
              const yTop = 10;
              const h = (displayQubits - 1) * rowH + 20;
              const fill = op.kind === 'oracle_phase' ? '#3b0764' : '#064e3b';
              const stroke = op.kind === 'oracle_phase' ? '#c084fc' : '#34d399';
              return (
                <g key={instr.id}>
                  <rect
                    x={x - 14}
                    y={yTop}
                    width={28}
                    height={h}
                    rx={5}
                    fill={fill}
                    stroke={isActive ? '#38bdf8' : stroke}
                    strokeWidth={1.4}
                  />
                  <text
                    x={x}
                    y={yTop + h / 2 + 4}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {sym}
                  </text>
                </g>
              );
            }

            if (op.kind === 'single') {
              if (op.target > displayQubits) return null;
              const y = 20 + (op.target - 1) * rowH;
              return (
                <g key={instr.id}>
                  <rect
                    x={x - 13}
                    y={y - 11}
                    width={26}
                    height={22}
                    rx={4}
                    fill="#0f172a"
                    stroke={isActive ? '#22d3ee' : '#38bdf8'}
                    strokeWidth={1.3}
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill="#e0f2fe"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {sym}
                  </text>
                </g>
              );
            }

            if (op.kind === 'cnot' || op.kind === 'cz' || op.kind === 'cp') {
              if (op.control > displayQubits || op.target > displayQubits) return null;
              const yc = 20 + (op.control - 1) * rowH;
              const yt = 20 + (op.target - 1) * rowH;
              return (
                <g key={instr.id}>
                  <line
                    x1={x}
                    y1={yc}
                    x2={x}
                    y2={yt}
                    stroke="#34d399"
                    strokeWidth={1.5}
                  />
                  <circle cx={x} cy={yc} r={4} fill="#34d399" />
                  <rect
                    x={x - 12}
                    y={yt - 10}
                    width={24}
                    height={20}
                    rx={op.kind === 'cnot' ? 10 : 4}
                    fill="#064e3b"
                    stroke="#34d399"
                    strokeWidth={1.3}
                  />
                  <text
                    x={x}
                    y={yt + 4}
                    textAnchor="middle"
                    fill="#ecfdf5"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {sym}
                  </text>
                </g>
              );
            }

            if (op.kind === 'swap') {
              if (op.qA > displayQubits || op.qB > displayQubits) return null;
              const ya = 20 + (op.qA - 1) * rowH;
              const yb = 20 + (op.qB - 1) * rowH;
              return (
                <g key={instr.id}>
                  <line
                    x1={x}
                    y1={ya}
                    x2={x}
                    y2={yb}
                    stroke="#818cf8"
                    strokeWidth={1.5}
                  />
                  <text x={x} y={ya + 4} textAnchor="middle" fill="#c7d2fe" fontSize="13">
                    ×
                  </text>
                  <text x={x} y={yb + 4} textAnchor="middle" fill="#c7d2fe" fontSize="13">
                    ×
                  </text>
                </g>
              );
            }

            // Toffoli
            if (
              op.control1 > displayQubits ||
              op.control2 > displayQubits ||
              op.target > displayQubits
            ) {
              return null;
            }
            const y1 = 20 + (op.control1 - 1) * rowH;
            const y2 = 20 + (op.control2 - 1) * rowH;
            const yt = 20 + (op.target - 1) * rowH;
            const yMin = Math.min(y1, y2, yt);
            const yMax = Math.max(y1, y2, yt);
            return (
              <g key={instr.id}>
                <line x1={x} y1={yMin} x2={x} y2={yMax} stroke="#f472b6" strokeWidth={1.5} />
                <circle cx={x} cy={y1} r={4} fill="#f472b6" />
                <circle cx={x} cy={y2} r={4} fill="#f472b6" />
                <circle
                  cx={x}
                  cy={yt}
                  r={9}
                  fill="#831843"
                  stroke="#f472b6"
                  strokeWidth={1.3}
                />
                <text x={x} y={yt + 4} textAnchor="middle" fill="#fce7f3" fontSize="11">
                  ⊕
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
