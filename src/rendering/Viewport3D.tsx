import { Canvas, useFrame } from '@react-three/fiber';
import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import { getModuleById } from '../simulation/registry';
import { useSimulationStore } from '../state/simulationStore';
import { CameraRig } from './CameraRig';

interface ViewportErrorBoundaryProps {
  children: ReactNode;
}

interface ViewportErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ViewportErrorBoundary extends Component<
  ViewportErrorBoundaryProps,
  ViewportErrorBoundaryState
> {
  public state: ViewportErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ViewportErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'WebGL 3D viewport failed to initialize.',
    };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#03050a] p-6 text-center">
          <div className="max-w-md rounded-lg border border-slate-800 bg-slate-950/90 p-5">
            <h2 className="text-sm font-semibold text-slate-100">
              3D Viewport Initialization Failed
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {this.state.message}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Ensure hardware acceleration / WebGL2 is enabled in your browser.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function SimulationClock() {
  const advanceTime = useSimulationStore((s) => s.advanceTime);
  const accumulatorRef = useRef(0);

  useFrame((_, delta) => {
    accumulatorRef.current += delta;
    if (accumulatorRef.current >= 0.1) {
      advanceTime(accumulatorRef.current);
      accumulatorRef.current = 0;
    }
  });

  return null;
}

function PlannedModuleBackdrop({ showGrid }: { showGrid: boolean }) {
  return (
    <group>
      <ambientLight intensity={0.25} />
      {showGrid && <gridHelper args={[20, 20, '#1e293b', '#0f172a']} />}
    </group>
  );
}

export function Viewport3D() {
  const activeModuleId = useSimulationStore((s) => s.activeModuleId);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const simulationTime = useSimulationStore((s) => s.simulationTime);
  const parametersByModule = useSimulationStore((s) => s.parametersByModule);
  const selectedObjectId = useSimulationStore((s) => s.selectedObjectId);
  const selectObject = useSimulationStore((s) => s.selectObject);
  const cameraResetVersion = useSimulationStore((s) => s.cameraResetVersion);
  const showGrid = useSimulationStore((s) => s.showGrid);
  const showLabels = useSimulationStore((s) => s.showLabels);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  const [contextLost, setContextLost] = useState(false);

  const activeModule = getModuleById(activeModuleId);
  const Visualization = activeModule?.visualizationComponent;
  const parameters = parametersByModule[activeModuleId] ?? {};

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  if (!activeModule) {
    return null;
  }

  return (
    <ViewportErrorBoundary>
      <div
        className="relative h-full w-full select-none bg-[#03050a]"
        role="region"
        aria-label="Interactive 3D Physics Viewport"
      >
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center p-6 text-center">
            <div className="rounded-lg border border-amber-500/30 bg-slate-950 p-4 text-xs text-amber-200">
              WebGL context was lost. Reload the page to restore hardware-accelerated rendering.
            </div>
          </div>
        ) : (
          <Canvas
            dpr={[1, 2]}
            camera={{
              position: activeModule.cameraPreset.position,
              fov: activeModule.cameraPreset.fov ?? 45,
              near: 0.1,
              far: 250,
            }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
            onPointerMissed={() => selectObject(null)}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
              gl.domElement.addEventListener('webglcontextrestored', () => {
                setContextLost(false);
              });
            }}
          >
            <color attach="background" args={['#03050a']} />
            <fog attach="fog" args={['#03050a', 45, 130]} />

            <CameraRig
              preset={activeModule.cameraPreset}
              resetVersion={cameraResetVersion}
              reducedMotion={reducedMotion}
            />

            <SimulationClock />

            {Visualization ? (
              <Visualization
                parameters={parameters}
                simulationTime={simulationTime}
                isPlaying={isPlaying}
                speed={speed}
                selectedObjectId={selectedObjectId}
                onSelectObject={selectObject}
                showGrid={showGrid}
                showLabels={showLabels}
                reducedMotion={reducedMotion}
              />
            ) : (
              <PlannedModuleBackdrop showGrid={showGrid} />
            )}
          </Canvas>
        )}

        {/* 2D Projected Annotations Layer */}
        <div
          id="viewport-labels-layer"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        />

        {/* Planned module overlay notice in viewport */}
        {activeModule.status === 'planned' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div className="pointer-events-auto max-w-md rounded-lg border border-slate-800 bg-[#070b14]/92 p-5 text-center shadow-2xl">
              <span className="inline-flex items-center rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
                Planned Laboratory
              </span>
              <h2 className="mt-3 text-base font-semibold text-slate-100">
                {activeModule.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {activeModule.shortExplanation}
              </p>
              <p className="mt-3 border-t border-slate-800/80 pt-3 text-[11px] text-slate-500">
                This module slot is reserved in the simulation registry. Select{' '}
                <span className="text-sky-400">Black Holes &amp; General Relativity</span> to
                explore the active 3D visual prototype.
              </p>
            </div>
          </div>
        )}
      </div>
    </ViewportErrorBoundary>
  );
}
