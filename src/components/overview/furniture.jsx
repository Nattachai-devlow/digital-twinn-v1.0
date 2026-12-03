// src/components/overview/furniture.jsx
// เฟอร์นิเจอร์ต่อห้อง (จัดตำแหน่งให้ไม่บังประตู/ทางเดิน) โทนลอฟต์มืด
import React from "react";

const C = {
  fabric: "#4a4d52",
  fabricLight: "#5a5e64",
  fabricDark: "#33363b",
  wood: "#5a4433",
  woodDark: "#3f2f22",
  metal: "#8a8f96",
  metalDark: "#4b5057",
  stainless: "#9aa0a6",
  porcelain: "#e8e6e1",
  stone: "#2b2e33",
  cabinet: "#3c4046",
  cabinetFront: "#4a4f56",
  glass: "#9fb4bf",
  plant: "#4e6b45",
  plantDark: "#3c5636",
  pot: "#5a4a3d",
  rug: "#4a4640",
  rugEdge: "#3a3733",
  art1: "#6f8a80",
  art2: "#8a7a62",
  dark: "#1c1d20",
  black: "#0f1012",
  warmLight: "#e8d5a8",
};

function Box({
  position = [0, 0, 0],
  size = [1, 1, 1],
  color = "#94a3b8",
  rotation = [0, 0, 0],
  metalness = 0,
  roughness = 0.82,
  opacity = 1,
  emissive = "#000000",
  emissiveIntensity = 0,
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity >= 1}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function Cyl({
  position = [0, 0, 0],
  radius = 0.1,
  height = 0.2,
  color = "#94a3b8",
  segments = 20,
  rotation = [0, 0, 0],
  metalness = 0,
  roughness = 0.7,
  opacity = 1,
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <cylinderGeometry args={[radius, radius, height, segments]} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity >= 1}
      />
    </mesh>
  );
}

function Sphere({ position = [0, 0, 0], radius = 0.2, color = "#5f7f49" }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[radius, 20, 16]} />
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  );
}

function Armchair({ position, rotY }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <Box position={[0, 0.18, 0]} size={[0.95, 0.3, 0.95]} color={C.fabric} roughness={0.92} />
      <Box position={[0, 0.38, 0]} size={[0.84, 0.16, 0.84]} color={C.fabricLight} roughness={0.92} />
      <Box position={[0, 0.56, -0.4]} size={[0.95, 0.55, 0.15]} color={C.fabricDark} roughness={0.92} />
      <Box position={[-0.45, 0.33, 0]} size={[0.12, 0.45, 0.95]} color={C.fabricDark} roughness={0.92} />
      <Box position={[0.45, 0.33, 0]} size={[0.12, 0.45, 0.95]} color={C.fabricDark} roughness={0.92} />
      <Box position={[-0.38, 0.05, 0.38]} size={[0.07, 0.1, 0.07]} color={C.dark} />
      <Box position={[0.38, 0.05, 0.38]} size={[0.07, 0.1, 0.07]} color={C.dark} />
    </group>
  );
}

function Plant({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <Cyl position={[0, 0.2, 0]} radius={0.19} height={0.4} color={C.pot} roughness={0.85} />
      <Cyl position={[0, 0.62, 0]} radius={0.04} height={0.45} color={C.plantDark} />
      <Sphere position={[0, 1.0, 0]} radius={0.34} color={C.plant} />
      <Sphere position={[0.18, 1.18, 0.08]} radius={0.22} color={C.plantDark} />
      <Sphere position={[-0.16, 1.12, -0.1]} radius={0.2} color={C.plant} />
    </group>
  );
}

