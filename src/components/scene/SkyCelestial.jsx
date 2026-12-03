// src/components/scene/SkyCelestial.jsx
// ดวงอาทิตย์/พระจันทร์ แบบ 3D model เหมือนจริง มีมิติ
// - ดวงอาทิตย์: พื้นผิวพลาสม่า procedural (noise) + vertex displacement + limb darkening
// - พระจันทร์: พื้นผิวหลุมอุกกาบาตแบบ bake แสงเงา + bump map + หมุนช้าๆ
// - โคจรในโลกจริง (world-space) ขึ้น-ตกตามเวลา ไม่ยึดกับกล้อง
import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const SUN_HOT = "#fff4c2";
const SUN_CORE = "#ffcf4d";
const SUN_EDGE = "#ff7a18";
const MOON_GLOW = "#9fb8ff";

const SUN_VERT = /* glsl */ `
uniform float uTime;
uniform float uDisplace;
varying vec3 vNormal;
varying vec3 vPos;
varying vec3 vViewDir;

float hash(vec3 p){
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x){
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0.0,0.0,0.0)), hash(i + vec3(1.0,0.0,0.0)), f.x),
        mix(hash(i + vec3(0.0,1.0,0.0)), hash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
    mix(mix(hash(i + vec3(0.0,0.0,1.0)), hash(i + vec3(1.0,0.0,1.0)), f.x),
        mix(hash(i + vec3(0.0,1.0,1.0)), hash(i + vec3(1.0,1.0,1.0)), f.x), f.y),
    f.z);
}
float fbm(vec3 p){
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++){
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main(){
  vNormal = normalize(normalMatrix * normal);
  float n = fbm(position * 1.5 + vec3(0.0, uTime * 0.22, 0.0));
  vec3 displaced = position + normal * (n - 0.5) * uDisplace;
  vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
  vPos = displaced;
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const SUN_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uHot;
uniform vec3 uCore;
uniform vec3 uEdge;
varying vec3 vNormal;
varying vec3 vPos;
varying vec3 vViewDir;

float hash(vec3 p){
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x){
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0.0,0.0,0.0)), hash(i + vec3(1.0,0.0,0.0)), f.x),
        mix(hash(i + vec3(0.0,1.0,0.0)), hash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
    mix(mix(hash(i + vec3(0.0,0.0,1.0)), hash(i + vec3(1.0,0.0,1.0)), f.x),
        mix(hash(i + vec3(0.0,1.0,1.0)), hash(i + vec3(1.0,1.0,1.0)), f.x), f.y),
    f.z);
}
float fbm(vec3 p){
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++){
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main(){
  float n1 = fbm(vPos * 3.0 + vec3(0.0, uTime * 0.35, 0.0));
  float n2 = fbm(vPos * 7.0 - vec3(uTime * 0.28));
  float heat = clamp(n1 * 0.6 + n2 * 0.5, 0.0, 1.0);

  vec3 col = mix(uCore, uHot, smoothstep(0.25, 0.85, heat));

  // limb darkening: ขอบมืดลงเป็นสีส้ม ให้ดูเป็นทรงกลม
  float ndv = max(dot(vNormal, vViewDir), 0.0);
  float fres = pow(1.0 - ndv, 2.5);
  col = mix(col, uEdge, fres * 0.9);

  // จุดสว่างตรงกลาง
  col += uHot * pow(ndv, 4.0) * 0.35;

  gl_FragColor = vec4(col, uOpacity);
}
`;

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// สร้าง texture พระจันทร์: สีพื้นผิว (bake แสงเงาหลุม) + bump map
function makeMoonTextures() {
  const S = 512;
  const color = document.createElement("canvas");
  color.width = color.height = S;
  const c = color.getContext("2d");
  const bump = document.createElement("canvas");
  bump.width = bump.height = S;
  const b = bump.getContext("2d");

  c.fillStyle = "#d7dce6";
  c.fillRect(0, 0, S, S);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, S, S);

  const rnd = mulberry32(11);

  // maria: ที่ราบสีเข้ม
  for (let i = 0; i < 7; i += 1) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = S * (0.08 + rnd() * 0.15);
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, "rgba(116,126,148,0.55)");
    g.addColorStop(1, "rgba(116,126,148,0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  // หลุมอุกกาบาต: เงาด้านล่างขวา + ขอบสว่างด้านบนซ้าย
  for (let i = 0; i < 48; i += 1) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = S * (0.008 + rnd() * 0.05);

    const sg = c.createRadialGradient(
      x + r * 0.35,
      y + r * 0.35,
      r * 0.1,
      x,
      y,
      r * 1.15
    );
    sg.addColorStop(0, "rgba(26,32,44,0.6)");
    sg.addColorStop(1, "rgba(26,32,44,0)");
    c.fillStyle = sg;
    c.beginPath();
    c.arc(x, y, r * 1.15, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = "rgba(255,255,255,0.7)";
    c.lineWidth = Math.max(1, r * 0.2);
    c.beginPath();
    c.arc(x, y, r, Math.PI * 1.02, Math.PI * 1.98);
    c.stroke();

    const bg = b.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, "rgba(30,30,30,0.95)");
    bg.addColorStop(0.78, "rgba(96,96,96,0.7)");
    bg.addColorStop(1, "rgba(128,128,128,0)");
    b.fillStyle = bg;
    b.beginPath();
    b.arc(x, y, r, 0, Math.PI * 2);
    b.fill();
  }

  // limb darkening ให้ขอบกลมดูมีมิติ
  const lg = c.createRadialGradient(
    S * 0.42,
    S * 0.38,
    S * 0.08,
    S * 0.5,
    S * 0.5,
    S * 0.72
  );
  lg.addColorStop(0, "rgba(255,255,255,0.35)");
  lg.addColorStop(0.65, "rgba(255,255,255,0)");
  lg.addColorStop(1, "rgba(36,44,64,0.45)");
  c.fillStyle = lg;
  c.fillRect(0, 0, S, S);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bump);

  return { map, bumpMap };
}

