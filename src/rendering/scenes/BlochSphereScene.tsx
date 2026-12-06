import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import {
  analyzeReducedDensityMatrix,
  computeReducedDensityMatrices,
  partialTraceQubit1,
  partialTraceQubit2,
} from '../../simulation/calculations/quantumEntanglement';
import { analyzeThreeQubitReducedStates } from '../../simulation/calculations/quantumThreeQubit';
import { stateToBlochVector } from '../../simulation/calculations/quantumInformation';
import type { ModuleVisualizationProps } from '../../simulation/types';
import { useQuantumDensityStore } from '../../state/quantumDensityStore';
import { useQuantumAlgorithmsStore } from '../../state/quantumAlgorithmsStore';
import { useQuantumEntanglementStore } from '../../state/quantumEntanglementStore';
import { useQuantumInfoStore } from '../../state/quantumInfoStore';
import { useQuantumThreeQubitStore } from '../../state/quantumThreeQubitStore';
import { ProjectedLabel } from '../ProjectedLabel';

/**
 * Maps physics Bloch coordinates (rx, ry, rz) to Three.js Y-up right-handed coords:
 *   Three.x = ry (|+i> right)
 *   Three.y = rz (|0> North Pole up, |1> South Pole down)
 *   Three.z = rx (|+> toward viewer)
 */
function blochToThree(rx: number, ry: number, rz: number): [number, number, number] {
  return [ry, rz, rx];
}

interface SingleBlochSphereProps {
  rx: number;
  ry: number;
  rz: number;
  magnitude: number;
  position?: [number, number, number];
  scale?: number;
  showLabels: boolean;
  showAxisLabels?: boolean;
  headerLabel?: string;
}

function SingleBlochSphere({
  rx,
  ry,
  rz,
  magnitude,
  position = [0, 0, 0],
  scale = 1,
  showLabels,
  showAxisLabels = true,
  headerLabel,
}: SingleBlochSphereProps) {
  const tipPos = useMemo(() => blochToThree(rx, ry, rz), [rx, ry, rz]);

  const arrowQuaternion = useMemo(() => {
    const dir = new THREE.Vector3(...tipPos);
    if (dir.lengthSq() < 1e-12) return new THREE.Quaternion();
    dir.normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }, [tipPos]);

  const isNearOrigin = magnitude < 0.035;
  const isInteriorMixed = magnitude < 0.995;
  const arrowLen = Math.max(0.05, magnitude);

  const circlePoints = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([Math.cos(a), 0, Math.sin(a)]);
    }
    return pts;
  }, []);

  const meridianXZ = useMemo(
    () => circlePoints.map(([x, , z]): [number, number, number] => [0, x, z]),
    [circlePoints],
  );
  const meridianXY = useMemo(
    () => circlePoints.map(([x, , z]): [number, number, number] => [x, z, 0]),
    [circlePoints],
  );

  const vectorColor = isInteriorMixed ? '#f59e0b' : '#22d3ee';

  return (
    <group position={position} scale={scale}>
      {/* Translucent Bloch Sphere */}
      <mesh>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial
          color="#0f172a"
          transparent
          opacity={0.22}
          roughness={0.35}
          metalness={0.1}
          depthWrite={false}
        />
      </mesh>

      {/* Equator & Orthogonal Meridians */}
      <Line points={circlePoints} color="#38bdf8" lineWidth={1.1} transparent opacity={0.4} />
      <Line points={meridianXZ} color="#475569" lineWidth={0.9} transparent opacity={0.35} />
      <Line points={meridianXY} color="#475569" lineWidth={0.9} transparent opacity={0.35} />

      {/* Coordinate Axes */}
      <Line points={[[-1.25, 0, 0], [1.25, 0, 0]]} color="#818cf8" lineWidth={1.2} transparent opacity={0.55} />
      <Line points={[[0, -1.25, 0], [0, 1.25, 0]]} color="#38bdf8" lineWidth={1.2} transparent opacity={0.65} />
      <Line points={[[0, 0, -1.25], [0, 0, 1.25]]} color="#22d3ee" lineWidth={1.2} transparent opacity={0.55} />

      {/* Pole Markers */}
      <mesh position={[0, 1, 0]}>
        <sphereGeometry args={[0.032, 16, 16]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[0, -1, 0]}>
        <sphereGeometry args={[0.032, 16, 16]} />
        <meshBasicMaterial color="#f472b6" />
      </mesh>

      {/* Bloch Vector (or Origin Marker when maximally mixed |r| ≈ 0) */}
      {!isNearOrigin && (
        <group quaternion={arrowQuaternion}>
          <mesh position={[0, arrowLen * 0.44, 0]}>
            <cylinderGeometry args={[0.022, 0.022, arrowLen * 0.88, 12]} />
            <meshBasicMaterial color={vectorColor} />
          </mesh>
          <mesh position={[0, arrowLen * 0.92, 0]}>
            <coneGeometry args={[0.06, 0.16, 16]} />
            <meshBasicMaterial color={vectorColor} />
          </mesh>
        </group>
      )}

      {/* Visible Endpoint / Origin Marker */}
      <mesh position={tipPos}>
        <sphereGeometry args={[isNearOrigin ? 0.08 : 0.055, 20, 20]} />
        <meshBasicMaterial color={isNearOrigin ? '#f59e0b' : '#f8fafc'} />
      </mesh>

      {headerLabel && (
        <ProjectedLabel
          position={[0, 1.42, 0]}
          text={headerLabel}
          dotColorClass={isInteriorMixed ? 'bg-amber-400' : 'bg-emerald-400'}
          visible={showLabels}
        />
      )}

      {showAxisLabels && (
        <>
          <ProjectedLabel position={[0, 1.24, 0]} text="|0⟩ (+Z)" dotColorClass="bg-sky-400" visible={showLabels} />
          <ProjectedLabel position={[0, -1.24, 0]} text="|1⟩ (−Z)" dotColorClass="bg-pink-400" visible={showLabels} />
          <ProjectedLabel position={[0, 0, 1.24]} text="|+⟩ (+X)" dotColorClass="bg-cyan-400" visible={showLabels} />
          <ProjectedLabel position={[0, 0, -1.24]} text="|−⟩ (−X)" dotColorClass="bg-slate-400" visible={showLabels} />
          <ProjectedLabel position={[1.24, 0, 0]} text="|+i⟩ (+Y)" dotColorClass="bg-indigo-400" visible={showLabels} />
          <ProjectedLabel position={[-1.24, 0, 0]} text="|−i⟩ (−Y)" dotColorClass="bg-indigo-400" visible={showLabels} />
        </>
      )}
    </group>
  );
}