// Living: 10.5 x 3 — โซนนั่งอยู่ซ้าย, ทางเดินกลาง (ประตูหน้า x=0) และช่องเปิดไป Hall โล่ง
function Living() {
  return (
    <group>
      <Box position={[-3.2, 0.015, 0.15]} size={[3.8, 0.015, 2.2]} color={C.rugEdge} roughness={1} />
      <Box position={[-3.2, 0.025, 0.15]} size={[3.64, 0.012, 2.04]} color={C.rug} roughness={1} />

      {/* Sofa หันไปทางผนังหลัง (TV) */}
      <group position={[-3.4, 0, 0.7]} rotation={[0, Math.PI, 0]}>
        <Box position={[0, 0.18, 0]} size={[2.6, 0.3, 0.9]} color={C.fabric} roughness={0.92} />
        <Box position={[0, 0.38, 0]} size={[2.5, 0.18, 0.85]} color={C.fabricLight} roughness={0.92} />
        <Box position={[0, 0.55, -0.38]} size={[2.6, 0.55, 0.16]} color={C.fabricDark} roughness={0.92} />
        <Box position={[-0.62, 0.5, -0.3]} size={[1.1, 0.4, 0.16]} color={C.fabricLight} roughness={0.92} />
        <Box position={[0.62, 0.5, -0.3]} size={[1.1, 0.4, 0.16]} color={C.fabricLight} roughness={0.92} />
        <Box position={[-1.26, 0.35, 0]} size={[0.14, 0.5, 0.9]} color={C.fabricDark} roughness={0.92} />
        <Box position={[1.26, 0.35, 0]} size={[0.14, 0.5, 0.9]} color={C.fabricDark} roughness={0.92} />
        <Box position={[-0.85, 0.62, -0.24]} size={[0.34, 0.3, 0.1]} color={C.art1} rotation={[0, 0.12, 0.06]} roughness={0.95} />
        <Box position={[0.85, 0.62, -0.24]} size={[0.34, 0.3, 0.1]} color={C.art2} rotation={[0, -0.12, -0.06]} roughness={0.95} />
        <Box position={[-1.15, 0.05, 0.35]} size={[0.07, 0.1, 0.07]} color={C.dark} />
        <Box position={[1.15, 0.05, 0.35]} size={[0.07, 0.1, 0.07]} color={C.dark} />
        <Box position={[-1.15, 0.05, -0.35]} size={[0.07, 0.1, 0.07]} color={C.dark} />
        <Box position={[1.15, 0.05, -0.35]} size={[0.07, 0.1, 0.07]} color={C.dark} />
      </group>

      <Armchair position={[-1.5, 0, -0.2]} rotY={-Math.PI / 2} />

      <group position={[-3.4, 0, -0.35]}>
        <Box position={[0, 0.4, 0]} size={[1.4, 0.08, 0.7]} color={C.wood} roughness={0.55} />
        <Box position={[-0.6, 0.2, -0.28]} size={[0.06, 0.4, 0.06]} color={C.woodDark} roughness={0.6} />
        <Box position={[0.6, 0.2, -0.28]} size={[0.06, 0.4, 0.06]} color={C.woodDark} roughness={0.6} />
        <Box position={[-0.6, 0.2, 0.28]} size={[0.06, 0.4, 0.06]} color={C.woodDark} roughness={0.6} />
        <Box position={[0.6, 0.2, 0.28]} size={[0.06, 0.4, 0.06]} color={C.woodDark} roughness={0.6} />
        <Box position={[-0.25, 0.47, 0]} size={[0.32, 0.06, 0.22]} color={C.porcelain} roughness={0.4} />
        <Box position={[0.28, 0.45, 0.02]} size={[0.22, 0.04, 0.16]} color={C.art1} roughness={0.9} />
      </group>

      {/* TV + console บนผนังหลังฝั่งซ้าย (ไม่บังช่องเปิด Hall) */}
      <group position={[-3.5, 0, -1.42]}>
        <Box position={[0, 1.45, 0]} size={[2.0, 0.95, 0.06]} color={C.black} roughness={0.25} metalness={0.2} />
        <Box position={[0, 1.45, 0.035]} size={[1.86, 0.81, 0.01]} color="#1b2430" emissive="#2f4a66" emissiveIntensity={0.18} roughness={0.15} />
        <Box position={[0, 2.2, 0.02]} size={[1.3, 0.42, 0.03]} color={C.woodDark} />
        <Box position={[0, 2.2, 0.04]} size={[1.2, 0.32, 0.02]} color={C.art2} />
        <Box position={[0, 0.22, 0.18]} size={[2.4, 0.44, 0.4]} color={C.dark} roughness={0.5} />
        <Box position={[0, 0.52, 0.32]} size={[1.5, 0.1, 0.12]} color={C.black} roughness={0.4} />
      </group>

      <group position={[-4.9, 0, 1.15]}>
        <Cyl position={[0, 0.03, 0]} radius={0.18} height={0.06} color={C.dark} />
        <Cyl position={[0, 0.9, 0]} radius={0.025} height={1.8} color={C.metalDark} metalness={0.6} roughness={0.35} />
        <mesh position={[0, 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.2, 0.35, 24]} />
          <meshStandardMaterial color={C.warmLight} emissive="#d9a441" emissiveIntensity={0.35} roughness={0.8} />
        </mesh>
      </group>

      <Plant position={[-4.85, 0, -1.2]} />
      <Plant position={[4.8, 0, 1.1]} scale={0.9} />

      {/* Sideboard ผนังหลังฝั่งขวา */}
      <group position={[3.6, 0, -1.24]}>
        <Box position={[0, 0.3, 0]} size={[2.2, 0.6, 0.4]} color={C.wood} roughness={0.6} />
        <Box position={[0, 0.63, 0]} size={[2.26, 0.06, 0.44]} color={C.stone} roughness={0.35} metalness={0.1} />
        <Cyl position={[-0.7, 0.74, 0]} radius={0.09} height={0.22} color={C.porcelain} roughness={0.35} />
        <Box position={[0.6, 0.74, 0]} size={[0.5, 0.16, 0.3]} color={C.art1} roughness={0.9} />
      </group>
    </group>
  );
}

