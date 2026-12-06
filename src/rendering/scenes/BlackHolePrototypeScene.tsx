import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ModuleVisualizationProps } from '../../simulation/types';
import { ProjectedLabel } from '../ProjectedLabel';

const ACCRETION_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const ACCRETION_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform float uSelected;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r < uInnerRadius || r > uOuterRadius) {
      discard;
    }

    float normR = (r - uInnerRadius) / max(0.001, (uOuterRadius - uInnerRadius));
    float angle = atan(centered.y, centered.x);

    // Differential Keplerian-inspired visual swirl (illustrative prototype)
    float angularSpeed = 1.6 / pow(max(r, 0.18), 1.15);
    float swirlAngle = angle + uTime * angularSpeed;

    vec2 polarCoord = vec2(normR * 7.0, swirlAngle * 2.5);
    float bands = fbm(vec2(normR * 12.0 - uTime * 0.25, sin(swirlAngle * 3.0) * 1.4 + cos(swirlAngle * 2.0)));
    float fineStreaks = fbm(polarCoord + vec2(0.0, uTime * 0.35));

    float radialProfile = smoothstep(0.0, 0.08, normR) * pow(1.0 - normR, 1.45);
    float filament = mix(0.45, 1.25, bands * 0.65 + fineStreaks * 0.35);

    // Inner hot cyan-white plasma transitioning to amber/deep crimson outer disk
    vec3 innerHot = vec3(0.68, 0.92, 1.0);
    vec3 midAmber = vec3(0.98, 0.62, 0.20);
    vec3 outerCool = vec3(0.55, 0.16, 0.08);

    vec3 color = mix(innerHot, midAmber, smoothstep(0.02, 0.36, normR));
    color = mix(color, outerCool, smoothstep(0.36, 0.95, normR));

    if (uSelected > 0.5) {
      color += vec3(0.12, 0.28, 0.42);
    }

    float alpha = clamp(radialProfile * filament * uIntensity, 0.0, 0.95);
    gl_FragColor = vec4(color * (0.9 + 0.8 * filament) * uIntensity, alpha);
  }
`;

const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 3.6);
    gl_FragColor = vec4(uColor * fresnel * uIntensity, fresnel * 0.85);
  }
`;

