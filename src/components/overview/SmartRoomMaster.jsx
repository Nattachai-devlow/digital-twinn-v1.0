// src/components/overview/SmartRoomMaster.jsx
// นำโมเดลห้อง Smart Room (จาก smartCanvas) มาแสดงภายในห้อง Master Bedroom
import React from "react";

import { DetailedRoom } from "../canvas/smartCanvas";
import { roomBounds } from "./floorPlanData";

export default function SmartRoomMaster({ room, leds, sensorData }) {
  const bounds = roomBounds(room);
  const scale = Math.min(
    (bounds.width - 0.2) / 4.2,
    (bounds.depth - 0.2) / 4.2,
    1
  );

  return (
    <group position={[bounds.cx, 0, bounds.cz]} scale={scale}>
      <DetailedRoom
        leds={leds}
        sensorData={sensorData}
        showHud={false}
        withLights={false}
        withShell={false}
      />
    </group>
  );
}
