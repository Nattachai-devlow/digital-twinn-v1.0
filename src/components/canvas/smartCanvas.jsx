// src/SmartRoomCanvas.jsx
import React from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows } from "@react-three/drei";
import { Box, Paper, Typography } from "@mui/material";

import SkyCelestial from "../scene/SkyCelestial";
import LedFixture from "./LedFixture";

// --- HUD Label สไตล์ Gaming HUD (ดำ-แดง + glow) ---
function SensorLabel({
  position,
  title,
  content,
  isAlert = false,
  isOn = false,
}) {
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

// --- โมเดลรายละเอียดห้องและเฟอร์นิเจอร์ ---
export function DetailedRoom({
  leds,
  sensorData,
  showHud = true,
  withLights = true,
  withShell = true,
  isDay = true,
}) {
  return (
    <group>
      {/* 1. แสงสว่างสมจริง (Optimized Lighting Setup) */}
      {withLights && (
        <>
          <ambientLight
            intensity={isDay ? 0.7 : 0.16}
            color={isDay ? "#ffffff" : "#93a4c8"}
          />
          <directionalLight
            position={isDay ? [8, 12, 6] : [-5, 8, -7]}
            intensity={isDay ? 1.1 : 0.22}
            color={isDay ? "#fff8ea" : "#546d8f"}
            castShadow
            shadow-mapSize-width={1024} // ลดจาก 2048 เหลือ 1024 เพื่อลด VRAM
            shadow-mapSize-height={1024}
            shadow-camera-far={20}
            shadow-camera-left={-4}
            shadow-camera-right={4}
            shadow-camera-top={4}
            shadow-camera-bottom={-4}
          />
          {!isDay && (
            <pointLight
              position={[1.6, 1.0, -1.4]}
              color="#ff8a65"
              intensity={1.5}
              distance={6}
              decay={2}
            />
          )}
        </>
      )}

      {/* --- LED Lights & Fixtures (animation เปิด/ปิด ทุกห้อง) --- */}
      <LedFixture
        isOn={Boolean(leds[1])}
        lightPosition={[0, 2.3, 0]}
        fixturePosition={[0, 2.45, 0]}
        lightColor="#ff8a65"
        onColor="#ffffff"
        intensity={4.5}
        emissiveIntensity={2}
        geometryArgs={[1.0, 0.05, 1.0]}
        distance={7}
      />

      {/* --- 2. โครงสร้างห้อง (Structure) --- */}
      {withShell && (
        <>
          <mesh position={[0, -0.1, 0]} receiveShadow>
            <boxGeometry args={[4.2, 0.2, 4.2]} />
            <meshStandardMaterial
              color="#2a2d31"
              roughness={0.4}
              metalness={0.1}
            />
          </mesh>

          <mesh position={[-2.0, 1.2, 0]} receiveShadow>
            <boxGeometry args={[0.2, 2.6, 4.2]} />
            <meshStandardMaterial color="#34383e" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.2, -2.0]} receiveShadow>
            <boxGeometry args={[3.8, 2.6, 0.2]} />
            <meshStandardMaterial color="#3c4046" roughness={0.8} />
          </mesh>
        </>
      )}

      {/* --- 3. เฟอร์นิเจอร์และรายละเอียด (Detailed Furniture) --- */}
      <group position={[-1.0, 0, -1.0]}>
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.05, 0.7]} />
          <meshStandardMaterial color="#2b2e33" roughness={0.3} />
        </mesh>
        <mesh position={[-0.58, 0.35, -0.28]}>
          <boxGeometry args={[0.04, 0.7, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.58, 0.35, -0.28]}>
          <boxGeometry args={[0.04, 0.7, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-0.58, 0.35, 0.28]}>
          <boxGeometry args={[0.04, 0.7, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.58, 0.35, 0.28]}>
          <boxGeometry args={[0.04, 0.7, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0.9, -0.15]}>
          <boxGeometry args={[0.6, 0.35, 0.02]} />
          <meshStandardMaterial color="#020617" roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.73, -0.15]}>
          <boxGeometry args={[0.15, 0.02, 0.12]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.735, 0.08]}>
          <boxGeometry args={[0.35, 0.015, 0.12]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
      </group>

      <group position={[-1.0, 0, -0.3]}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.42, 0.06, 0.42]} />
          <meshStandardMaterial color="#3c4046" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.65, -0.18]}>
          <boxGeometry args={[0.42, 0.45, 0.05]} />
          <meshStandardMaterial color="#2b2e33" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      <group position={[0.8, 0, -0.8]}>
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <boxGeometry args={[1.5, 0.2, 1.9]} />
          <meshStandardMaterial color="#3c4046" />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.15, 1.8]} />
          <meshStandardMaterial color="#4a4d52" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.32, 0.2]}>
          <boxGeometry args={[1.42, 0.08, 1.3]} />
          <meshStandardMaterial color="#7e22ce" roughness={0.85} />
        </mesh>
        <mesh position={[-0.35, 0.38, -0.65]}>
          <boxGeometry args={[0.45, 0.08, 0.3]} />
          <meshStandardMaterial color="#e8e6e1" />
        </mesh>
        <mesh position={[0.35, 0.38, -0.65]}>
          <boxGeometry args={[0.45, 0.08, 0.3]} />
          <meshStandardMaterial color="#e8e6e1" />
        </mesh>
      </group>

      <mesh position={[1.6, 0.25, -1.5]} receiveShadow>
        <boxGeometry args={[0.2, 0.6, 0.22]} />
        <meshStandardMaterial color="#2b2e33" roughness={0.5} />
      </mesh>

      {/* --- 4. โมเดลเซนเซอร์ฮาร์ดแวร์จำลอง --- */}
      <group position={[-1.88, 1.8, 0.5]}>
        <mesh>
          <boxGeometry args={[0.04, 0.22, 0.15]} />
          <meshStandardMaterial color="#3f3e3e" roughness={0.4} />
        </mesh>
      </group>

      {/* --- 5. HUD Labels --- */}
      {showHud && (
        <>
          <SensorLabel
            position={[0, 2.85, 0]}
            title="💡 LED 1 (Ceiling)"
            content={`Status: ${leds[1] ? "ON" : "OFF"}`}
            isOn={Boolean(leds[1])}
          />
          <SensorLabel
            position={[-1.75, 2.25, 0.5]}
            title="🌡️ DHT22 Sensor"
            content={
              sensorData?.rooms?.master?.hasData
                ? `Temp: ${Number(sensorData.rooms.master.temp).toFixed(
                    1,
                  )}°C | Hum: ${Number(
                    sensorData.rooms.master.humidity,
                  ).toFixed(1)}%`
                : "No data"
            }
          />
        </>
      )}
    </group>
  );
}

