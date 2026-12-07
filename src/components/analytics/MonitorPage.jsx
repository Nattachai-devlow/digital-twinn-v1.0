// src/components/analytics/MonitorPage.jsx
// หน้า Environment Monitor แบบแยกแท็บ — เปิดจาก Analytics ด้วย ?view=monitor
import React, { useEffect, useMemo, useState } from "react";
import {
  Paper,
  Box,
  Typography,
  Stack,
  Chip,
  Button,
  Divider,
  Tooltip,
  IconButton,
} from "@mui/material";
import InsightsIcon from "@mui/icons-material/Insights";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Co2Icon from "@mui/icons-material/Co2";
import AirIcon from "@mui/icons-material/Air";
import SettingsInputAntennaIcon from "@mui/icons-material/SettingsInputAntenna";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CloseIcon from "@mui/icons-material/Close";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
} from "recharts";

import MqttControlPanel from "../ui/MqttControlPanel";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import { DEFAULT_STREAM_CAMS, STREAM_CAMS_STORAGE_KEY } from "../../config/cctvConfig";

const TEMP_COLOR = "#ff4d5a";
const HUM_COLOR = "#38bdf8";
const GAS_COLOR = "#f59e0b";
const PM25_COLOR = "#f59e0b";
const PM10_COLOR = "#38bdf8";

const TOOLTIP_STYLE = {
  fontSize: "11px",
  borderRadius: 0,
  backgroundColor: "rgba(12, 12, 14, 0.96)",
  color: "#f5f5f5",
  border: "1px solid rgba(var(--accent-rgb), 0.55)",
  boxShadow: "0 0 12px rgba(var(--accent-rgb), 0.25)",
};

const clockFmt = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const toNum = (v) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

function withAlpha(hex, alpha) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function aggregateRoomHistory(rooms, field) {
  const buckets = new Map();
  Object.values(rooms || {}).forEach((room) => {
    const hist = field === "temp" ? room.tempHistory : room.humHistory;
    (Array.isArray(hist) ? hist : []).forEach((pt) => {
      const v = toNum(pt.value);
      if (v === null) return;
      const arr = buckets.get(pt.time) || [];
      arr.push(v);
      buckets.set(pt.time, arr);
    });
  });
  return Array.from(buckets.entries())
    .map(([time, arr]) => ({
      time,
      value: +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1),
    }))
    .slice(-15);
}

function averageRoomValue(rooms, field) {
  const fresh = Object.values(rooms || {}).filter((r) => r.hasData);
  if (!fresh.length) return null;
  const total = fresh.reduce((sum, r) => sum + toNum(r[field]), 0);
  return total / fresh.length;
}

function Kpi({ icon, label, value, unit, color, sub }) {
  return (
    <Paper className="hud-frame hud-sweep" elevation={0} sx={{ p: 1.25, borderRadius: 0 }}>
      <div className="sweep-line" />
      <Stack direction="row" alignItems="center" spacing={0.6}>
        <Box sx={{ color, display: "flex" }}>{icon}</Box>
        <Typography
          variant="caption"
          className="hud-title"
          sx={{ fontSize: 10, color }}
        >
          {label}
        </Typography>
      </Stack>
      <Stack direction="row" alignItems="baseline" spacing={0.6} sx={{ mt: 0.6 }}>
        <Typography
          className="data-readout"
          sx={{
            fontSize: 30,
            fontWeight: 800,
            lineHeight: 1,
            color,
            textShadow: `0 0 14px ${withAlpha(color, 0.45)}`,
          }}
        >
          {value === null || value === undefined ? "--" : value}
        </Typography>
        {unit && (
          <Typography variant="caption" sx={{ color: "text.secondary", fontSize: 10 }}>
            {unit}
          </Typography>
        )}
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 9 }}>
        {sub}
      </Typography>
    </Paper>
  );
}

