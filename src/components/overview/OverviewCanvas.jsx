// src/components/overview/OverviewCanvas.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  Box,
  Paper,
  Typography,
  Stack,
  Divider,
} from "@mui/material";
import TouchAppIcon from "@mui/icons-material/TouchApp";
import MapIcon from "@mui/icons-material/Map";

import HouseOverview from "./HouseOverview";
import CctvMonitor from "./CctvMonitor";
import RoomInfoGraphic from "./RoomInfoGraphic";
import RoomClimateScatter from "./RoomClimateScatter";
import OutdoorPmCard from "./OutdoorPmCard";
import AlertLogPanel from "./AlertLogPanel";
import EnergyMiniCard from "../energy/EnergyMiniCard";
import { ROOM_ICONS } from "./roomIcons";
import { MONITORED_ROOMS, ROOM_TYPES, CCTV_CAMERAS } from "./floorPlanData";
import { pushAudit } from "../../hooks/auditLog";
import { useSettings } from "../../context/SettingsContext";

export { ROOM_ICONS };

const CANVAS_DPR = [1, 1.75];
const CANVAS_GL = { antialias: true, powerPreference: "high-performance" };
const CANVAS_CAMERA = { position: [11, 7, 13], fov: 42, near: 0.5, far: 120 };

function RoomLegend({ selectedId, onSelect }) {
  const { t } = useSettings();
  return (
    <Paper
      className="hud-frame hud-sweep header-entry"
      elevation={0}
      sx={{
        flex: "0 0 auto",
        display: "flex",
        flexDirection: "column",
        borderRadius: 0,
        overflow: "hidden",
      }}
    >
      <div className="sweep-line" />
      <Box sx={{ p: 1.5 }}>
      <Typography
        variant="subtitle2"
        fontWeight="bold"
        className="hud-title"
        sx={{
          mb: 1,
          display: "flex",
          alignItems: "center",
          gap: 0.5,
          fontSize: 13,
          letterSpacing: "1.5px",
        }}
      >
        <MapIcon sx={{ fontSize: 16, color: "primary.main" }} /> {t("roomZones")}
      </Typography>
      <Stack spacing={0.5}>
        {MONITORED_ROOMS.map((room) => {
          const meta = ROOM_TYPES[room.type];
          const active = selectedId === room.id;
          return (
            <Box
              key={room.id}
              onClick={() => onSelect(room.id)}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                px: 1,
                py: 0.5,
                cursor: "pointer",
                backgroundColor: active ? "rgba(var(--accent-rgb), 0.16)" : "rgba(255,255,255,0.02)",
                border: "1px solid",
                borderColor: active ? "primary.main" : "rgba(255,255,255,0.08)",
                boxShadow: active ? "0 0 12px rgba(var(--accent-rgb), 0.22)" : "none",
                transition: "all 0.2s ease",
                "&:hover": {
                  backgroundColor: "rgba(var(--accent-rgb), 0.1)",
                  borderColor: "rgba(var(--accent-rgb), 0.4)",
                },
              }}
            >
              <Box
                sx={{
                  width: 22,
                  height: 22,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? "primary.main" : "rgba(var(--accent-rgb), 0.25)",
                  boxShadow: active
                    ? "0 0 10px rgba(var(--accent-rgb), 0.45)"
                    : "none",
                  flexShrink: 0,
                  transition: "all 0.2s ease",
                }}
              >
                {ROOM_ICONS[room.type]}
              </Box>
              <Typography variant="body2" sx={{ flexGrow: 1 }} noWrap>
                {room.name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                letterSpacing="0.5px"
              >
                {meta.label}
              </Typography>
            </Box>
          );
        })}
      </Stack>
      <Divider sx={{ my: 1 }} />
      <Typography
        variant="caption"
        color="text.secondary"
        display="flex"
        alignItems="center"
        gap={0.5}
      >
        <TouchAppIcon sx={{ fontSize: 14 }} /> {t("dragRotateClick")}
      </Typography>
      </Box>
    </Paper>
  );
}

function SelectedRoomCard({
  room,
  sensorData,
  tempHistory,
  humHistory,
  gasHistory,
  leds,
  isDay,
}) {
  if (!room) return null;
  return (
    <RoomInfoGraphic
      room={room}
      sensorData={sensorData}
      tempHistory={tempHistory}
      humHistory={humHistory}
      gasHistory={gasHistory}
      leds={leds}
      isDay={isDay}
    />
  );
}

// Rig ซูมกล้อง: เมื่อเลือก CCTV → บินไปอยู่หน้า-ด้านข้างกล้อง (ลานบ้าน) มองตัวกล้อง
// ปิดจอ Monitor → บินกลับมุมมอง overview เดิม
function CameraRig({ focus, controlsRef }) {
  const camera = useThree((s) => s.camera);
  const goalPos = useRef(new THREE.Vector3());
  const goalTarget = useRef(new THREE.Vector3());
  const animTime = useRef(0);

  useEffect(() => {
    if (focus) {
      const c = CCTV_CAMERAS.find((x) => x.id === focus);
      const p = new THREE.Vector3(...c.position);
      const fwd = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw));
      const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
      // ยืนในลานบ้านด้านที่กล้องมองออก (ไม่มีผนัง/เฟอร์นิเจอร์บัง)
      // เอียงด้านข้างนิดๆ ให้เห็นโมเดลกล้องแบบมุม 3/4
      goalPos.current
        .copy(p)
        .addScaledVector(fwd, 2.3)
        .addScaledVector(side, 1.5)
        .setY(p.y + 0.35);
      // เป้าหมาย = ตัวกล้องเอง เพื่อซูมไปที่โมเดลกล้อง
      goalTarget.current.copy(p);
    } else {
      goalPos.current.set(11, 7, 13);
      goalTarget.current.set(0, 0.6, 0);
    }
    animTime.current = 3.0;
  }, [focus]);

  useFrame((_, dt) => {
    if (animTime.current <= 0) return;
    animTime.current -= dt;
    const k = 1 - Math.exp(-dt * 1.6); // ช้าลง นุ่มแบบ cinematic
    camera.position.lerp(goalPos.current, k);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerp(goalTarget.current, k);
      controls.update();
    }
  });

  return null;
}

