import {
  Atom,
  Grid3x3,
  HelpCircle,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Tag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getModuleById } from '../simulation/registry';
import { useSimulationStore } from '../state/simulationStore';

export function TopNav() {
  const activeModuleId = useSimulationStore((s) => s.activeModuleId);
  const isExplorerOpen = useSimulationStore((s) => s.isExplorerOpen);
  const isInspectorOpen = useSimulationStore((s) => s.isInspectorOpen);
  const showGrid = useSimulationStore((s) => s.showGrid);
  const showLabels = useSimulationStore((s) => s.showLabels);

  const toggleExplorer = useSimulationStore((s) => s.toggleExplorer);
  const toggleInspector = useSimulationStore((s) => s.toggleInspector);
  const toggleGrid = useSimulationStore((s) => s.toggleGrid);
  const toggleLabels = useSimulationStore((s) => s.toggleLabels);
  const triggerCameraReset = useSimulationStore((s) => s.triggerCameraReset);
  const setHelpOpen = useSimulationStore((s) => s.setHelpOpen);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeModule = getModuleById(activeModuleId);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in embedded/sandboxed iframes
    }
  };

  return (
    <header className="z-20 flex h-12 shrink-0 items-center justify-between border-b border-slate-800/80 bg-[#060911]/95 px-3 backdrop-blur-sm">
      {/* Left: Application Identity & Explorer Toggle */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleExplorer}
          aria-label={isExplorerOpen ? 'Hide Laboratory Explorer' : 'Show Laboratory Explorer'}
          aria-pressed={isExplorerOpen}
          className={`inline-flex h-8 w-8 items-center justify-center rounded border text-slate-300 transition-colors ${
            isExplorerOpen
              ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
              : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 hover:text-slate-100'
          }`}
          title="Toggle Laboratory Explorer"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-sky-500/30 bg-sky-500/10 text-sky-400">
            <Atom className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-100 sm:text-sm">
                PHYSICS UNIVERSE
              </span>
              <span className="hidden rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-400 md:inline-block">
                v0.1 Foundation
              </span>
            </div>
            <p className="hidden text-[10px] text-slate-400 sm:block">
              Scientific Visualization Laboratory
            </p>
          </div>
        </div>
      </div>

      {/* Center: Active Laboratory Indicator */}
      <div className="hidden items-center gap-2 lg:flex">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
          Active Lab:
        </span>
        <span className="text-xs font-medium text-slate-200">
          {activeModule?.title}
        </span>
        {activeModule?.status === 'prototype' && (
          <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-300">
            Visual Prototype
          </span>
        )}
        {activeModule?.status === 'planned' && (
          <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-400">
            Planned
          </span>
        )}
      </div>

      {/* Right: Viewport Tools, Help, Inspector Toggle */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={toggleGrid}
          aria-label={showGrid ? 'Hide spatial reference grid' : 'Show spatial reference grid'}
          aria-pressed={showGrid}
          title="Toggle Reference Grid"
          className={`inline-flex h-8 items-center gap-1.5 rounded border px-2 text-[11px] font-medium transition-colors ${
            showGrid
              ? 'border-sky-500/35 bg-sky-500/10 text-sky-300'
              : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
          }`}
        >
          <Grid3x3 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Grid</span>
        </button>

        <button
          type="button"
          onClick={toggleLabels}
          aria-label={showLabels ? 'Hide 3D annotations' : 'Show 3D annotations'}
          aria-pressed={showLabels}
          title="Toggle Contextual Labels"
          className={`inline-flex h-8 items-center gap-1.5 rounded border px-2 text-[11px] font-medium transition-colors ${
            showLabels
              ? 'border-sky-500/35 bg-sky-500/10 text-sky-300'
              : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Labels</span>
        </button>

        <button
          type="button"
          onClick={triggerCameraReset}
          aria-label="Reset 3D camera position"
          title="Reset Camera"
          className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-800 bg-slate-900/70 px-2 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Reset View</span>
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Viewport'}
          className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-800 bg-slate-900/70 text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-label="Open Scientific Integrity and Controls Guide"
          title="Scientific Integrity & Help"
          className="inline-flex h-8 items-center gap-1.5 rounded border border-slate-800 bg-slate-900/70 px-2 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100"
        >
          <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
          <span className="hidden sm:inline">Guide</span>
        </button>

        <button
          type="button"
          onClick={toggleInspector}
          aria-label={isInspectorOpen ? 'Hide Scientific Info Panel' : 'Show Scientific Info Panel'}
          aria-pressed={isInspectorOpen}
          title="Toggle Scientific Information Panel"
          className={`inline-flex h-8 w-8 items-center justify-center rounded border text-slate-300 transition-colors ${
            isInspectorOpen
              ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
              : 'border-slate-800 bg-slate-900/70 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <PanelRight className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
