// src/SmartRoomCanvas.jsx
import React from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows } from "@react-three/drei";
import { Box, Paper, Typography } from "@mui/material";

// --- HUD Label สไตล์ Glassmorphism สอดคล้องกับ MUI ---
function SensorLabel({ position, title, content, isAlert = false }) {
  return (
    <Html position={position} center distanceFactor={7}>
      <Paper
        elevation={4}
        sx={{
          padding: "5px 10px",
          borderRadius: 2.5,
          whiteSpace: "nowrap",
          border: "1px solid",
          borderColor: isAlert ? "error.main" : "primary.light",
          backdropFilter: "blur(6px)", // ลดความซับซ้อนของ Blur ลงเล็กน้อย
          backgroundColor: isAlert
            ? "rgba(254, 242, 242, 0.92)"
            : "rgba(255, 255, 255, 0.88)",
          boxShadow: isAlert
            ? "0 4px 20px rgba(239, 68, 68, 0.25)"
            : "0 4px 15px rgba(37, 99, 235, 0.12)",
          transition: "all 0.3s ease",
          pointerEvents: "none",
        }}
      >
        <Typography
          variant="subtitle2"
          fontWeight="bold"
          sx={{
            color: isAlert ? "error.main" : "primary.main",
            fontSize: "0.75rem",
          }}
        >
          {title}
        </Typography>
        <Typography
          variant="caption"
          fontWeight={700}
          sx={{ color: isAlert ? "error.dark" : "text.primary" }}
        >
          {content}
        </Typography>
      </Paper>
    </Html>
  );
}

