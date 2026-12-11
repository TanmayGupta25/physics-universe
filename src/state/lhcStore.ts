import { create } from 'zustand';
import {
  computeLhcBeamMetrics,
  getSimulatedLhcEvent,
  type LhcComponentId,
  type LhcDecayChannelId,
  type LhcDetectorLayerId,
  type LhcMetrics,
  type LhcScenarioId,
  type LhcViewMode,
  type SimulatedLhcEvent,
} from '../simulation/calculations/lhcSimulationEngine';

export interface LhcStoreState {
  viewMode: LhcViewMode;
  scenarioId: LhcScenarioId;
  metrics: LhcMetrics;
  selectedComponentId: LhcComponentId;
  selectedDetectorLayerId: LhcDetectorLayerId;
  hiddenLayers: LhcDetectorLayerId[];
  explodedDetector: boolean;
  showBeams: boolean;
  showBeamDirection: boolean;
  showMagneticField: boolean;
  showTracks: boolean;
  collisionStage: number; // 1..6
  stageProgress: number; // 0..1 continuous animation phase
  decayChannelId: LhcDecayChannelId;
  higgsStep: number; // 1..6
  currentEvent: SimulatedLhcEvent;
  completedActivities: string[];

  // Real progress tracking for simulation-driven guided activities
  visitedComponents: LhcComponentId[];
  visitedLayers: LhcDetectorLayerId[];
  visitedChannels: LhcDecayChannelId[];
  visitedStages: number[];
  usedExplodedDetector: boolean;

  setViewMode: (mode: LhcViewMode) => void;
  setScenario: (scenarioId: LhcScenarioId) => void;
  selectComponent: (id: LhcComponentId) => void;
  selectDetectorLayer: (id: LhcDetectorLayerId) => void;
  toggleLayerVisibility: (id: LhcDetectorLayerId) => void;
  setExplodedDetector: (exploded: boolean) => void;
  setShowBeams: (show: boolean) => void;
  setShowBeamDirection: (show: boolean) => void;
  setShowMagneticField: (show: boolean) => void;
  setShowTracks: (show: boolean) => void;
  setCollisionStage: (stage: number) => void;
  advanceCollisionStage: () => void;
  advanceAnimation: (deltaSec: number) => void;
  setDecayChannel: (channelId: LhcDecayChannelId) => void;
  setHiggsStep: (step: number) => void;
  markActivityDone: (id: string) => void;
  resetLhc: () => void;
}

const initialScenario: LhcScenarioId = 'run3';
const initialChannel: LhcDecayChannelId = 'h-gamma-gamma';

function deriveCompletedActivities(state: {
  viewMode: LhcViewMode;
  showBeams: boolean;
  showBeamDirection: boolean;
  visitedComponents: LhcComponentId[];
  visitedLayers: LhcDetectorLayerId[];
  visitedChannels: LhcDecayChannelId[];
  visitedStages: number[];
  usedExplodedDetector: boolean;
  completedActivities: string[];
}): string[] {
  const next = new Set(state.completedActivities);
  if (
    state.visitedComponents.includes('dipole-magnets') &&
    state.visitedComponents.includes('quadrupole-magnets')
  ) {
    next.add('act-magnets');
  }
  if (state.viewMode === 'beams' && state.showBeams && state.showBeamDirection) {
    next.add('act-beam-trace');
  }
  if (
    state.usedExplodedDetector &&
    state.visitedLayers.includes('ecal') &&
    state.visitedLayers.includes('hcal') &&
    state.visitedLayers.includes('muon-system')
  ) {
    next.add('act-detector-layers');
  }
  if (
    state.visitedChannels.includes('h-gamma-gamma') &&
    state.visitedChannels.includes('h-zz-4l')
  ) {
    next.add('act-photon-vs-muon');
  }
  if ([1, 2, 3, 4, 5, 6].every((s) => state.visitedStages.includes(s))) {
    next.add('act-collision-stages');
  }
  if (state.viewMode === 'higgs' && state.visitedChannels.includes('h-gamma-gamma')) {
    next.add('act-higgs-2gamma');
  }
  if (state.viewMode === 'higgs' && state.visitedChannels.includes('h-zz-4l')) {
    next.add('act-higgs-4l');
  }
  return Array.from(next);
}

