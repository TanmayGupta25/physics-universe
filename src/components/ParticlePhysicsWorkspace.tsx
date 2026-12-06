import { CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import {
  checkParticleDecay,
  STANDARD_MODEL_PARTICLES,
} from '../simulation/calculations/particlePhysics';

const PRESET_DECAYS: Array<{ label: string; parent: string; daughters: string[] }> = [
  { label: 'Beta Decay: n → p + e⁻ + ν̄_e (Allowed)', parent: 'n', daughters: ['p', 'e-', 'nuebar'] },
  { label: 'Muon Decay: μ⁻ → e⁻ + ν̄_e + ν_μ (Allowed)', parent: 'mu-', daughters: ['e-', 'nuebar', 'numu'] },
  { label: 'Pion Decay: π⁰ → γ + γ (Allowed)', parent: 'pi0', daughters: ['gamma', 'gamma'] },
  { label: 'Higgs Diphoton: H⁰ → γ + γ (Allowed)', parent: 'H0', daughters: ['gamma', 'gamma'] },
  { label: 'Forbidden: e⁻ → ν_e + γ (Charge Violated)', parent: 'e-', daughters: ['nue', 'gamma'] },
  { label: 'Forbidden: p → n + e⁻ (Baryon/Charge/Mass)', parent: 'p', daughters: ['n', 'e-'] },
];

export function ParticlePhysicsWorkspace() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const preset = PRESET_DECAYS[selectedIdx] ?? PRESET_DECAYS[0];
  const check = checkParticleDecay(preset.parent, preset.daughters);

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
          Decay &amp; Conservation Law Checker (Q, B, L_e, L_μ, Threshold Q-Value)
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {PRESET_DECAYS.map((d, idx) => (
            <button
              key={d.label}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded border px-2.5 py-1.5 text-left text-[11px] font-medium ${
                selectedIdx === idx
                  ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                  : 'border-slate-800 bg-slate-900 text-slate-300'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div
          className={`rounded border p-2.5 text-xs ${
            check.allValid
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-100'
          }`}
        >
          <div className="flex items-center justify-between font-semibold">
            <span className="flex items-center gap-1.5">
              {check.allValid ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
              {check.allValid ? 'ALLOWED PROCESS' : 'FORBIDDEN PROCESS'}
            </span>
            <span className="font-mono">Q-value = {check.qValueMeV.toFixed(3)} MeV</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[10px]">
            <span>Charge Q: {check.chargeConserved ? 'OK' : 'VIOLATED'}</span>
            <span>Baryon B: {check.baryonConserved ? 'OK' : 'VIOLATED'}</span>
            <span>L_e: {check.leptonEConserved ? 'OK' : 'VIOLATED'}</span>
            <span>L_μ: {check.leptonMuConserved ? 'OK' : 'VIOLATED'}</span>
            <span>Kinematics: {check.kinematicallyAllowed ? 'OK' : 'INSUFFICIENT MASS'}</span>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-wider text-slate-300">
          Standard Model &amp; Hadron Reference Spectrum (PDG Masses)
        </div>
        <div className="overflow-x-auto max-h-72">
          <table className="w-full border-collapse font-mono text-[10px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="p-1.5 text-left">Symbol</th>
                <th className="p-1.5 text-left">Particle</th>
                <th className="p-1.5 text-left">Type</th>
                <th className="p-1.5 text-right">Mass (MeV/c²)</th>
                <th className="p-1.5 text-right">Charge Q</th>
                <th className="p-1.5 text-right">Spin</th>
              </tr>
            </thead>
            <tbody>
              {STANDARD_MODEL_PARTICLES.map((p) => (
                <tr key={p.id} className="border-t border-slate-800/60">
                  <td className="p-1.5 font-semibold text-sky-300">{p.symbol}</td>
                  <td className="p-1.5 text-slate-200">{p.name}</td>
                  <td className="p-1.5 uppercase text-slate-400">{p.category}</td>
                  <td className="p-1.5 text-right text-cyan-300">{p.massMeV.toLocaleString()}</td>
                  <td className="p-1.5 text-right text-slate-200">{p.charge.toFixed(2)}</td>
                  <td className="p-1.5 text-right text-indigo-300">{p.spin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
