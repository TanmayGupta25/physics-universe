import { create } from 'zustand';
import {
  STANDARD_MODEL_ZOO,
  type StandardModelParticle,
} from '../simulation/calculations/standardModelParticleData';

export interface ParticleClassificationStoreState {
  activeSection: 'fermions' | 'bosons' | 'comparison';
  selectedParticleId: string;
  selectedInteractionId: 'em' | 'strong' | 'weak' | 'higgs';

  setActiveSection: (section: 'fermions' | 'bosons' | 'comparison') => void;
  selectParticle: (id: string) => void;
  selectInteraction: (id: 'em' | 'strong' | 'weak' | 'higgs') => void;
  getSelectedParticle: () => StandardModelParticle;
  resetParticleZoo: () => void;
}

export const useParticleClassificationStore = create<ParticleClassificationStoreState>(
  (set, get) => ({
    activeSection: 'fermions',
    selectedParticleId: 'up',
    selectedInteractionId: 'em',

    setActiveSection: (activeSection) => set({ activeSection }),
    selectParticle: (selectedParticleId) => set({ selectedParticleId }),
    selectInteraction: (selectedInteractionId) => set({ selectedInteractionId }),

    getSelectedParticle: () => {
      const id = get().selectedParticleId;
      return STANDARD_MODEL_ZOO.find((p) => p.id === id) ?? STANDARD_MODEL_ZOO[0];
    },

    resetParticleZoo: () =>
      set({
        activeSection: 'fermions',
        selectedParticleId: 'up',
        selectedInteractionId: 'em',
      }),
  }),
);
