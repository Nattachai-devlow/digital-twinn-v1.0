// src/components/overview/AlertLogPanel.jsx
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import { Paper, Box, Typography, Stack, Chip, Divider, Tooltip, IconButton } from "@mui/material";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import AirIcon from "@mui/icons-material/Air";
import BoltIcon from "@mui/icons-material/Bolt";
import VideocamIcon from "@mui/icons-material/Videocam";
import SensorsIcon from "@mui/icons-material/Sensors";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseIcon from "@mui/icons-material/Close";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import HouseOverview from "./HouseOverview";
import { ROOMS, roomBounds } from "./floorPlanData";
import { useSettings } from "../../context/SettingsContext";

const ACCENT = "#8f1d26";
const CATEGORIES = {
  temp: { icon: <ThermostatIcon sx={{ fontSize: 12 }} />, label: "TEMP" },
  hum: { icon: <WaterDropIcon sx={{ fontSize: 12 }} />, label: "HUM" },
  pm: { icon: <AirIcon sx={{ fontSize: 12 }} />, label: "PM2.5" },
  power: { icon: <BoltIcon sx={{ fontSize: 12 }} />, label: "LOAD" },
  cctv: { icon: <VideocamIcon sx={{ fontSize: 12 }} />, label: "CCTV" },
  gas: { icon: <AirIcon sx={{ fontSize: 12 }} />, label: "MQ2" },
  system: { icon: <SensorsIcon sx={{ fontSize: 12 }} />, label: "SYSTEM" },
};

function withAlpha(hex, a) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
const toNum = (v) => { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) ? n : null; };
const fmtTime = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const fmtTimeSec = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
const dateFmt = new Intl.DateTimeFormat("th-TH", { day: "2-digit", month: "short", year: "numeric", calendar: "gregory" });
const fullFmt = new Intl.DateTimeFormat("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", calendar: "gregory" });

function buildDemoLogs(sensorData) {
  const now = Date.now();
  const kitchen = getRoomEnvironment("kitchen", sensorData);
  const bath = getRoomEnvironment("bath", sensorData);
  const master = getRoomEnvironment("master", sensorData);
  const living = getRoomEnvironment("living", sensorData);
  const fmtTemp = (env) =>
    env.hasData ? `${env.temp.toFixed(1)}C` : "No data";
  const fmtHum = (env) =>
    env.hasData ? `${Math.round(env.hum)}%` : "No data";
  const mk = (mins, level, category, roomId, device, message, detail, reading, customPos = null) => {
    const d = new Date(now - mins * 60000);
    return { id: `${category}-${mins}`, time: fmtTime(d), timeSec: fmtTimeSec(d), date: dateFmt.format(d), fullTime: fullFmt.format(d), level, category, roomId, device, message, detail, reading, customPos };
  };
  const mq2 = toNum(sensorData?.mq2?.ppm);
  const mq2Val = mq2 !== null ? Math.round(mq2) : 742;
  return [
    mk(2, "alert", "power", "kitchen", "PZEM-004T", "High electrical load detected", "Main AC load exceeded safe threshold.", "2,850 W"),
    mk(4, "alert", "gas", "kitchen", "MQ-2 - Kitchen", `Gas/smoke level elevated (${mq2Val} ppm)`, "MQ-2 detected elevated combustible gas/smoke concentration in kitchen.", `${mq2Val} ppm`),
    mk(6, "alert", "cctv", "living", "CCTV - Entrance", "Person detected at front zone", "CCTV detected movement at front entrance.", "PERSON", [-5.6, 0.12, 1.2]),
    mk(11, "warn", "pm", "living", "PMS5003", "Outdoor PM2.5 elevated", "Outdoor PM2.5 reading reached 58 ug/m3.", "58 ug/m3", [-6.8, 0.12, -3.2]),
    mk(18, "warn", "temp", "kitchen", "DHT22 #3 - Kitchen", `Kitchen temp (${fmtTemp(kitchen)})`, "Kitchen temperature is above comfort range.", fmtTemp(kitchen)),
    mk(27, "warn", "hum", "bath", "DHT22 #4 - Bathroom", `Bathroom humidity (${fmtHum(bath)})`, "Bathroom humidity is above normal range.", fmtHum(bath)),
    mk(39, "info", "cctv", "master", "CCTV - Rear Yard", "Person detected at rear yard", "CCTV detected movement at rear yard.", "PERSON", [4.8, 0.12, -5.2]),
    mk(52, "info", "temp", "master", "DHT22 #1 - Bedroom", `Bedroom climate (${fmtTemp(master)})`, "Bedroom temperature is within comfort range.", fmtTemp(master)),
    mk(68, "info", "hum", "living", "DHT22 #2 - Living", `Living room DHT22 (${fmtHum(living)})`, "Living room sensor telemetry synced via MQTT.", fmtHum(living)),
  ];
}

