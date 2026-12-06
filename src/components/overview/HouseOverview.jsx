// src/components/overview/HouseOverview.jsx
// โมเดลบ้าน 3D (ไม่มีหลังคา) + ผนังมีช่องประตู/หน้าต่าง + พื้นที่รอบบ้าน + กล้อง CCTV
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import VideocamIcon from "@mui/icons-material/Videocam";

import {
  WALL,
  ROOMS,
  MONITORED_ROOMS,
  ROOM_TYPES,
  HOUSE_SIZE,
  CCTV_CAMERAS,
  roomBounds,
  buildWallPieces,
} from "./floorPlanData";
import { ROOM_ICONS } from "./roomIcons";
import RoomFurniture from "./furniture";
import SmartRoomMaster from "./SmartRoomMaster";
import SkyCelestial from "../scene/SkyCelestial";

// ---------- ค่าคงที่พื้นที่รอบบ้าน ----------
const YARD_MARGIN = 5;
const YARD = {
  width: HOUSE_SIZE.width + YARD_MARGIN * 2,
  depth: HOUSE_SIZE.depth + YARD_MARGIN * 2,
};

// ---------- พื้นผิวหญ้า / ผนัง / เปลือกไม้ ----------
function makeGrassTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#728a5e";
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle =
      (x / 32) % 2 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.07)";
    ctx.fillRect(x, 0, 32, size);
  }

  for (let i = 0; i < 1600; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const dark = Math.random() > 0.5;
    ctx.fillStyle = dark ? "rgba(40,62,32,0.35)" : "rgba(150,175,120,0.3)";
    ctx.fillRect(x, y, 1.6, 2.6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(YARD.width / 3, YARD.depth / 3);
  tex.anisotropy = 4;
  return tex;
}

function makeWallTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#34383e";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? "rgba(200,210,220,0.06)" : "rgba(10,12,15,0.14)";
    ctx.fillRect(x, y, 1.4, 1.4);
  }

  for (let i = 0; i < 26; i += 1) {
    ctx.fillStyle = "rgba(190,200,210,0.04)";
    ctx.fillRect(0, Math.random() * size, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeBarkTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#463a2f";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 260; i += 1) {
    const x = Math.random() * size;
    const w = 1 + Math.random() * 2;
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? "rgba(120,100,80,0.28)" : "rgba(20,15,10,0.4)";
    ctx.fillRect(x, 0, w, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function ExposureController({ isDay }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMappingExposure = isDay ? 1.05 : 0.96;
  }, [gl, isDay]);
  return null;
}

function SceneEnvironment({ intensity = 0.5 }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);

  return null;
}

