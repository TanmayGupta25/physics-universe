import { Activity, BookOpen, Crosshair, Info, Layers, X } from 'lucide-react';
import { getPhysicsServiceStatus } from '../services/physicsApi';
import { computeSchwarzschildReference } from '../simulation/calculations/blackHolePrototype';
import { getModuleById } from '../simulation/registry';
import type { ScientificClassification } from '../simulation/types';
import { useQuantumStore } from '../state/quantumStore';
import { useSimulationStore } from '../state/simulationStore';
import { ClassicalMechanicsDiagnostics } from './ClassicalMechanicsDiagnostics';
import { CosmologyDiagnostics } from './CosmologyDiagnostics';
import { ElectromagnetismDiagnostics } from './ElectromagnetismDiagnostics';
import { FermionsBosonsDiagnostics } from './FermionsBosonsDiagnostics';
import { GravitationalLensingDiagnostics } from './GravitationalLensingDiagnostics';
import { GravitationalWavesDiagnostics } from './GravitationalWavesDiagnostics';
import { GravityDiagnosticsSection } from './GravityDiagnosticsSection';
import { GravityTeachingPanel } from './GravityTeachingPanel';
import { LhcDiagnostics } from './LhcDiagnostics';
import { MathFormula } from './MathFormula';
import { PhysicsSandboxDiagnostics } from './PhysicsSandboxDiagnostics';
import { QuantumComputingDiagnostics } from './QuantumComputingDiagnostics';
import { QuantumDiagnosticsSection } from './QuantumDiagnosticsSection';
import { QuantumDoubleSlitDiagnostics } from './QuantumDoubleSlitDiagnostics';
import { QuantumDoubleSlitTeachingPanel } from './QuantumDoubleSlitTeachingPanel';
import { QuantumHarmonicDiagnostics } from './QuantumHarmonicDiagnostics';
import { QuantumHarmonicTeachingPanel } from './QuantumHarmonicTeachingPanel';
import { QuantumInfoDiagnostics } from './QuantumInfoDiagnostics';
import { QuantumInfoTeachingPanel } from './QuantumInfoTeachingPanel';
import { QuantumTeachingPanel } from './QuantumTeachingPanel';
import { QuantumTunnelingDiagnostics } from './QuantumTunnelingDiagnostics';
import { QuantumTunnelingTeachingPanel } from './QuantumTunnelingTeachingPanel';
import { QuantumWavepacketDiagnostics } from './QuantumWavepacketDiagnostics';
import { QuantumWavepacketTeachingPanel } from './QuantumWavepacketTeachingPanel';
import { SpecialRelativityDiagnostics } from './SpecialRelativityDiagnostics';

const CLASSIFICATION_STYLES: Record<
  ScientificClassification,
  { label: string; badgeClass: string }
