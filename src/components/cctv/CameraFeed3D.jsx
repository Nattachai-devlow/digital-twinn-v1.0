// src/components/cctv/CameraFeed3D.jsx
// Live feed 3D จากมุมกล้อง CCTV ในโมเดล (ใช้ร่วมกันทั้งจอ Monitor และหน้า NVR)
import React, { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import HouseOverview from "../overview/HouseOverview";

// บังคับมุมมองกล้องให้มองไปยังจุดเป้าหมาย
function CameraAim({ target }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.lookAt(target[0], target[1], target[2]);
  }, [camera, target]);
  return null;
}

export default function CameraFeed3D({ camera, leds, sensorData, isDay = true }) {
  // ทิศหน้ากล้อง (local +Z หมุนตาม yaw)
  const fwd = [Math.sin(camera.yaw), 0, Math.cos(camera.yaw)];
  // ตำแหน่งเลนส์ (ยื่นออกจากตัวกล้องนิดๆ + ก้มลงตามมุมติดตั้ง)
  const lensPos = [
    camera.position[0] + fwd[0] * 0.38,
    camera.position[1] - 0.06,
    camera.position[2] + fwd[2] * 0.38,
  ];
  // จุดมอง: พื้นลานบ้าน ห่างออกไป ~8m
  const lookAt = [
    camera.position[0] + fwd[0] * 8,
    0.35,
    camera.position[2] + fwd[2] * 8,
  ];

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "low-power" }}
      camera={{ position: lensPos, fov: 62, near: 0.1, far: 60 }}
    >
      <CameraAim target={lookAt} />
      <color attach="background" args={[isDay ? "#0d0d10" : "#0b0b0f"]} />
      <HouseOverview
        onRoomSelect={() => {}}
        onSelect={() => {}}
        onCctvSelect={() => {}}
        leds={leds}
        sensorData={sensorData}
        isDay={isDay}
        showPins={false}
      />
    </Canvas>
  );
}
