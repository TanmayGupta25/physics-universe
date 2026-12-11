import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { Component, type ReactNode, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  type LhcComponentId,
  type LhcDetectorLayerId,
} from '../../simulation/calculations/lhcSimulationEngine';
import { useLhcStore } from '../../state/lhcStore';
import { useSimulationStore } from '../../state/simulationStore';

class LhcWebGlBoundary extends Component<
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
          3D LHC Viewport unavailable ({this.state.message}). All controls and diagnostics remain active.
        </div>
      );
    }
    return this.props.children;
  }
}

/* ---------- View A & B: Ring Overview & Beam/Magnet System ---------- */
function LhcRingScene() {
  const {
    selectedComponentId,
    selectComponent,
    showBeams,
    showBeamDirection,
    showMagneticField,
  } = useLhcStore();
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  const cwGroupRef = useRef<THREE.Group>(null);
  const ccwGroupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!isPlaying || reducedMotion || !showBeams) return;
    const d = Math.min(0.05, delta) * speed * 0.9;
    if (cwGroupRef.current) cwGroupRef.current.rotation.y -= d;
    if (ccwGroupRef.current) ccwGroupRef.current.rotation.y += d;
  });

  const ringRadius = 4.2;
  const dipoleAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    [],
  );
  const quadAngles = useMemo(
    () => Array.from({ length: 8 }, (_, i) => ((i + 0.5) / 8) * Math.PI * 2),
    [],
  );
  const bunchAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    [],
  );

  const highlight = (id: LhcComponentId, base: string) =>
    selectedComponentId === id ? '#fbbf24' : base;

  return (
    <group>
      {/* Underground Tunnel Shell */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ringRadius, 0.42, 16, 72]} />
        <meshStandardMaterial color="#1e293b" transparent opacity={0.22} wireframe />
      </mesh>

      {/* Cryogenic Cooling Manifold */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, -0.22, 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectComponent('cryogenics');
        }}
      >
        <torusGeometry args={[ringRadius + 0.25, 0.06, 10, 64]} />
        <meshStandardMaterial
          color={highlight('cryogenics', '#38bdf8')}
          emissive={selectedComponentId === 'cryogenics' ? '#0ea5e9' : '#000000'}
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Twin Counter-Rotating Beam Pipes */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          selectComponent('beam-pipes');
        }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ringRadius + 0.06, 0.028, 10, 72]} />
          <meshStandardMaterial color={highlight('beam-pipes', '#60a5fa')} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[ringRadius - 0.06, 0.028, 10, 72]} />
          <meshStandardMaterial color={highlight('beam-pipes', '#f472b6')} />
        </mesh>
      </group>

      {/* Superconducting Dipole Magnets */}
      {dipoleAngles.map((ang, idx) => (
        <group
          key={`dip-${idx}`}
          position={[Math.cos(ang) * ringRadius, 0, Math.sin(ang) * ringRadius]}
          rotation={[0, -ang, 0]}
          onClick={(e) => {
            e.stopPropagation();
            selectComponent('dipole-magnets');
          }}
        >
          <mesh>
            <boxGeometry args={[0.38, 0.28, 0.95]} />
            <meshStandardMaterial
              color={highlight('dipole-magnets', '#0284c7')}
              metalness={0.45}
              roughness={0.35}
            />
          </mesh>
          {showMagneticField && (
            <mesh position={[0, 0.34, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.38, 8]} />
              <meshBasicMaterial color="#22d3ee" />
            </mesh>
          )}
        </group>
      ))}

      {/* Quadrupole Focusing Magnets */}
      {quadAngles.map((ang, idx) => (
        <mesh
          key={`quad-${idx}`}
          position={[Math.cos(ang) * ringRadius, 0, Math.sin(ang) * ringRadius]}
          rotation={[0, -ang, 0]}
          onClick={(e) => {
            e.stopPropagation();
            selectComponent('quadrupole-magnets');
          }}
        >
          <boxGeometry args={[0.42, 0.34, 0.32]} />
          <meshStandardMaterial
            color={highlight('quadrupole-magnets', '#f59e0b')}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      ))}

      {/* RF Accelerating Cavities */}
      {[Math.PI * 0.25, Math.PI * 1.25].map((ang, idx) => (
        <mesh
          key={`rf-${idx}`}
          position={[Math.cos(ang) * ringRadius, 0, Math.sin(ang) * ringRadius]}
          rotation={[Math.PI / 2, 0, -ang]}
          onClick={(e) => {
            e.stopPropagation();
            selectComponent('rf-cavities');
          }}
        >
          <cylinderGeometry args={[0.24, 0.24, 0.7, 16]} />
          <meshStandardMaterial
            color={highlight('rf-cavities', '#eab308')}
            metalness={0.7}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* Injection / Extraction Tangent Line */}
      <mesh
        position={[ringRadius + 1.1, 0, -1.3]}
        rotation={[0, 0.45, Math.PI / 2]}
        onClick={(e) => {
          e.stopPropagation();
          selectComponent('injection-extraction');
        }}
      >
        <cylinderGeometry args={[0.04, 0.04, 2.4, 12]} />
        <meshStandardMaterial color={highlight('injection-extraction', '#94a3b8')} />
      </mesh>

      {/* 4 Collision Points (ATLAS-inspired IP highlighted at z = +ringRadius) */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, idx) => (
        <mesh
          key={`ip-${idx}`}
          position={[Math.cos(ang) * ringRadius, 0, Math.sin(ang) * ringRadius]}
          onClick={(e) => {
            e.stopPropagation();
            selectComponent('interaction-point');
          }}
        >
          <cylinderGeometry args={[0.35, 0.35, 0.7, 16]} />
          <meshStandardMaterial
            color={highlight('interaction-point', idx === 1 ? '#10b981' : '#475569')}
            emissive={idx === 1 ? '#059669' : '#000000'}
            emissiveIntensity={0.45}
          />
        </mesh>
      ))}

      {/* Animated Counter-Rotating Proton Bunches */}
      {showBeams && (
        <>
          <group ref={cwGroupRef}>
            {bunchAngles.map((ang, i) => (
              <group
                key={`cw-${i}`}
                position={[
                  Math.cos(ang) * (ringRadius + 0.06),
                  0,
                  Math.sin(ang) * (ringRadius + 0.06),
                ]}
                rotation={[0, -ang, 0]}
              >
                <mesh>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshBasicMaterial color="#38bdf8" />
                </mesh>
                {showBeamDirection && i % 3 === 0 && (
                  <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                    <coneGeometry args={[0.045, 0.14, 8]} />
                    <meshBasicMaterial color="#38bdf8" />
                  </mesh>
                )}
              </group>
            ))}
          </group>

          <group ref={ccwGroupRef}>
            {bunchAngles.map((ang, i) => (
              <group
                key={`ccw-${i}`}
                position={[
                  Math.cos(ang) * (ringRadius - 0.06),
                  0,
                  Math.sin(ang) * (ringRadius - 0.06),
                ]}
                rotation={[0, -ang, 0]}
              >
                <mesh>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshBasicMaterial color="#f472b6" />
                </mesh>
                {showBeamDirection && i % 3 === 0 && (
                  <mesh position={[0, 0, -0.16]} rotation={[-Math.PI / 2, 0, 0]}>
                    <coneGeometry args={[0.045, 0.14, 8]} />
                    <meshBasicMaterial color="#f472b6" />
                  </mesh>
                )}
              </group>
            ))}
          </group>
        </>
      )}
    </group>
  );
}

