import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraPreset } from '../simulation/types';

interface CameraRigProps {
  preset: CameraPreset;
  resetVersion: number;
  reducedMotion: boolean;
}

export function CameraRig({ preset, resetVersion, reducedMotion }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(...preset.position);
    if (controlsRef.current) {
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    }
  }, [camera, preset, resetVersion]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reducedMotion}
      dampingFactor={0.07}
      enablePan
      enableZoom
      enableRotate
      minDistance={2.6}
      maxDistance={42}
      rotateSpeed={0.75}
      zoomSpeed={0.9}
      panSpeed={0.75}
    />
  );
}
