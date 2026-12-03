// src/components/overview/RoomInfoGraphic.jsx
// Info graphic ประจำห้อง: แสดงอุปกรณ์ + กราฟอุณหภูมิ/ความชื้น แยกสีชัดเจนตามธีม
import React, { useMemo } from "react";
import { Paper, Box, Typography, Stack, Divider, Chip } from "@mui/material";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Co2Icon from "@mui/icons-material/Co2";
import SensorsIcon from "@mui/icons-material/Sensors";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import DirectionsRunIcon from "@mui/icons-material/DirectionsRun";
import StraightenIcon from "@mui/icons-material/Straighten";
import SquareFootIcon from "@mui/icons-material/SquareFoot";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import {
  ROOM_TYPES,
  ROOM_DEVICES,
  ROOM_CLIMATE,
  roomBounds,
} from "./floorPlanData";
import { ROOM_ICONS } from "./roomIcons";
import MiniRoomPreview from "./MiniRoomPreview";

const TEMP_COLOR = "#ff4d5a";
const HUM_COLOR = "#38bdf8";
const GAS_COLOR = "#f59e0b";

const TOOLTIP_STYLE = {
  fontSize: "11px",
  borderRadius: 0,
  backgroundColor: "rgba(12, 12, 14, 0.96)",
  color: "#f5f5f5",
  border: "1px solid rgba(225, 29, 46, 0.55)",
  boxShadow: "0 0 12px rgba(225, 29, 46, 0.25)",
};

const DEVICE_ICONS = {
  thermostat: <ThermostatIcon sx={{ fontSize: 14 }} />,
  water: <WaterDropIcon sx={{ fontSize: 14 }} />,
  gas: <Co2Icon sx={{ fontSize: 14 }} />,
  motion: <DirectionsRunIcon sx={{ fontSize: 14 }} />,
  distance: <StraightenIcon sx={{ fontSize: 14 }} />,
  light: <LightbulbIcon sx={{ fontSize: 14 }} />,
  sensor: <SensorsIcon sx={{ fontSize: 14 }} />,
};

function withAlpha(hex, alpha) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const toNum = (v) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

