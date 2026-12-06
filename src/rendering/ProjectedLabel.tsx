import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

interface ProjectedLabelProps {
  position: [number, number, number];
  text: string;
  dotColorClass: string;
  visible: boolean;
}

/**
 * Projects a 3D world-space coordinate onto the 2D viewport overlay layer
 * without using nested React roots (preventing React 19 unmount race conditions).
 */
export function ProjectedLabel({
  position,
  text,
  dotColorClass,
  visible,
}: ProjectedLabelProps) {
  const { camera, size } = useThree();
  const elRef = useRef<HTMLDivElement | null>(null);
  const worldVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const container = document.getElementById('viewport-labels-layer');
    if (!container || !visible) return;

    const el = document.createElement('div');
    el.className = 'scene-label absolute left-0 top-0 will-change-transform';
    el.style.opacity = '0';

    const dot = document.createElement('span');
    dot.className = `scene-label-dot ${dotColorClass}`;

    const span = document.createElement('span');
    span.textContent = text;

    el.appendChild(dot);
    el.appendChild(span);
    container.appendChild(el);
    elRef.current = el;

    return () => {
      elRef.current = null;
      if (el.parentNode === container) {
        container.removeChild(el);
      }
    };
  }, [text, dotColorClass, visible]);

  useFrame(() => {
    const el = elRef.current;
    if (!el || !visible) return;

    worldVec.set(position[0], position[1], position[2]).project(camera);

    // Hide if behind camera
    if (worldVec.z > 1) {
      el.style.opacity = '0';
      return;
    }

    const x = (worldVec.x * 0.5 + 0.5) * size.width;
    const y = (-worldVec.y * 0.5 + 0.5) * size.height;

    // Hide if outside canvas bounds with a small margin
    if (x < 16 || x > size.width - 16 || y < 16 || y > size.height - 16) {
      el.style.opacity = '0';
      return;
    }

    el.style.opacity = '1';
    el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  });

  return null;
}