function getActiveAlert(entries, selectedId) {
  if (selectedId) { const s = entries.find((e) => e.id === selectedId); if (s) return s; }
  return entries.find((e) => e.level === "alert" || e.level === "warn") || entries[0] || null;
}
function buildAlertSummary(entries) {
  const byDevice = new Map();
  entries.forEach((e) => {
    const dev = e.device || "System";
    const cur = byDevice.get(dev) || { device: dev, total: 0 };
    cur.total += 1;
    byDevice.set(dev, cur);
  });
  const devices = Array.from(byDevice.values()).sort((a, b) => b.total - a.total);
  return { total: entries.length, devices };
}
function getRoomEnvironment(roomId, sensorData) {
  const live = sensorData?.rooms?.[roomId];
  const hasData = Boolean(live?.hasData);
  return {
    temp: hasData ? toNum(live.temp) : null,
    hum: hasData ? toNum(live.humidity) : null,
    hasData,
  };
}
function getEntryWorldPos(entry) {
  if (Array.isArray(entry?.customPos) && entry.customPos.length === 3) return entry.customPos;
  const room = ROOMS.find((r) => r.id === entry?.roomId);
  if (room) { const b = roomBounds(room); return [b.cx, 0.12, b.cz]; }
  return [0, 0.12, 0];
}