function makeGlowTexture(inner, mid) {
  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.4, mid);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SkyCelestial({
  isDay = true,
  progress = 0.42,
  radius = 48,
  scale = 1.3,
  elevation = 0.32,
  depth = 0.85,
  spreadX = 0.85,
  speed = 0.6,
  lightIntensity = 0,
  moonLightIntensity = 0,
}) {
  const sunRef = useRef();
  const moonRef = useRef();
  const moonCoreRef = useRef();
  const sunGlowRef = useRef();
  const moonGlowRef = useRef();
  const sunLightRef = useRef();
  const moonLightRef = useRef();

  const moonTex = useMemo(makeMoonTextures, []);
  const sunGlowTex = useMemo(
    () => makeGlowTexture("rgba(255,232,160,0.95)", "rgba(255,150,40,0.35)"),
    []
  );
  const moonGlowTex = useMemo(
    () => makeGlowTexture("rgba(200,216,255,0.7)", "rgba(120,150,255,0.18)"),
    []
  );

  const sunUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDisplace: { value: 0.12 },
      uHot: { value: new THREE.Color(SUN_HOT) },
      uCore: { value: new THREE.Color(SUN_CORE) },
      uEdge: { value: new THREE.Color(SUN_EDGE) },
    }),
    []
  );

  const target = useMemo(() => new THREE.Vector3(), []);
  const state = useRef({
    sunPos: new THREE.Vector3(0, -radius, -radius * depth),
    moonPos: new THREE.Vector3(0, -radius, -radius * depth),
    sunOpacity: 0,
    moonOpacity: 0,
  });

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.1);
    const k = 1 - Math.exp(-step * speed);
    const s = state.current;
    const theta = Math.min(1, Math.max(0, progress)) * Math.PI;

    const arcX = Math.cos(theta) * radius * spreadX;
    const arcY = Math.sin(theta) * radius * elevation - radius * 0.05;
    const arcZ = -radius * depth;
    const sinkY = -radius * 0.6;

    target.set(arcX, isDay ? arcY : sinkY, arcZ);
    s.sunPos.lerp(target, k);
    if (sunRef.current) sunRef.current.position.copy(s.sunPos);

    target.set(-arcX, isDay ? sinkY : arcY, arcZ);
    s.moonPos.lerp(target, k);
    if (moonRef.current) moonRef.current.position.copy(s.moonPos);

    const horizon = Math.min(1, Math.max(0, Math.sin(theta) / 0.2));
    s.sunOpacity += ((isDay ? horizon : 0) - s.sunOpacity) * k;
    s.moonOpacity += ((isDay ? 0 : horizon) - s.moonOpacity) * k;

    sunUniforms.uTime.value += step;
    sunUniforms.uOpacity.value = s.sunOpacity;
    if (sunGlowRef.current) sunGlowRef.current.material.opacity = s.sunOpacity * 0.9;
    if (moonGlowRef.current) moonGlowRef.current.material.opacity = s.moonOpacity * 0.7;

    if (sunLightRef.current) {
      sunLightRef.current.position.copy(s.sunPos);
      sunLightRef.current.intensity = lightIntensity * s.sunOpacity;
    }
    if (moonLightRef.current) {
      moonLightRef.current.position.copy(s.moonPos);
      moonLightRef.current.intensity = moonLightIntensity * s.moonOpacity;
    }

    if (moonCoreRef.current) moonCoreRef.current.rotation.y += step * 0.08;
  });

  const sunR = 2.8 * scale;
  const moonR = 2.3 * scale;

  return (
    <group>
      <directionalLight ref={sunLightRef} color="#fff2cf" intensity={0} />
      <directionalLight ref={moonLightRef} color="#8fb3ff" intensity={0} />

      {/* ดวงอาทิตย์ */}
      <group ref={sunRef}>
        <mesh>
          <sphereGeometry args={[sunR, 96, 96]} />
          <shaderMaterial
            transparent
            fog={false}
            uniforms={sunUniforms}
            vertexShader={SUN_VERT}
            fragmentShader={SUN_FRAG}
          />
        </mesh>
        <sprite ref={sunGlowRef} scale={[sunR * 7, sunR * 7, 1]}>
          <spriteMaterial
            map={sunGlowTex}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      </group>

      {/* พระจันทร์ */}
      <group ref={moonRef}>
        <mesh ref={moonCoreRef}>
          <sphereGeometry args={[moonR, 96, 96]} />
          <meshStandardMaterial
            map={moonTex.map}
            bumpMap={moonTex.bumpMap}
            bumpScale={0.6}
            emissive="#dfe6ff"
            emissiveMap={moonTex.map}
            emissiveIntensity={0.9}
            roughness={1}
            metalness={0}
            transparent
            opacity={0}
            toneMapped={false}
          />
        </mesh>
        <sprite ref={moonGlowRef} scale={[moonR * 6, moonR * 6, 1]}>
          <spriteMaterial
            map={moonGlowTex}
            color={MOON_GLOW}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      </group>
    </group>
  );
}