// Kitchen: 3 x 4.5 — ประตูอยู่ผนังหน้า x=0.75 จึงเว้นทางเข้าฝั่งขวา
function Kitchen({ w }) {
  const counterW = w - 0.4;
  const backZ = -2.25 + 0.35;

  return (
    <group>
      <Box position={[0, 1.35, -2.19]} size={[counterW, 1.0, 0.03]} color={C.cabinet} roughness={0.5} />

      <Box position={[0, 0.42, backZ]} size={[counterW, 0.84, 0.6]} color={C.cabinet} roughness={0.7} />
      <Box position={[-counterW / 4, 0.42, backZ + 0.31]} size={[counterW / 2 - 0.06, 0.72, 0.02]} color={C.cabinetFront} roughness={0.65} />
      <Box position={[counterW / 4, 0.42, backZ + 0.31]} size={[counterW / 2 - 0.06, 0.72, 0.02]} color={C.cabinetFront} roughness={0.65} />
      <Box position={[-counterW / 4, 0.6, backZ + 0.33]} size={[0.12, 0.025, 0.025]} color={C.metal} metalness={0.7} roughness={0.3} />
      <Box position={[counterW / 4, 0.6, backZ + 0.33]} size={[0.12, 0.025, 0.025]} color={C.metal} metalness={0.7} roughness={0.3} />
      <Box position={[0, 0.87, backZ]} size={[counterW + 0.05, 0.06, 0.64]} color={C.stone} roughness={0.35} metalness={0.1} />

      <Box position={[0, 1.95, -2.05]} size={[counterW - 0.1, 0.6, 0.32]} color={C.cabinetFront} roughness={0.65} />
      <Box position={[0, 1.65, -1.88]} size={[counterW - 0.1, 0.02, 0.02]} color={C.metal} metalness={0.7} roughness={0.3} />

      <Box position={[0.5, 1.62, -1.97]} size={[0.6, 0.32, 0.42]} color={C.metal} metalness={0.55} roughness={0.4} />
      <Box position={[0.5, 1.45, -1.97]} size={[0.5, 0.04, 0.34]} color={C.metalDark} metalness={0.6} roughness={0.35} />

      <Box position={[-0.7, 0.9, backZ]} size={[0.52, 0.04, 0.36]} color={C.metal} metalness={0.7} roughness={0.3} />
      <Cyl position={[-0.7, 1.08, backZ - 0.12]} radius={0.022} height={0.34} color={C.metal} metalness={0.75} roughness={0.25} />
      <Box position={[-0.7, 1.25, backZ - 0.18]} size={[0.035, 0.035, 0.18]} color={C.metal} metalness={0.75} roughness={0.25} />

      <Cyl position={[0.5, 0.91, backZ - 0.08]} radius={0.09} height={0.03} color={C.black} roughness={0.4} />
      <Cyl position={[0.72, 0.91, backZ - 0.08]} radius={0.09} height={0.03} color={C.black} roughness={0.4} />
      <Cyl position={[0.5, 0.91, backZ + 0.1]} radius={0.09} height={0.03} color={C.black} roughness={0.4} />
      <Cyl position={[0.72, 0.91, backZ + 0.1]} radius={0.09} height={0.03} color={C.black} roughness={0.4} />

      {/* ตู้ข้างผนังซ้าย เฉพาะช่วงหลัง ไม่กีดขวางทางเข้า */}
      <Box position={[-1.15, 0.42, -1.4]} size={[0.55, 0.84, 1.2]} color={C.cabinet} roughness={0.7} />
      <Box position={[-1.15, 0.87, -1.4]} size={[0.6, 0.06, 1.25]} color={C.stone} roughness={0.35} metalness={0.1} />

      {/* ตู้เย็นมุมซ้ายหน้า (ห่างประตู x=0.75) */}
      <group position={[-1.05, 0, 1.75]}>
        <Box position={[0, 0.9, 0]} size={[0.7, 1.8, 0.7]} color={C.stainless} metalness={0.55} roughness={0.35} />
        <Box position={[0, 1.15, -0.36]} size={[0.68, 0.02, 0.02]} color={C.metalDark} metalness={0.6} roughness={0.3} />
        <Box position={[0.22, 1.0, -0.37]} size={[0.03, 0.3, 0.03]} color={C.metalDark} metalness={0.7} roughness={0.25} />
        <Box position={[0.22, 1.5, -0.37]} size={[0.03, 0.3, 0.03]} color={C.metalDark} metalness={0.7} roughness={0.25} />
      </group>

      {/* Island + stools */}
      <Box position={[0.1, 0.42, 0.2]} size={[1.3, 0.84, 0.6]} color={C.cabinet} roughness={0.7} />
      <Box position={[0.1, 0.87, 0.2]} size={[1.35, 0.06, 0.64]} color={C.stone} roughness={0.35} metalness={0.1} />
      <Cyl position={[-0.25, 0.62, 0.95]} radius={0.18} height={0.08} color={C.fabricDark} roughness={0.9} />
      <Cyl position={[-0.25, 0.3, 0.95]} radius={0.03} height={0.56} color={C.woodDark} />
      <Cyl position={[0.45, 0.62, 0.95]} radius={0.18} height={0.08} color={C.fabricDark} roughness={0.9} />
      <Cyl position={[0.45, 0.3, 0.95]} radius={0.03} height={0.56} color={C.woodDark} />
    </group>
  );
}

