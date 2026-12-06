import { Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  GRAVITY_EXPERIMENTS,
  siPositionToVisual,
} from '../../simulation/calculations/gravityPresets';
import {
  type CelestialBodyState,
  vec3Norm,
} from '../../simulation/calculations/nbodyEngine';
import type { ModuleVisualizationProps } from '../../simulation/types';
import { useGravityStore } from '../../state/gravityStore';
import { GravityWorkerClient } from '../../workers/gravityWorkerClient';
import { ProjectedLabel } from '../ProjectedLabel';

function GravityStarField({ reducedMotion }: { reducedMotion: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 900;

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    let seed = 8317;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const palette = [
      new THREE.Color('#e2e8f0'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#fde68a'),
    ];

    for (let i = 0; i < count; i++) {
      const radius = 45 + rand() * 75;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const c = palette[Math.floor(rand() * palette.length)];
      const b = 0.4 + rand() * 0.55;
      colors[i * 3] = c.r * b;
      colors[i * 3 + 1] = c.g * b;
      colors[i * 3 + 2] = c.b * b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((_, delta) => {
    if (pointsRef.current && !reducedMotion) {
      pointsRef.current.rotation.y += Math.min(delta, 0.05) * 0.004;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.16}
        vertexColors
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function VectorArrow({
  origin,
  directionVec,
  lengthScale,
  color,
}: {
  origin: [number, number, number];
  directionVec: [number, number, number];
  lengthScale: number;
  color: string;
}) {
  const mag = vec3Norm(directionVec);
  const arrowLength = Math.min(2.8, Math.max(0.25, mag * lengthScale));

  const quaternion = useMemo(() => {
    const dir = new THREE.Vector3(directionVec[0], directionVec[1], directionVec[2]);
    if (dir.lengthSq() <= 0) return new THREE.Quaternion();
    dir.normalize();
    const up = new THREE.Vector3(0, 1, 0);
    return new THREE.Quaternion().setFromUnitVectors(up, dir);
  }, [directionVec]);

  if (mag <= 1e-12) return null;

  return (
    <group position={origin} quaternion={quaternion}>
      <mesh position={[0, arrowLength * 0.5, 0]}>
        <cylinderGeometry args={[0.018, 0.018, arrowLength, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh position={[0, arrowLength + 0.07, 0]}>
        <coneGeometry args={[0.055, 0.16, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

function BodyMesh({
  body,
  visualPos,
  isSelected,
  showLabels,
  showVelocityVectors,
  showAccelerationVectors,
  onSelect,
}: {
  body: CelestialBodyState;
  visualPos: [number, number, number];
  isSelected: boolean;
  showLabels: boolean;
  showVelocityVectors: boolean;
  showAccelerationVectors: boolean;
  onSelect: () => void;
}) {
  const isStar = body.category === 'star';

  return (
    <group>
      <group
        position={visualPos}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <sphereGeometry args={[body.visualRadius, 36, 36]} />
          {isStar ? (
            <meshBasicMaterial color={body.color} />
          ) : (
            <meshStandardMaterial
              color={body.color}
              roughness={0.45}
              metalness={0.15}
              emissive={body.color}
              emissiveIntensity={0.18}
            />
          )}
        </mesh>

        {/* Star corona halo & point light */}
        {isStar && (
          <>
            <mesh scale={1.35}>
              <sphereGeometry args={[body.visualRadius, 24, 24]} />
              <meshBasicMaterial
                color={body.color}
                transparent
                opacity={0.18}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <pointLight color={body.color} intensity={2.6} distance={45} decay={1.2} />
          </>
        )}

        {/* Selection ring */}
        {isSelected && (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[body.visualRadius * 1.45, body.visualRadius * 1.62, 48]}
            />
            <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {showVelocityVectors && (
        <VectorArrow
          origin={visualPos}
          directionVec={body.velocityMps}
          lengthScale={1 / 25000}
          color="#22d3ee"
        />
      )}

      {showAccelerationVectors && (
        <VectorArrow
          origin={visualPos}
          directionVec={body.accelerationMps2}
          lengthScale={140}
          color="#fb7185"
        />
      )}

      <ProjectedLabel
        position={[
          visualPos[0],
          visualPos[1] + body.visualRadius + 0.35,
          visualPos[2],
        ]}
        text={body.name}
        dotColorClass={isStar ? 'bg-amber-400' : 'bg-sky-400'}
        visible={showLabels}
      />
    </group>
  );
}

export function GravityOrbitsScene({
  isPlaying,
  speed,
  selectedObjectId,
  onSelectObject,
  showGrid,
  showLabels,
  reducedMotion,
}: ModuleVisualizationProps) {
  const experimentId = useGravityStore((s) => s.experimentId);
  const runId = useGravityStore((s) => s.runId);
  const dtSeconds = useGravityStore((s) => s.dtSeconds);
  const initialBodies = useGravityStore((s) => s.initialBodies);
  const liveBodies = useGravityStore((s) => s.liveBodies);
  const trails = useGravityStore((s) => s.trails);
  const showTrajectories = useGravityStore((s) => s.showTrajectories);
  const showVelocityVectors = useGravityStore((s) => s.showVelocityVectors);
  const showAccelerationVectors = useGravityStore((s) => s.showAccelerationVectors);
  const teachingModeOpen = useGravityStore((s) => s.teachingModeOpen);
  const applyWorkerOutput = useGravityStore((s) => s.applyWorkerOutput);
  const setWorkerError = useGravityStore((s) => s.setWorkerError);

  const preset = GRAVITY_EXPERIMENTS[experimentId];
  const workerRef = useRef<GravityWorkerClient | null>(null);
  const { camera, controls } = useThree();

  // Initialize Web Worker on mount and terminate cleanly on unmount
  useEffect(() => {
    const client = new GravityWorkerClient({
      onState: (out) => {
        applyWorkerOutput(out.runId, out.bodies, out.diagnostics);
      },
      onError: (err) => {
        setWorkerError(err);
      },
    });
    workerRef.current = client;

    return () => {
      client.dispose();
      workerRef.current = null;
    };
  }, [applyWorkerOutput, setWorkerError]);

  // Re-initialize worker whenever runId changes (preset switch, reset, or initial condition edit)
  useEffect(() => {
    workerRef.current?.initialize(runId, initialBodies, dtSeconds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  // Apply timestep changes immediately without resetting simulation
  useEffect(() => {
    workerRef.current?.setDt(runId, dtSeconds);
  }, [runId, dtSeconds]);

  // Set default camera position and OrbitControls target when experiment preset changes
  useEffect(() => {
    camera.position.set(...preset.cameraPreset.position);
    if (controls && 'target' in controls && 'update' in controls) {
      const orbitControls = controls as unknown as {
        target: THREE.Vector3;
        update: () => void;
      };
      orbitControls.target.set(...preset.cameraPreset.target);
      orbitControls.update();
    } else {
      camera.lookAt(...preset.cameraPreset.target);
    }
  }, [camera, controls, experimentId, preset]);

  // Step physics in Web Worker from render loop using fixed dt accumulator
  useFrame((_, delta) => {
    if (!isPlaying || !workerRef.current) return;
    const clampedDelta = Math.min(delta, 0.05);
    const physicalDelta = clampedDelta * speed * preset.physicalSecondsPerRealSecond;
    workerRef.current.step(runId, physicalDelta);
  });

  // 1 AU = 5 scene units; reference rings at 0.5 AU, 1.0 AU, 1.5 AU, 2.0 AU
  const auRings = [2.5, 5.0, 7.5, 10.0];

  return (
    <group>
      <GravityStarField reducedMotion={reducedMotion} />
      <ambientLight intensity={0.28} color="#94a3b8" />

      {/* Spatial AU coordinate reference grid */}
      {showGrid && (
        <group position={[0, -0.05, 0]}>
          <gridHelper args={[24, 24, '#1e293b', '#0f172a']} />
          {auRings.map((radius) => (
            <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[radius - 0.015, radius + 0.015, 96]} />
              <meshBasicMaterial
                color={radius === 5.0 ? '#1e3a5f' : '#172554'}
                transparent
                opacity={radius === 5.0 ? 0.5 : 0.25}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Teaching Mode: Original 1.0 AU circular reference orbit for comparison */}
      {teachingModeOpen && experimentId === 'earth-sun' && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <ringGeometry args={[4.98, 5.02, 128]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Orbital trajectory trails */}
      {showTrajectories &&
        liveBodies.map((body) => {
          const pts = trails[body.id];
          if (!pts || pts.length < 2) return null;
          return (
            <Line
              key={`trail-${body.id}`}
              points={pts}
              color={body.color}
              lineWidth={1.5}
              transparent
              opacity={0.72}
            />
          );
        })}

      {/* Simulated celestial bodies */}
      {liveBodies.map((body) => {
        const visualPos = siPositionToVisual(body.positionMeters, preset.metersPerUnit);
        return (
          <BodyMesh
            key={body.id}
            body={body}
            visualPos={visualPos}
            isSelected={selectedObjectId === body.id}
            showLabels={showLabels}
            showVelocityVectors={showVelocityVectors}
            showAccelerationVectors={showAccelerationVectors}
            onSelect={() => onSelectObject(body.id)}
          />
        );
      })}
    </group>
  );
}