function MinimalAlarmBeacon({ entry, isSelected, showPopover, onSelectBeacon, compact }) {
  const pulseRef = useRef();
  const travelerRef = useRef();
  const pos = useMemo(() => getEntryWorldPos(entry), [entry]);
  const cat = CATEGORIES[entry?.category] || CATEGORIES.system;
  const room = ROOMS.find((r) => r.id === entry?.roomId);
  const isCritical = entry?.level === "alert" || entry?.level === "warn";
  const beamHeight = compact ? 2.0 : 2.6;
  const color = ACCENT;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pulseRef.current) {
      const cycle = (t * (isCritical ? 0.9 : 0.55)) % 1;
      pulseRef.current.scale.set(0.7 + cycle * 1.6, 0.7 + cycle * 1.6, 1);
      pulseRef.current.material.opacity = (1 - cycle) * 0.55;
    }
    if (travelerRef.current) {
      const flow = (t * 1.0) % 1;
      travelerRef.current.position.y = flow * beamHeight;
      const fade = Math.sin(flow * Math.PI);
      travelerRef.current.material.opacity = fade * 0.9;
      travelerRef.current.scale.setScalar(0.8 + fade * 0.35);
    }
  });

  return (
    <group position={pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.22, 0.32, 36]} />
        <meshBasicMaterial color={color} transparent opacity={isSelected ? 0.95 : 0.7} />
      </mesh>
      <mesh ref={pulseRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.26, 0.36, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.45} />
      </mesh>
      <Line points={[[0, 0, 0], [0, beamHeight, 0]]} color={color} lineWidth={isSelected ? 1.6 : 1} transparent opacity={isSelected ? 0.7 : 0.35} />
      <mesh ref={travelerRef} position={[0, 0.5, 0]}>
        <sphereGeometry args={[isSelected ? 0.065 : 0.05, 14, 14]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} />
      </mesh>

      <Html position={[0, beamHeight, 0]} center distanceFactor={compact ? 26 : 20} zIndexRange={[100, 0]} style={{ pointerEvents: "auto" }}>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", transform: "translateY(-100%)" }}>
          {showPopover && (
            <Box
              onClick={(e) => e.stopPropagation()}
              sx={{
                mb: 0.45, px: compact ? 0.65 : 0.85, py: compact ? 0.35 : 0.5,
                minWidth: compact ? 104 : 145, maxWidth: compact ? 136 : 185,
                border: "1px solid rgba(255,255,255,0.1)", borderLeft: `2px solid ${color}`,
                backgroundColor: "rgba(10,10,12,0.94)", backdropFilter: "blur(6px)",
                boxShadow: "0 6px 18px rgba(0,0,0,0.7)",
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
                <Stack direction="row" alignItems="center" spacing={0.35}>
                  <Box sx={{ color, display: "flex" }}>{cat.icon}</Box>
                  <Typography sx={{ fontSize: compact ? 7 : 8, fontWeight: 800, color, letterSpacing: "0.3px" }}>{entry.device}</Typography>
                </Stack>
                {entry.reading && <Typography sx={{ fontSize: compact ? 7 : 8, fontWeight: 900, color: "#fff" }}>{entry.reading}</Typography>}
              </Stack>
              <Typography noWrap sx={{ fontSize: compact ? 8 : 9.5, fontWeight: 700, color: "#f5f5f5", mt: 0.15 }}>{entry.message}</Typography>
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.25, pt: 0.2, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                <Typography sx={{ fontSize: compact ? 6.5 : 7.2, color: "text.secondary" }}>{room?.name || "Outdoor"}</Typography>
                <Typography sx={{ fontSize: compact ? 6.5 : 7.2, fontWeight: 700, color }}>{entry.time}</Typography>
              </Stack>
            </Box>
          )}
          <Box
            onClick={(e) => { e.stopPropagation(); onSelectBeacon(entry.id); }}
            sx={{
              width: compact ? 13 : 17, height: compact ? 13 : 17, borderRadius: "50%", cursor: "pointer",
              backgroundColor: isSelected ? color : "rgba(10,10,12,0.9)", border: `1.5px solid ${color}`,
              boxShadow: isSelected ? `0 0 12px ${withAlpha(color, 0.9)}` : `0 0 6px ${withAlpha(color, 0.45)}`,
              display: "flex", alignItems: "center", justifyContent: "center", transition: "all 160ms ease",
              "&:hover": { transform: "scale(1.15)" },
            }}
          >
            <Box sx={{ width: compact ? 4 : 5, height: compact ? 4 : 5, borderRadius: "50%", backgroundColor: isSelected ? "#0a0a0a" : color }} />
          </Box>
        </Box>
      </Html>
    </group>
  );
}


function AlertLocationScene({ entries, activeEntry, popoverId, onSelectBeacon, onClearPopover, isDay, compact = false, leds, sensorData }) {
  const cameraPos = compact ? [46, 38, 46] : [42, 36, 42];
  const cameraFov = compact ? 16 : 15;
  const visibleMarkers = useMemo(() => {
    const map = new Map();
    entries.forEach((e) => { const key = e.customPos ? e.id : e.roomId || e.id; if (!map.has(key)) map.set(key, e); });
    if (activeEntry && !Array.from(map.values()).some((m) => m.id === activeEntry.id)) map.set(activeEntry.id, activeEntry);
    return Array.from(map.values());
  }, [entries, activeEntry]);

  return (
    <Canvas dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "low-power", alpha: true }} camera={{ position: cameraPos, fov: cameraFov, near: 0.5, far: 220 }} onPointerMissed={() => onClearPopover?.()} style={{ background: "transparent" }}>
      <ambientLight intensity={isDay ? 0.85 : 0.68} />
      <directionalLight position={[-12, 20, 14]} intensity={isDay ? 0.95 : 0.62} />
      <Suspense fallback={null}>
        <HouseOverview selectedId={activeEntry?.roomId} onRoomSelect={() => {}} onSelect={() => {}} leds={leds || {}} sensorData={sensorData || {}} isDay={isDay} showPins={false} />
        {visibleMarkers.map((item) => (
          <MinimalAlarmBeacon key={item.id} entry={item} isSelected={activeEntry?.id === item.id} showPopover={popoverId === item.id} onSelectBeacon={onSelectBeacon} compact={compact} />
        ))}
      </Suspense>
      <OrbitControls makeDefault enablePan={false} enableZoom={false} enableRotate={!compact} minDistance={30} maxDistance={90} maxPolarAngle={Math.PI / 2.25} target={[0, -0.25, 0]} />
    </Canvas>
  );
}

