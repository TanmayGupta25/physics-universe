import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Component, type ReactNode, useMemo } from 'react';
import * as THREE from 'three';
import { useGravitationalLensingStore } from '../../state/gravitationalLensingStore';
import { useSimulationStore } from '../../state/simulationStore';

class LensingWebGlBoundary extends Component<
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
          3D Gravitational Lensing Viewport unavailable ({this.state.message}).
        </div>
      );
    }
    return this.props.children;
  }
}

function Lensing3DContent() {
  const { params, solution, rayPulsePhase, advanceRayPulse } =
    useGravitationalLensingStore();
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  useFrame((_, delta) => {
    if (!isPlaying || reducedMotion) return;
    advanceRayPulse(Math.min(0.05, delta) * speed);
  });

  // Geometry coordinates along Z axis: Source (-4.2) -> Lens (0) -> Observer (+4.2)
  const zSrc = -4.2;
  const zLens = 0;
  const zObs = 4.2;
  const srcX = params.sourceOffsetXArcsec * 0.55;
  const srcY = params.sourceOffsetYArcsec * 0.55;
  const scaleE = Math.min(1.6, Math.max(0.35, solution.einsteinRadiusArcsec * 0.45));

  const rayCurves = useMemo(() => {
    if (solution.regime === 'einstein-ring') {
      return [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang) => {
        const lx = Math.cos(ang) * scaleE;
        const ly = Math.sin(ang) * scaleE;
        return {
          curve: new THREE.CatmullRomCurve3([
            new THREE.Vector3(srcX, srcY, zSrc),
            new THREE.Vector3(lx, ly, zLens),
            new THREE.Vector3(0, 0, zObs),
          ]),
          color: '#38bdf8',
        };
      });
    }

    const [pX, pY] = solution.imagePlusPosArcsec;
    const [mX, mY] = solution.imageMinusPosArcsec;
    const norm = Math.max(0.4, solution.einsteinRadiusArcsec);
    return [
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(srcX, srcY, zSrc),
          new THREE.Vector3((pX / norm) * scaleE, (pY / norm) * scaleE, zLens),
          new THREE.Vector3(0, 0, zObs),
        ]),
        color: '#38bdf8',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(srcX, srcY, zSrc),
          new THREE.Vector3((mX / norm) * scaleE, (mY / norm) * scaleE, zLens),
          new THREE.Vector3(0, 0, zObs),
        ]),
        color: '#f472b6',
      },
    ];
  }, [srcX, srcY, scaleE, solution, zSrc, zLens, zObs]);

  const lensRadius = 0.25 + Math.min(0.45, params.lensMass10e12Solar * 0.08);

  return (
    <group>
      {/* Background Source Galaxy */}
      <group position={[srcX, srcY, zSrc]}>
        <mesh rotation={[0.5, 0.2, 0]}>
          <torusGeometry args={[0.26, 0.08, 12, 28]} />
          <meshStandardMaterial color="#f472b6" emissive="#db2777" emissiveIntensity={0.6} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.14, 16, 16]} />
          <meshBasicMaterial color="#fbcfe8" />
        </mesh>
      </group>

      {/* Foreground Massive Lens + Dark Matter Halo */}
      <group position={[0, 0, zLens]}>
        <mesh>
          <sphereGeometry args={[lensRadius, 24, 24]} />
          <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.45} />
        </mesh>
        <mesh>
          <sphereGeometry args={[scaleE, 18, 18]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.14} wireframe />
        </mesh>
      </group>

      {/* Observer / Space Telescope */}
      <group position={[0, 0, zObs]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.45, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>

      {/* Deflected Thin-Lens Light Paths & Moving Photon Pulses */}
      {params.showLightRays &&
        rayCurves.map((item, idx) => {
          const pulsePos = item.curve.getPoint(rayPulsePhase);
          return (
            <group key={`ray-${idx}`}>
              <mesh>
                <tubeGeometry args={[item.curve, 32, 0.022, 8, false]} />
                <meshBasicMaterial color={item.color} />
              </mesh>
              <mesh position={pulsePos}>
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
            </group>
          );
        })}
    </group>
  );
}

export function GravitationalLensingCanvas() {
  const showGrid = useSimulationStore((s) => s.showGrid);
  const cameraResetVersion = useSimulationStore((s) => s.cameraResetVersion);

  return (
    <LensingWebGlBoundary>
      <Canvas
        key={cameraResetVersion}
        camera={{ position: [4.8, 2.5, 6.2], fov: 45 }}
        className="h-full w-full"
      >
        <color attach="background" args={['#03050a']} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[6, 8, 6]} intensity={1.1} />
        {showGrid && <gridHelper args={[14, 14, '#1e293b', '#0f172a']} position={[0, -2.0, 0]} />}
        <Lensing3DContent />
        <OrbitControls enableDamping dampingFactor={0.08} />
      </Canvas>
    </LensingWebGlBoundary>
  );
}