// อัปเดต shadow map เฉพาะตอนสลับกลางวัน/กลางคืน (isDay) เท่านั้น
// ไม่ผูกกับข้อมูล MQTT/sensorData เพื่อไม่ให้ re-render ถี่แล้วคำนวณเงาซ้ำ
function ShadowController({ isDay }) {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, isDay]);

  return null;
}

export default function OverviewCanvas({
  leds,
  sensorData,
  tempHistory = [],
  humHistory = [],
  gasHistory = [],
  pmHistory = [],
  pzemHistory = [],
  autoRotate = false,
  isDay = true,
  skyProgress = 0.42,
  onRoomSelect,
  onOpenEnergy,
  cctvConnected = false,
  connected = false,
  alertLogs,
  onAcknowledgeAlerts,
  onDeleteAlertLog,
}) {
  const [selectedId, setSelectedId] = useState("master");
  const [cctvId, setCctvId] = useState(null);
  const controlsRef = useRef(null);

  const cctvCam = useMemo(
    () => CCTV_CAMERAS.find((c) => c.id === cctvId),
    [cctvId]
  );

  const selectedRoom = useMemo(
    () => MONITORED_ROOMS.find((r) => r.id === selectedId),
    [selectedId]
  );

  const handleSelect = (id) => {
    setSelectedId(id);
    const room = MONITORED_ROOMS.find((r) => r.id === id);
    if (room) pushAudit("ROOM", `Selected ${room.name}`);
  };

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
      }}
    >
      <Canvas
        shadows="basic"
        dpr={CANVAS_DPR}
        gl={CANVAS_GL}
        camera={CANVAS_CAMERA}
        onCreated={({ gl }) => {
          gl.shadowMap.type = THREE.PCFShadowMap;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = isDay ? 1.05 : 0.96;
          gl.shadowMap.autoUpdate = false;
        }}
      >
        <color attach="background" args={[isDay ? "#0d0d10" : "#0b0b0f"]} />
        <OrbitControls
          ref={controlsRef}
          target={[0, 0.6, 0]}
          enableDamping
          autoRotate={autoRotate && !cctvId}
          autoRotateSpeed={1}
          minDistance={cctvId ? 1.2 : 6}
          maxDistance={50}
          maxPolarAngle={Math.PI / 2 - 0.03}
        />
        <CameraRig focus={cctvId} controlsRef={controlsRef} />
        <ShadowController isDay={isDay} />
        <HouseOverview
          selectedId={selectedId}
          onRoomSelect={onRoomSelect}
          onSelect={handleSelect}
          leds={leds}
          sensorData={sensorData}
          isDay={isDay}
          skyProgress={skyProgress}
          onCctvSelect={setCctvId}
          selectedCctvId={cctvId}
        />
      </Canvas>

      <Box
        sx={{
          position: "absolute",
          top: 76,
          left: 16,
          bottom: 16,
          width: 250,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 1.5,
          overflowY: "auto",
          zIndex: 10,
        }}
      >
        <RoomLegend selectedId={selectedId} onSelect={handleSelect} />
        <OutdoorPmCard pmHistory={pmHistory} connected={connected} />
              <AlertLogPanel logs={alertLogs} sensorData={sensorData} leds={leds} isDay={isDay} onAcknowledge={onAcknowledgeAlerts} onDelete={onDeleteAlertLog} />
      </Box>

      <Box
        sx={{
          position: "absolute",
          bottom: 12,
          left: { xs: 16, md: 282 },
          right: { xs: 16, md: selectedRoom ? 380 : 16 },
          maxWidth: 780,
          mx: "auto",
          zIndex: 15,
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "minmax(0, 1.35fr) minmax(310px, 0.9fr)",
          },
          gap: 1.2,
          alignItems: "stretch",
        }}
      >
        <RoomClimateScatter
          sensorData={sensorData}
          tempHistory={tempHistory}
          humHistory={humHistory}
        />
        <EnergyMiniCard
          onOpenEnergy={onOpenEnergy}
          pzem={sensorData?.pzem}
          pzemHistory={pzemHistory}
        />
      </Box>

      {selectedRoom && (
        <SelectedRoomCard
          room={selectedRoom}
          sensorData={sensorData}
          tempHistory={tempHistory}
          humHistory={humHistory}
          gasHistory={gasHistory}
          leds={leds}
          isDay={isDay}
        />
      )}

      {/* จอ Monitor ดูภาพ CCTV — เด้งเมื่อกด pin กล้อง */}
      {cctvCam && (
        <CctvMonitor
          camera={cctvCam}
          connected={cctvConnected}
          onClose={() => setCctvId(null)}
          leds={leds}
          sensorData={sensorData}
          isDay={isDay}
        />
      )}
    </Box>
  );
}