export function BlochSphereScene({ showLabels }: ModuleVisualizationProps) {
  const labMode = useQuantumInfoStore((s) => s.labMode);
  const singleState = useQuantumInfoStore((s) => s.currentState);
  const twoQubitState = useQuantumEntanglementStore((s) => s.currentState);
  const densityRho = useQuantumDensityStore((s) => s.rho);
  const threeQubitAmps = useQuantumThreeQubitStore((s) => s.amps);
  const threeSubTab = useQuantumThreeQubitStore((s) => s.subTab);
  const qecResult = useQuantumThreeQubitStore((s) => s.qecResult);
  const tpResult = useQuantumThreeQubitStore((s) => s.tpResult);
  const tpStageIndex = useQuantumThreeQubitStore((s) => s.tpStageIndex);
  const algTab = useQuantumAlgorithmsStore((s) => s.activeTab);
  const simFinal = useQuantumAlgorithmsStore((s) => s.simExecution.finalState);
  const deutschFinal = useQuantumAlgorithmsStore((s) => s.deutschResult.execution.finalState);
  const bvFinal = useQuantumAlgorithmsStore((s) => s.bvResult.execution.finalState);
  const groverFinal = useQuantumAlgorithmsStore((s) => s.groverResult.execution.finalState);
  const qftOut = useQuantumAlgorithmsStore((s) => s.qftResult.outputState);

  const algQ1Bloch = useMemo(() => {
    const sv =
      algTab === 'deutsch'
        ? deutschFinal
        : algTab === 'bv'
          ? bvFinal
          : algTab === 'grover'
            ? groverFinal
            : algTab === 'qft'
              ? qftOut
              : simFinal;
    const half = sv.size >>> 1;
    let r00 = 0, r11 = 0, r01Re = 0, r01Im = 0;
    for (let i = 0; i < half; i++) {
      const a0r = sv.re[i], a0i = sv.im[i];
      const a1r = sv.re[i + half], a1i = sv.im[i + half];
      r00 += a0r * a0r + a0i * a0i;
      r11 += a1r * a1r + a1i * a1i;
      r01Re += a0r * a1r + a0i * a1i;
      r01Im += a0i * a1r - a0r * a1i;
    }
    const rx = 2 * r01Re;
    const ry = 2 * r01Im;
    const rz = r00 - r11;
    return { rx, ry, rz, magnitude: Math.hypot(rx, ry, rz) };
  }, [algTab, simFinal, deutschFinal, bvFinal, groverFinal, qftOut]);

  const activeThreeAmps = useMemo(() => {
    if (threeSubTab === 'qec') return qecResult.recoveredState;
    if (threeSubTab === 'teleportation') {
      return (tpResult.stages[tpStageIndex] ?? tpResult.stages[5]).state;
    }
    return threeQubitAmps;
  }, [threeSubTab, threeQubitAmps, qecResult, tpResult, tpStageIndex]);

  const threeReduced = useMemo(
    () => analyzeThreeQubitReducedStates(activeThreeAmps),
    [activeThreeAmps],
  );

  const singleBloch = useMemo(() => stateToBlochVector(singleState), [singleState]);

  const reducedAnalyses = useMemo(() => {
    if (labMode === 'mixed-chsh') {
      return {
        a1: analyzeReducedDensityMatrix(partialTraceQubit2(densityRho)),
        a2: analyzeReducedDensityMatrix(partialTraceQubit1(densityRho)),
      };
    }
    const { rho1, rho2 } = computeReducedDensityMatrices(twoQubitState);
    return {
      a1: analyzeReducedDensityMatrix(rho1),
      a2: analyzeReducedDensityMatrix(rho2),
    };
  }, [labMode, twoQubitState, densityRho]);

  return (
    <group>
      <ambientLight intensity={0.55} color="#cbd5e1" />
      <pointLight position={[3, 4, 3]} intensity={1.8} color="#38bdf8" />

      {labMode === 'single-qubit' ? (
        <SingleBlochSphere
          rx={singleBloch.rx}
          ry={singleBloch.ry}
          rz={singleBloch.rz}
          magnitude={singleBloch.magnitude}
          showLabels={showLabels}
          showAxisLabels
        />
      ) : labMode === 'three-qubit' ? (
        <group>
          <SingleBlochSphere
            rx={threeReduced.q1.blochVector.rx}
            ry={threeReduced.q1.blochVector.ry}
            rz={threeReduced.q1.blochVector.rz}
            magnitude={threeReduced.q1.blochVector.magnitude}
            position={[-1.55, 0, 0]}
            scale={0.62}
            showLabels={showLabels}
            showAxisLabels={false}
            headerLabel={`q₁ (ρ₁) |r|=${threeReduced.q1.blochVector.magnitude.toFixed(2)}`}
          />
          <SingleBlochSphere
            rx={threeReduced.q2.blochVector.rx}
            ry={threeReduced.q2.blochVector.ry}
            rz={threeReduced.q2.blochVector.rz}
            magnitude={threeReduced.q2.blochVector.magnitude}
            position={[0, 0, 0]}
            scale={0.62}
            showLabels={showLabels}
            showAxisLabels={false}
            headerLabel={`q₂ (ρ₂) |r|=${threeReduced.q2.blochVector.magnitude.toFixed(2)}`}
          />
          <SingleBlochSphere
            rx={threeReduced.q3.blochVector.rx}
            ry={threeReduced.q3.blochVector.ry}
            rz={threeReduced.q3.blochVector.rz}
            magnitude={threeReduced.q3.blochVector.magnitude}
            position={[1.55, 0, 0]}
            scale={0.62}
            showLabels={showLabels}
            showAxisLabels={false}
            headerLabel={`q₃ (ρ₃) |r|=${threeReduced.q3.blochVector.magnitude.toFixed(2)}`}
          />
        </group>
      ) : labMode === 'algorithms' ? (
        <SingleBlochSphere
          rx={algQ1Bloch.rx}
          ry={algQ1Bloch.ry}
          rz={algQ1Bloch.rz}
          magnitude={algQ1Bloch.magnitude}
          showLabels={showLabels}
          showAxisLabels
          headerLabel={`q₁ Reduced Bloch |r₁|=${algQ1Bloch.magnitude.toFixed(2)}`}
        />
      ) : (
        <group>
          <SingleBlochSphere
            rx={reducedAnalyses.a1.blochVector.rx}
            ry={reducedAnalyses.a1.blochVector.ry}
            rz={reducedAnalyses.a1.blochVector.rz}
            magnitude={reducedAnalyses.a1.blochVector.magnitude}
            position={[-1.22, 0, 0]}
            scale={0.82}
            showLabels={showLabels}
            showAxisLabels={false}
            headerLabel={`Qubit 1 (ρ₁) |r₁|=${reducedAnalyses.a1.blochVector.magnitude.toFixed(2)}`}
          />
          <SingleBlochSphere
            rx={reducedAnalyses.a2.blochVector.rx}
            ry={reducedAnalyses.a2.blochVector.ry}
            rz={reducedAnalyses.a2.blochVector.rz}
            magnitude={reducedAnalyses.a2.blochVector.magnitude}
            position={[1.22, 0, 0]}
            scale={0.82}
            showLabels={showLabels}
            showAxisLabels={false}
            headerLabel={`Qubit 2 (ρ₂) |r₂|=${reducedAnalyses.a2.blochVector.magnitude.toFixed(2)}`}
          />
        </group>
      )}
    </group>
  );
}
