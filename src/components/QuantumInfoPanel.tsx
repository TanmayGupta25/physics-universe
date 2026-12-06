import { useState } from 'react';
import { useQuantumEntanglementStore } from '../state/quantumEntanglementStore';
import { useQuantumInfoStore } from '../state/quantumInfoStore';

export function QuantumInfoPanel() {
  const labMode = useQuantumInfoStore((s) => s.labMode);
  const thetaDeg = useQuantumInfoStore((s) => s.thetaDeg);
  const phiDeg = useQuantumInfoStore((s) => s.phiDeg);
  const globalPhaseDeg = useQuantumInfoStore((s) => s.globalPhaseDeg);
  const prepareFromAngles = useQuantumInfoStore((s) => s.prepareFromAngles);
  const prepareCustomAmplitudes = useQuantumInfoStore(
    (s) => s.prepareCustomAmplitudes
  );

  const prepareTwoQubitCustom = useQuantumEntanglementStore(
    (s) => s.prepareCustomAmplitudes
  );

  const [aRe, setARe] = useState('1');
  const [aIm, setAIm] = useState('0');
  const [bRe, setBRe] = useState('0');
  const [bIm, setBIm] = useState('0');

  const [tqARe, setTqARe] = useState('1');
  const [tqAIm, setTqAIm] = useState('0');
  const [tqBRe, setTqBRe] = useState('0');
  const [tqBIm, setTqBIm] = useState('0');
  const [tqGRe, setTqGRe] = useState('0');
  const [tqGIm, setTqGIm] = useState('0');
  const [tqDRe, setTqDRe] = useState('1');
  const [tqDIm, setTqDIm] = useState('0');

  if (labMode === 'two-qubit') {
    const parse = (s: string) => Number(s);
    const applyTwoQubitCustom = () => {
      prepareTwoQubitCustom(
        { re: parse(tqARe), im: parse(tqAIm) },
        { re: parse(tqBRe), im: parse(tqBIm) },
        { re: parse(tqGRe), im: parse(tqGIm) },
        { re: parse(tqDRe), im: parse(tqDIm) },
      );
    };

    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
            Custom Two-Qubit Amplitudes (|ψ⟩ = α|00⟩ + β|01⟩ + γ|10⟩ + δ|11⟩)
          </span>
          <button
            type="button"
            onClick={applyTwoQubitCustom}
            className="rounded border border-cyan-500/45 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
          >
            Normalize &amp; Apply
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ['α (|00⟩)', tqARe, setTqARe, tqAIm, setTqAIm],
              ['β (|01⟩)', tqBRe, setTqBRe, tqBIm, setTqBIm],
              ['γ (|10⟩)', tqGRe, setTqGRe, tqGIm, setTqGIm],
              ['δ (|11⟩)', tqDRe, setTqDRe, tqDIm, setTqDIm],
            ] as const
          ).map(([lbl, re, setRe, im, setIm]) => (
            <div key={lbl} className="space-y-1 rounded border border-slate-800/80 bg-slate-950/60 p-2">
              <div className="font-mono text-[10px] text-slate-300">{lbl}</div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.1"
                  aria-label={`${lbl} real`}
                  value={re}
                  onChange={(e) => setRe(e.target.value)}
                  className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
                />
                <span className="text-[10px] text-slate-500">+i</span>
                <input
                  type="number"
                  step="0.1"
                  aria-label={`${lbl} imag`}
                  value={im}
                  onChange={(e) => setIm(e.target.value)}
                  className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[11px] text-slate-200"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Bloch Angles */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="qi-theta" className="text-slate-300">
              Polar θ
            </label>
            <span className="font-mono text-sky-300">{thetaDeg.toFixed(0)}°</span>
          </div>
          <input
            id="qi-theta"
            type="range"
            className="lab-slider w-full"
            min={0}
            max={180}
            step={5}
            value={thetaDeg}
            onChange={(e) =>
              prepareFromAngles(Number(e.target.value), phiDeg, globalPhaseDeg)
            }
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="qi-phi" className="text-slate-300">
              Relative Phase φ
            </label>
            <span className="font-mono text-cyan-300">{phiDeg.toFixed(0)}°</span>
          </div>
          <input
            id="qi-phi"
            type="range"
            className="lab-slider w-full"
            min={0}
            max={355}
            step={5}
            value={phiDeg}
            onChange={(e) =>
              prepareFromAngles(thetaDeg, Number(e.target.value), globalPhaseDeg)
            }
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <label htmlFor="qi-gamma" className="text-slate-300">
              Global Phase γ
            </label>
            <span className="font-mono text-indigo-300">
              {globalPhaseDeg.toFixed(0)}°
            </span>
          </div>
          <input
            id="qi-gamma"
            type="range"
            className="lab-slider w-full"
            min={0}
            max={355}
            step={15}
            value={globalPhaseDeg}
            onChange={(e) =>
              prepareFromAngles(thetaDeg, phiDeg, Number(e.target.value))
            }
          />
        </div>
      </div>

      {/* Custom Complex Amplitudes */}
      <div className="space-y-2 border-t border-slate-800/80 pt-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Custom Complex Amplitudes (α, β)
          </span>
          <button
            type="button"
            onClick={() =>
              prepareCustomAmplitudes(
                { re: Number(aRe), im: Number(aIm) },
                { re: Number(bRe), im: Number(bIm) }
              )
            }
            className="rounded border border-sky-500/45 bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-200 hover:bg-sky-500/25"
          >
            Normalize &amp; Prepare
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="flex items-center gap-1">
            <span className="font-mono text-slate-400">α:</span>
            <input
              type="number"
              step={0.1}
              aria-label="Alpha real"
              value={aRe}
              onChange={(e) => setARe(e.target.value)}
              className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-slate-200"
            />
            <span className="text-slate-500">+i</span>
            <input
              type="number"
              step={0.1}
              aria-label="Alpha imaginary"
              value={aIm}
              onChange={(e) => setAIm(e.target.value)}
              className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-slate-200"
            />
          </div>
          <div className="flex items-center gap-1">
            <span className="font-mono text-slate-400">β:</span>
            <input
              type="number"
              step={0.1}
              aria-label="Beta real"
              value={bRe}
              onChange={(e) => setBRe(e.target.value)}
              className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-slate-200"
            />
            <span className="text-slate-500">+i</span>
            <input
              type="number"
              step={0.1}
              aria-label="Beta imaginary"
              value={bIm}
              onChange={(e) => setBIm(e.target.value)}
              className="w-full rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-slate-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
