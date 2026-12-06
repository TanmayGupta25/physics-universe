import { FlaskConical } from 'lucide-react';
import { SIMULATION_MODULES } from '../simulation/registry';
import { useSimulationStore } from '../state/simulationStore';

export function LaboratoryExplorer() {
  const isExplorerOpen = useSimulationStore((s) => s.isExplorerOpen);
  const activeModuleId = useSimulationStore((s) => s.activeModuleId);
  const selectModule = useSimulationStore((s) => s.selectModule);

  if (!isExplorerOpen) return null;

  return (
    <aside
      aria-label="Laboratory Explorer"
      className="z-10 flex h-full w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#060911]/92 backdrop-blur-sm max-md:absolute max-md:left-0 max-md:top-0 max-md:shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-3.5 w-3.5 text-sky-400" />
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-200">
            Laboratories
          </h2>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {SIMULATION_MODULES.length} modules
        </span>
      </div>

      <nav className="lab-scroll flex-1 space-y-1 overflow-y-auto p-2">
        {SIMULATION_MODULES.map((mod) => {
          const isActive = mod.id === activeModuleId;
          const isPlanned = mod.status === 'planned';

          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => selectModule(mod.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full flex-col rounded-md border px-2.5 py-2 text-left transition-colors ${
                isActive
                  ? 'border-sky-500/45 bg-sky-500/10'
                  : 'border-transparent hover:border-slate-800 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`text-xs font-medium leading-snug ${
                    isActive
                      ? 'text-sky-200'
                      : isPlanned
                        ? 'text-slate-400 group-hover:text-slate-200'
                        : 'text-slate-200'
                  }`}
                >
                  {mod.title}
                </span>

                {mod.status === 'prototype' && (
                  <span className="shrink-0 rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-300">
                    Proto
                  </span>
                )}
                {mod.status === 'implemented' && (
                  <span className="shrink-0 rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-emerald-300">
                    Active
                  </span>
                )}
                {mod.status === 'planned' && (
                  <span className="shrink-0 rounded border border-slate-800 bg-slate-900/90 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    Planned
                  </span>
                )}
              </div>

              <span className="mt-0.5 font-mono text-[10px] text-slate-500">
                {mod.domain}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/80 px-3.5 py-2.5 text-[10px] leading-relaxed text-slate-500">
        Modules marked <span className="font-mono text-slate-400">Planned</span> are
        architectural slots not yet implemented.
      </div>
    </aside>
  );
}