// Bathroom: 3 x 4.5 — ประตู Hall อยู่หน้า x=0.75, ประตู ensuite อยู่ซ้าย z=0
function Bathroom() {
  return (
    <group>
      {/* Bathtub ตามผนังหลัง */}
      <group position={[-0.55, 0, -1.75]}>
        <Box position={[0, 0.28, 0]} size={[1.8, 0.55, 0.9]} color={C.porcelain} roughness={0.3} />
        <Box position={[0, 0.34, 0]} size={[1.6, 0.42, 0.7]} color={C.glass} opacity={0.65} roughness={0.1} />
      </group>

      {/* Shower มุมหลังขวา */}
      <group position={[0.97, 0, -1.7]}>
        <Box position={[0, 0.04, 0]} size={[0.95, 0.08, 0.95]} color={C.porcelain} roughness={0.35} />
        <Box position={[-0.46, 0.95, 0]} size={[0.03, 1.9, 0.95]} color={C.glass} opacity={0.3} roughness={0.05} />
        <Box position={[0, 0.95, 0.46]} size={[0.95, 1.9, 0.03]} color={C.glass} opacity={0.3} roughness={0.05} />
        <Cyl position={[0, 1.5, -0.42]} radius={0.02} height={0.7} color={C.metal} metalness={0.75} roughness={0.25} />
        <Cyl position={[0, 1.82, -0.34]} radius={0.11} height={0.04} color={C.metal} metalness={0.7} roughness={0.3} rotation={[Math.PI / 2, 0, 0]} />
      </group>

      {/* Vanity ผนังซ้ายฝั่งหน้า */}
      <group position={[-1.17, 0, 1.35]}>
        <Box position={[0, 0.4, 0]} size={[0.52, 0.8, 1.2]} color={C.cabinet} roughness={0.7} />
        <Box position={[0, 0.83, 0]} size={[0.56, 0.06, 1.24]} color={C.stone} roughness={0.35} metalness={0.1} />
        <Cyl position={[0, 0.88, 0]} radius={0.16} height={0.06} color={C.porcelain} roughness={0.3} />
        <Cyl position={[-0.16, 1.02, 0]} radius={0.02} height={0.3} color={C.metal} metalness={0.75} roughness={0.25} />
        <Box position={[-0.27, 1.35, 0]} size={[0.03, 0.86, 1.06]} color={C.metalDark} metalness={0.6} roughness={0.35} />
        <Box position={[-0.255, 1.35, 0]} size={[0.02, 0.8, 1.0]} color={C.glass} opacity={0.6} roughness={0.08} metalness={0.2} />
      </group>

      {/* Toilet ผนังขวา หันเข้าห้อง */}
      <group position={[1.2, 0, 0.3]} rotation={[0, -Math.PI / 2, 0]}>
        <Box position={[0, 0.6, -0.15]} size={[0.5, 0.42, 0.18]} color={C.porcelain} roughness={0.3} />
        <Box position={[0, 0.2, 0.05]} size={[0.4, 0.4, 0.5]} color={C.porcelain} roughness={0.3} />
        <Cyl position={[0, 0.42, 0.08]} radius={0.18} height={0.08} color={C.porcelain} roughness={0.3} />
        <Box position={[0, 0.47, 0.08]} size={[0.34, 0.02, 0.42]} color={C.porcelain} roughness={0.3} />
      </group>

      <Box position={[0, 0.015, 0.5]} size={[0.8, 0.015, 0.5]} color={C.porcelain} roughness={1} />

      {/* Towel bar ผนังหน้า */}
      <Box position={[-0.5, 1.45, 2.21]} size={[0.7, 0.03, 0.03]} color={C.metal} metalness={0.7} roughness={0.3} />
      <Box position={[-0.5, 1.3, 2.19]} size={[0.5, 0.35, 0.06]} color={C.art1} roughness={0.95} />
    </group>
  );
}

