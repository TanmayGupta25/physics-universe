import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Component, type ReactNode, useMemo } from 'react';
import * as THREE from 'three';
import { type QuantumHardwarePartId } from '../../simulation/calculations/quantumComputingEngine';
import { useQuantumComputingStore } from '../../state/quantumComputingStore';
import { useSimulationStore } from '../../state/simulationStore';

class QcWebGlBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  public state = { hasError: false, message: '' };
  public static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'WebGL unavailable.' };
  }
  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#040711] p-4 text-center text-xs text-slate-400">
          3D Quantum Hardware Viewport unavailable ({this.state.message}).
        </div>
      );
    }
    return this.props.children;
  }
}

function DilutionRefrigeratorModel() {
  const { selectedHardwarePart, selectHardwarePart, explodedHardware } =
    useQuantumComputingStore();

  const shift = (idx: number) => (explodedHardware ? (idx - 2) * 0.45 : 0);
  const hl = (id: QuantumHardwarePartId, base: string) =>
    selectedHardwarePart === id ? '#38bdf8' : base;

  const coaxCurves = useMemo(() => {
    return [-0.6, -0.25, 0.25, 0.6].map((x) => {
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 1.9, 0.12),
        new THREE.Vector3(x * 0.85, 0.6, 0.22),
        new THREE.Vector3(x * 0.55, -0.8, 0.14),
        new THREE.Vector3(x * 0.25, -1.65, 0.04),
      ]);
    });
  }, []);

  const plateRadii = [1.35, 1.15, 0.95, 0.78, 0.62];
  const plateY = [1.8, 1.0, 0.2, -0.6, -1.35];

  return (
    <group>
      {/* Top Room-Temperature Flange / Frame */}
      <mesh
        position={[0, 2.0 + shift(4), 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectHardwarePart('dilution-fridge');
        }}
      >
        <cylinderGeometry args={[1.5, 1.5, 0.16, 32]} />
        <meshStandardMaterial color={hl('dilution-fridge', '#475569')} metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Nested Thermal Shields (Cutaway half-cylinders) */}
      <mesh
        position={[0, 0.25 + shift(2), 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectHardwarePart('thermal-shields');
        }}
      >
        <cylinderGeometry args={[1.42, 1.42, 3.3, 28, 1, true, 0.4, Math.PI * 1.35]} />
        <meshStandardMaterial
          color={hl('thermal-shields', '#64748b')}
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh
        position={[0, -0.15 + shift(1), 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectHardwarePart('thermal-shields');
        }}
      >
        <cylinderGeometry args={[1.18, 1.18, 2.7, 24, 1, true, 0.5, Math.PI * 1.3]} />
        <meshStandardMaterial
          color={hl('thermal-shields', '#94a3b8')}
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Multi-Stage Gold-Plated Cooling Plates */}
      {plateRadii.map((r, idx) => (
        <mesh
          key={`plate-${idx}`}
          position={[0, plateY[idx] + shift(4 - idx), 0]}
          onClick={(e) => {
            e.stopPropagation();
            selectHardwarePart('cooling-stages');
          }}
        >
          <cylinderGeometry args={[r, r, 0.08, 32]} />
          <meshStandardMaterial
            color={hl('cooling-stages', '#eab308')}
            metalness={0.75}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* Support Rods */}
      {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, idx) => (
        <mesh
          key={`rod-${idx}`}
          position={[Math.cos(ang) * 0.52, 0.25, Math.sin(ang) * 0.52]}
          onClick={(e) => {
            e.stopPropagation();
            selectHardwarePart('dilution-fridge');
          }}
        >
          <cylinderGeometry args={[0.035, 0.035, 3.3, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.5} />
        </mesh>
      ))}

      {/* Microwave Control & Readout Coaxial Wiring */}
      {coaxCurves.map((curve, idx) => (
        <mesh
          key={`coax-${idx}`}
          onClick={(e) => {
            e.stopPropagation();
            selectHardwarePart('microwave-wiring');
          }}
        >
          <tubeGeometry args={[curve, 24, 0.024, 8, false]} />
          <meshStandardMaterial color={hl('microwave-wiring', '#f472b6')} metalness={0.4} />
        </mesh>
      ))}

      {/* Mixing Chamber Quantum Processor Chip Stage (~10 mK) */}
      <group
        position={[0, -1.72 + shift(-1), 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectHardwarePart('quantum-chip');
        }}
      >
        <mesh>
          <boxGeometry args={[0.58, 0.12, 0.58]} />
          <meshStandardMaterial
            color={hl('quantum-chip', '#0ea5e9')}
            emissive="#0284c7"
            emissiveIntensity={0.35}
            metalness={0.6}
          />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.32, 0.04, 0.32]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  );
}

export function QuantumHardwareCanvas() {
  const showGrid = useSimulationStore((s) => s.showGrid);
  const cameraResetVersion = useSimulationStore((s) => s.cameraResetVersion);

  return (
    <QcWebGlBoundary>
      <Canvas
        key={cameraResetVersion}
        camera={{ position: [3.8, 1.6, 4.4], fov: 45 }}
        className="h-full w-full"
      >
        <color attach="background" args={['#03050a']} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 8, 5]} intensity={1.15} />
        <pointLight position={[-4, -3, -4]} intensity={0.45} color="#38bdf8" />
        {showGrid && <gridHelper args={[12, 12, '#1e293b', '#0f172a']} position={[0, -2.4, 0]} />}
        <DilutionRefrigeratorModel />
        <OrbitControls enableDamping dampingFactor={0.08} />
      </Canvas>
    </QcWebGlBoundary>
  );
}