function AlertList({ entries, activeId, onSelect, compact = false }) {
  const shown = compact ? entries.slice(0, 3) : entries;
  return (
    <Stack spacing={compact ? 0.35 : 0.55} sx={{ minHeight: 0, overflowY: "auto", pr: 0.2 }}>
      {shown.map((entry) => {
        const cat = CATEGORIES[entry.category] || CATEGORIES.system;
        const room = ROOMS.find((r) => r.id === entry.roomId);
        const active = entry.id === activeId;
        return (
          <Box key={entry.id} onClick={() => onSelect(entry.id)} sx={{ cursor: "pointer", px: compact ? 0.6 : 0.85, py: compact ? 0.35 : 0.55, borderLeft: `2px solid ${active ? ACCENT : withAlpha(ACCENT, 0.25)}`, backgroundColor: active ? withAlpha(ACCENT, 0.1) : "rgba(255,255,255,0.015)", "&:hover": { backgroundColor: withAlpha(ACCENT, 0.07) } }}>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Box sx={{ color: ACCENT, display: "flex", flexShrink: 0 }}>{cat.icon}</Box>
              <Typography noWrap sx={{ fontSize: compact ? 8.5 : 10, fontWeight: active ? 700 : 600, color: active ? "#fff" : "#d4d4d8", flexGrow: 1 }}>{entry.message}</Typography>
              <Typography className="data-readout" sx={{ fontSize: 7.5, fontWeight: 800, color: ACCENT }}>{entry.time}</Typography>
            </Stack>
            <Typography noWrap sx={{ mt: 0.15, pl: 2, fontSize: 7.2, color: "text.secondary" }}>{entry.device} • {room?.name || "Outdoor"}</Typography>
          </Box>
        );
      })}
    </Stack>
  );
}

