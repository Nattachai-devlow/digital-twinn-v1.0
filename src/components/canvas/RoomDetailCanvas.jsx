// src/components/canvas/RoomDetailCanvas.jsx
// หน้า 3D รายละเอียดของห้อง (Kitchen / Bathroom / Living / Hallway)
// ดึงเฉพาะส่วนของห้องนั้นมาแสดงเต็มจอ แบบเดียวกับ SmartRoomCanvas ของ Master Bedroom
import React from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows } from "@react-three/drei";
import { Box, Paper, Typography } from "@mui/material";

import RoomFurniture from "../overview/furniture";
import { LED_DEVICES, ROOM_LEDS, WALL } from "../overview/floorPlanData";
import SkyCelestial from "../scene/SkyCelestial";
import LedFixture from "./LedFixture";

// ขนาดห้องจริง (เมตร) ตาม GRID ใน floorPlanData
const ROOM_DIMS = {
  kitchen: { w: 3, d: 4.5 },
  bathroom: { w: 3, d: 4.5 },
  living: { w: 10.5, d: 3 },
  hallway: { w: 10.5, d: 1.5 },
};

// --- HUD Label สไตล์ Gaming HUD (ดำ-แดง + glow) ---
function SensorLabel({ position, title, content, isAlert = false, isOn = false }) {
  return (
    <Html position={position} center distanceFactor={7}>
      <Paper
        className={`hud-frame${isOn ? " led-hud-on" : ""}`}
        elevation={4}
        sx={{
          padding: "5px 12px",
          borderRadius: 0,
          whiteSpace: "nowrap",
          border: "1px solid",
          borderColor: isAlert ? "#ef4444" : "rgba(var(--accent-rgb), 0.5)",
          backdropFilter: "blur(6px)",
          backgroundColor: isAlert
            ? "rgba(60, 8, 12, 0.9)"
            : "rgba(16, 16, 19, 0.9)",
          boxShadow: isAlert
            ? "0 0 18px rgba(239, 68, 68, 0.45)"
            : "0 0 12px rgba(var(--accent-rgb), 0.25)",
          transition: "all 0.3s ease",
          pointerEvents: "none",
        }}
      >
        <Typography
          variant="subtitle2"
          fontWeight="bold"
          sx={{
            color: isAlert ? "#f87171" : "var(--accent-light)",
            fontSize: "0.75rem",
            letterSpacing: "1px",
            textShadow: isAlert
              ? "0 0 6px rgba(248, 113, 113, 0.5)"
              : "0 0 6px rgba(var(--accent-light-rgb), 0.4)",
          }}
        >
          {title}
        </Typography>
        <Typography
          variant="caption"
          fontWeight={700}
          className="data-readout"
          sx={{ color: isAlert ? "#fecaca" : "#f5f5f5" }}
        >
          {content}
        </Typography>
      </Paper>
    </Html>
  );
}

// --- โครงสร้างห้อง (พื้น + ผนังซ้าย/หลัง แบบ open corner เหมือน SmartRoom) ---
function RoomShell({ w, d }) {
  const h = WALL.height;
  return (
    <group>
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial color="#2a2d31" roughness={0.4} metalness={0.1} />
      </mesh>

      <mesh position={[-w / 2, h / 2, 0]} receiveShadow>
        <boxGeometry args={[0.2, h, d]} />
        <meshStandardMaterial color="#34383e" roughness={0.8} />
      </mesh>
      <mesh position={[0, h / 2, -d / 2]} receiveShadow>
        <boxGeometry args={[w, h, 0.2]} />
        <meshStandardMaterial color="#3c4046" roughness={0.8} />
      </mesh>
    </group>
  );
}