export const useLhcStore = create<LhcStoreState>((set, get) => ({
  viewMode: 'overview',
  scenarioId: initialScenario,
  metrics: computeLhcBeamMetrics(initialScenario),
  selectedComponentId: 'dipole-magnets',
  selectedDetectorLayerId: 'inner-tracker',
  hiddenLayers: [],
  explodedDetector: false,
  showBeams: true,
  showBeamDirection: true,
  showMagneticField: true,
  showTracks: true,
  collisionStage: 1,
  stageProgress: 0,
  decayChannelId: initialChannel,
  higgsStep: 1,
  currentEvent: getSimulatedLhcEvent(initialChannel),
  completedActivities: [],
  visitedComponents: ['dipole-magnets'],
  visitedLayers: ['inner-tracker'],
  visitedChannels: [initialChannel],
  visitedStages: [1],
  usedExplodedDetector: false,

  setViewMode: (viewMode) => {
    const s = get();
    set({
      viewMode,
      completedActivities: deriveCompletedActivities({ ...s, viewMode }),
    });
  },

  setScenario: (scenarioId) =>
    set({
      scenarioId,
      metrics: computeLhcBeamMetrics(scenarioId),
    }),

  selectComponent: (selectedComponentId) => {
    const s = get();
    const visitedComponents = s.visitedComponents.includes(selectedComponentId)
      ? s.visitedComponents
      : [...s.visitedComponents, selectedComponentId];
    set({
      selectedComponentId,
      visitedComponents,
      completedActivities: deriveCompletedActivities({ ...s, visitedComponents }),
    });
  },

  selectDetectorLayer: (selectedDetectorLayerId) => {
    const s = get();
    const visitedLayers = s.visitedLayers.includes(selectedDetectorLayerId)
      ? s.visitedLayers
      : [...s.visitedLayers, selectedDetectorLayerId];
    set({
      selectedDetectorLayerId,
      visitedLayers,
      completedActivities: deriveCompletedActivities({ ...s, visitedLayers }),
    });
  },

  toggleLayerVisibility: (id) => {
    const prev = get().hiddenLayers;
    set({
      hiddenLayers: prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    });
  },

  setExplodedDetector: (explodedDetector) => {
    const s = get();
    const usedExplodedDetector = s.usedExplodedDetector || explodedDetector;
    set({
      explodedDetector,
      usedExplodedDetector,
      completedActivities: deriveCompletedActivities({ ...s, usedExplodedDetector }),
    });
  },

  setShowBeams: (showBeams) => {
    const s = get();
    set({
      showBeams,
      completedActivities: deriveCompletedActivities({ ...s, showBeams }),
    });
  },

  setShowBeamDirection: (showBeamDirection) => {
    const s = get();
    set({
      showBeamDirection,
      completedActivities: deriveCompletedActivities({ ...s, showBeamDirection }),
    });
  },

  setShowMagneticField: (showMagneticField) => set({ showMagneticField }),
  setShowTracks: (showTracks) => set({ showTracks }),

  setCollisionStage: (stage) => {
    const clamped = Math.max(1, Math.min(6, Math.round(stage)));
    const s = get();
    const visitedStages = s.visitedStages.includes(clamped)
      ? s.visitedStages
      : [...s.visitedStages, clamped];
    set({
      collisionStage: clamped,
      stageProgress: 0,
      visitedStages,
      completedActivities: deriveCompletedActivities({ ...s, visitedStages }),
    });
  },

  advanceCollisionStage: () => {
    const next = get().collisionStage >= 6 ? 1 : get().collisionStage + 1;
    get().setCollisionStage(next);
  },

  advanceAnimation: (deltaSec) => {
    if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
    const nextProgress = get().stageProgress + deltaSec * 0.35;
    if (nextProgress >= 1) {
      const nextStage = get().collisionStage >= 6 ? 1 : get().collisionStage + 1;
      get().setCollisionStage(nextStage);
      set({ stageProgress: nextProgress - 1 });
    } else {
      set({ stageProgress: nextProgress });
    }
  },

  setDecayChannel: (decayChannelId) => {
    const s = get();
    const visitedChannels = s.visitedChannels.includes(decayChannelId)
      ? s.visitedChannels
      : [...s.visitedChannels, decayChannelId];
    set({
      decayChannelId,
      currentEvent: getSimulatedLhcEvent(decayChannelId),
      visitedChannels,
      completedActivities: deriveCompletedActivities({ ...s, visitedChannels }),
    });
  },

  setHiggsStep: (step) => set({ higgsStep: Math.max(1, Math.min(6, Math.round(step))) }),

  markActivityDone: (id) => {
    const prev = get().completedActivities;
    if (!prev.includes(id)) {
      set({ completedActivities: [...prev, id] });
    }
  },

  resetLhc: () =>
    set({
      viewMode: 'overview',
      scenarioId: initialScenario,
      metrics: computeLhcBeamMetrics(initialScenario),
      selectedComponentId: 'dipole-magnets',
      selectedDetectorLayerId: 'inner-tracker',
      hiddenLayers: [],
      explodedDetector: false,
      showBeams: true,
      showBeamDirection: true,
      showMagneticField: true,
      showTracks: true,
      collisionStage: 1,
      stageProgress: 0,
      decayChannelId: initialChannel,
      higgsStep: 1,
      currentEvent: getSimulatedLhcEvent(initialChannel),
      completedActivities: [],
      visitedComponents: ['dipole-magnets'],
      visitedLayers: ['inner-tracker'],
      visitedChannels: [initialChannel],
      visitedStages: [1],
      usedExplodedDetector: false,
    }),
}));
