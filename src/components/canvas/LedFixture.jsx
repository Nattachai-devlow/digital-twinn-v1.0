// src/components/canvas/LedFixture.jsx
import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const OFF_COLOR = new THREE.Color("#6b7280");

export default function LedFixture({
  isOn,
  lightPosition,
  fixturePosition,
  lightColor = "#ff8a65",
  onColor = "#ffffff",
  intensity = 3,
  emissiveIntensity = 2,
  geometry = "box",
  geometryArgs = [0.7, 0.05, 0.7],
  rotation,
  distance = 6,
  decay = 2,
  opacity = 0.95,
}) {
  const lightRef = useRef();
  const materialRef = useRef();
  const level = useRef(isOn ? 1 : 0);
  const ignition = useRef(0);
  const wasOn = useRef(isOn);
  const litColor = useRef(new THREE.Color(onColor));

  useFrame((state, delta) => {
    if (isOn && !wasOn.current) ignition.current = 1;
    wasOn.current = isOn;

    const target = isOn ? 1 : 0;
    level.current +=
      (target - level.current) * (1 - Math.exp(-delta * (isOn ? 9 : 6)));

    ignition.current = Math.max(0, ignition.current - delta * 2.6);
    const surge = ignition.current;
    const flicker = surge > 0 ? 1 + Math.sin(surge * 28) * 0.22 * surge : 1;
    const breathing = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.05 * level.current;
    const power = level.current * flicker * breathing;

    if (lightRef.current) lightRef.current.intensity = intensity * power;
    if (materialRef.current) {
      materialRef.current.color.copy(OFF_COLOR).lerp(litColor.current, level.current);
      materialRef.current.emissiveIntensity = emissiveIntensity * power;
    }
  });

  return (
    <group>
      <pointLight
        ref={lightRef}
        position={lightPosition}
        color={lightColor}
        intensity={isOn ? intensity : 0}
        distance={distance}
        decay={decay}
      />
      <mesh position={fixturePosition} rotation={rotation}>
        {geometry === "cylinder" ? (
          <cylinderGeometry args={geometryArgs} />
        ) : (
          <boxGeometry args={geometryArgs} />
        )}
        <meshStandardMaterial
          ref={materialRef}
          color={isOn ? onColor : "#6b7280"}
          emissive={lightColor}
          emissiveIntensity={isOn ? emissiveIntensity : 0}
          roughness={0.35}
          metalness={0.15}
          transparent
          opacity={opacity}
        />
      </mesh>
    </group>
  );
}