// --- Main Canvas Component ---
export default function RoomDetailCanvas({
  room,
  leds,
  sensorData,
  autoRotate = false,
  isDay = true,
  skyProgress = 0.42,
}) {
  const dims = ROOM_DIMS[room.type];
  if (!dims) return null;

  const { w, d } = dims;
  const roomLedIds = ROOM_LEDS[room.id] || [];
  const maxDim = Math.max(w, d);
  const camDist = maxDim * 1.3 + 3;
  const skyDistance = camDist + maxDim;
  const ppm = sensorData.mq2.ppm;
  const gasAlert = typeof ppm === "number" && ppm > 3000;

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minWidth: 1440,
        minHeight: 820,
        position: "absolute",
        top: 0,
        left: 0,
        zIndex: 0,
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{
          powerPreference: "low-power",
          preserveDrawingBuffer: false,
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            console.warn("WebGL Context Lost! Restoring...");
          });
        }}
        camera={{ position: [camDist, camDist * 0.75, camDist], fov: 42 }}
      >
        <color attach="background" args={[isDay ? "#0d0d10" : "#0b0b0f"]} />
        <SkyCelestial
          isDay={isDay}
          progress={skyProgress}
          radius={skyDistance}
          scale={skyDistance * 0.028}
          elevation={0.4}
          depth={0.7}
          spreadX={0.9}
          speed={0.6}
        />
        <OrbitControls
          target={[0, 0.8, 0]}
          enableDamping
          autoRotate={autoRotate}
          autoRotateSpeed={2}
          minDistance={2}
          maxDistance={camDist * 2}
        />

        {/* Lighting แบบเดียวกับ SmartRoomCanvas */}
        <ambientLight
          intensity={isDay ? 0.7 : 0.16}
          color={isDay ? "#ffffff" : "#93a4c8"}
        />
        <directionalLight
          position={isDay ? [8, 12, 6] : [-5, 8, -7]}
          intensity={isDay ? 1.1 : 0.22}
          color={isDay ? "#fff8ea" : "#546d8f"}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-far={30}
          shadow-camera-left={-maxDim}
          shadow-camera-right={maxDim}
          shadow-camera-top={maxDim}
          shadow-camera-bottom={-maxDim}
        />
        {!isDay && (
          <pointLight
            position={[w / 4, 1.4, -d / 4]}
            color="#ff8a65"
            intensity={1.3}
            distance={8}
            decay={2}
          />
        )}

        {/* โครงห้อง + เฟอร์นิเจอร์เฉพาะห้อง อยู่กึ่งกลางจอ */}
        <RoomShell w={w} d={d} />
        <RoomFurniture
          type={room.type}
          bounds={{ cx: 0, cz: 0, width: w, depth: d }}
        />

        {/* HUD Labels — Temp/Hum ทุกห้อง, Smoke/Gas เฉพาะห้องครัว */}
        <SensorLabel
          position={[w / 2 - 0.6, 2.2, -d / 4]}
          title="🌡️ DHT22 Sensor"
          content={
            sensorData?.rooms?.[room.id]?.hasData
              ? `Temp: ${Number(
                  sensorData.rooms[room.id].temp,
                ).toFixed(1)}°C | Hum: ${Number(
                  sensorData.rooms[room.id].humidity,
                ).toFixed(1)}%`
              : "No data"
          }
        />
        {room.type === "kitchen" && (
          <SensorLabel
            position={[0, 1.9, 0.2]}
            title="⚠️ MQ2 Gas/Smoke"
            content={`PPM: ${sensorData.mq2.ppm} (${sensorData.mq2.status})`}
            isAlert={gasAlert}
          />
        )}
        {roomLedIds.map((id, index) => {
          const info = LED_DEVICES[id];
          const isOn = Boolean(leds?.[id]);
          const x =
            roomLedIds.length > 1
              ? -w / 2 + ((index + 1) * w) / (roomLedIds.length + 1)
              : 0;
          return (
            <React.Fragment key={id}>
              <LedFixture
                isOn={isOn}
                lightPosition={[x, 2.25, 0]}
                fixturePosition={[x, 2.42, 0]}
                lightColor={info.glow}
                onColor="#ffffff"
                intensity={3.5}
                emissiveIntensity={2}
                geometryArgs={[0.7, 0.05, 0.7]}
                distance={7}
              />
              <SensorLabel
                position={[x, 2.85, 0]}
                title={`💡 LED ${id} (${info.label})`}
                content={`Status: ${isOn ? "ON" : "OFF"}`}
                isOn={isOn}
              />
            </React.Fragment>
          );
        })}

        <ContactShadows
          position={[0, -0.01, 0]}
          opacity={0.4}
          scale={maxDim * 1.6}
          blur={2}
          far={4}
          resolution={256}
        />
      </Canvas>
    </Box>
  );
}
