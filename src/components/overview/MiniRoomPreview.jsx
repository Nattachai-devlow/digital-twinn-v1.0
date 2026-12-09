// src/components/overview/MiniRoomPreview.jsx
// Mini 3D ของห้องที่เลือก — หมุนช้าๆ แบบ turntable, ล็อคมุมมอง (ไม่มี OrbitControls)
import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import RoomFurniture from "./furniture";
import { DetailedRoom } from "../canvas/smartCanvas";
import LedFixture from "../canvas/LedFixture";
import { LED_DEVICES, ROOM_LEDS, ROOM_TYPES, WALL } from "./floorPlanData";

const ROOM_DIMS = {
  master_bedroom: { w: 4.2, d: 4.2 },
  bathroom: { w: 3, d: 4.5 },
  kitchen: { w: 3, d: 4.5 },
  living: { w: 10.5, d: 3 },
};

function RoomShell({ w, d, accent }) {
  const h = WALL.height;
  return (
    <group>
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial color="#23262b" roughness={0.45} metalness={0.2} />
      </mesh>

      {[
        [0, 0.005, -d / 2, w, 0.04],
        [0, 0.005, d / 2, w, 0.04],
        [-w / 2, 0.005, 0, 0.04, d],
        [w / 2, 0.005, 0, 0.04, d],
      ].map(([x, y, z, sx, sz], idx) => (
        <mesh key={idx} position={[x, y, z]}>
          <boxGeometry args={[sx, 0.02, sz]} />
          <meshBasicMaterial color={accent} transparent opacity={0.6} />
        </mesh>
      ))}

      <mesh position={[-w / 2, h / 2, 0]}>
        <boxGeometry args={[0.1, h, d]} />
        <meshStandardMaterial
          color="#3a3f47"
          transparent
          opacity={0.3}
          depthWrite={false}
          side={THREE.DoubleSide}
          roughness={0.9}
        />
      </mesh>
      <mesh position={[0, h / 2, -d / 2]}>
        <boxGeometry args={[w, h, 0.1]} />
        <meshStandardMaterial
          color="#42474f"
          transparent
          opacity={0.3}
          depthWrite={false}
          side={THREE.DoubleSide}
          roughness={0.9}
        />
      </mesh>
    </group>
  );
}

function ScanRing({ radius, color }) {
  const ref = useRef();
  useFrame((state) => {
    const phase = (state.clock.elapsedTime * 0.32) % 1;
    if (ref.current) {
      ref.current.scale.setScalar(1 + phase * 0.7);
      ref.current.material.opacity = 0.45 * (1 - phase);
    }
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <ringGeometry args={[radius, radius + 0.035, 64]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.4}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function Turntable({ children, speed = 0.17 }) {
  const ref = useRef();
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed;
  });
  return <group ref={ref}>{children}</group>;
}

export default function MiniRoomPreview({
  room,
  leds = {},
  sensorData,
}) {
  const dims = ROOM_DIMS[room.type] || ROOM_DIMS.living;
  const { w, d } = dims;
  const accent = ROOM_TYPES[room.type]?.color || "#ff4d5a";
  const span = Math.max(w, d);
  const scale = Math.min(1, 4.6 / span);
  const isMaster = room.type === "master_bedroom";
  const roomLedIds = ROOM_LEDS[room.id] || [];

  return (
    <Canvas
      dpr={[1, 1.25]}
      gl={{ antialias: true, alpha: false, powerPreference: "low-power" }}
      camera={{ position: [6.4, 5.2, 6.4], fov: 42, near: 0.1, far: 60 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}
    >
      <color attach="background" args={["#0b0b0e"]} />
      <ambientLight intensity={1.05} color="#ffffff" />
      <hemisphereLight args={["#ffffff", "#5a5f6b", 0.7]} />
      <directionalLight
        position={[6, 9, 5]}
        intensity={1.4}
        color="#fff4e2"
      />
      <directionalLight
        position={[-6, 6, -4]}
        intensity={0.5}
        color="#dfe8f5"
      />
      <pointLight
        position={[-3, 3, -3]}
        color={accent}
        intensity={1.6}
        distance={12}
        decay={2}
      />

      <group scale={scale}>
        <Turntable>
          {isMaster ? (
            <>
              <RoomShell w={4.2} d={4.2} accent={accent} />
              <DetailedRoom
                leds={leds}
                sensorData={sensorData}
                showHud={false}
                withLights={false}
                withShell={false}
                isDay
              />
            </>
          ) : (
            <>
              <RoomShell w={w} d={d} accent={accent} />
              <RoomFurniture
                type={room.type}
                bounds={{ cx: 0, cz: 0, width: w, depth: d }}
              />
              {roomLedIds.map((id) => (
                <LedFixture
                  key={id}
                  isOn={Boolean(leds?.[id])}
                  lightPosition={[0, 2.2, 0]}
                  fixturePosition={[0, 2.35, 0]}
                  lightColor={LED_DEVICES[id]?.glow || "#ff8a65"}
                  onColor="#ffffff"
                  intensity={2.8}
                  emissiveIntensity={2}
                  geometryArgs={[0.55, 0.04, 0.55]}
                  distance={6}
                />
              ))}
            </>
          )}
          <ScanRing radius={span / 2 + 0.25} color={accent} />
        </Turntable>
      </group>
    </Canvas>
  );
}
