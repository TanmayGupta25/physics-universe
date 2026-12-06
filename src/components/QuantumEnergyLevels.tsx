import {
  computeEnergySpectrum,
  NM_TO_METERS,
} from '../simulation/calculations/quantumWell';
import { getEffectiveMassKg, useQuantumStore } from '../state/quantumStore';

function formatCompactEv(ev: number): string {
  if (ev >= 100) return `${ev.toFixed(1)} eV`;
  if (ev >= 1) return `${ev.toFixed(3)} eV`;
  if (ev >= 0.01) return `${ev.toFixed(4)} eV`;
  return `${ev.toExponential(2)} eV`;
}

export function QuantumEnergyLevels() {
  const quantumNumber = useQuantumStore((s) => s.quantumNumber);
  const widthNm = useQuantumStore((s) => s.widthNm);
  const particlePreset = useQuantumStore((s) => s.particlePreset);
  const massMultiplierMe = useQuantumStore((s) => s.massMultiplierMe);
  const setQuantumNumber = useQuantumStore((s) => s.setQuantumNumber);

  const massKg = getEffectiveMassKg(particlePreset, massMultiplierMe);
  const maxLevels = 6;
  const levels = computeEnergySpectrum(maxLevels, massKg, widthNm * NM_TO_METERS);
  const maxEnergyEv = levels[levels.length - 1]?.energyEv ?? 1;

  // Layout inside SVG (height 240, top pad 18, bottom pad 22)
  const plotTop = 18;
  const plotBottom = 216;
  const plotSpan = plotBottom - plotTop;

  return (
    <div className="flex flex-col rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-200">
          Energy Levels (Eₙ = n²E₁)
        </h3>
        <span className="font-mono text-[10px] text-sky-400">n = 1…{maxLevels}</span>
      </div>

      <svg
        viewBox="0 0 250 236"
        className="w-full select-none"
        role="img"
        aria-label="Quantized Energy Level Diagram"
      >
        {/* Potential well walls */}
        <line x1="22" y1="10" x2="22" y2="222" stroke="#334155" strokeWidth="2" />
        <line x1="126" y1="10" x2="126" y2="222" stroke="#334155" strokeWidth="2" />
        <line x1="22" y1="222" x2="126" y2="222" stroke="#334155" strokeWidth="1.5" />
        <text x="74" y="233" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
          V = 0 (0 &lt; x &lt; L)
        </text>

        {levels.map((lvl) => {
          const frac = maxEnergyEv > 0 ? lvl.energyEv / maxEnergyEv : 0;
          const y = plotBottom - frac * plotSpan;
          const isSelected = lvl.n === quantumNumber;

          return (
            <g
              key={lvl.n}
              onClick={() => setQuantumNumber(lvl.n)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`Select quantum state n=${lvl.n}, energy ${formatCompactEv(lvl.energyEv)}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setQuantumNumber(lvl.n);
                }
              }}
            >
              {/* Invisible hit target */}
              <rect x="22" y={y - 8} width="224" height="16" fill="transparent" />
              <line
                x1="28"
                y1={y}
                x2="120"
                y2={y}
                stroke={isSelected ? '#38bdf8' : '#475569'}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              <text
                x="132"
                y={y + 3}
                fill={isSelected ? '#7dd3fc' : '#94a3b8'}
                fontSize="9.5"
                fontFamily="monospace"
                fontWeight={isSelected ? '700' : '400'}
              >
                n={lvl.n} ({formatCompactEv(lvl.energyEv)})
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 space-y-1 border-t border-slate-800/80 pt-2 text-[10px] leading-relaxed text-slate-400">
        <div>
          <span className="font-mono text-sky-300">n = 1</span> is the{' '}
          <strong className="text-slate-200">ground state</strong> (nonzero minimum
          energy E₁ &gt; 0). States{' '}
          <span className="font-mono text-slate-300">n ≥ 2</span> are{' '}
          <strong className="text-slate-200">excited states</strong>.
        </div>
        <div className="font-mono text-[10px] text-slate-500">
          Scaling: Eₙ ∝ n² / (m · L²)
        </div>
      </div>
    </div>
  );
}