// ---------- ชิ้นส่วนโมเดล ----------
// พื้นทั้งบ้านใช้ผิว/สีเดียวกับผนัง (คนละ repeat) เพื่อให้กลืนเป็นบล็อกเดียว
function HouseFloor({ wallTexture }) {
  const map = useMemo(() => {
    const tex = wallTexture.clone();
    tex.needsUpdate = true;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(HOUSE_SIZE.width / 2.4, HOUSE_SIZE.depth / 2.4);
    return tex;
  }, [wallTexture]);

  return (
    <mesh
      position={[0, 0.004, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry
        args={[HOUSE_SIZE.width - 0.02, HOUSE_SIZE.depth - 0.02]}
      />
      <meshStandardMaterial
        map={map}
        color="#34383e"
        roughness={0.72}
        metalness={0.03}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </mesh>
  );
}

function RoomZone({ room, selected, hovered, onHover, onSelect }) {
  const bounds = roomBounds(room);
  const meta = ROOM_TYPES[room.type];
  const active = selected || hovered;
  const inset = WALL.thickness / 2 + 0.05;
  const borderT = 0.05;

  return (
    <group>
      <mesh
        position={[bounds.cx, 0.01, bounds.cz]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(room.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = "default";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(room.id);
        }}
      >
        <planeGeometry args={[bounds.width - 0.1, bounds.depth - 0.1]} />
        <meshStandardMaterial
          color={meta.color}
          transparent
          opacity={active ? 0.3 : 0.05}
          emissive={meta.color}
          emissiveIntensity={active ? 0.3 : 0.02}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>

      {/* เส้นขอบโซนห้อง */}
      {[
        {
          p: [bounds.cx, bounds.minZ + inset],
          s: [bounds.width - inset * 2, borderT],
        },
        {
          p: [bounds.cx, bounds.maxZ - inset],
          s: [bounds.width - inset * 2, borderT],
        },
      ].map((line, i) => (
        <mesh
          key={`hz-${i}`}
          position={[line.p[0], 0.014, line.p[1]]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={3}
        >
          <planeGeometry args={line.s} />
          <meshBasicMaterial
            color={meta.color}
            transparent
            opacity={active ? 0.9 : 0}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-3}
            polygonOffsetUnits={-3}
          />
        </mesh>
      ))}
      {[
        {
          p: [bounds.minX + inset, bounds.cz],
          s: [borderT, bounds.depth - inset * 2],
        },
        {
          p: [bounds.maxX - inset, bounds.cz],
          s: [borderT, bounds.depth - inset * 2],
        },
      ].map((line, i) => (
        <mesh
          key={`vt-${i}`}
          position={[line.p[0], 0.014, line.p[1]]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={3}
        >
          <planeGeometry args={line.s} />
          <meshBasicMaterial
            color={meta.color}
            transparent
            opacity={active ? 0.9 : 0}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-3}
            polygonOffsetUnits={-3}
          />
        </mesh>
      ))}
    </group>
  );
}

function LocationPin({ position, icon, label, selected, onClick, accent }) {
  const tone = accent || "var(--accent)";
  return (
    <Html
      position={position}
      center
      distanceFactor={9}
      zIndexRange={[20, 0]}
      style={{ userSelect: "none" }}
    >
      <div
        className={`location-pin${onClick ? " clickable" : ""}${
          selected ? " selected" : ""
        }`}
        onClick={onClick}
        style={{
          "--pin-accent": tone,
          "--pin-accent-dark": selected ? "var(--accent-dark)" : "#2a0c12",
          "--pin-glow": selected
            ? "rgba(var(--accent-light-rgb), 0.95)"
            : "rgba(var(--accent-rgb), 0.55)",
        }}
      >
        <span className="pin-ring" aria-hidden />
        <div className="pin-body">
          <span className="pin-icon">{icon}</span>
        </div>
        <div className="pin-label">
          <span className="pin-label-dot" />
          {label}
        </div>
      </div>
    </Html>
  );
}

function Walls({ wallTexture }) {
  const pieces = useMemo(() => buildWallPieces(ROOMS), []);

  return (
    <group>
      {pieces.map((p, i) => {
        const isGlass = p.type === "glass";
        const isTrim = p.type === "trim";
        return (
          <mesh
            key={`${p.type}-${i}`}
            position={[p.x, p.y, p.z]}
            castShadow={!isGlass}
            receiveShadow={!isGlass}
          >
            <boxGeometry args={[p.sx, p.sy, p.sz]} />
            {isGlass ? (
              <meshStandardMaterial
                color="#8ea6b5"
                transparent
                opacity={0.32}
                roughness={0.06}
                metalness={0.2}
                depthWrite={false}
              />
            ) : (
              <meshStandardMaterial
                color={isTrim ? p.color : "#ffffff"}
                map={isTrim ? null : wallTexture}
                roughness={isTrim ? 0.5 : 0.9}
                metalness={isTrim ? 0.05 : 0.02}
              />
            )}
          </mesh>
        );
      })}
    </group>
  );
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEAF_GREENS = [
  "#33502f",
  "#3c5b36",
  "#46673d",
  "#507244",
  "#5b7e4c",
  "#688b57",
];
const PINE_GREENS = ["#2b452e", "#345236", "#3d5f3e", "#476c46", "#52794e"];

// ใบไม้แบบ instanced: กระจุก polyhedron เล็กจำนวนมาก ให้ silhouette ไม่เรียบจนดูเป็นการ์ตูน
function FoliageInstances({ clusters }) {
  const ref = useRef();

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < clusters.length; i += 1) {
      const c = clusters[i];
      dummy.position.set(c.pos[0], c.pos[1], c.pos[2]);
      dummy.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      color.set(c.color);
      ref.current.setColorAt(i, color);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [clusters]);

  return (
    <instancedMesh
      ref={ref}
      args={[null, null, clusters.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    >
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.96}
        metalness={0}
        flatShading
      />
    </instancedMesh>
  );
}

function Tree({
  position,
  scale = 1,
  variant = "broadleaf",
  seed = 1,
  barkMap,
}) {
  const isPine = variant === "pine";

  const clusters = useMemo(() => {
    const rand = mulberry32(seed);
    const tints = isPine ? PINE_GREENS : LEAF_GREENS;
    const arr = [];

    if (isPine) {
      const count = 330;
      for (let i = 0; i < count; i += 1) {
        const h = Math.pow(rand(), 0.82);
        const y = 0.95 + h * 2.4;
        const radius = (1 - h) * 0.92 + 0.06;
        const rr = radius * (0.42 + rand() * 0.58);
        const a = rand() * Math.PI * 2;
        arr.push({
          pos: [
            Math.cos(a) * rr + (rand() - 0.5) * 0.09,
            y + (rand() - 0.5) * 0.1,
            Math.sin(a) * rr + (rand() - 0.5) * 0.09,
          ],
          rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
          scale: 0.09 + rand() * 0.09,
          color: tints[Math.floor(rand() * tints.length)],
        });
      }
      return arr;
    }

    const count = 360;
    const shellCount = Math.floor(count * 0.74);
    for (let i = 0; i < count; i += 1) {
      const u = rand() * 2 - 1;
      const theta = Math.acos(u);
      const phi = rand() * Math.PI * 2;
      const r = i < shellCount ? 0.72 + rand() * 0.28 : 0.16 + rand() * 0.52;
      const rx = 1.22;
      const ry = 0.92;
      const rz = 1.22;
      arr.push({
        pos: [
          Math.sin(theta) * Math.cos(phi) * r * rx + (rand() - 0.5) * 0.12,
          1.95 + Math.cos(theta) * r * ry + (rand() - 0.5) * 0.12,
          Math.sin(theta) * Math.sin(phi) * r * rz + (rand() - 0.5) * 0.12,
        ],
        rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        scale: 0.1 + rand() * 0.1,
        color: tints[Math.floor(rand() * tints.length)],
      });
    }
    return arr;
  }, [seed, isPine]);

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, isPine ? 1.35 : 0.9, 0]} castShadow>
        <cylinderGeometry
          args={[
            isPine ? 0.06 : 0.1,
            isPine ? 0.16 : 0.22,
            isPine ? 2.7 : 1.8,
            9,
          ]}
        />
        <meshStandardMaterial map={barkMap} color="#8a7a68" roughness={0.98} />
      </mesh>

      {!isPine &&
        [0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + 0.5;
          return (
            <mesh
              key={`br-${i}`}
              position={[Math.cos(a) * 0.2, 1.5, Math.sin(a) * 0.2]}
              rotation={[0, -a, 1.0]}
              castShadow
            >
              <cylinderGeometry args={[0.025, 0.06, 0.85, 7]} />
              <meshStandardMaterial
                map={barkMap}
                color="#8a7a68"
                roughness={0.98}
              />
            </mesh>
          );
        })}

      <FoliageInstances clusters={clusters} />
    </group>
  );
}

