import { Gauge } from 'lucide-react';
import {
  computeCollision1D,
  simulatePendulum,
  simulateProjectile,
} from '../simulation/calculations/classicalMechanics';
import { useClassicalMechanicsStore } from '../state/classicalMechanicsStore';

export function ClassicalMechanicsDiagnostics() {
  const activeTab = useClassicalMechanicsStore((s) => s.activeTab);
  const projSpeed = useClassicalMechanicsStore((s) => s.projSpeed);
  const projAngleDeg = useClassicalMechanicsStore((s) => s.projAngleDeg);
  const projDrag = useClassicalMechanicsStore((s) => s.projDrag);
  const pendLength = useClassicalMechanicsStore((s) => s.pendLength);
  const pendThetaDeg = useClassicalMechanicsStore((s) => s.pendThetaDeg);
  const colM1 = useClassicalMechanicsStore((s) => s.colM1);
  const colV1 = useClassicalMechanicsStore((s) => s.colV1);
  const colM2 = useClassicalMechanicsStore((s) => s.colM2);
  const colV2 = useClassicalMechanicsStore((s) => s.colV2);
  const colE = useClassicalMechanicsStore((s) => s.colE);

  const proj = simulateProjectile({
    massKg: 1,
    speedMps: projSpeed,
    angleDeg: projAngleDeg,
    dragCoeff: projDrag,
  });
  const pend = simulatePendulum({ lengthM: pendLength, massKg: 1, theta0Deg: pendThetaDeg });
  const col = computeCollision1D({ m1: colM1, v1: colV1, m2: colM2, v2: colV2, restitution: colE });

  return (
    <div className="space-y-2 rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
          <Gauge className="h-3.5 w-3.5 text-cyan-400" />
          Mechanics Diagnostics
        </span>
        <span className="rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-300">
          SI UNITS
        </span>
      </div>

      {activeTab === 'projectile' && (
        <div className="space-y-1 font-mono">
          <div className="flex justify-between"><span className="text-slate-400">Range / Max Height</span><span className="text-sky-300">{proj.rangeM.toFixed(2)} m / {proj.maxHeightM.toFixed(2)} m</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Model</span><span className="text-cyan-300">{projDrag === 0 ? 'Exact Vacuum' : 'RK4 Drag'}</span></div>
        </div>
      )}
      {activeTab === 'pendulum' && (
        <div className="space-y-1 font-mono">
          <div className="flex justify-between"><span className="text-slate-400">Small-Angle T₀</span><span className="text-sky-300">{pend.smallAnglePeriodS.toFixed(3)} s</span></div>
          <div className="flex justify-between"><span className="text-slate-400">Verlet Energy Drift</span><span className="text-emerald-300">{pend.energyDriftRel.toExponential(2)}</span></div>
        </div>
      )}
      {activeTab === 'collisions' && (
        <div className="space-y-1 font-mono">
          <div className="flex justify-between"><span className="text-slate-400">Momentum Δp</span><span className="text-emerald-300">{Math.abs(col.pAfter - col.pBefore).toExponential(1)}</span></div>
          <div className="flex justify-between"><span className="text-slate-400">ΔK Dissipated</span><span className="text-amber-300">{col.energyLossJ.toFixed(3)} J</span></div>
        </div>
      )}
      {activeTab === 'oscillator' && (
        <div className="font-mono text-slate-300">RK4 ODE integration with phase-space (x, v) portrait.</div>
      )}
    </div>
  );
}
