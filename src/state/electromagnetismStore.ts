import { create } from 'zustand';
import type { PointCharge } from '../simulation/calculations/electromagnetism';

export type EmTab = 'electrostatics' | 'lorentz' | 'induction';
export type EmPreset = 'dipole' | 'monopole' | 'quadrupole';

const PRESET_CHARGES: Record<EmPreset, PointCharge[]> = {
  monopole: [{ id: 'c1', qMicroC: 2, x: 0, y: 0 }],
  dipole: [
    { id: 'c1', qMicroC: 2, x: -1.2, y: 0 },
    { id: 'c2', qMicroC: -2, x: 1.2, y: 0 },
  ],
  quadrupole: [
    { id: 'c1', qMicroC: 2, x: -1.2, y: 1.2 },
    { id: 'c2', qMicroC: -2, x: 1.2, y: 1.2 },
    { id: 'c3', qMicroC: 2, x: 1.2, y: -1.2 },
    { id: 'c4', qMicroC: -2, x: -1.2, y: -1.2 },
  ],
};

interface ElectromagnetismState {
  activeTab: EmTab;
  preset: EmPreset;
  charges: PointCharge[];
  probeX: number;
  probeY: number;

  // Lorentz
  lorentzQ: number;
  lorentzBz: number;
  lorentzEx: number;
  lorentzV0x: number;

  // Induction
  indN: number;
  indB0: number;
  indOmega: number;
  indTimeS: number;

  setActiveTab: (tab: EmTab) => void;
  setPreset: (preset: EmPreset) => void;
  setProbe: (x: number, y: number) => void;
  setLorentz: (p: Partial<{ q: number; bz: number; ex: number; v0x: number }>) => void;
  setInduction: (p: Partial<{ n: number; b0: number; omega: number; t: number }>) => void;
  resetEm: () => void;
}

export const useElectromagnetismStore = create<ElectromagnetismState>((set) => ({
  activeTab: 'electrostatics',
  preset: 'dipole',
  charges: PRESET_CHARGES.dipole,
  probeX: 0,
  probeY: 1.5,

  lorentzQ: 1,
  lorentzBz: 1.5,
  lorentzEx: 0,
  lorentzV0x: 3,

  indN: 50,
  indB0: 0.4,
  indOmega: 4,
  indTimeS: 0.4,

  setActiveTab: (activeTab) => set({ activeTab }),
  setPreset: (preset) => set({ preset, charges: PRESET_CHARGES[preset] }),
  setProbe: (probeX, probeY) => set({ probeX, probeY }),
  setLorentz: (p) =>
    set((s) => ({
      lorentzQ: p.q ?? s.lorentzQ,
      lorentzBz: p.bz ?? s.lorentzBz,
      lorentzEx: p.ex ?? s.lorentzEx,
      lorentzV0x: p.v0x ?? s.lorentzV0x,
    })),
  setInduction: (p) =>
    set((s) => ({
      indN: p.n ?? s.indN,
      indB0: p.b0 ?? s.indB0,
      indOmega: p.omega ?? s.indOmega,
      indTimeS: p.t ?? s.indTimeS,
    })),
  resetEm: () =>
    set({
      preset: 'dipole',
      charges: PRESET_CHARGES.dipole,
      probeX: 0,
      probeY: 1.5,
      lorentzQ: 1,
      lorentzBz: 1.5,
      lorentzEx: 0,
      lorentzV0x: 3,
      indN: 50,
      indB0: 0.4,
      indOmega: 4,
      indTimeS: 0.4,
    }),
}));
