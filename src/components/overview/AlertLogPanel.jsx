// src/components/overview/AlertLogPanel.jsx
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import { Paper, Box, Typography, Stack, Chip, Divider, Tooltip, IconButton, InputBase, Pagination } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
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
import DoneAllIcon from "@mui/icons-material/DoneAll";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import HouseOverview from "./HouseOverview";
import { ROOMS, roomBounds } from "./floorPlanData";
import { useSettings } from "../../context/SettingsContext";

const ACCENT = "#8f1d26";
const EVENT_PAGE_SIZE = 6;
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
const WARN_COLOR = "#f59e0b";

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
  const total = entries.length;
  return { total, devices };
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

function MinimalAlarmBeacon({ entry, isSelected, showPopover, onSelectBeacon, compact, alertColor, warnColor }) {
  const pulseRef = useRef();
  const travelerRef = useRef();
  const pos = useMemo(() => getEntryWorldPos(entry), [entry]);
  const cat = CATEGORIES[entry?.category] || CATEGORIES.system;
  const room = ROOMS.find((r) => r.id === entry?.roomId);
  const isAlert = entry?.level === "alert";
  const isWarn = entry?.level === "warn";
  const beamHeight = compact ? 2.0 : 2.6;
  const color = isAlert ? alertColor : isWarn ? warnColor : "#7dd3fc";

  useFrame(({ clock }) => {
    if (!isAlert) {
      if (pulseRef.current) {
        pulseRef.current.scale.set(1, 1, 1);
        pulseRef.current.material.opacity = 0.22;
      }
      if (travelerRef.current) {
        travelerRef.current.position.y = beamHeight * 0.5;
        travelerRef.current.material.opacity = 0.35;
      }
      return;
    }
    const t = clock.getElapsedTime();
    if (pulseRef.current) {
      const cycle = (t * 0.9) % 1;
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
          {showPopover ? (
            <Box
              onClick={(e) => e.stopPropagation()}
              sx={{
                mb: 0.45, px: compact ? 0.65 : 0.85, py: compact ? 0.35 : 0.5,
                minWidth: compact ? 104 : 145, maxWidth: compact ? 136 : 185,
                border: "1px solid rgba(255,255,255,0.1)", borderLeft: `2px solid ${color}`,
                backgroundColor: "rgba(10,10,12,0.94)", backdropFilter: "blur(6px)",
                boxShadow: `0 6px 18px rgba(0,0,0,0.7), 0 0 10px ${withAlpha(color, 0.35)}`,
                animation: isAlert ? "alertLabelPulse 1.1s ease-in-out infinite" : "none",
                "@keyframes alertLabelPulse": {
                  "0%,100%": { boxShadow: `0 6px 18px rgba(0,0,0,0.7), 0 0 8px ${withAlpha(color, 0.3)}` },
                  "50%": { boxShadow: `0 6px 20px rgba(0,0,0,0.8), 0 0 22px ${withAlpha(color, 0.85)}` },
                },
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
          ) : (isAlert || isWarn) ? (
            <Box
              sx={{
                mb: 0.4, px: compact ? 0.5 : 0.65, py: compact ? 0.2 : 0.3,
                minWidth: compact ? 82 : 110, maxWidth: compact ? 118 : 158,
                borderLeft: `2px solid ${color}`,
                backgroundColor: "rgba(10,10,12,0.88)", backdropFilter: "blur(4px)",
                boxShadow: `0 4px 12px rgba(0,0,0,0.65), 0 0 8px ${withAlpha(color, 0.3)}`,
                animation: isAlert ? "alertLabelPulse 1.1s ease-in-out infinite" : "none",
                "@keyframes alertLabelPulse": {
                  "0%,100%": { boxShadow: `0 4px 12px rgba(0,0,0,0.65), 0 0 6px ${withAlpha(color, 0.25)}` },
                  "50%": { boxShadow: `0 4px 14px rgba(0,0,0,0.75), 0 0 16px ${withAlpha(color, 0.8)}` },
                },
              }}
            >
              <Stack direction="row" alignItems="center" spacing={0.3}>
                <Box sx={{ color, display: "flex", "& svg": { fontSize: compact ? 8 : 9 } }}>{cat.icon}</Box>
                <Typography noWrap sx={{ fontSize: compact ? 6.5 : 7.5, fontWeight: 800, color, letterSpacing: "0.2px" }}>{entry.device}</Typography>
              </Stack>
              <Typography noWrap sx={{ fontSize: compact ? 7 : 8.2, fontWeight: 700, color: "#f5f5f5" }}>{entry.message}</Typography>
              {entry.reading && <Typography noWrap sx={{ fontSize: compact ? 6.5 : 7.2, fontWeight: 800, color }}>{entry.reading}</Typography>}
            </Box>
          ) : null}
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


function AlertLocationScene({ entries, activeEntry, popoverId, onSelectBeacon, onClearPopover, isDay, compact = false, leds, sensorData, alertColor, warnColor }) {
  const cameraPos = compact ? [46, 38, 46] : [42, 36, 42];
  const cameraFov = compact ? 16 : 15;
  const visibleMarkers = useMemo(() => {
    const rank = { alert: 3, warn: 2, info: 1 };
    const keyOf = (e) => (Array.isArray(e.customPos) ? e.customPos.join(",") : e.roomId || e.id);
    const map = new Map();
    entries.forEach((e) => {
      const key = keyOf(e);
      const cur = map.get(key);
      if (!cur || (rank[e.level] || 0) > (rank[cur.level] || 0)) map.set(key, e);
    });
    if (activeEntry && !map.has(keyOf(activeEntry))) map.set(keyOf(activeEntry), activeEntry);
    return Array.from(map.values());
  }, [entries, activeEntry]);

  return (
    <Canvas dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "low-power", alpha: true }} camera={{ position: cameraPos, fov: cameraFov, near: 0.5, far: 220 }} onPointerMissed={() => onClearPopover?.()} style={{ background: "transparent" }}>
      <ambientLight intensity={isDay ? 0.85 : 0.68} />
      <directionalLight position={[-12, 20, 14]} intensity={isDay ? 0.95 : 0.62} />
      <Suspense fallback={null}>
        <HouseOverview selectedId={activeEntry?.roomId} onRoomSelect={() => {}} onSelect={() => {}} leds={leds || {}} sensorData={sensorData || {}} isDay={isDay} showPins={false} />
        {visibleMarkers.map((item) => (
          <MinimalAlarmBeacon key={item.id} entry={item} isSelected={activeEntry?.id === item.id} showPopover={popoverId === item.id} onSelectBeacon={onSelectBeacon} compact={compact} alertColor={alertColor} warnColor={warnColor} />
        ))}
      </Suspense>
      <OrbitControls makeDefault enablePan={false} enableZoom={false} enableRotate={!compact} minDistance={30} maxDistance={90} maxPolarAngle={Math.PI / 2.25} target={[0, -0.25, 0]} />
    </Canvas>
  );
}

function AlertList({ entries, activeId, onSelect, onDelete, compact = false, alertColor, warnColor, emptyText }) {
  const shown = compact ? entries.slice(0, 3) : entries;
  return (
    <Stack spacing={compact ? 0.35 : 0.55} sx={{ minHeight: 0, overflowY: "auto", pr: 0.2 }}>
      {shown.length === 0 && (
        <Box sx={{ px: 1, py: compact ? 1 : 1.6, textAlign: "center", border: "1px dashed rgba(255,255,255,0.12)", backgroundColor: "rgba(255,255,255,0.015)" }}>
          <Typography sx={{ fontSize: compact ? 7.5 : 9, fontWeight: 700, color: "text.secondary", letterSpacing: "0.3px" }}>{emptyText || "No alerts — all sensors normal"}</Typography>
        </Box>
      )}
      {shown.map((entry) => {
        const cat = CATEGORIES[entry.category] || CATEGORIES.system;
        const room = ROOMS.find((r) => r.id === entry.roomId);
        const active = entry.id === activeId;
        const acknowledged = Boolean(entry.acknowledged);
        const levelColor = entry.level === "alert" ? alertColor : entry.level === "warn" ? warnColor : "#7dd3fc";
        return (
          <Box key={entry.id} onClick={() => onSelect(entry.id)} sx={{ cursor: "pointer", px: compact ? 0.6 : 0.85, py: compact ? 0.35 : 0.55, borderLeft: `2px solid ${active ? levelColor : withAlpha(levelColor, 0.25)}`, backgroundColor: active ? withAlpha(levelColor, 0.1) : "rgba(255,255,255,0.015)", opacity: acknowledged ? 0.62 : 1, "&:hover": { backgroundColor: withAlpha(levelColor, 0.07), "& .alert-del": { opacity: 1 } } }}>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Box sx={{ color: levelColor, display: "flex", flexShrink: 0 }}>{cat.icon}</Box>
              <Typography noWrap sx={{ fontSize: compact ? 8.5 : 10, fontWeight: active ? 700 : 600, color: active ? "#fff" : "#d4d4d8", flexGrow: 1 }}>{entry.message}</Typography>
              {acknowledged && <Typography sx={{ fontSize: 6.5, fontWeight: 900, color: "text.secondary", letterSpacing: "0.4px", flexShrink: 0 }}>ACK</Typography>}
              <Typography className="data-readout" sx={{ fontSize: 7.5, fontWeight: 800, color: levelColor, flexShrink: 0 }}>{entry.time}</Typography>
              {onDelete && (
                <Tooltip title="Delete log">
                  <IconButton className="alert-del" size="small" aria-label="Delete alert log" onClick={(e) => { e.stopPropagation(); onDelete(entry.id); }} sx={{ p: 0.1, flexShrink: 0, opacity: compact ? 0 : 0.55, transition: "opacity 120ms ease", color: "text.disabled", "&:hover": { color: alertColor } }}>
                    <DeleteOutlineIcon sx={{ fontSize: compact ? 10 : 12 }} />
                  </IconButton>
                </Tooltip>
              )}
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

export default function AlertLogPanel({ logs, sensorData, leds, isDay = true, onAcknowledge, onDelete }) {
  const { t, accent } = useSettings();
  const [expanded, setExpanded] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [popoverId, setPopoverId] = useState(null);
  const lastAlertIdRef = useRef(null);
  const entries = useMemo(() => (Array.isArray(logs) ? logs : []), [logs]);
  const summary = useMemo(() => buildAlertSummary(entries), [entries]);
  const active = useMemo(() => getActiveAlert(entries, selectedId), [entries, selectedId]);
  const activeEnv = useMemo(() => getRoomEnvironment(active?.roomId || "kitchen", sensorData), [active?.roomId, sensorData]);
  const alerts = entries.filter((e) => e.level === "alert" && !e.acknowledged).length;
  const acknowledgedAlerts = entries.filter((e) => e.level === "alert" && e.acknowledged).length;
  const warns = entries.filter((e) => e.level === "warn").length;
  const alertColor = accent?.main || ACCENT;

  const handleAcknowledge = (event) => {
    event?.stopPropagation?.();
    if (alerts === 0) return;
    onAcknowledge?.();
  };
  const handleDelete = (id) => {
    if (!id) return;
    onDelete?.(id);
  };

  const [eventQuery, setEventQuery] = useState("");
  const [eventPage, setEventPage] = useState(1);
  const eventEntries = useMemo(() => {
    const q = eventQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => {
      const roomName = ROOMS.find((r) => r.id === entry.roomId)?.name || "";
      return [entry.device, entry.message, entry.detail, entry.reading, entry.category, entry.level, roomName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [entries, eventQuery]);
  const eventTotalPages = Math.max(1, Math.ceil(eventEntries.length / EVENT_PAGE_SIZE));
  const eventCurrentPage = Math.min(eventPage, eventTotalPages);
  const pagedEventEntries = useMemo(
    () => eventEntries.slice((eventCurrentPage - 1) * EVENT_PAGE_SIZE, eventCurrentPage * EVENT_PAGE_SIZE),
    [eventEntries, eventCurrentPage],
  );
  useEffect(() => { setEventPage(1); }, [eventQuery]);

  useEffect(() => { if (active && selectedId !== active.id) setSelectedId(active.id); }, [active, selectedId]);
  useEffect(() => {
    const latestAlert = entries.find((e) => e.level === "alert");
    if (!latestAlert || latestAlert.id === lastAlertIdRef.current) return;
    lastAlertIdRef.current = latestAlert.id;
    setSelectedId(latestAlert.id);
    setPopoverId(latestAlert.id);
  }, [entries]);
  useEffect(() => { if (!expanded) return undefined; const onKey = (e) => { if (e.key === "Escape") setExpanded(false); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [expanded]);

  const handleSelectBeacon = (id) => { setSelectedId(id); setPopoverId((p) => (p === id ? null : id)); };
  const handleSelectListItem = (id) => { setSelectedId(id); setPopoverId(id); };

  return (
    <>
      <Paper className="hud-frame hud-sweep header-entry" elevation={0} sx={{ flex: "0 0 auto", height: 218, display: "flex", flexDirection: "column", borderRadius: 0, overflow: "hidden" }}>
        <div className="sweep-line" />
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ px: 1.15, py: 0.65, flexShrink: 0 }}>
          <NotificationsActiveIcon sx={{ fontSize: 14, color: "primary.main" }} />
          <Typography variant="caption" className="hud-title" noWrap sx={{ fontSize: 10, flexGrow: 1, minWidth: 0 }}>{t("alertRadar")}</Typography>
          {alerts > 0 && <Chip label={`${alerts} ${t("alert")}`} size="small" sx={{ height: 16, fontSize: 8, fontWeight: 900, color: "#fff", backgroundColor: alertColor, "& .MuiChip-label": { px: 0.55 } }} />}
          {onAcknowledge && alerts > 0 && (
            <Tooltip title={t("acknowledge")}>
              <IconButton size="small" aria-label={t("acknowledge")} onClick={handleAcknowledge} sx={{ p: 0.3, color: "#fff", backgroundColor: withAlpha(alertColor, 0.9), border: `1px solid ${withAlpha(alertColor, 0.6)}`, "&:hover": { backgroundColor: alertColor } }}>
                <DoneAllIcon sx={{ fontSize: 12 }} />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={t("expand")}><IconButton size="small" onClick={() => setExpanded(true)} sx={{ p: 0.3, color: "primary.light", border: "1px solid rgba(var(--accent-rgb), 0.4)" }}><OpenInFullIcon sx={{ fontSize: 12 }} /></IconButton></Tooltip>
        </Stack>
        <Divider sx={{ borderColor: "rgba(255,255,255,0.07)" }} />
        <Box sx={{ px: 1, py: 0.65, display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,0.95fr)", gap: 0.75, minHeight: 0, flexGrow: 1 }}>
          <Box sx={{ minHeight: 0, position: "relative", overflow: "hidden", background: "transparent" }}>
            <Box sx={{ position: "absolute", inset: 0 }}>
              <AlertLocationScene entries={entries} activeEntry={active} popoverId={popoverId} onSelectBeacon={handleSelectBeacon} onClearPopover={() => setPopoverId(null)} isDay={isDay} compact leds={leds} sensorData={sensorData} alertColor={alertColor} warnColor={WARN_COLOR} />
            </Box>
          </Box>
          <Box sx={{ minHeight: 0, display: "flex", flexDirection: "column", gap: 0.45 }}>
            <Stack direction="row" spacing={0.75} sx={{ flexShrink: 0 }}>
              {[
                { key: "alert", label: t("alert"), value: alerts, tone: alertColor, icon: <WarningAmberIcon sx={{ fontSize: 11 }} /> },
                { key: "warn", label: t("warn"), value: warns, tone: WARN_COLOR, icon: <NotificationsActiveIcon sx={{ fontSize: 11 }} /> },
              ].map((stat) => (
                <Box
                  key={stat.key}
                  sx={{
                    flex: 1,
                    px: 0.85,
                    py: 0.55,
                    border: `1px solid ${withAlpha(stat.tone, 0.2)}`,
                    background: `linear-gradient(160deg, ${withAlpha(stat.tone, 0.1)} 0%, rgba(255,255,255,0.015) 100%)`,
                    position: "relative",
                    overflow: "hidden",
                    transition: "border-color 220ms ease, box-shadow 220ms ease, transform 220ms ease",
                    "&:hover": { borderColor: withAlpha(stat.tone, 0.45), boxShadow: `0 0 18px ${withAlpha(stat.tone, 0.1)}`, transform: "translateY(-1px)" },
                    "@keyframes statPulse": { "0%,100%": { transform: "scale(0.9)", opacity: 0.4 }, "50%": { transform: "scale(1.15)", opacity: 1 } },
                    "@keyframes statDot": { "0%,100%": { opacity: 0.35, transform: "scale(0.8)" }, "50%": { opacity: 1, transform: "scale(1.25)" } },
                    "@keyframes statIn": { from: { opacity: 0, transform: "translateY(6px)" }, to: { opacity: 1, transform: "translateY(0)" } },
                  }}
                >
                  <Box sx={{ position: "absolute", top: 0, left: 0, width: "100%", height: 2, background: `linear-gradient(90deg, ${stat.tone}, transparent)` }} />
                  <Box sx={{ position: "absolute", right: -8, bottom: -10, width: 44, height: 44, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(stat.tone, 0.2)} 0%, transparent 72%)`, animation: "statPulse 2.8s ease-in-out infinite" }} />
                  <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
                    <Stack direction="row" alignItems="center" spacing={0.45}>
                      <Box sx={{ color: stat.tone, display: "flex" }}>{stat.icon}</Box>
                      <Typography sx={{ fontSize: 7, fontWeight: 800, color: "text.secondary", letterSpacing: "0.8px" }}>{stat.label}</Typography>
                    </Stack>
                    <Box sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: stat.tone, boxShadow: `0 0 8px ${withAlpha(stat.tone, 0.9)}`, animation: stat.value > 0 ? "statDot 1.6s ease-in-out infinite" : "none" }} />
                  </Stack>
                  <Typography className="data-readout" sx={{ mt: 0.4, fontSize: 22, fontWeight: 900, lineHeight: 1, color: stat.tone, textShadow: `0 0 16px ${withAlpha(stat.tone, 0.28)}`, animation: "statIn 420ms cubic-bezier(.2,.8,.2,1)" }}>
                    {stat.value}
                  </Typography>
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
            <AlertList entries={entries} activeId={active?.id} onSelect={handleSelectListItem} onDelete={onDelete ? handleDelete : undefined} compact alertColor={alertColor} warnColor={WARN_COLOR} />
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
              {alerts > 0 && <Chip icon={<WarningAmberIcon sx={{ fontSize: 12, color: "#fff" }} />} label={`${alerts} ${t("alert")}`} size="small" sx={{ height: 20, fontSize: 9, fontWeight: 900, color: "#fff", backgroundColor: alertColor }} />}
              {acknowledgedAlerts > 0 && <Chip label={`${acknowledgedAlerts} ACK`} size="small" sx={{ height: 20, fontSize: 8.5, fontWeight: 800, color: "text.secondary", border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "transparent" }} />}
              {onAcknowledge && (
                <Tooltip title={t("acknowledge")}>
                  <span>
                    <IconButton size="small" aria-label={t("acknowledge")} disabled={alerts === 0} onClick={handleAcknowledge} sx={{ color: alerts ? alertColor : "text.disabled", border: "1px solid rgba(255,255,255,0.16)", "&:hover": { borderColor: withAlpha(alertColor, 0.5) } }}>
                      <DoneAllIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
              <Typography sx={{ fontSize: 7.5, fontWeight: 700, color: "text.disabled", letterSpacing: "0.4px" }}>AUTO 1D</Typography>
              <Tooltip title={t("closeEsc")}><IconButton size="small" onClick={() => setExpanded(false)} sx={{ color: "text.secondary", border: "1px solid rgba(255,255,255,0.16)" }}><CloseIcon fontSize="small" /></IconButton></Tooltip>
            </Stack>
            <Box sx={{ flexGrow: 1, minHeight: 0, display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0,1.5fr) minmax(340px,0.9fr)" } }}>
              <Box sx={{ minHeight: { xs: 320, md: 0 }, p: 1.5, borderRight: { md: "1px solid rgba(255,255,255,0.08)" }, borderBottom: { xs: "1px solid rgba(255,255,255,0.08)", md: "none" }, position: "relative" }}>
                <Box sx={{ height: "100%", minHeight: 300, position: "relative", background: "transparent" }}>
                  <AlertLocationScene entries={entries} activeEntry={active} popoverId={popoverId} onSelectBeacon={handleSelectBeacon} onClearPopover={() => setPopoverId(null)} isDay={isDay} leds={leds} sensorData={sensorData} alertColor={alertColor} warnColor={WARN_COLOR} />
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
                <Stack direction="row" spacing={1}>
                  {[
                    { key: "alert", label: t("alerts"), value: alerts, tone: alertColor, icon: <WarningAmberIcon sx={{ fontSize: 14 }} /> },
                    { key: "warn", label: t("warnings"), value: warns, tone: WARN_COLOR, icon: <NotificationsActiveIcon sx={{ fontSize: 14 }} /> },
                  ].map((stat, i) => (
                    <Box
                      key={stat.key}
                      sx={{
                        flex: 1,
                        px: 1.2,
                        py: 1,
                        border: `1px solid ${withAlpha(stat.tone, 0.22)}`,
                        background: `linear-gradient(160deg, ${withAlpha(stat.tone, 0.12)} 0%, rgba(255,255,255,0.015) 100%)`,
                        position: "relative",
                        overflow: "hidden",
                        transition: "transform 220ms ease, border-color 220ms ease, box-shadow 220ms ease",
                        animation: "statCardIn 480ms cubic-bezier(.2,.8,.2,1) both",
                        animationDelay: `${i * 90}ms`,
                        "&:hover": { transform: "translateY(-2px)", borderColor: withAlpha(stat.tone, 0.5), boxShadow: `0 10px 28px rgba(0,0,0,0.35), 0 0 20px ${withAlpha(stat.tone, 0.1)}` },
                        "@keyframes statCardIn": { from: { opacity: 0, transform: "translateY(10px)" }, to: { opacity: 1, transform: "translateY(0)" } },
                        "@keyframes statGlow": { "0%,100%": { opacity: 0.35, transform: "scale(0.85)" }, "50%": { opacity: 1, transform: "scale(1.15)" } },
                      }}
                    >
                      <Box sx={{ position: "absolute", top: 0, left: 0, width: "100%", height: 2, background: `linear-gradient(90deg, ${stat.tone}, transparent 70%)` }} />
                      <Box sx={{ position: "absolute", right: -10, top: -10, width: 56, height: 56, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(stat.tone, 0.2)} 0%, transparent 72%)`, animation: "statGlow 3s ease-in-out infinite" }} />
                      <Stack direction="row" alignItems="center" justifyContent="space-between">
                        <Stack direction="row" alignItems="center" spacing={0.6}>
                          <Box sx={{ width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", color: stat.tone, border: `1px solid ${withAlpha(stat.tone, 0.35)}`, backgroundColor: withAlpha(stat.tone, 0.08) }}>{stat.icon}</Box>
                          <Typography sx={{ fontSize: 8.5, fontWeight: 800, color: "text.secondary", letterSpacing: "0.8px" }}>{stat.label}</Typography>
                        </Stack>
                        <Box sx={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: stat.tone, boxShadow: `0 0 10px ${withAlpha(stat.tone, 0.9)}`, animation: stat.value > 0 ? "statDot 1.4s ease-in-out infinite" : "none", "@keyframes statDot": { "0%,100%": { opacity: 0.35, transform: "scale(0.8)" }, "50%": { opacity: 1, transform: "scale(1.3)" } } }} />
                      </Stack>
                      <Typography className="data-readout" sx={{ mt: 0.9, fontSize: 30, fontWeight: 900, lineHeight: 1, color: stat.tone, textShadow: `0 0 20px ${withAlpha(stat.tone, 0.3)}` }}>
                        {stat.value}
                      </Typography>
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
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography sx={{ fontSize: 8.5, fontWeight: 800, color: "text.secondary", letterSpacing: "0.6px" }}>EVENT LOG ({entries.length})</Typography>
                  <Typography sx={{ fontSize: 7.5, color: "text.disabled" }}>• {t("retention1d")}</Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  <Typography className="data-readout" sx={{ fontSize: 7.5, color: "text.secondary" }}>{eventEntries.length} MATCH</Typography>
                </Stack>
                <InputBase
                  value={eventQuery}
                  onChange={(e) => setEventQuery(e.target.value)}
                  placeholder="Search device / message / room..."
                  startAdornment={<SearchIcon sx={{ fontSize: 13, mr: 0.6, color: "text.disabled" }} />}
                  sx={{
                    px: 0.8, py: 0.25, width: "100%",
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 9, color: "text.primary",
                    border: "1px solid rgba(255,255,255,0.12)", backgroundColor: "rgba(0,0,0,0.35)",
                    "&:focus-within": { borderColor: withAlpha(alertColor, 0.6), boxShadow: `0 0 10px ${withAlpha(alertColor, 0.18)}` },
                  }}
                />
                <Box sx={{ minHeight: 0, flexGrow: 1 }}>
                  <AlertList entries={pagedEventEntries} activeId={active?.id} onSelect={handleSelectListItem} onDelete={onDelete ? handleDelete : undefined} alertColor={alertColor} warnColor={WARN_COLOR} emptyText={eventQuery ? "No log lines match this search." : undefined} />
                </Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexShrink: 0 }}>
                  <Typography sx={{ fontSize: 7.5, color: "text.disabled" }}>{EVENT_PAGE_SIZE} rows / page</Typography>
                  <Pagination
                    size="small"
                    color="primary"
                    count={eventTotalPages}
                    page={eventCurrentPage}
                    onChange={(e, value) => setEventPage(value)}
                    showFirstButton
                    showLastButton
                    siblingCount={0}
                    boundaryCount={1}
                    sx={{
                      "& .MuiPaginationItem-root": { color: "text.secondary", fontSize: 9, minWidth: 20, height: 20, borderRadius: 0 },
                      "& .MuiPaginationItem-root.Mui-selected": { color: "#fff", backgroundColor: withAlpha(alertColor, 0.22), boxShadow: `0 0 8px ${withAlpha(alertColor, 0.3)}` },
                      "& .MuiPaginationItem-root.Mui-selected:hover": { backgroundColor: withAlpha(alertColor, 0.32) },
                    }}
                  />
                </Stack>
              </Box>
            </Box>
          </Paper>
        </Box>,
        document.body
      )}


    </>
  );
}