function Bush({ position, seed = 1 }) {
  const clusters = useMemo(() => {
    const rand = mulberry32(seed);
    const arr = [];
    for (let i = 0; i < 110; i += 1) {
      const u = rand() * 2 - 1;
      const theta = Math.acos(u);
      const phi = rand() * Math.PI * 2;
      const r = 0.55 + rand() * 0.45;
      arr.push({
        pos: [
          Math.sin(theta) * Math.cos(phi) * r * 0.62 + (rand() - 0.5) * 0.08,
          0.32 + Math.cos(theta) * r * 0.46 + (rand() - 0.5) * 0.06,
          Math.sin(theta) * Math.sin(phi) * r * 0.62 + (rand() - 0.5) * 0.08,
        ],
        rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
        scale: 0.08 + rand() * 0.07,
        color: LEAF_GREENS[Math.floor(rand() * LEAF_GREENS.length)],
      });
    }
    return arr;
  }, [seed]);

  return (
    <group position={position}>
      <FoliageInstances clusters={clusters} />
    </group>
  );
}

// กล้อง CCTV: local +Z = ทิศที่กล้องมองออกไป
function CctvCamera({ position, yaw = 0, label, selected, onSelect }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* ฐานติดผนัง */}
      <mesh position={[0, 0, 0.04]} castShadow>
        <boxGeometry args={[0.16, 0.2, 0.08]} />
        <meshStandardMaterial
          color="#3a3e43"
          metalness={0.55}
          roughness={0.4}
        />
      </mesh>
      {/* แขนยึด */}
      <mesh position={[0, 0, 0.16]} castShadow>
        <boxGeometry args={[0.07, 0.07, 0.2]} />
        <meshStandardMaterial
          color="#4b5057"
          metalness={0.5}
          roughness={0.45}
        />
      </mesh>
      {/* ตัวกล้อง (ก้มลงเล็กน้อย) */}
      <group position={[0, -0.02, 0.3]} rotation={[0.4, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.16, 0.32]} />
          <meshStandardMaterial
            color="#2f3338"
            metalness={0.3}
            roughness={0.5}
          />
        </mesh>
        {/* กันแดด */}
        <mesh position={[0, 0.1, 0.02]} castShadow>
          <boxGeometry args={[0.22, 0.03, 0.36]} />
          <meshStandardMaterial color="#26292d" roughness={0.6} />
        </mesh>
        {/* เลนส์ */}
        <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.06, 16]} />
          <meshStandardMaterial
            color="#334155"
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 0, 0.205]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.01, 16]} />
          <meshStandardMaterial
            color="#0b1220"
            metalness={0.9}
            roughness={0.1}
            emissive="#1e3a8a"
            emissiveIntensity={0.25}
          />
        </mesh>
        {/* ไฟสถานะ */}
        <mesh position={[0.07, 0.06, 0.16]}>
          <sphereGeometry args={[0.014, 8, 8]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={1.4}
          />
        </mesh>
      </group>
      {label && (
        <LocationPin
          position={[0, 0.55, 0.28]}
          icon={<VideocamIcon sx={{ fontSize: 16, color: "#ffffff" }} />}
          label={label}
          selected={selected}
          onClick={onSelect}
        />
      )}
    </group>
  );
}