/* ---------- View C: ATLAS-Inspired Layered Detector Cutaway ---------- */
function LhcDetectorScene() {
  const {
    selectedDetectorLayerId,
    selectDetectorLayer,
    hiddenLayers,
    explodedDetector,
  } = useLhcStore();

  const isVisible = (id: LhcDetectorLayerId) => !hiddenLayers.includes(id);
  const offset = (idx: number) => (explodedDetector ? (idx - 3) * 0.9 : 0);
  const matProps = (id: LhcDetectorLayerId, color: string, opacity = 0.72) => ({
    color: selectedDetectorLayerId === id ? '#fbbf24' : color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
  });

  return (
    <group rotation={[0.15, 0.45, 0]}>
      {isVisible('beam-pipe') && (
        <mesh
          position={[offset(0), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('beam-pipe');
          }}
        >
          <cylinderGeometry args={[0.12, 0.12, 6.2, 16]} />
          <meshStandardMaterial {...matProps('beam-pipe', '#94a3b8', 0.95)} />
        </mesh>
      )}

      {isVisible('inner-tracker') && (
        <mesh
          position={[offset(1), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('inner-tracker');
          }}
        >
          <cylinderGeometry args={[0.65, 0.65, 3.6, 24, 1, true, 0, Math.PI * 1.45]} />
          <meshStandardMaterial {...matProps('inner-tracker', '#38bdf8', 0.7)} />
        </mesh>
      )}

      {isVisible('ecal') && (
        <mesh
          position={[offset(2), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('ecal');
          }}
        >
          <cylinderGeometry args={[1.15, 1.15, 3.8, 24, 1, true, 0, Math.PI * 1.45]} />
          <meshStandardMaterial {...matProps('ecal', '#34d399', 0.65)} />
        </mesh>
      )}

      {isVisible('hcal') && (
        <mesh
          position={[offset(3), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('hcal');
          }}
        >
          <cylinderGeometry args={[1.65, 1.65, 4.1, 24, 1, true, 0, Math.PI * 1.45]} />
          <meshStandardMaterial {...matProps('hcal', '#f59e0b', 0.6)} />
        </mesh>
      )}

      {isVisible('solenoid') && (
        <mesh
          position={[offset(4), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('solenoid');
          }}
        >
          <cylinderGeometry args={[1.95, 1.95, 4.2, 24, 1, true, 0, Math.PI * 1.45]} />
          <meshStandardMaterial {...matProps('solenoid', '#818cf8', 0.5)} />
        </mesh>
      )}

      {isVisible('muon-system') && (
        <mesh
          position={[offset(5), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('muon-system');
          }}
        >
          <cylinderGeometry args={[2.5, 2.5, 4.6, 20, 1, true, 0, Math.PI * 1.45]} />
          <meshStandardMaterial {...matProps('muon-system', '#f472b6', 0.45)} />
        </mesh>
      )}

      {isVisible('outer-structure') && (
        <mesh
          position={[offset(6), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={(e) => {
            e.stopPropagation();
            selectDetectorLayer('outer-structure');
          }}
        >
          <cylinderGeometry args={[2.95, 2.95, 4.8, 12, 1, true]} />
          <meshStandardMaterial {...matProps('outer-structure', '#475569', 0.35)} wireframe />
        </mesh>
      )}
    </group>
  );
}

/* ---------- View D & Higgs: 6-Stage Collision & Decay Tracks ---------- */
function LhcCollisionScene() {
  const {
    collisionStage,
    stageProgress,
    currentEvent,
    showTracks,
    advanceAnimation,
  } = useLhcStore();
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speed = useSimulationStore((s) => s.speed);
  const reducedMotion = useSimulationStore((s) => s.reducedMotion);

  useFrame((_, delta) => {
    if (!isPlaying || reducedMotion) return;
    advanceAnimation(Math.min(0.05, delta) * speed);
  });

  // Bunch approach distance (Stage 1 -> Stage 2)
  const approachDist =
    collisionStage === 1 ? 3.2 * (1 - stageProgress) : 0;

  const trackGeometries = useMemo(() => {
    return currentEvent.products.map((prod) => {
      const mag = Math.hypot(prod.pxGeV, prod.pyGeV, prod.pzGeV) || 1;
      const dx = prod.pxGeV / mag;
      const dy = prod.pyGeV / mag;
      const dz = prod.pzGeV / mag;
      const maxLen =
        prod.species === 'muon' ? 3.4 : prod.species === 'hadron' ? 2.2 : 1.5;

      const pts: THREE.Vector3[] = [];
      const segs = 20;
      for (let i = 0; i <= segs; i++) {
        const s = (i / segs) * maxLen;
        // Neutral photons travel straight; charged tracks curve in B-field
        const curve = prod.charge * 0.14 * s * s;
        pts.push(new THREE.Vector3(dz * s, dy * s + curve, dx * s));
      }
      return {
        curve: new THREE.CatmullRomCurve3(pts),
        color: prod.color,
        endPoint: pts[pts.length - 1],
        species: prod.species,
      };
    });
  }, [currentEvent]);

  return (
    <group>
      {/* Cutaway Cylindrical Detector Reference */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.45, 1.45, 4.4, 24, 1, true, 0, Math.PI * 1.4]} />
        <meshStandardMaterial color="#34d399" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3.1, 3.1, 5.0, 20, 1, true, 0, Math.PI * 1.4]} />
        <meshStandardMaterial color="#f472b6" transparent opacity={0.1} side={THREE.DoubleSide} />
      </mesh>

      {/* Beam Pipe Axis */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 7.2, 12]} />
        <meshStandardMaterial color="#334155" transparent opacity={0.45} />
      </mesh>

      {/* Schematic Proton Bunches with Constituent Partons (Stages 1 & 2) */}
      {collisionStage <= 2 && (
        <>
          <group position={[-approachDist, 0, 0]}>
            <mesh>
              <sphereGeometry args={[0.24, 16, 16]} />
              <meshStandardMaterial color="#38bdf8" transparent opacity={0.32} />
            </mesh>
            {/* Schematic valence quarks */}
            <mesh position={[0.06, 0.05, 0]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#ef4444" /></mesh>
            <mesh position={[-0.06, 0.04, 0.05]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#22c55e" /></mesh>
            <mesh position={[0, -0.07, -0.04]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#3b82f6" /></mesh>
          </group>
          <group position={[approachDist, 0, 0]}>
            <mesh>
              <sphereGeometry args={[0.24, 16, 16]} />
              <meshStandardMaterial color="#f472b6" transparent opacity={0.32} />
            </mesh>
            <mesh position={[-0.06, 0.05, 0]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#ef4444" /></mesh>
            <mesh position={[0.06, 0.04, -0.05]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#22c55e" /></mesh>
            <mesh position={[0, -0.07, 0.04]}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#3b82f6" /></mesh>
          </group>
        </>
      )}

      {/* Hard Parton Interaction Glow (Stages 2 & 3) */}
      {collisionStage >= 2 && collisionStage <= 4 && (
        <mesh>
          <sphereGeometry args={[collisionStage === 3 ? 0.34 : 0.22, 16, 16]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.7} />
        </mesh>
      )}

      {/* Outgoing Particle Tracks & Calorimeter Hits (Stages 4, 5, 6) */}
      {showTracks && collisionStage >= 4 &&
        trackGeometries.map((trk, i) => (
          <group key={`trk-${i}`}>
            <mesh>
              <tubeGeometry args={[trk.curve, 24, 0.025, 8, false]} />
              <meshBasicMaterial color={trk.color} />
            </mesh>
            {collisionStage >= 5 && (
              <mesh position={trk.endPoint}>
                <boxGeometry args={[0.14, 0.14, 0.14]} />
                <meshBasicMaterial color={trk.color} />
              </mesh>
            )}
          </group>
        ))}
    </group>
  );
}

export function LhcCanvasViewport() {
  const viewMode = useLhcStore((s) => s.viewMode);
  const showGrid = useSimulationStore((s) => s.showGrid);
  const cameraResetVersion = useSimulationStore((s) => s.cameraResetVersion);

  return (
    <LhcWebGlBoundary>
      <Canvas
        key={`${viewMode}-${cameraResetVersion}`}
        camera={{
          position: viewMode === 'detector' ? [4.8, 2.4, 5.2] : [0, 5.2, 9.5],
          fov: 45,
        }}
        className="h-full w-full"
      >
        <color attach="background" args={['#03050a']} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[6, 10, 6]} intensity={1.1} />
        <pointLight position={[-6, -4, -6]} intensity={0.4} color="#38bdf8" />

        {showGrid && <gridHelper args={[16, 16, '#1e293b', '#0f172a']} position={[0, -3.2, 0]} />}

        {(viewMode === 'overview' || viewMode === 'beams') && <LhcRingScene />}
        {viewMode === 'detector' && <LhcDetectorScene />}
        {(viewMode === 'collision' || viewMode === 'higgs') && <LhcCollisionScene />}

        <OrbitControls enableDamping dampingFactor={0.08} />
      </Canvas>
    </LhcWebGlBoundary>
  );
}