function DeviceEventBars({ devices, total }) {
  const max = devices[0]?.total || 1;
  return (
    <Stack spacing={0.6}>
      {devices.slice(0, 6).map((d, i) => {
        const pct = Math.max(8, (d.total / max) * 100);
        const share = total ? Math.round((d.total / total) * 100) : 0;
        return (
          <Box key={d.device}>
            <Stack direction="row" alignItems="center" spacing={0.8} sx={{ mb: 0.25 }}>
              <Typography noWrap sx={{ fontSize: 9.5, fontWeight: 600, color: "#e4e4e7", flexGrow: 1 }}>{d.device}</Typography>
              <Typography className="data-readout" sx={{ fontSize: 9, color: "#a1a1aa" }}>{d.total}</Typography>
              <Typography className="data-readout" sx={{ fontSize: 8.5, color: withAlpha(ACCENT, 0.95), minWidth: 30, textAlign: "right" }}>{share}%</Typography>
            </Stack>
            <Box sx={{ height: 5, backgroundColor: "rgba(255,255,255,0.05)", overflow: "hidden", position: "relative" }}>
              <Box sx={{ position: "absolute", inset: 0, background: `linear-gradient(90deg, transparent, ${withAlpha(ACCENT, 0.12)}, transparent)`, backgroundSize: "200% 100%", animation: "barSweep 2.8s linear infinite", "@keyframes barSweep": { "0%": { backgroundPosition: "200% 0" }, "100%": { backgroundPosition: "-200% 0" } } }} />
              <Box sx={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg, ${withAlpha(ACCENT, 0.45)}, ${ACCENT})`, boxShadow: `0 0 12px ${withAlpha(ACCENT, 0.35)}`, transformOrigin: "left center", animation: "alertBarGrow 700ms cubic-bezier(.2,.8,.2,1) both", animationDelay: `${i * 70}ms`, "@keyframes alertBarGrow": { from: { transform: "scaleX(0)", opacity: 0.35 }, to: { transform: "scaleX(1)", opacity: 1 } } }} />
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}

export default function AlertLogPanel({ logs, sensorData, leds, isDay = true }) {
  const { t } = useSettings();
  const [expanded, setExpanded] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [popoverId, setPopoverId] = useState(null);
  const entries = useMemo(() => (Array.isArray(logs) && logs.length ? logs : buildDemoLogs(sensorData)), [logs, sensorData]);
  const summary = useMemo(() => buildAlertSummary(entries), [entries]);
  const active = useMemo(() => getActiveAlert(entries, selectedId), [entries, selectedId]);
  const activeEnv = useMemo(() => getRoomEnvironment(active?.roomId || "kitchen", sensorData), [active?.roomId, sensorData]);
  const alerts = entries.filter((e) => e.level === "alert").length;
  const warns = entries.filter((e) => e.level === "warn").length;

  useEffect(() => { if (active && selectedId !== active.id) setSelectedId(active.id); }, [active, selectedId]);
  useEffect(() => { if (!expanded) return undefined; const onKey = (e) => { if (e.key === "Escape") setExpanded(false); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [expanded]);

  const handleSelectBeacon = (id) => { setSelectedId(id); setPopoverId((p) => (p === id ? null : id)); };
  const handleSelectListItem = (id) => { setSelectedId(id); setPopoverId(id); };

  return (
    <>
      <Paper className="hud-frame hud-sweep header-entry" elevation={0} sx={{ flex: "0 0 auto", height: 218, display: "flex", flexDirection: "column", borderRadius: 0, overflow: "hidden" }}>
        <div className="sweep-line" />
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ px: 1.15, py: 0.65, flexShrink: 0 }}>
          <NotificationsActiveIcon sx={{ fontSize: 14, color: "primary.main" }} />
          <Typography variant="caption" className="hud-title" noWrap sx={{ fontSize: 10, flexGrow: 1 }}>{t("alertRadar")}</Typography>
          <Typography className="data-readout" sx={{ fontSize: 8.5, fontWeight: 700, color: "text.secondary" }}>{summary.total} {t("logs")}</Typography>
          {alerts > 0 && <Chip label={`${alerts} ${t("alert")}`} size="small" sx={{ height: 16, fontSize: 8, fontWeight: 900, color: "#fff", backgroundColor: ACCENT, "& .MuiChip-label": { px: 0.55 } }} />}
          <Tooltip title={t("expand")}><IconButton size="small" onClick={() => setExpanded(true)} sx={{ p: 0.3, color: "primary.light", border: "1px solid rgba(var(--accent-rgb), 0.4)" }}><OpenInFullIcon sx={{ fontSize: 12 }} /></IconButton></Tooltip>
        </Stack>
        <Divider sx={{ borderColor: "rgba(255,255,255,0.07)" }} />
        <Box sx={{ px: 1, py: 0.65, display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,0.95fr)", gap: 0.75, minHeight: 0, flexGrow: 1 }}>
          <Box sx={{ minHeight: 0, position: "relative", overflow: "hidden", background: "transparent" }}>
            <Box sx={{ position: "absolute", inset: 0 }}>
              <AlertLocationScene entries={entries} activeEntry={active} popoverId={popoverId} onSelectBeacon={handleSelectBeacon} onClearPopover={() => setPopoverId(null)} isDay={isDay} compact leds={leds} sensorData={sensorData} />
            </Box>
          </Box>
          <Box sx={{ minHeight: 0, display: "flex", flexDirection: "column", gap: 0.45 }}>
            <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
              {[{ label: t("total"), value: summary.total, tone: "#f5f5f5" }, { label: t("alert"), value: alerts, tone: ACCENT }, { label: t("warn"), value: warns, tone: withAlpha(ACCENT, 0.82) }].map((stat) => (
                <Box key={stat.label} sx={{ flex: 1, px: 0.55, py: 0.35, border: "1px solid rgba(255,255,255,0.07)", background: `linear-gradient(180deg, ${withAlpha(ACCENT, 0.08)}, rgba(255,255,255,0.01))`, position: "relative", overflow: "hidden" }}>
                  <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: `linear-gradient(90deg, transparent, ${withAlpha(ACCENT, 0.75)}, transparent)`, animation: "pulseLine 2.2s ease-in-out infinite", "@keyframes pulseLine": { "0%,100%": { opacity: 0.25 }, "50%": { opacity: 1 } } }} />
                  <Typography sx={{ fontSize: 6.5, fontWeight: 800, color: "text.disabled", letterSpacing: "0.5px" }}>{stat.label}</Typography>
                  <Typography className="data-readout" sx={{ fontSize: 13, fontWeight: 900, lineHeight: 1.1, color: stat.tone, textShadow: stat.label !== "TOTAL" ? `0 0 12px ${withAlpha(ACCENT, 0.35)}` : "none" }}>{stat.value}</Typography>
                </Box>
              ))}
            </Stack>
            <Box sx={{ px: 0.65, py: 0.35, borderLeft: `2px solid ${withAlpha(ACCENT, 0.55)}`, backgroundColor: "rgba(255,255,255,0.015)", flexShrink: 0 }}>
              <Typography noWrap sx={{ fontSize: 7, color: "text.disabled" }}>{ROOMS.find((r) => r.id === active?.roomId)?.name?.toUpperCase() || "ZONE"} • {active?.device}</Typography>
              <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mt: 0.1 }}>
                <Typography className="data-readout" sx={{ fontSize: 9.5, fontWeight: 800, color: "#d4d4d8" }}>{activeEnv.hasData ? `${activeEnv.temp.toFixed(1)}°C` : "No data"}</Typography>
                <Typography className="data-readout" sx={{ fontSize: 9.5, fontWeight: 800, color: "#d4d4d8" }}>{activeEnv.hasData ? `${activeEnv.hum.toFixed(0)}%` : "No data"}</Typography>
                <Typography noWrap sx={{ fontSize: 7.5, color: "text.secondary", flexGrow: 1 }}>{active?.message}</Typography>
              </Stack>
            </Box>
            <AlertList entries={entries} activeId={active?.id} onSelect={handleSelectListItem} compact />
          </Box>
        </Box>
      </Paper>

      {expanded && createPortal(
        <Box onClick={() => setExpanded(false)} sx={{ position: "fixed", inset: 0, zIndex: 2000, backgroundColor: "rgba(4,2,3,0.86)", backdropFilter: "blur(10px)", display: "flex", alignItems: "center", justifyContent: "center", p: { xs: 1.5, md: 3 } }}>
          <Paper onClick={(e) => e.stopPropagation()} className="hud-frame hud-sweep" elevation={0} sx={{ width: "min(1200px, 96vw)", height: "min(760px, 92vh)", borderRadius: 0, display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 70px rgba(0,0,0,0.85)" }}>
            <div className="sweep-line" />
            <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2, py: 1.1, borderBottom: "1px solid rgba(255,255,255,0.08)", flexShrink: 0 }}>
              <NotificationsActiveIcon sx={{ fontSize: 18, color: "primary.main" }} />
              <Typography variant="subtitle2" fontWeight={800} letterSpacing="1.4px">{t("alertLocationMonitor")}</Typography>
              <Box sx={{ flexGrow: 1 }} />
              <Chip label={`${summary.total} ${t("events")}`} size="small" sx={{ height: 20, fontSize: 9, fontWeight: 800, color: "#d4d4d8", border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "transparent" }} />
              {alerts > 0 && <Chip icon={<WarningAmberIcon sx={{ fontSize: 12, color: "#fff" }} />} label={`${alerts} ${t("alert")}`} size="small" sx={{ height: 20, fontSize: 9, fontWeight: 900, color: "#fff", backgroundColor: ACCENT }} />}
              <Tooltip title={t("closeEsc")}><IconButton size="small" onClick={() => setExpanded(false)} sx={{ color: "text.secondary", border: "1px solid rgba(255,255,255,0.16)" }}><CloseIcon fontSize="small" /></IconButton></Tooltip>
            </Stack>
            <Box sx={{ flexGrow: 1, minHeight: 0, display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1.5fr) minmax(340px,0.9fr)" } }}>
              <Box sx={{ minHeight: { xs: 320, md: 0 }, p: 1.5, borderRight: { md: "1px solid rgba(255,255,255,0.08)" }, borderBottom: { xs: "1px solid rgba(255,255,255,0.08)", md: "none" }, position: "relative" }}>
                <Box sx={{ height: "100%", minHeight: 300, position: "relative", background: "transparent" }}>
                  <AlertLocationScene entries={entries} activeEntry={active} popoverId={popoverId} onSelectBeacon={handleSelectBeacon} onClearPopover={() => setPopoverId(null)} isDay={isDay} leds={leds} sensorData={sensorData} />
                  <Box sx={{ position: "absolute", left: 10, bottom: 10, px: 1, py: 0.55, borderLeft: `2px solid ${ACCENT}`, backgroundColor: "rgba(10,10,12,0.86)", backdropFilter: "blur(6px)" }}>
                    <Stack direction="row" spacing={0.6} alignItems="center">
                      <MyLocationIcon sx={{ fontSize: 12, color: ACCENT }} />
                      <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#f5f5f5" }}>{active?.device}</Typography>
                      <Typography sx={{ fontSize: 9, color: "text.secondary" }}>• {ROOMS.find((r) => r.id === active?.roomId)?.name || "Outdoor"}</Typography>
                    </Stack>
                    <Typography sx={{ fontSize: 8.5, color: "text.disabled", mt: 0.2 }}>{active?.fullTime || active?.time}</Typography>
                  </Box>
                </Box>
              </Box>
              <Box sx={{ minHeight: 0, p: 1.5, display: "flex", flexDirection: "column", gap: 1 }}>
                <Stack direction="row" spacing={0.75}>
                  {[{ key: "totalEvents", label: t("totalEvents"), value: summary.total }, { key: "alerts", label: t("alerts"), value: alerts }, { key: "warnings", label: t("warnings"), value: warns }].map((stat) => (
                    <Box key={stat.key} sx={{ flex: 1, p: 0.9, border: "1px solid rgba(255,255,255,0.08)", background: `linear-gradient(180deg, ${withAlpha(ACCENT, 0.1)}, rgba(255,255,255,0.015))`, position: "relative", overflow: "hidden" }}>
                      <Box sx={{ position: "absolute", inset: 0, background: `radial-gradient(circle at top right, ${withAlpha(ACCENT, 0.18)}, transparent 55%)`, pointerEvents: "none" }} />
                      <Typography sx={{ fontSize: 8, fontWeight: 800, color: "text.disabled", letterSpacing: "0.7px" }}>{stat.label}</Typography>
                      <Typography className="data-readout" sx={{ mt: 0.2, fontSize: 24, fontWeight: 900, lineHeight: 1, color: stat.key === "totalEvents" ? "#f5f5f5" : ACCENT, textShadow: `0 0 18px ${withAlpha(ACCENT, 0.28)}` }}>{stat.value}</Typography>
                    </Box>
                  ))}
                </Stack>
                <Box sx={{ p: 0.9, borderLeft: `2px solid ${ACCENT}`, backgroundColor: "rgba(255,255,255,0.02)" }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 700, color: "#f5f5f5" }} noWrap>{active?.message}</Typography>
                  <Typography sx={{ mt: 0.35, fontSize: 10, color: "text.secondary", lineHeight: 1.5 }}>{active?.detail}</Typography>
                </Box>
                <Box sx={{ p: 0.9, border: "1px solid rgba(255,255,255,0.07)", backgroundColor: "rgba(255,255,255,0.015)" }}>
                  <Typography sx={{ fontSize: 8.5, fontWeight: 800, color: "text.secondary", letterSpacing: "0.6px", mb: 0.7 }}>{t("deviceEventTotals")}</Typography>
                  <DeviceEventBars devices={summary.devices} total={summary.total} />
                </Box>
                <Typography sx={{ fontSize: 8.5, fontWeight: 800, color: "text.secondary", letterSpacing: "0.6px" }}>EVENT LOG ({entries.length})</Typography>
                <Box sx={{ minHeight: 0, flexGrow: 1 }}><AlertList entries={entries} activeId={active?.id} onSelect={handleSelectListItem} /></Box>
              </Box>
            </Box>
          </Paper>
        </Box>,
        document.body
      )}
    </>
  );
}