// Hallway: 10.5 x 1.5 — ประตูหลัง x=-3.0, 1.5, 4.5 และช่องเปิดหน้า x=-2.25..2.25
function Hallway() {
  return (
    <group>
      <Box position={[0, 0.015, 0]} size={[8.0, 0.015, 0.5]} color={C.rugEdge} roughness={1} />
      <Box position={[0, 0.025, 0]} size={[7.88, 0.012, 0.38]} color={C.rug} roughness={1} />

      {/* Console + mirror ระหว่างประตู Master (-3.0) กับ Bath (1.5) */}
      <group position={[0, 0, -0.52]}>
        <Box position={[0, 0.78, 0]} size={[1.4, 0.05, 0.34]} color={C.wood} roughness={0.55} />
        <Box position={[-0.6, 0.39, -0.1]} size={[0.05, 0.78, 0.05]} color={C.woodDark} roughness={0.6} />
        <Box position={[0.6, 0.39, -0.1]} size={[0.05, 0.78, 0.05]} color={C.woodDark} roughness={0.6} />
        <Box position={[-0.6, 0.39, 0.1]} size={[0.05, 0.78, 0.05]} color={C.woodDark} roughness={0.6} />
        <Box position={[0.6, 0.39, 0.1]} size={[0.05, 0.78, 0.05]} color={C.woodDark} roughness={0.6} />
        <Cyl position={[0.35, 0.88, 0]} radius={0.09} height={0.18} color={C.porcelain} roughness={0.35} />
      </group>

      <Box position={[0, 1.55, -0.695]} size={[1.06, 0.76, 0.03]} color={C.metalDark} metalness={0.6} roughness={0.35} />
      <Box position={[0, 1.55, -0.67]} size={[1.0, 0.7, 0.02]} color={C.glass} opacity={0.65} roughness={0.08} metalness={0.2} />

      {/* Shoe cabinet ผนังหน้าฝั่งซ้าย (นอกช่องเปิด) */}
      <Box position={[-4.0, 0.45, 0.52]} size={[1.0, 0.9, 0.35]} color={C.wood} roughness={0.6} />
      <Box position={[-4.0, 0.7, 0.7]} size={[0.9, 0.02, 0.02]} color={C.metalDark} metalness={0.6} roughness={0.3} />

      <Plant position={[4.8, 0, 0.5]} scale={0.85} />

      <Cyl position={[-1.6, 1.7, -0.7]} radius={0.03} height={0.12} color={C.metal} metalness={0.7} roughness={0.3} rotation={[Math.PI / 2, 0, 0]} />
      <Cyl position={[-1.3, 1.7, -0.7]} radius={0.03} height={0.12} color={C.metal} metalness={0.7} roughness={0.3} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

export default function RoomFurniture({ type, bounds }) {
  const { width: w, depth: d } = bounds;

  let content = null;
  switch (type) {
    case "living":
      content = <Living />;
      break;
    case "kitchen":
      content = <Kitchen w={w} d={d} />;
      break;
    case "bathroom":
      content = <Bathroom />;
      break;
    case "hallway":
      content = <Hallway />;
      break;
    default:
      content = null;
  }

  return <group position={[bounds.cx, 0, bounds.cz]}>{content}</group>;
}
