import { lazy, Suspense } from 'react';
import { ClassicalMechanicsWorkspace } from './components/ClassicalMechanicsWorkspace';
import { CosmologyWorkspace } from './components/CosmologyWorkspace';
import { ElectromagnetismWorkspace } from './components/ElectromagnetismWorkspace';
import { GravitationalWavesWorkspace } from './components/GravitationalWavesWorkspace';
import { HelpIntegrityModal } from './components/HelpIntegrityModal';
import { HiggsFieldWorkspace } from './components/HiggsFieldWorkspace';
import { LaboratoryExplorer } from './components/LaboratoryExplorer';
import { ParticlePhysicsWorkspace } from './components/ParticlePhysicsWorkspace';
import { PhysicsSandboxWorkspace } from './components/PhysicsSandboxWorkspace';
import { QuantumDoubleSlitWorkspace } from './components/QuantumDoubleSlitWorkspace';
import { QuantumFieldsWorkspace } from './components/QuantumFieldsWorkspace';
import { QuantumHarmonicWorkspace } from './components/QuantumHarmonicWorkspace';
import { QuantumInfoWorkspace } from './components/QuantumInfoWorkspace';
import { QuantumTunnelingWorkspace } from './components/QuantumTunnelingWorkspace';
import { QuantumWavepacketWorkspace } from './components/QuantumWavepacketWorkspace';
import { QuantumWellWorkspace } from './components/QuantumWellWorkspace';
import { ScientificInfoPanel } from './components/ScientificInfoPanel';
import { SimulationControlBar } from './components/SimulationControlBar';
import { SpecialRelativityWorkspace } from './components/SpecialRelativityWorkspace';
import { TopNav } from './components/TopNav';
import { Viewport3D } from './rendering/Viewport3D';
import { getModuleById } from './simulation/registry';
import { useQuantumStore } from './state/quantumStore';
import { useSimulationStore } from './state/simulationStore';

const LhcWorkspace = lazy(() =>
  import('./components/LhcWorkspace').then((m) => ({ default: m.LhcWorkspace })),
);
const QuantumComputingWorkspace = lazy(() =>
  import('./components/QuantumComputingWorkspace').then((m) => ({
    default: m.QuantumComputingWorkspace,
  })),
);
const GravitationalLensingWorkspace = lazy(() =>
  import('./components/GravitationalLensingWorkspace').then((m) => ({
    default: m.GravitationalLensingWorkspace,
  })),
);
const FermionsBosonsWorkspace = lazy(() =>
  import('./components/FermionsBosonsWorkspace').then((m) => ({
    default: m.FermionsBosonsWorkspace,
  })),
);

function WorkspaceLoadingFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#03050a] font-mono text-xs text-sky-300">
      Loading laboratory module...
    </div>
  );
}

export function App() {
  const activeModuleId = useSimulationStore((s) => s.activeModuleId);
  const quantumExperimentId = useQuantumStore((s) => s.experimentId);
  const activeModule = getModuleById(activeModuleId);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#03050a] text-slate-100">
      <TopNav />

      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <LaboratoryExplorer />

        <section
          aria-label="Visualization Workspace"
          className="relative flex min-w-0 flex-1 flex-col overflow-hidden"
        >
          {activeModuleId === 'lhc-accelerator' ? (
            <Suspense fallback={<WorkspaceLoadingFallback />}>
              <LhcWorkspace />
            </Suspense>
          ) : activeModuleId === 'quantum-computing' ? (
            <Suspense fallback={<WorkspaceLoadingFallback />}>
              <QuantumComputingWorkspace />
            </Suspense>
          ) : activeModuleId === 'gravitational-lensing' ? (
            <Suspense fallback={<WorkspaceLoadingFallback />}>
              <GravitationalLensingWorkspace />
            </Suspense>
          ) : activeModuleId === 'fermions-bosons' ? (
            <Suspense fallback={<WorkspaceLoadingFallback />}>
              <FermionsBosonsWorkspace />
            </Suspense>
          ) : activeModuleId === 'gravitational-waves' ? (
            <GravitationalWavesWorkspace />
          ) : activeModuleId === 'cosmology' ? (
            <CosmologyWorkspace />
          ) : activeModuleId === 'physics-sandbox' ? (
            <PhysicsSandboxWorkspace />
          ) : activeModuleId === 'quantum-fields' ? (
            <QuantumFieldsWorkspace />
          ) : activeModuleId === 'higgs-field' ? (
            <HiggsFieldWorkspace />
          ) : activeModuleId === 'particle-physics' ? (
            <ParticlePhysicsWorkspace />
          ) : activeModuleId === 'electromagnetism' ? (
            <ElectromagnetismWorkspace />
          ) : activeModuleId === 'classical-mechanics' ? (
            <ClassicalMechanicsWorkspace />
          ) : activeModuleId === 'special-relativity' ? (
            <SpecialRelativityWorkspace />
          ) : activeModuleId === 'quantum-information' ? (
            <QuantumInfoWorkspace />
          ) : activeModuleId === 'quantum-mechanics' ? (
            quantumExperimentId === 'tunneling-barrier' ? (
              <QuantumTunnelingWorkspace />
            ) : quantumExperimentId === 'double-slit' ? (
              <QuantumDoubleSlitWorkspace />
            ) : quantumExperimentId === 'wavepacket-tdse' ? (
              <QuantumWavepacketWorkspace />
            ) : quantumExperimentId === 'harmonic-oscillator' ? (
              <QuantumHarmonicWorkspace />
            ) : (
              <QuantumWellWorkspace />
            )
          ) : (
            <Viewport3D />
          )}

          {/* Subtle top-left viewport telemetry / prototype notice */}
          {activeModule?.status === 'prototype' && (
            <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded border border-amber-500/30 bg-[#060a14]/85 px-2.5 py-1 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span className="font-mono text-[10px] tracking-wide text-amber-200/90">
                VISUAL PROTOTYPE — NOT A RELATIVISTIC GEODESIC SOLVER
              </span>
            </div>
          )}

          <SimulationControlBar />
        </section>

        <ScientificInfoPanel />
      </main>

      <HelpIntegrityModal />
    </div>
  );
}

export default App;