function TrendCard({ title, code, icon, color, data, unit, gradientId, value }) {
  return (
    <Paper className="hud-frame hud-sweep" elevation={0} sx={{ p: 1.25, borderRadius: 0 }}>
      <div className="sweep-line" />
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75 }}>
        <Box sx={{ color, display: "flex" }}>{icon}</Box>
        <Typography variant="caption" className="hud-title" sx={{ fontSize: 11, color, flexGrow: 1 }}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 9 }}>
          {code}
        </Typography>
        <Typography className="data-readout" sx={{ fontSize: 13, fontWeight: 800, color }}>
          {value === null || value === undefined ? "No data" : `${value} ${unit}`}
        </Typography>
      </Stack>
      <Box sx={{ width: "100%", height: 190 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 10, left: -14, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.5} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={withAlpha(color, 0.14)}
            />
            <XAxis
              dataKey="time"
              tick={{ fontSize: 9, fill: "#8a8a8a" }}
              stroke={withAlpha(color, 0.25)}
              interval="preserveStartEnd"
              minTickGap={32}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 9, fill: "#8a8a8a" }}
              width={42}
              stroke={withAlpha(color, 0.25)}
            />
            <ReTooltip contentStyle={TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="value"
              name={title}
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{ r: 4, fill: color, stroke: "#0a0a0a" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}

function PmTrendCard({ data, pm25, pm10 }) {
  return (
    <Paper className="hud-frame hud-sweep" elevation={0} sx={{ p: 1.25, borderRadius: 0 }}>
      <div className="sweep-line" />
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75 }}>
        <AirIcon sx={{ fontSize: 16, color: PM25_COLOR }} />
        <Typography variant="caption" className="hud-title" sx={{ fontSize: 11, color: PM25_COLOR, flexGrow: 1 }}>
          OUTDOOR PM
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 9 }}>
          PM2.5 / PM10
        </Typography>
      </Stack>
      {data.length === 0 ? (
        <Box
          sx={{
            height: 190,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "1px dashed rgba(var(--accent-rgb),0.25)",
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
            No data
          </Typography>
        </Box>
      ) : (
        <Box sx={{ width: "100%", height: 190 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 10, left: -14, bottom: 0 }}>
              <defs>
                <linearGradient id="mon-pm25" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={PM25_COLOR} stopOpacity={0.5} />
                  <stop offset="100%" stopColor={PM25_COLOR} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="mon-pm10" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={PM10_COLOR} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={PM10_COLOR} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="time" tick={{ fontSize: 9, fill: "#8a8a8a" }} stroke="rgba(255,255,255,0.2)" minTickGap={32} />
              <YAxis domain={[0, "auto"]} tick={{ fontSize: 9, fill: "#8a8a8a" }} width={42} stroke="rgba(255,255,255,0.2)" />
              <ReTooltip contentStyle={TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="pm10" name="PM10" stroke={PM10_COLOR} strokeWidth={1.6} fill="url(#mon-pm10)" dot={false} connectNulls isAnimationActive={false} />
              <Area type="monotone" dataKey="pm25" name="PM2.5" stroke={PM25_COLOR} strokeWidth={2} fill="url(#mon-pm25)" dot={false} connectNulls isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Box>
      )}
      <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
        <Typography variant="caption" sx={{ fontSize: 9, color: PM25_COLOR }}>
          PM2.5 {pm25 === null ? "No data" : pm25}
        </Typography>
        <Typography variant="caption" sx={{ fontSize: 9, color: PM10_COLOR }}>
          PM10 {pm10 === null ? "No data" : pm10}
        </Typography>
      </Stack>
    </Paper>
  );
}

function loadStreamCams() {
  try {
    const raw = localStorage.getItem(STREAM_CAMS_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : null;
    if (Array.isArray(arr) && arr.length) {
      const byId = new Map(arr.map((c) => [c.id, c]));
      return DEFAULT_STREAM_CAMS.map((d) => ({ ...d, ...(byId.get(d.id) || {}) }));
    }
  } catch {}
  return DEFAULT_STREAM_CAMS;
}

export default function MonitorPage({
  sensorData,
  gasHistory = [],
  pmHistory = [],
  connected = false,
  mqtt,
  onExit,
}) {
  const [showConfig, setShowConfig] = useState(false);
  const [clock, setClock] = useState(() => clockFmt.format(new Date()));
  const [cams, setCams] = useState(loadStreamCams);
  const [selectedCamId, setSelectedCamId] = useState(() => loadStreamCams()[0]?.id || "stream-cam1");

  useEffect(() => {
    const id = setInterval(() => setClock(clockFmt.format(new Date())), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    localStorage.setItem(STREAM_CAMS_STORAGE_KEY, JSON.stringify(cams));
  }, [cams]);

  const selectedCam = cams.find((c) => c.id === selectedCamId) || cams[0];

  const rooms = useMemo(() => sensorData?.rooms || {}, [sensorData]);
  const temp = averageRoomValue(rooms, "temp");
  const hum = averageRoomValue(rooms, "humidity");
  const gas = toNum(sensorData?.mq2?.ppm);
  const tempSeries = useMemo(() => aggregateRoomHistory(rooms, "temp"), [rooms]);
  const humSeries = useMemo(() => aggregateRoomHistory(rooms, "hum"), [rooms]);

  const pmRows = useMemo(
    () =>
      sensorData?.outdoorPm?.hasData
        ? pmHistory.map((h) => ({
            time: h.time || "--:--",
            pm25: toNum(h.pm25 ?? h.value),
            pm10: toNum(h.pm10),
          }))
        : [],
    [pmHistory, sensorData?.outdoorPm?.hasData]
  );
  const pm25 = useMemo(() => {
    for (let i = pmRows.length - 1; i >= 0; i -= 1) {
      if (pmRows[i].pm25 !== null) return pmRows[i].pm25;
    }
    return null;
  }, [pmRows]);
  const pm10 = useMemo(() => {
    for (let i = pmRows.length - 1; i >= 0; i -= 1) {
      if (pmRows[i].pm10 !== null) return pmRows[i].pm10;
    }
    return null;
  }, [pmRows]);

  return (
    <Box
      className="hud-grid"
      sx={{
        position: "relative",
        inset: 0,
        height: "100%",
        minHeight: 820,
        minWidth: 1440,
        overflow: "auto",
        backgroundColor: "#0b0b0d",
        p: 2,
      }}
    >
      <Paper
        className="hud-frame hud-sweep header-entry"
        elevation={0}
        sx={{ p: 1.5, borderRadius: 0, mb: 2 }}
      >
        <div className="sweep-line" />
        <Stack direction="row" alignItems="center" spacing={1.25} flexWrap="wrap" useFlexGap>
          <InsightsIcon sx={{ fontSize: 24, color: "primary.main" }} />
          <Box sx={{ flexGrow: 1, minWidth: 200 }}>
            <Typography variant="h6" fontWeight={800} letterSpacing="1.5px" className="text-glow-soft">
              ENVIRONMENT MONITOR
            </Typography>
            <Typography variant="caption" color="text.secondary" letterSpacing="0.8px">
              STANDALONE VIEW • Asia/Bangkok • {clock} น.
            </Typography>
          </Box>
          <Chip
            label={connected ? "LIVE TELEMETRY" : "SENSOR STANDBY"}
            size="small"
            sx={{
              height: 22,
              fontSize: 10,
              fontWeight: 800,
              color: "#0a0a0a",
              backgroundColor: connected ? "#10b981" : "#a3a3a3",
              "& .MuiChip-label": { px: 1 },
            }}
          />
          <Button
            variant="outlined"
            size="small"
            startIcon={<SettingsInputAntennaIcon />}
            onClick={() => setShowConfig(true)}
            className="btn-glow-outlined"
            sx={{ borderRadius: 0, textTransform: "none", fontWeight: 700 }}
          >
            MQTT
          </Button>
          {onExit && (
            <Tooltip title="กลับไปหน้า Analytics">
              <IconButton
                size="small"
                onClick={onExit}
                sx={{
                  color: "primary.light",
                  border: "1px solid rgba(var(--accent-rgb),0.5)",
                  borderRadius: 0,
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Paper>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Kpi
          icon={<ThermostatIcon sx={{ fontSize: 16 }} />}
          label="TEMPERATURE"
          value={temp === null ? "No data" : temp.toFixed(1)}
          unit="°C"
          color={TEMP_COLOR}
          sub="DHT22 • average of rooms"
        />
        <Kpi
          icon={<WaterDropIcon sx={{ fontSize: 16 }} />}
          label="HUMIDITY"
          value={hum === null ? "No data" : hum.toFixed(1)}
          unit="%"
          color={HUM_COLOR}
          sub="DHT22 • average of rooms"
        />
        <Kpi
          icon={<Co2Icon sx={{ fontSize: 16 }} />}
          label="GAS / SMOKE"
          value={gas === null ? "--" : gas.toFixed(0)}
          unit="ppm"
          color={GAS_COLOR}
          sub="MQ-2 • kitchen"
        />
        <Kpi
          icon={<AirIcon sx={{ fontSize: 16 }} />}
          label="PM2.5 OUTDOOR"
          value={pm25 === null ? "No data" : pm25}
          unit="µg/m³"
          color={PM25_COLOR}
          sub="home/sensor/pm25"
        />
        <Kpi
          icon={<AirIcon sx={{ fontSize: 16 }} />}
          label="PM10 OUTDOOR"
          value={pm10 === null ? "No data" : pm10}
          unit="µg/m³"
          color={PM10_COLOR}
          sub="home/sensor/pm10"
        />
        <Kpi
          icon={<OpenInNewIcon sx={{ fontSize: 16 }} />}
          label="LINK STATUS"
          value={connected ? "LIVE" : "STBY"}
          color={connected ? "#10b981" : "#a3a3a3"}
          sub="MQTT / Sensors"
        />
      </Box>

      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
        <Divider sx={{ flexGrow: 1, borderColor: "rgba(var(--accent-rgb),0.25)" }} />
        <Typography variant="caption" className="hud-title" sx={{ fontSize: 11 }}>
          TELEMETRY TRENDS
        </Typography>
        <Divider sx={{ flexGrow: 1, borderColor: "rgba(var(--accent-rgb),0.25)" }} />
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          gap: 1.5,
        }}
      >
        <TrendCard
          title="TEMPERATURE TREND"
          code="DHT22"
          icon={<ThermostatIcon sx={{ fontSize: 16 }} />}
          color={TEMP_COLOR}
          data={tempSeries}
          unit="°C"
          gradientId="mon-temp"
          value={temp === null ? null : temp.toFixed(1)}
        />
        <TrendCard
          title="HUMIDITY TREND"
          code="DHT22"
          icon={<WaterDropIcon sx={{ fontSize: 16 }} />}
          color={HUM_COLOR}
          data={humSeries}
          unit="%"
          gradientId="mon-hum"
          value={hum === null ? null : hum.toFixed(1)}
        />
        <TrendCard
          title="GAS / SMOKE TREND"
          code="MQ-2"
          icon={<Co2Icon sx={{ fontSize: 16 }} />}
          color={GAS_COLOR}
          data={gasHistory}
          unit="ppm"
          gradientId="mon-gas"
          value={gas === null ? null : gas.toFixed(0)}
        />
        <PmTrendCard data={pmRows} pm25={pm25} pm10={pm10} />
      </Box>

      <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 2, mb: 1 }}>
        <Divider sx={{ flexGrow: 1, borderColor: "rgba(var(--accent-rgb),0.25)" }} />
        <Typography variant="caption" className="hud-title" sx={{ fontSize: 11 }}>
          CCTV LIVE STREAMS
        </Typography>
        <Divider sx={{ flexGrow: 1, borderColor: "rgba(var(--accent-rgb),0.25)" }} />
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "280px minmax(0, 1fr)" },
          gap: 1.5,
          mb: 2,
        }}
      >
        <Paper className="hud-frame hud-sweep" elevation={0} sx={{ p: 1.25, borderRadius: 0 }}>
          <div className="sweep-line" />
          <Typography variant="caption" className="hud-title" sx={{ fontSize: 11, mb: 1, display: "flex" }}>
            CAMERA LIST
          </Typography>
          <Stack spacing={0.75}>
            {cams.map((cam) => {
              const active = cam.id === selectedCam?.id;
              return (
                <Box
                  key={cam.id}
                  onClick={() => setSelectedCamId(cam.id)}
                  sx={{
                    px: 1,
                    py: 0.9,
                    cursor: "pointer",
                    border: "1px solid",
                    borderColor: active ? "primary.main" : "rgba(255,255,255,0.12)",
                    backgroundColor: active ? "rgba(var(--accent-rgb), 0.12)" : "rgba(255,255,255,0.02)",
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography sx={{ fontSize: 10, fontWeight: 800, color: active ? "primary.light" : "#f5f5f5" }} noWrap>
                        {cam.name}
                      </Typography>
                      <Typography sx={{ fontSize: 9, color: "text.secondary", fontFamily: "ui-monospace, Consolas, monospace" }} noWrap>
                        {cam.url}
                      </Typography>
                    </Box>
                    <Chip
                      label={cam.enabled ? "ON" : "OFF"}
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCams((prev) => prev.map((c) => (c.id === cam.id ? { ...c, enabled: !c.enabled } : c)));
                      }}
                      sx={{
                        height: 18,
                        fontSize: 9,
                        fontWeight: 800,
                        color: cam.enabled ? "#0a0a0a" : "text.secondary",
                        backgroundColor: cam.enabled ? "#10b981" : "rgba(255,255,255,0.06)",
                      }}
                    />
                  </Stack>
                </Box>
              );
            })}
          </Stack>
          <Typography variant="caption" sx={{ mt: 1, display: "block", color: "text.secondary", fontSize: 9, lineHeight: 1.5 }}>
            หน้าบ้าน = cam1, หลังบ้าน = cam2 (แสดงภาพอัตโนมัติ).
          </Typography>
        </Paper>

        <Paper className="hud-frame hud-sweep" elevation={0} sx={{ borderRadius: 0, overflow: "hidden" }}>
          <div className="sweep-line" />
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ px: 1.25, py: 0.75, borderBottom: "1px solid rgba(var(--accent-rgb),0.25)" }}
          >
            <VideocamIcon sx={{ fontSize: 16, color: selectedCam?.enabled ? "primary.light" : "text.disabled" }} />
            <Typography variant="caption" sx={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.8px", flexGrow: 1 }} noWrap>
              {selectedCam?.name || "CAMERA"}
            </Typography>
            <Typography sx={{ fontSize: 9, color: "text.secondary", fontFamily: "ui-monospace, Consolas, monospace" }} noWrap>
              {selectedCam?.url}
            </Typography>
            <Chip
              label={selectedCam?.enabled ? "LIVE" : "OFFLINE"}
              size="small"
              sx={{
                height: 18,
                fontSize: 9,
                fontWeight: 800,
                color: "#fff",
                backgroundColor: selectedCam?.enabled ? "var(--accent)" : "#4b5563",
              }}
            />
          </Stack>
          <Box sx={{ position: "relative", width: "100%", aspectRatio: "16 / 9", backgroundColor: "#050505" }}>
            {selectedCam?.enabled ? (
              <Box
                component="iframe"
                title={selectedCam.name}
                src={selectedCam.url}
                sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, backgroundColor: "#000" }}
                allow="autoplay; fullscreen"
              />
            ) : (
              <Stack
                alignItems="center"
                justifyContent="center"
                spacing={1}
                sx={{ position: "absolute", inset: 0, color: "text.secondary" }}
              >
                <VideocamOffIcon sx={{ fontSize: 36, color: "#6b7280" }} />
                <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: "1px" }}>STREAM DISABLED</Typography>
                <Typography sx={{ fontSize: 9, fontFamily: "ui-monospace, Consolas, monospace" }}>{selectedCam?.url}</Typography>
              </Stack>
            )}
          </Box>
        </Paper>
      </Box>

      {showConfig && mqtt && (
        <MqttControlPanel
          broker={mqtt.broker}
          setBroker={mqtt.setBroker}
          port={mqtt.port}
          setPort={mqtt.setPort}
          username={mqtt.username}
          setUsername={mqtt.setUsername}
          password={mqtt.password}
          setPassword={mqtt.setPassword}
          showPassword={mqtt.showPassword}
          setShowPassword={mqtt.setShowPassword}
          isConnected={mqtt.isConnected}
          connecting={mqtt.connecting}
          hasWokwiResponded={mqtt.hasWokwiResponded}
          onToggleConnect={mqtt.toggleMQTTConnection}
          systemInfo={mqtt.systemInfo}
          showNetworkInfo={mqtt.showNetworkInfo}
          setShowNetworkInfo={mqtt.setShowNetworkInfo}
          onClose={() => setShowConfig(false)}
        />
      )}
    </Box>
  );
}