export default function HouseOverview({
  selectedId,
  onRoomSelect,
  onSelect,
  leds,
  sensorData,
  isDay = true,
  skyProgress = 0.42,
  onCctvSelect,
  selectedCctvId,
  showPins = true,
}) {
  const [hoverId, setHoverId] = useState(null);

  const textures = useMemo(
    () => ({
      grass: makeGrassTexture(),
      wall: makeWallTexture(),
      bark: makeBarkTexture(),
    }),
    [],
  );

  const wallZ = HOUSE_SIZE.depth / 2;

  return (
    <group>
      {/* Lighting */}
      <ExposureController isDay={isDay} />
      <SceneEnvironment intensity={isDay ? 0.5 : 0.16} />
      <ambientLight intensity={isDay ? 0.3 : 0.11} />
      <hemisphereLight
        args={
          isDay ? ["#cfd9e6", "#3a3d42", 0.35] : ["#263349", "#141c2b", 0.2]
        }
      />
      <directionalLight
        color={isDay ? "#fff8ea" : "#546d8f"}
        position={isDay ? [9, 14, 7] : [-6, 8, -9]}
        intensity={isDay ? 1.8 : 0.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight
        color={isDay ? "#9fb4d0" : "#33445f"}
        position={isDay ? [-8, 9, -6] : [6, 6, 8]}
        intensity={isDay ? 0.25 : 0.1}
      />

      {/* ไฟ warm accent ตอนกลางคืน */}
      {!isDay && (
        <>
          <pointLight
            position={[0, 2.2, wallZ + 0.6]}
            color="#ffb347"
            intensity={1.6}
            distance={9}
            decay={2}
          />
          <pointLight
            position={[0, 2.2, -wallZ - 0.6]}
            color="#ff9a3c"
            intensity={1.2}
            distance={9}
            decay={2}
          />
          <pointLight
            position={[0, 2.1, 3]}
            color="#ff8a65"
            intensity={0.9}
            distance={8}
            decay={2}
          />
          <pointLight
            position={[-3, 2.1, -2]}
            color="#38bdf8"
            intensity={0.5}
            distance={6}
            decay={2}
          />
        </>
      )}

      {/* ดวงอาทิตย์/พระจันทร์ แบบ 3D ในโลกจริง ขึ้น-ตกตามเวลา */}
      <SkyCelestial
        isDay={isDay}
        progress={skyProgress}
        radius={48}
        scale={1.3}
        elevation={0.32}
        depth={0.85}
        spreadX={0.85}
        speed={0.6}
        lightIntensity={0.35}
        moonLightIntensity={0.2}
      />

      {/* ฐานโมเดล + สนามหญ้ารอบบ้าน */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <boxGeometry args={[YARD.width + 0.8, 0.3, YARD.depth + 0.8]} />
        <meshStandardMaterial color="#33363a" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[YARD.width, 0.02, YARD.depth]} />
        <meshStandardMaterial map={textures.grass} roughness={1} />
      </mesh>

      {/* พื้นบ้าน (slab) */}
      <mesh position={[0, -0.025, 0]} receiveShadow>
        <boxGeometry
          args={[HOUSE_SIZE.width + 0.2, 0.05, HOUSE_SIZE.depth + 0.2]}
        />
        <meshStandardMaterial color="#2a2d31" roughness={0.9} />
      </mesh>

      {/* ทางเดินหน้าบ้าน */}
      <mesh position={[0, -0.047, wallZ + YARD_MARGIN / 2]} receiveShadow>
        <boxGeometry args={[1.6, 0.006, YARD_MARGIN]} />
        <meshStandardMaterial color="#45484c" roughness={0.9} />
      </mesh>

      {/* ต้นไม้ / พุ่มไม้รอบบ้าน */}
      <Tree
        position={[-7.5, -0.05, 7]}
        scale={0.95}
        seed={11}
        variant="broadleaf"
        barkMap={textures.bark}
      />
      <Tree
        position={[7.5, -0.05, 7]}
        scale={0.9}
        seed={23}
        variant="pine"
        barkMap={textures.bark}
      />
      <Tree
        position={[-7.5, -0.05, -7]}
        scale={1.05}
        seed={37}
        variant="pine"
        barkMap={textures.bark}
      />
      <Tree
        position={[7.5, -0.05, -7]}
        scale={0.88}
        seed={52}
        variant="broadleaf"
        barkMap={textures.bark}
      />
      <Bush position={[-5.9, -0.05, 5.1]} seed={5} />
      <Bush position={[5.9, -0.05, 5.1]} seed={8} />
      <Bush position={[-5.9, -0.05, -5.1]} seed={13} />
      <Bush position={[5.9, -0.05, -5.1]} seed={21} />

      {/* กล้อง CCTV หน้าบ้าน / หลังบ้าน — คลิก pin เพื่อซูมไปดูและเปิดจอ Monitor */}
      {CCTV_CAMERAS.map((cam) => (
        <CctvCamera
          key={cam.id}
          position={cam.position}
          yaw={cam.yaw}
          label={showPins ? cam.label : null}
          selected={selectedCctvId === cam.id}
          onSelect={onCctvSelect ? () => onCctvSelect(cam.id) : undefined}
        />
      ))}

      {/* พื้นบ้านทั้งหลัง ใช้สี/ผิวเดียวกับผนัง */}
      <HouseFloor wallTexture={textures.wall} />

      {/* Colored room zones (เฉพาะห้องที่ monitor — ไม่รวม hallway) */}
      {MONITORED_ROOMS.map((room) => (
        <RoomZone
          key={room.id}
          room={room}
          selected={selectedId === room.id}
          hovered={hoverId === room.id}
          onHover={setHoverId}
          onSelect={onSelect}
        />
      ))}

      {/* Walls with door/window openings (no roof) */}
      <Walls wallTexture={textures.wall} />

      {/* Furniture per room (Master Bedroom ใช้โมเดล Smart Room) */}
      {ROOMS.map((room) =>
        room.type === "master_bedroom" ? (
          <SmartRoomMaster
            key={`f-${room.id}`}
            room={room}
            leds={leds}
            sensorData={sensorData}
          />
        ) : (
          <RoomFurniture
            key={`f-${room.id}`}
            type={room.type}
            bounds={roomBounds(room)}
          />
        ),
      )}

      {/* Room name labels — คลิก pin เพื่อเปิดหน้า 3D ของห้องนั้น (ซ่อนในจอ CCTV)
          แสดงเฉพาะห้องที่ monitor (ไม่รวม hallway) */}
      {showPins &&
        MONITORED_ROOMS.map((room) => (
          <LocationPin
            key={`l-${room.id}`}
            position={[
              roomBounds(room).cx,
              WALL.height + 0.5,
              roomBounds(room).cz,
            ]}
            icon={ROOM_ICONS[room.type]}
            label={room.name}
            selected={selectedId === room.id}
            onClick={() => onRoomSelect(room.id)}
          />
        ))}
    </group>
  );
}
