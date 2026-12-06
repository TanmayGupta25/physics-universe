import { create } from 'zustand';

export type RelativityTab = 'spacetime' | 'dilation' | 'kinematics';

interface SpecialRelativityState {
  activeTab: RelativityTab;
  beta: number;
  beta2: number;
  eventCt: number;
  eventX: number;
  properTimeS: number;
  properLengthM: number;
  restMassMeV: number;

  setActiveTab: (tab: RelativityTab) => void;
  setBeta: (beta: number) => void;
  setBeta2: (beta2: number) => void;
  setEvent: (ct: number, x: number) => void;
  setProperTimeS: (tau: number) => void;
  setProperLengthM: (l0: number) => void;
  setRestMassMeV: (m: number) => void;
  resetSpecialRelativity: () => void;
}

export const useSpecialRelativityStore = create<SpecialRelativityState>(
  (set) => ({
    activeTab: 'spacetime',
    beta: 0.6,
    beta2: 0.5,
    eventCt: 3.0,
    eventX: 1.5,
    properTimeS: 10.0,
    properLengthM: 100.0,
    restMassMeV: 0.511, // Electron rest energy 0.511 MeV

    setActiveTab: (activeTab) => set({ activeTab }),
    setBeta: (beta) =>
      set({ beta: Math.max(-0.99, Math.min(0.99, beta)) }),
    setBeta2: (beta2) =>
      set({ beta2: Math.max(-0.99, Math.min(0.99, beta2)) }),
    setEvent: (eventCt, eventX) => set({ eventCt, eventX }),
    setProperTimeS: (properTimeS) => set({ properTimeS }),
    setProperLengthM: (properLengthM) => set({ properLengthM }),
    setRestMassMeV: (restMassMeV) => set({ restMassMeV }),

    resetSpecialRelativity: () =>
      set({
        beta: 0.6,
        beta2: 0.5,
        eventCt: 3.0,
        eventX: 1.5,
        properTimeS: 10.0,
        properLengthM: 100.0,
        restMassMeV: 0.511,
      }),
  }),
);
