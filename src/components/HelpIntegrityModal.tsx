import { ShieldCheck, X } from 'lucide-react';
import { useSimulationStore } from '../state/simulationStore';

export function HelpIntegrityModal() {
  const isHelpOpen = useSimulationStore((s) => s.isHelpOpen);
  const setHelpOpen = useSimulationStore((s) => s.setHelpOpen);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);
  const setReducedMotion = useSimulationStore((s) => s.setReducedMotion);

  if (!isHelpOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={() => setHelpOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-slate-800 bg-[#070b14] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sky-400" />
            <h2 id="guide-modal-title" className="text-sm font-semibold text-slate-100">
              Scientific Integrity &amp; Laboratory Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label="Close guide"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs leading-relaxed text-slate-300">
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Scientific Classification Standard
            </h3>
            <ul className="mt-2 space-y-2">
              <li className="rounded border border-emerald-500/25 bg-emerald-500/5 p-2">
                <span className="font-mono text-[10px] uppercase text-emerald-300">
                  1. Scientifically Calculated
                </span>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Driven by validated numerical solvers and physical equations with
                  explicitly tracked conservation diagnostics.
                </p>
              </li>
              <li className="rounded border border-sky-500/25 bg-sky-500/5 p-2">
                <span className="font-mono text-[10px] uppercase text-sky-300">
                  2. Simplified Mathematical Model
                </span>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Idealized analytical or reduced-order models with clearly stated
                  approximations and boundary conditions.
                </p>
              </li>
              <li className="rounded border border-amber-500/25 bg-amber-500/5 p-2">
                <span className="font-mono text-[10px] uppercase text-amber-300">
                  3. Conceptual Visualization
                </span>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Illustrative 3D prototypes (such as the initial Black Hole scene)
                  designed to establish spatial intuition without claiming full
                  general-relativistic or quantum-field accuracy.
                </p>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              3D Viewport Controls
            </h3>
            <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
              <div>
                <span className="font-mono text-slate-200">Left-Drag:</span> Orbit camera
              </div>
              <div>
                <span className="font-mono text-slate-200">Right-Drag:</span> Pan view
              </div>
              <div>
                <span className="font-mono text-slate-200">Scroll:</span> Zoom in / out
              </div>
              <div>
                <span className="font-mono text-slate-200">Click Object:</span> Inspect
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800 pt-3">
            <div>
              <div className="font-medium text-slate-200">Reduced Motion</div>
              <div className="text-[11px] text-slate-400">
                Minimizes camera damping and idle 3D motion.
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Enable reduced motion"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