// --- Main Canvas Component ---
export default function SmartRoomCanvas({
  leds,
  sensorData,
  autoRotate = false,
  speed = 2,
  isDay = true,
  skyProgress = 0.42,
}) {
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
        dpr={[1, 1.5]} // จำกัด DPR ช่วยลดภาระเรนเดอร์ลงเท่าตัวบนจอ High-DPI
        gl={{
          powerPreference: "low-power", // สั่งเน้นประหยัดพลังงาน GPU
          preserveDrawingBuffer: false,
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            console.warn("WebGL Context Lost! Restoring...");
          });
        }}
        camera={{ position: [6.5, 6, 6.5], fov: 42 }}
      >
        <color attach="background" args={[isDay ? "#0d0d10" : "#0b0b0f"]} />
        <SkyCelestial
          isDay={isDay}
          progress={skyProgress}
          radius={22}
          scale={0.55}
          elevation={0.4}
          depth={0.7}
          spreadX={0.9}
          speed={0.6}
        />
        <OrbitControls
          target={[0, 0.8, 0]}
          enableDamping
          autoRotate={autoRotate}
          autoRotateSpeed={speed}
          minDistance={3}
          maxDistance={15}
        />

        <DetailedRoom leds={leds} sensorData={sensorData} isDay={isDay} />

        {/* Soft Contact Shadows ตรงพื้นห้อง (ลด resolution เพื่อความประหยัด) */}
        <ContactShadows
          position={[0, -0.01, 0]}
          opacity={0.4}
          scale={10}
          blur={2}
          far={4}
          resolution={256} // ลด resolution เงาพื้น
        />
      </Canvas>
    </Box>
  );
}