function StarField({
  density,
  reducedMotion,
  isPlaying,
  speed,
}: {
  density: number;
  reducedMotion: boolean;
  isPlaying: boolean;
  speed: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = Math.round(1400 * density);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    // Deterministic seeded PRNG for reproducible starfield
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const palette = [
      new THREE.Color('#dbeafe'), // blue-white
      new THREE.Color('#f8fafc'), // neutral white
      new THREE.Color('#bae6fd'), // cool cyan-white
      new THREE.Color('#fde68a'), // warm G-type star
    ];

    for (let i = 0; i < count; i++) {
      const radius = 38 + rand() * 82;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const c = palette[Math.floor(rand() * palette.length)];
      const brightness = 0.45 + rand() * 0.55;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    if (pointsRef.current && !reducedMotion && isPlaying) {
      pointsRef.current.rotation.y += Math.min(delta, 0.05) * speed * 0.008;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.18}
        vertexColors
        transparent
        opacity={0.85}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function SpatialReferenceGrid({
  visible,
  selected,
  onSelect,
}: {
  visible: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const ringRadii = [3.2, 5.5, 8.0, 11.0];

  if (!visible) return null;

  return (
    <group
      position={[0, -0.04, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <gridHelper
        args={[24, 24, selected ? '#38bdf8' : '#1e293b', '#0f172a']}
        position={[0, -0.02, 0]}
      />
      {ringRadii.map((radius) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius - 0.015, radius + 0.015, 96]} />
          <meshBasicMaterial
            color={selected ? '#38bdf8' : '#1e3a5f'}
            transparent
            opacity={selected ? 0.55 : 0.3}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}

export function BlackHolePrototypeScene({
  parameters,
  simulationTime,
  isPlaying,
  speed,
  selectedObjectId,
  onSelectObject,
  showGrid,
  showLabels,
  reducedMotion,
}: ModuleVisualizationProps) {
  const massSolar = Number(parameters.massSolar ?? 10);
  const spinRate = Number(parameters.spinRate ?? 0.65);
  const diskIntensity = Number(parameters.diskIntensity ?? 1.15);
  const starDensity = Number(parameters.starDensity ?? 1.0);
  const showPolarJets = Boolean(parameters.showPolarJets ?? true);

  const localTimeRef = useRef(0);
  useEffect(() => {
    if (simulationTime === 0) {
      localTimeRef.current = 0;
    }
  }, [simulationTime]);

  // Subtle visual scale from solar mass slider (purely illustrative scaling)
  const horizonRadius = 1.05 + Math.log10(Math.max(1, massSolar)) * 0.25;

  const accretionMatRef = useRef<THREE.ShaderMaterial>(null);
  const haloMatRef = useRef<THREE.ShaderMaterial>(null);

  const accretionUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 1.15 },
      uInnerRadius: { value: 0.22 },
      uOuterRadius: { value: 0.96 },
      uSelected: { value: 0 },
    }),
    []
  );

  const haloUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color('#38bdf8') },
      uIntensity: { value: 1.55 },
    }),
    []
  );

  useFrame((_, delta) => {
    const motionFactor = reducedMotion ? 0.15 : 1.0;
    if (isPlaying) {
      localTimeRef.current += Math.min(delta, 0.05) * speed;
    }
    if (accretionMatRef.current) {
      accretionMatRef.current.uniforms.uTime.value =
        localTimeRef.current * (0.4 + spinRate * 1.1) * motionFactor;
      accretionMatRef.current.uniforms.uIntensity.value = diskIntensity;
      accretionMatRef.current.uniforms.uSelected.value =
        selectedObjectId === 'accretion-disk' ? 1.0 : 0.0;
    }

    if (haloMatRef.current) {
      (haloMatRef.current.uniforms.uColor.value as THREE.Color).set(
        selectedObjectId === 'photon-ring' ? '#22d3ee' : '#60a5fa'
      );
      haloMatRef.current.uniforms.uIntensity.value =
        selectedObjectId === 'photon-ring' ? 2.2 : 1.5;
    }
  });

  const handlePointerOver = () => {
    document.body.style.cursor = 'pointer';
  };
  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  return (
    <group>
      {/* Controlled star field */}
      <StarField
        density={starDensity}
        reducedMotion={reducedMotion}
        isPlaying={isPlaying}
        speed={speed}
      />

      {/* Restrained laboratory illumination */}
      <ambientLight intensity={0.22} color="#94a3b8" />
      <pointLight position={[0, 2.5, 0]} intensity={2.2} distance={22} color="#38bdf8" />
      <pointLight position={[6, -2, 6]} intensity={0.9} distance={24} color="#f59e0b" />

      {/* Central Black Hole Event Horizon (Visual Prototype) */}
      <mesh
        scale={horizonRadius}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('event-horizon');
        }}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#020306" />
      </mesh>
      <ProjectedLabel
        position={[0, horizonRadius * 1.4, 0]}
        text="Event Horizon (Prototype)"
        dotColorClass="bg-sky-400"
        visible={showLabels}
      />

      {/* Photon Ring / Gravitational Lensing Halo (Illustrative Fresnel Rim) */}
      <mesh
        scale={horizonRadius * 1.14}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('photon-ring');
        }}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial
          ref={haloMatRef}
          vertexShader={HALO_VERTEX_SHADER}
          fragmentShader={HALO_FRAGMENT_SHADER}
          uniforms={haloUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Accretion Disk (Procedural Shader Prototype) */}
      <mesh
        rotation={[-Math.PI / 2 + 0.08, 0, 0]}
        scale={[horizonRadius * 5.4, horizonRadius * 5.4, 1]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectObject('accretion-disk');
        }}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <planeGeometry args={[2, 2, 1, 1]} />
        <shaderMaterial
          ref={accretionMatRef}
          vertexShader={ACCRETION_VERTEX_SHADER}
          fragmentShader={ACCRETION_FRAGMENT_SHADER}
          uniforms={accretionUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <ProjectedLabel
        position={[horizonRadius * 3.1, 0.25, 0]}
        text="Accretion Disk (Visual)"
        dotColorClass="bg-amber-400"
        visible={showLabels}
      />

      {/* Subtle Polar Relativistic-Style Jet Aura */}
      {showPolarJets && (
        <group>
          <mesh position={[0, horizonRadius * 2.8, 0]}>
            <coneGeometry args={[0.38, horizonRadius * 4.5, 32, 1, true]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.075}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -horizonRadius * 2.8, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.38, horizonRadius * 4.5, 32, 1, true]} />
            <meshBasicMaterial
              color="#818cf8"
              transparent
              opacity={0.075}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Equatorial Spatial Reference System */}
      <SpatialReferenceGrid
        visible={showGrid}
        selected={selectedObjectId === 'reference-grid'}
        onSelect={() => onSelectObject('reference-grid')}
      />
      <ProjectedLabel
        position={[-3.2, -0.15, 3.2]}
        text="Equatorial Reference Frame"
        dotColorClass="bg-indigo-400"
        visible={showGrid && showLabels}
      />
    </group>
  );
}