// --- โมเดลรายละเอียดห้องและเฟอร์นิเจอร์ ---
function DetailedRoom({ leds, sensorData }) {
  return (
    <group>
      {/* 1. แสงสว่างสมจริง (Optimized Lighting Setup) */}
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[8, 12, 6]}
        intensity={1.1}
        castShadow
        shadow-mapSize-width={1024} // ลดจาก 2048 เหลือ 1024 เพื่อลด VRAM
        shadow-mapSize-height={1024}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />

      {/* --- LED Lights & Fixtures (ปิด castShadow ที่จุดกำเนิดแสงย่อยเพื่อลด Rendering Pass) --- */}
      {/* LED 1: เพดานห้อง (Main Light) */}
      <pointLight
        position={[0, 2.3, 0]}
        intensity={leds[1] ? 4.5 : 0}
        color="#ff8a65"
        distance={7}
        decay={2}
      />
      <mesh position={[0, 2.45, 0]}>
        <boxGeometry args={[1.0, 0.05, 1.0]} />
        <meshStandardMaterial
          color={leds[1] ? "#ffffff" : "#cbd5e1"}
          emissive={leds[1] ? "#ff7043" : "#000000"}
          emissiveIntensity={leds[1] ? 2 : 0}
        />
      </mesh>

      {/* LED 2: โต๊ะทำงาน (Desk Light Strips) */}
      <pointLight
        position={[-1.0, 0.9, -1.1]}
        intensity={leds[2] ? 3 : 0}
        color="#10b981"
        distance={4}
        decay={2}
      />
      <mesh position={[-1.0, 0.76, -1.2]}>
        <boxGeometry args={[0.8, 0.02, 0.08]} />
        <meshStandardMaterial
          color={leds[2] ? "#10b981" : "#94a3b8"}
          emissive={leds[2] ? "#10b981" : "#000000"}
          emissiveIntensity={leds[2] ? 3 : 0}
        />
      </mesh>

      {/* LED 3: โคมไฟหัวเตียง (Bedside Lamp) */}
      <pointLight
        position={[1.6, 0.85, -1.5]}
        intensity={leds[3] ? 3 : 0}
        color="#3b82f6"
        distance={4}
        decay={2}
      />
      <group position={[1.6, 0.65, -1.5]}>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 0.02, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.3, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.1, 0.15, 0.2, 12]} />
          <meshStandardMaterial
            color={leds[3] ? "#60a5fa" : "#f1f5f9"}
            emissive={leds[3] ? "#3b82f6" : "#000000"}
            emissiveIntensity={leds[3] ? 1.5 : 0}
            transparent
            opacity={0.85}
          />
        </mesh>
      </group>

      {/* --- 2. โครงสร้างห้อง (Structure) --- */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[4.2, 0.2, 4.2]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.1} />
      </mesh>

      <mesh position={[-2.0, 1.2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 2.6, 4.2]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.2, -2.0]} receiveShadow>
        <boxGeometry args={[3.8, 2.6, 0.2]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.8} />
      </mesh>

      {/* --- 3. เฟอร์นิเจอร์และรายละเอียด (Detailed Furniture) --- */}
      <group position={[-1.0, 0, -1.0]}>
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.05, 0.7]} />
          <meshStandardMaterial color="#334155" roughness={0.3} />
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
          <meshStandardMaterial color="#4d5054" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.65, -0.18]}>
          <boxGeometry args={[0.42, 0.45, 0.05]} />
          <meshStandardMaterial color="#25304d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      <group position={[0.8, 0, -0.8]}>
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <boxGeometry args={[1.5, 0.2, 1.9]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.15, 1.8]} />
          <meshStandardMaterial color="#423d3d" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.32, 0.2]}>
          <boxGeometry args={[1.42, 0.08, 1.3]} />
          <meshStandardMaterial color="#7b7b7b" roughness={0.8} />
        </mesh>
        <mesh position={[-0.35, 0.38, -0.65]}>
          <boxGeometry args={[0.45, 0.08, 0.3]} />
          <meshStandardMaterial color="#f8f7f8" />
        </mesh>
        <mesh position={[0.35, 0.38, -0.65]}>
          <boxGeometry args={[0.45, 0.08, 0.3]} />
          <meshStandardMaterial color="#f8f7f8" />
        </mesh>
      </group>

      <mesh position={[1.6, 0.25, -1.5]} receiveShadow>
        <boxGeometry args={[0.2, 0.6, 0.22]} />
        <meshStandardMaterial color="#202042" roughness={0.5} />
      </mesh>

      {/* --- 4. โมเดลเซนเซอร์ฮาร์ดแวร์จำลอง --- */}
      <group position={[-1.88, 1.8, 0.5]}>
        <mesh>
          <boxGeometry args={[0.04, 0.22, 0.15]} />
          <meshStandardMaterial color="#3f3e3e" roughness={0.4} />
        </mesh>
      </group>

      <group position={[-1.85, 2.2, -1.8]}>
        <mesh>
          <boxGeometry args={[0.06, 0.12, 0.12]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshStandardMaterial
            color={sensorData.pir.detected ? "#ef4444" : "#f8fafc"}
            emissive={sensorData.pir.detected ? "#ef4444" : "#000000"}
            emissiveIntensity={sensorData.pir.detected ? 0.8 : 0}
          />
        </mesh>
      </group>

      <group position={[0.2, 0.38, 1.2]}>
        <mesh>
          <boxGeometry args={[0.22, 0.1, 0.04]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-0.06, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.04, 12]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0.06, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.04, 12]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
      </group>

      <group position={[-0.7, 0.76, -0.8]}>
        <mesh>
          <boxGeometry args={[0.1, 0.03, 0.1]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.06, 12]} />
          <meshStandardMaterial
            color={sensorData.mq2.ppm > 3000 ? "#ef4444" : "#d97706"}
            emissive={sensorData.mq2.ppm > 3000 ? "#ef4444" : "#000000"}
            emissiveIntensity={sensorData.mq2.ppm > 3000 ? 1 : 0}
          />
        </mesh>
      </group>

      {/* --- 5. HUD Labels --- */}
      <SensorLabel
        position={[0, 2.85, 0]}
        title="💡 LED 1 (Ceiling)"
        content={`Status: ${leds[1] ? "ON" : "OFF"}`}
      />
      <SensorLabel
        position={[-1.0, 1.45, -1.0]}
        title="🖥️ LED 2 (Desk)"
        content={`Status: ${leds[2] ? "ON" : "OFF"}`}
      />
      <SensorLabel
        position={[-0.4, 1.25, -1.5]}
        title="⚠️ MQ2 Gas/Smoke"
        content={`PPM: ${sensorData.mq2.ppm.toLocaleString()} (${sensorData.mq2.status})`}
        isAlert={sensorData.mq2.ppm > 3000}
      />
      <SensorLabel
        position={[1.6, 1.35, -1.5]}
        title="🛏️ LED 3 (Bedside)"
        content={`Status: ${leds[3] ? "ON" : "OFF"}`}
      />
      <SensorLabel
        position={[-1.75, 2.25, 0.5]}
        title="🌡️ DHT22 Sensor"
        content={`Temp: ${sensorData.dht22.temp}°C | Hum: ${sensorData.dht22.humidity}%`}
      />
      <SensorLabel
        position={[-1.75, 2.65, -1.75]}
        title="🏃 PIR Motion"
        content={`Status: ${sensorData.pir.detected ? "DETECTED" : "CLEAR"}`}
        isAlert={sensorData.pir.detected}
      />
      <SensorLabel
        position={[0.2, 0.75, 1.4]}
        title="📏 Ultrasonic"
        content={`Dist: ${sensorData.ultrasonic.distance} cm`}
      />
    </group>
  );
}

// --- Main Canvas Component ---
export default function SmartRoomCanvas({ leds, sensorData }) {
  return (
    <Box
      sx={{
        width: "100vw",
        height: "100vh",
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
        <color attach="background" args={["#f8fafc"]} />
        <OrbitControls
          target={[0, 0.8, 0]}
          enableDamping
          minDistance={3}
          maxDistance={15}
        />

        <DetailedRoom leds={leds} sensorData={sensorData} />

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