> = {
  'scientifically-calculated': {
    label: 'Scientifically Calculated',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  },
  'simplified-model': {
    label: 'Simplified Model',
    badgeClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
  'conceptual-visualization': {
    label: 'Conceptual Visualization',
    badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
};

export function ScientificInfoPanel() {
  const isInspectorOpen = useSimulationStore((s) => s.isInspectorOpen);
  const activeModuleId = useSimulationStore((s) => s.activeModuleId);
  const quantumExperimentId = useQuantumStore((s) => s.experimentId);
  const parametersByModule = useSimulationStore((s) => s.parametersByModule);
  const selectedObjectId = useSimulationStore((s) => s.selectedObjectId);
  const selectObject = useSimulationStore((s) => s.selectObject);

  if (!isInspectorOpen) return null;

  const activeModule = getModuleById(activeModuleId);
  if (!activeModule) return null;

  const currentParams = parametersByModule[activeModule.id] ?? {};
  const selectedObject = activeModule.selectableObjects.find(
    (obj) => obj.id === selectedObjectId
  );
  const classification = CLASSIFICATION_STYLES[activeModule.scientificClassification];
  const serviceStatus = getPhysicsServiceStatus();

  const blackHoleMetrics =
    activeModule.id === 'black-holes-gr'
      ? computeSchwarzschildReference(Number(currentParams.massSolar ?? 10))
      : null;

  return (
    <aside
      aria-label="Scientific Information Panel"
      className="z-10 flex h-full w-80 shrink-0 flex-col border-l border-slate-800/80 bg-[#060911]/92 backdrop-blur-sm max-lg:w-72 max-md:absolute max-md:right-0 max-md:top-0 max-md:shadow-2xl"
    >
      {/* Header */}
      <div className="border-b border-slate-800/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${classification.badgeClass}`}
          >
            {classification.label}
          </span>
          {activeModule.status === 'prototype' && (
            <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
              Prototype
            </span>
          )}
        </div>
        <h1 className="mt-2 text-sm font-semibold text-slate-100">
          {activeModule.title}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {activeModule.shortExplanation}
        </p>
      </div>

      {/* Scrollable Scientific Sections */}
      <div className="lab-scroll flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
        {/* Scientific Classification Note */}
        <section className="rounded-md border border-slate-800/90 bg-slate-950/70 p-2.5">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300/90">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Model Scope</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
            {activeModule.classificationNote}
          </p>
        </section>

        {/* Gravity & Orbital Mechanics: Teaching Mode & Live Diagnostics */}
        {activeModule.id === 'gravity-orbits' && (
          <>
            <GravityTeachingPanel />
            <GravityDiagnosticsSection />
          </>
        )}

        {/* Quantum Mechanics: Educational Mode & Live Analytical Diagnostics */}
        {activeModule.id === 'quantum-mechanics' &&
          (quantumExperimentId === 'tunneling-barrier' ? (
            <>
              <QuantumTunnelingTeachingPanel />
              <QuantumTunnelingDiagnostics />
            </>
          ) : quantumExperimentId === 'double-slit' ? (
            <>
              <QuantumDoubleSlitTeachingPanel />
              <QuantumDoubleSlitDiagnostics />
            </>
          ) : quantumExperimentId === 'wavepacket-tdse' ? (
            <>
              <QuantumWavepacketTeachingPanel />
              <QuantumWavepacketDiagnostics />
            </>
          ) : quantumExperimentId === 'harmonic-oscillator' ? (
            <>
              <QuantumHarmonicTeachingPanel />
              <QuantumHarmonicDiagnostics />
            </>
          ) : (
            <>
              <QuantumTeachingPanel />
              <QuantumDiagnosticsSection />
            </>
          ))}

        {/* Quantum Information: Guided Activities & Mathematical Inspector */}
        {activeModule.id === 'quantum-information' && (
          <>
            <QuantumInfoTeachingPanel />
            <QuantumInfoDiagnostics />
          </>
        )}

        {/* Special Relativity Diagnostics */}
        {activeModule.id === 'special-relativity' && (
          <SpecialRelativityDiagnostics />
        )}

        {/* Classical Mechanics Diagnostics */}
        {activeModule.id === 'classical-mechanics' && (
          <ClassicalMechanicsDiagnostics />
        )}

        {/* Electromagnetism Diagnostics */}
        {activeModule.id === 'electromagnetism' && (
          <ElectromagnetismDiagnostics />
        )}

        {/* Gravitational Waves Diagnostics */}
        {activeModule.id === 'gravitational-waves' && (
          <GravitationalWavesDiagnostics />
        )}

        {/* Cosmology Diagnostics */}
        {activeModule.id === 'cosmology' && (
          <CosmologyDiagnostics />
        )}

        {/* Physics Sandbox Diagnostics */}
        {activeModule.id === 'physics-sandbox' && (
          <PhysicsSandboxDiagnostics />
        )}

        {/* LHC Diagnostics */}
        {activeModule.id === 'lhc-accelerator' && <LhcDiagnostics />}

        {/* Quantum Computing Diagnostics */}
        {activeModule.id === 'quantum-computing' && <QuantumComputingDiagnostics />}

        {/* Gravitational Lensing Diagnostics */}
        {activeModule.id === 'gravitational-lensing' && <GravitationalLensingDiagnostics />}

        {/* Fermions & Bosons Diagnostics */}
        {activeModule.id === 'fermions-bosons' && <FermionsBosonsDiagnostics />}

        {/* Selected 3D Object Inspector (for prototype/other modules) */}
        {activeModule.id !== 'gravity-orbits' &&
          activeModule.id !== 'quantum-mechanics' &&
          activeModule.id !== 'quantum-information' &&
          selectedObject && (
          <section className="rounded-md border border-sky-500/35 bg-sky-500/8 p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-sky-300">
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
                <span>Selected Object</span>
              </div>
              <button
                type="button"
                onClick={() => selectObject(null)}
                aria-label="Clear object selection"
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <h3 className="mt-1.5 text-xs font-semibold text-slate-100">
              {selectedObject.name}
            </h3>
            <p className="font-mono text-[10px] text-sky-400/90">
              {selectedObject.category}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              {selectedObject.summary}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
              {selectedObject.physicalNotes}
            </p>
          </section>
        )}

        {/* Relevant Equations */}
        {activeModule.equations.length > 0 && (
          <section>
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <BookOpen className="h-3.5 w-3.5 text-sky-400" />
              <span>Governing &amp; Reference Equations</span>
            </div>
            <div className="space-y-2">
              {activeModule.equations.map((eq) => (
                <div
                  key={eq.id}
                  className="rounded-md border border-slate-800/80 bg-slate-950/60 p-2.5"
                >
                  <div className="text-[11px] font-medium text-slate-300">
                    {eq.label}
                  </div>
                  <MathFormula latex={eq.latex} className="my-1 text-xs" />
                  <p className="text-[11px] leading-relaxed text-slate-400">
                    {eq.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Reference Physical Parameters & Readouts */}
        {(activeModule.parameters.length > 0 || blackHoleMetrics) && (
          <section>
            <h2 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Physical Parameters &amp; Reference Scales
            </h2>
            <div className="divide-y divide-slate-800/70 rounded-md border border-slate-800/80 bg-slate-950/60">
              {activeModule.parameters.map((param) => {
                const val = currentParams[param.id] ?? param.defaultValue;
                const displayVal =
                  typeof val === 'boolean'
                    ? val
                      ? 'Enabled'
                      : 'Disabled'
                    : typeof val === 'number' && param.type === 'number'
                      ? `${val.toFixed(param.step < 1 ? 2 : 0)}${param.unit ? ` ${param.unit}` : ''}`
                      : String(val);

                return (
                  <div
                    key={param.id}
                    className="flex items-center justify-between px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="text-slate-400">{param.label}</span>
                    <span className="font-mono text-slate-200">{displayVal}</span>
                  </div>
                );
              })}

              {blackHoleMetrics && (
                <>
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px]">
                    <span className="text-slate-400">Schwarzschild Radius (r_s)</span>
                    <span className="font-mono text-sky-300">
                      {blackHoleMetrics.schwarzschildRadiusKm.toFixed(2)} km
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px]">
                    <span className="text-slate-400">Photon Sphere (1.5 r_s)</span>
                    <span className="font-mono text-sky-300">
                      {blackHoleMetrics.photonSphereKm.toFixed(2)} km
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px]">
                    <span className="text-slate-400">ISCO Radius (3 r_s)</span>
                    <span className="font-mono text-sky-300">
                      {blackHoleMetrics.iscoRadiusKm.toFixed(2)} km
                    </span>
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* Future Quantum Field Specification (for QFT & Higgs modules) */}
        {activeModule.quantumFieldSpec && (
          <section>
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-indigo-300">
              <Layers className="h-3.5 w-3.5" />
              <span>Planned Field Architecture</span>
            </div>
            <div className="space-y-1.5 rounded-md border border-indigo-500/25 bg-indigo-950/15 p-2.5">
              {activeModule.quantumFieldSpec.fields.map((field) => (
                <div
                  key={field.id}
                  className="flex items-center justify-between text-[11px]"
                >
                  <span className="text-slate-200">{field.name}</span>
                  <span className="font-mono text-[10px] text-indigo-300">
                    {field.associatedParticle}
                  </span>
                </div>
              ))}
              <div className="mt-2 border-t border-indigo-500/20 pt-2 text-[10px] text-slate-400">
                Constraints:{' '}
                {activeModule.quantumFieldSpec.conservationConstraints.join(' • ')}
              </div>
            </div>
          </section>
        )}

        {/* Units & Scientific Assumptions */}
        <section>
          <h2 className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Units &amp; Assumptions
          </h2>
          <p className="mb-2 text-[11px] leading-relaxed text-slate-300">
            <span className="font-mono text-slate-400">Units:</span>{' '}
            {activeModule.unitsSummary}
          </p>
          <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-400">
            {activeModule.scientificAssumptions.map((assumption, idx) => (
              <li key={idx}>{assumption}</li>
            ))}
          </ul>
        </section>

        {/* Future Scientific Diagnostics (for planned/prototype modules) */}
        {activeModule.id !== 'gravity-orbits' &&
          activeModule.id !== 'quantum-mechanics' &&
          activeModule.id !== 'quantum-information' && (
          <section className="rounded-md border border-slate-800/80 bg-slate-950/50 p-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                <Activity className="h-3.5 w-3.5 text-cyan-400" />
                <span>Scientific Diagnostics</span>
              </div>
              <span className="font-mono text-[9px] uppercase text-slate-500">
                {serviceStatus.source}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              {activeModule.diagnosticsPlaceholder}
            </p>
          </section>
        )}
      </div>
    </aside>
  );
}
