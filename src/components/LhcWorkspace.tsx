import {
  COLLISION_STAGES,
  HIGGS_DISCOVERY_STEPS,
  LHC_COMPONENTS,
  LHC_DETECTOR_LAYERS,
  LHC_GUIDED_ACTIVITIES,
  LHC_SCENARIOS,
  type LhcComponentId,
  type LhcDecayChannelId,
  type LhcScenarioId,
  type LhcViewMode,
} from '../simulation/calculations/lhcSimulationEngine';
import { useLhcStore } from '../state/lhcStore';
import { LhcCanvasViewport } from './lhc/LhcScenes';

const VIEW_TABS: Array<{ id: LhcViewMode; label: string }> = [
  { id: 'overview', label: 'A. Accelerator Overview' },
  { id: 'beams', label: 'B. Beams & Magnets' },
  { id: 'detector', label: 'C. Detector Cutaway' },
  { id: 'collision', label: 'D. 6-Stage Collision' },
  { id: 'higgs', label: 'Higgs Discovery' },
];

export function LhcWorkspace() {
  const {
    viewMode,
    scenarioId,
    metrics,
    selectedComponentId,
    selectedDetectorLayerId,
    hiddenLayers,
    explodedDetector,
    showBeams,
    showBeamDirection,
    showMagneticField,
    showTracks,
    collisionStage,
    decayChannelId,
    higgsStep,
    currentEvent,
    completedActivities,
    setViewMode,
    setScenario,
    selectComponent,
    selectDetectorLayer,
    toggleLayerVisibility,
    setExplodedDetector,
    setShowBeams,
    setShowBeamDirection,
    setShowMagneticField,
    setShowTracks,
    setCollisionStage,
    advanceCollisionStage,
    setDecayChannel,
    setHiggsStep,
    markActivityDone,
  } = useLhcStore();

  const selectedComp = LHC_COMPONENTS[selectedComponentId];
  const selectedLayer =
    LHC_DETECTOR_LAYERS.find((l) => l.id === selectedDetectorLayerId) ?? LHC_DETECTOR_LAYERS[0];
  const stageInfo =
    COLLISION_STAGES.find((s) => s.stage === collisionStage) ?? COLLISION_STAGES[0];
  const higgsInfo =
    HIGGS_DISCOVERY_STEPS.find((s) => s.step === higgsStep) ?? HIGGS_DISCOVERY_STEPS[0];

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Header + View Switcher + Scenario Selector */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              LARGE HADRON COLLIDER — INSIDE THE WORLD&apos;S MOST POWERFUL PARTICLE ACCELERATOR
            </h2>
            <p className="text-[11px] text-slate-400">
              ~27 km superconducting ring · ~1.9 K liquid helium cryogenics · Educational 3D representation
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(LHC_SCENARIOS) as LhcScenarioId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setScenario(id)}
                className={`rounded border px-2 py-1 font-mono text-[10px] ${
                  scenarioId === id
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300'
                }`}
              >
                {LHC_SCENARIOS[id].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {VIEW_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`rounded border px-2.5 py-1 font-mono text-[10px] transition ${
                viewMode === tab.id
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* 3D Viewport + Side Context */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <section className="relative h-72 overflow-hidden rounded-lg border border-slate-800/90 bg-[#03050a] lg:col-span-2 lg:h-80">
          <LhcCanvasViewport />
          <div className="pointer-events-none absolute left-2.5 top-2.5 rounded border border-slate-700/80 bg-[#060a14]/85 px-2 py-1 font-mono text-[10px] text-slate-200">
            {viewMode === 'collision' || viewMode === 'higgs'
              ? `STAGE ${collisionStage}/6: ${stageInfo.title.toUpperCase()}`
              : viewMode === 'detector'
                ? 'ATLAS-INSPIRED LAYERED DETECTOR (EDUCATIONAL MODEL)'
                : `LHC RING · ${LHC_SCENARIOS[scenarioId].beamEnergyTeV.toFixed(1)} TeV/BEAM · √s = ${LHC_SCENARIOS[scenarioId].centerOfMassTeV.toFixed(1)} TeV`}
          </div>
        </section>

        {/* Inspector Panel for Active View */}
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2.5 text-xs">
          {(viewMode === 'overview' || viewMode === 'beams') && (
            <>
              <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                Accelerator Component Inspector
              </div>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(LHC_COMPONENTS) as LhcComponentId[]).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => selectComponent(cid)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      selectedComponentId === cid
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300'
                    }`}
                  >
                    {cid.replace('-', ' ')}
                  </button>
                ))}
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 space-y-1 text-[11px]">
                <div className="font-semibold text-sky-200">{selectedComp.name}</div>
                <p className="text-slate-300">{selectedComp.purpose}</p>
                <p className="text-slate-400">{selectedComp.operatingPrinciple}</p>
                <div className="font-mono text-[10px] text-emerald-300">{selectedComp.referenceSpec}</div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10px]">
                <label className="flex items-center gap-1 text-slate-300">
                  <input type="checkbox" checked={showBeams} onChange={(e) => setShowBeams(e.target.checked)} />
                  Beams
                </label>
                <label className="flex items-center gap-1 text-slate-300">
                  <input type="checkbox" checked={showBeamDirection} onChange={(e) => setShowBeamDirection(e.target.checked)} />
                  Direction
                </label>
                <label className="flex items-center gap-1 text-slate-300">
                  <input type="checkbox" checked={showMagneticField} onChange={(e) => setShowMagneticField(e.target.checked)} />
                  B-Field
                </label>
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                f_rev = {metrics.revolutionFreqKHz.toFixed(2)} kHz · γ = {metrics.lorentzGamma.toFixed(0)}
              </div>
            </>
          )}

          {viewMode === 'detector' && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  Detector Layer Inspector
                </span>
                <button
                  type="button"
                  onClick={() => setExplodedDetector(!explodedDetector)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                    explodedDetector
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {explodedDetector ? 'Collapse Layers' : 'Exploded View'}
                </button>
              </div>
              <div className="space-y-1">
                {LHC_DETECTOR_LAYERS.map((layer) => {
                  const hidden = hiddenLayers.includes(layer.id);
                  return (
                    <div key={layer.id} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={!hidden}
                        onChange={() => toggleLayerVisibility(layer.id)}
                        aria-label={`Toggle ${layer.name}`}
                      />
                      <button
                        type="button"
                        onClick={() => selectDetectorLayer(layer.id)}
                        className={`flex-1 rounded border px-2 py-0.5 text-left font-mono text-[10px] ${
                          selectedDetectorLayerId === layer.id
                            ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                            : 'border-slate-800 bg-slate-900/60 text-slate-300'
                        }`}
                      >
                        {layer.name}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 space-y-1 text-[11px]">
                <div className="font-semibold text-sky-200">{selectedLayer.name}</div>
                <p className="text-slate-300"><span className="text-slate-400">Measures: </span>{selectedLayer.measures}</p>
                <p className="text-slate-300"><span className="text-slate-400">Identifies: </span>{selectedLayer.identifies}</p>
              </div>
            </>
          )}

          {(viewMode === 'collision' || viewMode === 'higgs') && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  Collision &amp; Decay Event
                </span>
                <button
                  type="button"
                  onClick={advanceCollisionStage}
                  className="rounded border border-sky-500/50 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] text-sky-200"
                >
                  Next Stage ({collisionStage}/6)
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {COLLISION_STAGES.map((st) => (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => setCollisionStage(st.stage)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      collisionStage === st.stage
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    S{st.stage}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-300">{stageInfo.description}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {(
                  [
                    ['h-gamma-gamma', 'H → γγ'],
                    ['h-zz-4l', 'H → ZZ* → 4ℓ'],
                    ['background-qcd', 'QCD Background'],
                  ] as Array<[LhcDecayChannelId, string]>
                ).map(([cid, label]) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setDecayChannel(cid)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      decayChannelId === cid
                        ? 'border-pink-400/70 bg-pink-500/20 text-pink-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-300">
                <input type="checkbox" checked={showTracks} onChange={(e) => setShowTracks(e.target.checked)} />
                Show Particle Tracks
              </label>
              <div className="rounded border border-slate-800 bg-slate-950/70 p-2 space-y-1 font-mono text-[10px]">
                <div className="text-amber-300">{currentEvent.title}</div>
                <div className="text-emerald-300">
                  M_inv = {currentEvent.invariantMassGeV.toFixed(2)} GeV/c²
                </div>
                <div className="text-[9px] text-slate-400">{currentEvent.summary}</div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* HOW THE HIGGS BOSON WAS DISCOVERED + Guided Activities */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-[10px] uppercase tracking-wider text-pink-300">
              HOW THE HIGGS BOSON WAS DISCOVERED
            </h3>
            <span className="font-mono text-[10px] text-slate-400">Step {higgsStep} / 6</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {HIGGS_DISCOVERY_STEPS.map((st) => (
              <button
                key={st.step}
                type="button"
                onClick={() => {
                  setHiggsStep(st.step);
                  setViewMode('higgs');
                  setCollisionStage(Math.min(6, st.step));
                }}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                  higgsStep === st.step
                    ? 'border-pink-400/70 bg-pink-500/20 text-pink-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                Step {st.step}
              </button>
            ))}
          </div>
          <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5 space-y-1">
            <div className="font-semibold text-pink-200">{higgsInfo.title}</div>
            <p className="text-[11px] leading-relaxed text-slate-300">{higgsInfo.summary}</p>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              LHC Guided Activities
            </h3>
            <span className="font-mono text-[10px] text-slate-400">
              {completedActivities.length} / {LHC_GUIDED_ACTIVITIES.length} completed
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {LHC_GUIDED_ACTIVITIES.map((act) => {
              const done = completedActivities.includes(act.id);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => markActivityDone(act.id)}
                  className={`rounded border p-2 text-left transition ${
                    done
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex justify-between font-mono text-[10px]">
                    <span className={done ? 'text-emerald-300' : 'text-sky-300'}>{act.title}</span>
                    <span>{done ? '✓' : 'Mark'}</span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-400">{act.instruction}</p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
