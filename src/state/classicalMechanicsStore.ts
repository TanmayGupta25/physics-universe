import { create } from 'zustand';

export type ClassicalTab = 'projectile' | 'oscillator' | 'pendulum' | 'collisions';

interface ClassicalMechanicsState {
  activeTab: ClassicalTab;
  // Projectile
  projSpeed: number;
  projAngleDeg: number;
  projDrag: number;
  // Oscillator
  oscK: number;
  oscB: number;
  oscDriveF: number;
  oscDriveW: number;
  // Pendulum
  pendLength: number;
  pendThetaDeg: number;
  // Collisions
  colM1: number;
  colV1: number;
  colM2: number;
  colV2: number;
  colE: number;

  setActiveTab: (tab: ClassicalTab) => void;
  setProj: (p: Partial<{ speed: number; angle: number; drag: number }>) => void;
  setOsc: (p: Partial<{ k: number; b: number; driveF: number; driveW: number }>) => void;
  setPend: (p: Partial<{ length: number; thetaDeg: number }>) => void;
  setCol: (p: Partial<{ m1: number; v1: number; m2: number; v2: number; e: number }>) => void;
  resetClassical: () => void;
}

export const useClassicalMechanicsStore = create<ClassicalMechanicsState>(
  (set) => ({
    activeTab: 'projectile',
    projSpeed: 25,
    projAngleDeg: 45,
    projDrag: 0,
    oscK: 4,
    oscB: 0.15,
    oscDriveF: 0,
    oscDriveW: 2,
    pendLength: 2,
    pendThetaDeg: 40,
    colM1: 2,
    colV1: 4,
    colM2: 3,
    colV2: -1,
    colE: 1,

    setActiveTab: (activeTab) => set({ activeTab }),
    setProj: (p) =>
      set((s) => ({
        projSpeed: p.speed ?? s.projSpeed,
        projAngleDeg: p.angle ?? s.projAngleDeg,
        projDrag: p.drag ?? s.projDrag,
      })),
    setOsc: (p) =>
      set((s) => ({
        oscK: p.k ?? s.oscK,
        oscB: p.b ?? s.oscB,
        oscDriveF: p.driveF ?? s.oscDriveF,
        oscDriveW: p.driveW ?? s.oscDriveW,
      })),
    setPend: (p) =>
      set((s) => ({
        pendLength: p.length ?? s.pendLength,
        pendThetaDeg: p.thetaDeg ?? s.pendThetaDeg,
      })),
    setCol: (p) =>
      set((s) => ({
        colM1: p.m1 ?? s.colM1,
        colV1: p.v1 ?? s.colV1,
        colM2: p.m2 ?? s.colM2,
        colV2: p.v2 ?? s.colV2,
        colE: p.e ?? s.colE,
      })),
    resetClassical: () =>
      set({
        projSpeed: 25,
        projAngleDeg: 45,
        projDrag: 0,
        oscK: 4,
        oscB: 0.15,
        oscDriveF: 0,
        oscDriveW: 2,
        pendLength: 2,
        pendThetaDeg: 40,
        colM1: 2,
        colV1: 4,
        colM2: 3,
        colV2: -1,
        colE: 1,
      }),
  }),
);