function synthSeries(base, amp, seed, count = 18) {
  const out = [];
  const now = Date.now();
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now - i * 60000);
    const label = `${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
    const wave =
      Math.sin((i + seed) * 0.65) * amp +
      Math.sin((i + seed) * 0.21) * amp * 0.6;
    out.push({ time: label, value: +(base + wave).toFixed(1) });
  }
  return out;
}

function offsetSeries(history, offset) {
  return history
    .map((h) => {
      const v = toNum(h.value);
      if (v === null) return null;
      return { time: h.time, value: +(v + offset).toFixed(1) };
    })
    .filter(Boolean);
}

function tempStatus(v, [min, max]) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v < min) return { label: "COOL", color: "#38bdf8" };
  if (v > max) return { label: "HOT", color: "#f59e0b" };
  return { label: "COMFORT", color: "#10b981" };
}

function humStatus(v, [min, max]) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v < min) return { label: "DRY", color: "#f59e0b" };
  if (v > max) return { label: "HUMID", color: "#38bdf8" };
  return { label: "COMFORT", color: "#10b981" };
}

function gasStatus(v) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v > 1000) return { label: "ALERT", color: "#ef4444" };
  if (v > 600) return { label: "ELEVATED", color: "#f59e0b" };
  return { label: "NORMAL", color: "#10b981" };
}

// แถบ gauge: แสดงตำแหน่งค่าปัจจุบันเทียบช่วงที่เหมาะสม
function Gauge({ value, range, color }) {
  const [min, max] = range;
  const span = Math.max(max - min, 1);
  const scaleMin = min - span * 0.9;
  const scaleMax = max + span * 0.9;
  const total = scaleMax - scaleMin;
  const bandLeft = ((min - scaleMin) / total) * 100;
  const bandWidth = ((max - min) / total) * 100;
  const marker =
    value === null
      ? null
      : Math.min(100, Math.max(0, ((value - scaleMin) / total) * 100));

  return (
    <Box
      sx={{
        position: "relative",
        height: 6,
        mt: 1,
        backgroundColor: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${bandLeft}%`,
          width: `${bandWidth}%`,
          background: `linear-gradient(90deg, ${withAlpha(
            color,
            0.15
          )}, ${withAlpha(color, 0.4)})`,
          borderLeft: `1px solid ${withAlpha(color, 0.7)}`,
          borderRight: `1px solid ${withAlpha(color, 0.7)}`,
        }}
      />
      {marker !== null && (
        <Box
          sx={{
            position: "absolute",
            top: -3,
            bottom: -3,
            left: `${marker}%`,
            width: 3,
            marginLeft: "-1.5px",
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}`,
          }}
        />
      )}
    </Box>
  );
}

function ClimateBlock({
  title,
  icon,
  color,
  unit,
  value,
  series,
  status,
  range,
  gradientId,
  decimals = 1,
}) {
  const [min, max] = range;

  return (
    <Box
      sx={{
        position: "relative",
        p: 1.25,
        border: `1px solid ${withAlpha(color, 0.45)}`,
        background: `linear-gradient(150deg, ${withAlpha(
          color,
          0.12
        )} 0%, rgba(10, 10, 12, 0.55) 65%)`,
        boxShadow: `inset 0 0 18px ${withAlpha(color, 0.06)}`,
        "&::before": {
          content: '""',
          position: "absolute",
          top: 0,
          left: 0,
          width: 10,
          height: 10,
          borderTop: `2px solid ${color}`,
          borderLeft: `2px solid ${color}`,
        },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={1}
      >
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <Box sx={{ color, display: "flex" }}>{icon}</Box>
          <Typography
            variant="caption"
            fontWeight="bold"
            letterSpacing="1px"
            sx={{ color }}
          >
            {title}
          </Typography>
        </Stack>
        <Chip
          label={status.label}
          size="small"
          sx={{
            height: 18,
            fontSize: 9,
            fontWeight: 800,
            letterSpacing: "0.6px",
            color: "#0a0a0a",
            backgroundColor: status.color,
            "& .MuiChip-label": { px: 0.75 },
          }}
        />
      </Stack>

      <Stack
        direction="row"
        alignItems="baseline"
        spacing={0.5}
        sx={{ mt: 0.5 }}
      >
        <Typography
          className="data-readout"
          sx={{
            fontSize: 26,
            fontWeight: 800,
            lineHeight: 1,
            color,
            textShadow: `0 0 12px ${withAlpha(color, 0.5)}`,
          }}
        >
          {value === null ? "--" : value.toFixed(decimals)}
        </Typography>
        <Typography variant="caption" sx={{ color: withAlpha(color, 0.9) }}>
          {unit}
        </Typography>
      </Stack>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontSize: 9, letterSpacing: "0.5px" }}
      >
        OPTIMAL {min}–{max} {unit}
      </Typography>

      <Gauge value={value} range={range} color={color} />

      <Box sx={{ width: "100%", height: 72, mt: 0.75 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={series}
            margin={{ top: 4, right: 6, left: -26, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.55} />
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
              minTickGap={28}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 9, fill: "#8a8a8a" }}
              width={40}
              stroke={withAlpha(color, 0.25)}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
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
    </Box>
  );
}

export default function RoomInfoGraphic({
  room,
  sensorData,
  tempHistory = [],
  humHistory = [],
  gasHistory = [],
  leds = {},
  isDay = true,
}) {
  const meta = ROOM_TYPES[room.type];
  const bounds = roomBounds(room);
  const area = bounds.width * bounds.depth;
  const climate = ROOM_CLIMATE[room.id] || ROOM_CLIMATE.living;
  const devices = ROOM_DEVICES[room.id] || [];

  const seed = room.col * 7 + room.row * 3 + 1;

  const liveTempRaw = toNum(sensorData?.dht22?.temp);
  const liveHumRaw = toNum(sensorData?.dht22?.humidity);
  const tempVal =
    liveTempRaw === null ? null : +(liveTempRaw + climate.tempOffset).toFixed(1);
  const humVal =
    liveHumRaw === null ? null : +(liveHumRaw + climate.humOffset).toFixed(1);
  const gasVal = toNum(sensorData?.mq2?.ppm);

  const tempSeries = useMemo(() => {
    const s = offsetSeries(tempHistory, climate.tempOffset);
    return s.length >= 2 ? s : synthSeries(climate.baseTemp, 0.6, seed);
  }, [tempHistory, climate.tempOffset, climate.baseTemp, seed]);

  const humSeries = useMemo(() => {
    const s = offsetSeries(humHistory, climate.humOffset);
    return s.length >= 2 ? s : synthSeries(climate.baseHum, 2.2, seed + 4);
  }, [humHistory, climate.humOffset, climate.baseHum, seed]);

  const gasSeries = useMemo(() => {
    const s = offsetSeries(gasHistory, 0);
    return s.length >= 2 ? s : synthSeries(420, 90, seed + 9);
  }, [gasHistory, seed]);

  const online = liveTempRaw !== null || liveHumRaw !== null;
  const showGas = room.type === "kitchen";

  return (
    <Paper
      className="hud-frame hud-sweep header-entry"
      elevation={0}
      sx={{
        position: "absolute",
        top: 76,
        right: 16,
        bottom: 16,
        width: 348,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        zIndex: 10,
        borderRadius: 0,
      }}
    >
      <div className="sweep-line" />
      <Box sx={{ p: 2, flexGrow: 1, minHeight: 0, overflowY: "auto" }}>
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <Box
            sx={{
              width: 44,
              height: 44,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              backgroundColor: "rgba(225, 29, 46, 0.18)",
              border: "1px solid rgba(225, 29, 46, 0.55)",
              boxShadow: "0 0 12px rgba(225, 29, 46, 0.25)",
            }}
          >
            {ROOM_ICONS[room.type]}
          </Box>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="h6" fontWeight="bold" noWrap lineHeight={1.15}>
              {room.name}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              letterSpacing="1px"
            >
              {meta.label}
            </Typography>
          </Box>
        </Stack>

        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          sx={{ mt: 1.25 }}
        >
          <span className={`live-dot${online ? "" : " offline"}`} />
          <Typography
            variant="caption"
            fontWeight="bold"
            letterSpacing="1px"
            sx={{ color: online ? "#ff4d5a" : "#a3a3a3", fontSize: 10 }}
          >
            {online ? "LIVE TELEMETRY" : "SENSOR STANDBY"}
          </Typography>
        </Stack>

        {/* Mini 3D ของห้องที่เลือก — หมุนช้าๆ แบบล็อคมุมมอง */}
        <Box
          key={`preview-${room.id}`}
          className="cctv-scanlines hud-sweep"
          sx={{
            position: "relative",
            width: "100%",
            height: 158,
            mt: 1.25,
            border: "1px solid rgba(225, 29, 46, 0.35)",
            background:
              "radial-gradient(circle at 50% 35%, rgba(225,29,46,0.09), #09090b 72%)",
            overflow: "hidden",
            pointerEvents: "none",
            animation: "fade-in-up 0.35s ease-out",
            "& canvas": { display: "block", pointerEvents: "none" },
          }}
        >
          <div className="sweep-line" />
          <MiniRoomPreview
            room={room}
            leds={leds}
            sensorData={sensorData}
            isDay={isDay}
          />

          <Stack
            direction="row"
            alignItems="center"
            sx={{ position: "absolute", top: 7, left: 20, right: 20 }}
          >
            <Typography
              variant="caption"
              sx={{
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: "1px",
                color: "primary.light",
              }}
            >
              3D PREVIEW
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Typography
              variant="caption"
              noWrap
              sx={{ fontSize: 8.5, letterSpacing: "0.5px", color: "text.secondary" }}
            >
              {meta.label}
            </Typography>
          </Stack>

          <Typography
            variant="caption"
            className="data-readout"
            sx={{
              position: "absolute",
              bottom: 6,
              left: 20,
              fontSize: 8,
              letterSpacing: "0.7px",
              color: "text.disabled",
            }}
          >
            AUTO ORBIT • LOCKED
          </Typography>

          <Box
            sx={{
              position: "absolute",
              top: 4,
              left: 4,
              width: 12,
              height: 12,
              borderTop: "1px solid",
              borderLeft: "1px solid",
              borderColor: "primary.light",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              top: 4,
              right: 4,
              width: 12,
              height: 12,
              borderTop: "1px solid",
              borderRight: "1px solid",
              borderColor: "primary.light",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              bottom: 4,
              left: 4,
              width: 12,
              height: 12,
              borderBottom: "1px solid",
              borderLeft: "1px solid",
              borderColor: "primary.light",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              bottom: 4,
              right: 4,
              width: 12,
              height: 12,
              borderBottom: "1px solid",
              borderRight: "1px solid",
              borderColor: "primary.light",
            }}
          />
        </Box>

        <Divider sx={{ my: 1.5 }} />

        {/* Devices */}
        <Typography
          variant="caption"
          className="hud-title"
          sx={{ fontSize: 11, mb: 1 }}
        >
          Devices
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
          {devices.map((d) => {
            const accent = d.kind === "actuator" ? "#f59e0b" : "#38bdf8";
            return (
              <Box
                key={d.id}
                className="device-chip"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5,
                  px: 0.9,
                  py: 0.5,
                  border: `1px solid ${withAlpha(accent, 0.4)}`,
                  background: withAlpha(accent, 0.1),
                  color: accent,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.3px",
                }}
              >
                {DEVICE_ICONS[d.icon] || DEVICE_ICONS.sensor}
                <span>{d.label}</span>
              </Box>
            );
          })}
        </Box>

        <Divider sx={{ my: 1.5 }} />

        {/* Climate infographic */}
        <Stack spacing={1.25}>
          <ClimateBlock
            title="TEMPERATURE"
            icon={<ThermostatIcon sx={{ fontSize: 15 }} />}
            color={TEMP_COLOR}
            unit="°C"
            value={tempVal}
            series={tempSeries}
            status={tempStatus(tempVal, climate.tempRange)}
            range={climate.tempRange}
            gradientId={`grad-temp-${room.id}`}
          />
          <ClimateBlock
            title="HUMIDITY"
            icon={<WaterDropIcon sx={{ fontSize: 15 }} />}
            color={HUM_COLOR}
            unit="%"
            value={humVal}
            series={humSeries}
            status={humStatus(humVal, climate.humRange)}
            range={climate.humRange}
            gradientId={`grad-hum-${room.id}`}
          />
          {showGas && (
            <ClimateBlock
              title="GAS / SMOKE"
              icon={<Co2Icon sx={{ fontSize: 15 }} />}
              color={GAS_COLOR}
              unit="PPM"
              value={gasVal}
              series={gasSeries}
              status={gasStatus(gasVal)}
              range={[200, 1000]}
              gradientId={`grad-gas-${room.id}`}
              decimals={0}
            />
          )}
        </Stack>

        <Divider sx={{ my: 1.5 }} />

        {/* Details */}
        <Stack direction="row" spacing={1.5}>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <SquareFootIcon sx={{ fontSize: 16, color: "text.secondary" }} />
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                sx={{ fontSize: 9 }}
              >
                SIZE
              </Typography>
              <Typography variant="body2" fontWeight={700} fontSize={12}>
                {bounds.width.toFixed(1)} × {bounds.depth.toFixed(1)} m
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <SensorsIcon sx={{ fontSize: 16, color: "text.secondary" }} />
            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                sx={{ fontSize: 9 }}
              >
                AREA / NODES
              </Typography>
              <Typography variant="body2" fontWeight={700} fontSize={12}>
                {area.toFixed(1)} m² • {devices.length} dev
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Box>
    </Paper>
  );
}
