// src/components/analytics/AnalyticsPage.jsx
import React, { useMemo, useState, useId } from "react";
import {
  Paper,
  Box,
  Typography,
  Stack,
  Divider,
  Chip,
  Button,
  Tooltip as MuiTooltip,
} from "@mui/material";
import InsightsIcon from "@mui/icons-material/Insights";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Co2Icon from "@mui/icons-material/Co2";
import SensorsIcon from "@mui/icons-material/Sensors";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import RouterIcon from "@mui/icons-material/Router";
import GridViewIcon from "@mui/icons-material/GridView";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import AirIcon from "@mui/icons-material/Air";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell,
  ScatterChart,
  Scatter,
  ZAxis,
  LabelList,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
} from "recharts";

import {
  MONITORED_ROOMS,
  ROOMS,
  ROOM_TYPES,
  ROOM_CLIMATE,
  ROOM_DEVICES,
  ROOM_LEDS,
  LED_DEVICES,
  GRID,
  WALL,
  OPENINGS,
  roomBounds,
} from "../overview/floorPlanData";
import { ROOM_ICONS } from "../overview/roomIcons";
import MiniRoomPreview from "../overview/MiniRoomPreview";
import AlertLogPanel from "../overview/AlertLogPanel";
import { PmTrendPanel } from "../overview/OutdoorPmCard";
import AuditLogPanel from "./AuditLogPanel";
import EnergyDiagram from "../energy/EnergyDiagram";
import {
  ENERGY_COLORS,
  buildEnergySeries,
  formatNumber,
  getEnergySnapshot,
} from "../energy/energyData";
import { pushAudit } from "../../hooks/auditLog";
import { useSettings } from "../../context/SettingsContext";

const TEMP_COLOR = "#ff4d5a";
const HUM_COLOR = "#38bdf8";
const GAS_COLOR = "#f59e0b";
const OK_COLOR = "#10b981";
const ALERT_COLOR = "#ef4444";
const WARN_COLOR = "#f59e0b";
const TELEMETRY_GREEN = "#0f7a55";
const TELEMETRY_MINT = "#4ade80";
const TELEMETRY_INK = "#050505";
const HUD_LIGHT = "#e8eaed";
const HUD_WHITE = "#ffffff";

const TOOLTIP_STYLE = {
  fontSize: "11px",
  borderRadius: 0,
  backgroundColor: "rgba(12, 12, 14, 0.96)",
  color: "#f5f5f5",
  border: "1px solid rgba(var(--accent-rgb), 0.55)",
  boxShadow: "0 0 12px rgba(var(--accent-rgb), 0.25)",
};

function withAlpha(hex, alpha) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function ClimateDot({ cx, cy, payload }) {
  if (cx == null || cy == null || !payload) return null;
  const color = payload.color || TEMP_COLOR;
  return (
    <g style={{ cursor: "pointer", pointerEvents: "auto" }}>
      <circle cx={cx} cy={cy} r={12} fill="transparent" />
      <circle cx={cx} cy={cy} r={8} fill={color} fillOpacity={0.18} />
      <circle
        cx={cx}
        cy={cy}
        r={4.5}
        fill={color}
        stroke="#0a0a0c"
        strokeWidth={1.2}
      />
    </g>
  );
}

function ClimatePointTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload || {};
  const color = d.color || TEMP_COLOR;
  return (
    <Paper
      elevation={0}
      className="hud-frame"
      sx={{ borderRadius: 0, px: 1.25, py: 1, minWidth: 132 }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.75}
        sx={{ mb: 0.75 }}
      >
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: color,
            boxShadow: `0 0 8px ${withAlpha(color, 0.8)}`,
          }}
        />
        <Typography
          variant="caption"
          sx={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.6px" }}
        >
          {d.name || "ROOM"}
        </Typography>
      </Stack>
      <Divider sx={{ borderColor: "rgba(255,255,255,0.08)", mb: 0.75 }} />
      <Stack
        direction="row"
        justifyContent="space-between"
        sx={{ fontSize: 10 }}
      >
        <Typography variant="caption" sx={{ fontSize: 9, color: TEMP_COLOR }}>
          TEMP
        </Typography>
        <Typography
          variant="caption"
          className="data-readout"
          sx={{ fontSize: 10, fontWeight: 800 }}
        >
          {d.temp == null ? "No data" : `${Number(d.temp).toFixed(1)} °C`}
        </Typography>
      </Stack>
      <Stack
        direction="row"
        justifyContent="space-between"
        sx={{ fontSize: 10 }}
      >
        <Typography variant="caption" sx={{ fontSize: 9, color: HUM_COLOR }}>
          HUMID
        </Typography>
        <Typography
          variant="caption"
          className="data-readout"
          sx={{ fontSize: 10, fontWeight: 800 }}
        >
          {d.hum == null ? "No data" : `${Number(d.hum).toFixed(1)} %`}
        </Typography>
      </Stack>
    </Paper>
  );
}

function EnergyMetric({ label, value, unit, color }) {
  return (
    <Box
      sx={{
        minWidth: 0,
        px: 0.75,
        py: 0.5,
        borderLeft: `2px solid ${color}`,
        backgroundColor: withAlpha(color, 0.06),
      }}
    >
      <Typography
        variant="caption"
        sx={{
          fontSize: 8,
          fontWeight: 800,
          letterSpacing: "0.6px",
          color: "text.secondary",
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="caption"
        className="data-readout"
        sx={{
          display: "block",
          fontSize: 12,
          fontWeight: 800,
          color,
          whiteSpace: "nowrap",
        }}
      >
        {value}
        {value === "No data" ? null : (
          <Box component="span" sx={{ fontSize: 8, color: "text.secondary" }}>
            {" "}
            {unit}
          </Box>
        )}
      </Typography>
    </Box>
  );
}

function EnergyPanel({ sensorData, pzemHistory = [] }) {
  const { t } = useSettings();
  const snapshot = useMemo(
    () => getEnergySnapshot(sensorData?.pzem),
    [sensorData?.pzem],
  );
  const series = useMemo(
    () => buildEnergySeries(pzemHistory, 14),
    [pzemHistory],
  );
  const pzem = snapshot.pzem;

  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: "100%",
        p: 1.25,
      }}
    >
      <div className="sweep-line" />
      <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 1 }}>
        <ElectricMeterIcon sx={{ fontSize: 16, color: "primary.main" }} />
        <Typography
          variant="caption"
          className="hud-title"
          sx={{ fontSize: 11, flexGrow: 1 }}
        >
          {t("energyFlow")} · PZEM AC
        </Typography>
        <Chip
          label={snapshot.hasData ? "LIVE" : "NO DATA"}
          size="small"
          sx={{
            height: 18,
            fontSize: 8,
            fontWeight: 800,
            color: snapshot.hasData ? OK_COLOR : "#a3a3a3",
            backgroundColor: withAlpha(
              snapshot.hasData ? OK_COLOR : "#a3a3a3",
              0.12,
            ),
            border: `1px solid ${withAlpha(
              snapshot.hasData ? OK_COLOR : "#a3a3a3",
              0.4,
            )}`,
          }}
        />
      </Stack>
      <Box
        sx={{
          height: "calc(100% - 30px)",
          display: "grid",
          gridTemplateColumns: "minmax(0, 0.85fr) minmax(0, 1.15fr)",
          gap: 1,
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            minHeight: 0,
            border: `1px solid ${withAlpha(ENERGY_COLORS.ac, 0.28)}`,
            backgroundColor: "#0a0a0c",
          }}
        >
          <EnergyDiagram snapshot={snapshot} />
        </Box>
        <Stack spacing={0.75} sx={{ minWidth: 0, minHeight: 0 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 0.5,
            }}
          >
            <EnergyMetric
              label="VOLTAGE"
              value={formatNumber(pzem.voltage)}
              unit="V"
              color={ENERGY_COLORS.ac}
            />
            <EnergyMetric
              label="CURRENT"
              value={formatNumber(pzem.current, 3)}
              unit="A"
              color="#ff4d5a"
            />
            <EnergyMetric
              label="POWER"
              value={formatNumber(pzem.power)}
              unit="W"
              color={ENERGY_COLORS.dc}
            />
            <EnergyMetric
              label="ENERGY"
              value={formatNumber(pzem.energy, 2)}
              unit="kWh"
              color={ENERGY_COLORS.load}
            />
          </Box>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            {!series.length ? (
              <Box
                sx={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#a3a3a3",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                No data
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={series}
                  margin={{ top: 4, right: 4, left: -22, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="an-energy-power"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={ENERGY_COLORS.ac}
                        stopOpacity={0.45}
                      />
                      <stop
                        offset="100%"
                        stopColor={ENERGY_COLORS.ac}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={withAlpha(ENERGY_COLORS.ac, 0.12)}
                  />
                  <XAxis dataKey="time" hide />
                  <YAxis
                    tick={{ fontSize: 8, fill: "#8a8a8a" }}
                    width={40}
                    stroke={withAlpha(ENERGY_COLORS.ac, 0.25)}
                  />
                  <ReTooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(v) => [`${Number(v).toFixed(1)} W`, "AC POWER"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="ac"
                    name="AC POWER"
                    stroke={ENERGY_COLORS.ac}
                    strokeWidth={1.8}
                    fill="url(#an-energy-power)"
                    dot={false}
                    activeDot={{
                      r: 3,
                      fill: ENERGY_COLORS.ac,
                      stroke: "#0a0a0c",
                    }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Box>
        </Stack>
      </Box>
    </Paper>
  );
}

function CompactTwinPanel({ room, rooms, onSelect, leds, sensorData, isDay }) {
  const accent = room.color;
  const ledIds = ROOM_LEDS[room.id] || [];
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: "100%",
        p: 1.25,
      }}
    >
      <div className="sweep-line" />
      <Box
        sx={{
          height: "100%",
          display: "grid",
          gridTemplateColumns: "minmax(140px, 0.8fr) minmax(0, 1.2fr)",
          gap: 1,
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            position: "relative",
            minHeight: 0,
            overflow: "hidden",
            backgroundColor: "#0a0a0c",
            border: `1px solid ${withAlpha(accent, 0.35)}`,
            boxShadow: `inset 0 0 24px ${withAlpha(accent, 0.12)}`,
          }}
        >
          <Box sx={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            <MiniRoomPreview
              key={room.id}
              room={room}
              leds={leds}
              sensorData={sensorData}
              isDay={isDay}
            />
          </Box>
          <Box
            className="cctv-scanlines"
            sx={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          />
          <Box
            sx={{
              position: "absolute",
              top: 6,
              left: 6,
              pointerEvents: "none",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontSize: 8,
                color: accent,
                fontWeight: 800,
                letterSpacing: "0.8px",
              }}
            >
              3D · {room.name.toUpperCase()}
            </Typography>
          </Box>
        </Box>
        <Stack spacing={0.6} sx={{ minWidth: 0, minHeight: 0 }}>
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 10, color: accent }}
          >
            SELECT ROOM
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.4 }}>
            {rooms.map((r) => (
              <Chip
                key={r.id}
                label={r.name}
                size="small"
                onClick={() => onSelect(r.id)}
                sx={{
                  height: 18,
                  fontSize: 8,
                  fontWeight: 800,
                  borderRadius: 0,
                  color:
                    r.id === room.id ? "#0a0a0a" : withAlpha(r.color, 0.95),
                  backgroundColor:
                    r.id === room.id ? r.color : withAlpha(r.color, 0.1),
                  border: `1px solid ${withAlpha(r.color, 0.45)}`,
                }}
              />
            ))}
          </Box>
          <Divider sx={{ borderColor: "rgba(255,255,255,0.07)" }} />
          <Stack direction="row" spacing={0.75}>
            <Stat
              label="TEMP"
              value={room.temp}
              unit="°C"
              color={TEMP_COLOR}
              status={tempStatus(room.temp, room.climate.tempRange)}
            />
            <Stat
              label="HUM"
              value={room.hum}
              unit="%"
              color={HUM_COLOR}
              status={humStatus(room.hum, room.climate.humRange)}
            />
          </Stack>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 8 }}
          >
            {ledIds.length
              ? `${ledIds.length} lighting nodes · ${leds?.[ledIds[0]] ? "ON" : "OFF"}`
              : "No controllable lighting"}
          </Typography>
        </Stack>
      </Box>
    </Paper>
  );
}

function RoomStrip({ points, selectedId, onSelect }) {
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: "100%",
        p: 1.25,
      }}
    >
      <div className="sweep-line" />
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.75}
        sx={{ mb: 0.75 }}
      >
        <GridViewIcon sx={{ fontSize: 15, color: "primary.main" }} />
        <Typography
          variant="caption"
          className="hud-title"
          sx={{ fontSize: 10, flexGrow: 1 }}
        >
          ROOM STATUS
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontSize: 8 }}
        >
          click to focus
        </Typography>
      </Stack>
      <Box
        sx={{
          height: "calc(100% - 24px)",
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gridAutoRows: "minmax(0, 1fr)",
          gap: 0.5,
          minHeight: 0,
        }}
      >
        {points.map((p) => (
          <Box
            key={p.id}
            onClick={() => onSelect(p.id)}
            sx={{
              minWidth: 0,
              px: 0.75,
              py: 0.5,
              cursor: "pointer",
              borderLeft: `2px solid ${p.color}`,
              backgroundColor: withAlpha(
                p.color,
                p.id === selectedId ? 0.14 : 0.06,
              ),
              "&:hover": { backgroundColor: withAlpha(p.color, 0.2) },
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography
                variant="caption"
                noWrap
                sx={{ fontSize: 9, fontWeight: 800 }}
              >
                {p.name}
              </Typography>
              <Typography
                variant="caption"
                sx={{ fontSize: 8, color: TEMP_COLOR }}
              >
                {p.temp === null ? "No data" : `${p.temp.toFixed(1)}°`}
              </Typography>
            </Stack>
            <Typography
              variant="caption"
              sx={{ fontSize: 8, color: HUM_COLOR }}
            >
              {p.hum === null ? "No data" : `${p.hum.toFixed(1)}% RH`}
            </Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

const toNum = (v) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

const mean = (arr) =>
  arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

function tempStatus(v, [min, max]) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v < min) return { label: "COOL", color: HUM_COLOR };
  if (v > max) return { label: "HOT", color: WARN_COLOR };
  return { label: "COMFORT", color: OK_COLOR };
}

function humStatus(v, [min, max]) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v < min) return { label: "DRY", color: WARN_COLOR };
  if (v > max) return { label: "HUMID", color: HUM_COLOR };
  return { label: "COMFORT", color: OK_COLOR };
}

function gasStatus(v) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v > 1000) return { label: "ALERT", color: ALERT_COLOR };
  if (v > 600) return { label: "ELEVATED", color: WARN_COLOR };
  return { label: "NORMAL", color: OK_COLOR };
}

function SectionTitle({ icon, title, sub, action, index }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.25}
      sx={{ position: "relative", mt: 1.5, mb: 1.25, pl: index ? 4 : 0 }}
    >
      {index && (
        <Typography
          variant="caption"
          sx={{
            position: "absolute",
            left: 0,
            fontSize: 10,
            fontWeight: 900,
            letterSpacing: "1px",
            color: "primary.main",
          }}
        >
          {index}
        </Typography>
      )}
      {icon && (
        <Box
          sx={{
            width: 28,
            height: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "primary.main",
            backgroundColor: "rgba(var(--accent-rgb), 0.08)",
            border: "1px solid rgba(var(--accent-rgb), 0.35)",
          }}
        >
          {icon}
        </Box>
      )}
      <Typography
        variant="caption"
        className="hud-title"
        sx={{ fontSize: 12, letterSpacing: "1.4px", whiteSpace: "nowrap" }}
      >
        {title}
      </Typography>
      {sub && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontSize: 10 }}
        >
          {sub}
        </Typography>
      )}
      <Divider
        sx={{ flexGrow: 1, borderColor: "rgba(var(--accent-rgb),0.25)" }}
      />
      {action}
    </Stack>
  );
}

/* ======================== Circular Gauge Item (สมดุลและรองรับข้อความในวงกลม) ======================== */
function HeaderGauge({
  icon,
  label,
  value,
  unit,
  sub,
  progress = 0,
  size = 68,
  compact = false,
  accentColor = HUD_WHITE,
}) {
  const pct = Math.max(0, Math.min(100, Number(progress) || 0));
  const strokeWidth = compact ? 4.5 : 5.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;
  const valStr = String(value ?? "--");
  const isTextValue = Number.isNaN(Number(valStr)) && valStr !== "--";

  const centerFontSize = compact
    ? valStr.length >= 4
      ? 10
      : 12
    : isTextValue || valStr.length >= 4
      ? 12.5
      : 16;

  return (
    <Stack
      direction={compact ? "row" : "column"}
      alignItems="center"
      justifyContent="center"
      spacing={compact ? 1 : 0.65}
      sx={{
        minWidth: 0,
        px: 0.5,
        py: 0.25,
      }}
    >
      {/* Circular Donut Ring */}
      <Box
        sx={{
          position: "relative",
          width: size,
          height: size,
          flexShrink: 0,
          display: "grid",
          placeItems: "center",
        }}
      >
        <svg
          width={size}
          height={size}
          style={{ transform: "rotate(-90deg)", overflow: "visible" }}
        >
          {/* Base Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="rgba(255, 255, 255, 0.03)"
            stroke={withAlpha(HUD_WHITE, 0.16)}
            strokeWidth={strokeWidth}
          />
          {/* Inner Tick Ring */}
          {!compact && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius - 5}
              fill="none"
              stroke={withAlpha(HUD_WHITE, 0.18)}
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          )}
          {/* Active Progress Arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={pct > 0 ? accentColor : "transparent"}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: "stroke-dashoffset 450ms ease",
              filter:
                pct > 0
                  ? `drop-shadow(0 0 4px ${withAlpha(accentColor, 0.4)})`
                  : "none",
            }}
          />
        </svg>

        {/* Center Value */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <Typography
            noWrap
            sx={{
              fontSize: centerFontSize,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: isTextValue ? "0.4px" : "-0.3px",
              fontVariantNumeric: "tabular-nums",
              color: HUD_LIGHT,
            }}
          >
            {valStr}
          </Typography>
          {unit && !compact && (
            <Typography
              variant="caption"
              noWrap
              sx={{
                mt: 0.25,
                fontSize: 7.5,
                fontWeight: 800,
                letterSpacing: "0.4px",
                color: withAlpha(HUD_LIGHT, 0.72),
              }}
            >
              {unit}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Label & Sub */}
      <Box
        sx={{
          minWidth: 0,
          maxWidth: "100%",
          textAlign: compact ? "left" : "center",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent={compact ? "flex-start" : "center"}
          spacing={0.45}
        >
          <Box
            sx={{
              color: HUD_LIGHT,
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
          <Typography
            variant="caption"
            noWrap
            sx={{
              fontSize: 8.5,
              fontWeight: 800,
              letterSpacing: "0.6px",
              color: HUD_LIGHT,
            }}
          >
            {label}
          </Typography>
        </Stack>
        <Typography
          variant="caption"
          noWrap
          sx={{
            display: "block",
            fontSize: 7.5,
            color: withAlpha(HUD_LIGHT, 0.58),
            mt: 0.15,
          }}
        >
          {compact && unit ? `${unit} · ${sub}` : sub}
        </Typography>
      </Box>
    </Stack>
  );
}

function BulletBarChart({ title, data, avg, min, max, unit, digits }) {
  const lo = Number.isFinite(Number(min)) ? Number(min) : 0;
  const hi = Number.isFinite(Number(max)) ? Number(max) : lo + 1;
  const span = hi - lo || 1;
  const target = avg == null ? null : Number(avg);
  const toPercent = (v) => Math.max(0, Math.min(100, ((v - lo) / span) * 100));
  const targetPct =
    target == null || !Number.isFinite(target) ? 0 : toPercent(target);
  const format = (v) =>
    v == null || !Number.isFinite(Number(v)) ? "--" : Number(v).toFixed(digits);
  const series = data
    .map((d) => ({ ...d, numeric: Number(d.value) }))
    .filter((d) => Number.isFinite(d.numeric));
  const latest = series.length ? series[series.length - 1] : null;
  const peak = series.length ? Math.max(...series.map((d) => d.numeric)) : hi;
  const peakPct = toPercent(peak);

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 0.5,
      }}
    >
      <Stack
        direction="row"
        alignItems="baseline"
        justifyContent="space-between"
      >
        <Typography
          variant="caption"
          sx={{
            fontSize: 9,
            fontWeight: 800,
            letterSpacing: "0.8px",
            color: withAlpha(TELEMETRY_MINT, 0.85),
          }}
        >
          VALUE / RANGE
        </Typography>
        <Typography
          variant="caption"
          className="data-readout"
          sx={{ fontSize: 14, fontWeight: 800, color: TELEMETRY_GREEN }}
        >
          {latest ? `${format(latest.numeric)} ${unit}` : "No data"}
        </Typography>
      </Stack>
      <Box sx={{ position: "relative", flex: 1, minHeight: 0 }}>
        <Box
          sx={{ position: "absolute", left: 34, right: 0, top: 0, bottom: 14 }}
        >
          {[0, 0.5, 1].map((line) => (
            <Box
              key={line}
              sx={{
                position: "absolute",
                left: 0,
                right: 0,
                top: `${line * 100}%`,
                borderTop: `1px solid ${withAlpha(TELEMETRY_GREEN, line === 1 ? 0.28 : 0.14)}`,
              }}
            />
          ))}
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "flex-end",
              gap: "3px",
            }}
          >
            {series.map((d, index) => {
              const pct = toPercent(d.numeric);
              return (
                <MuiTooltip
                  key={`${d.time}-${index}`}
                  arrow
                  placement="top"
                  title={
                    <Box sx={{ px: 0.25, py: 0.25 }}>
                      <Typography
                        variant="caption"
                        sx={{ fontSize: 9, color: "text.secondary" }}
                      >
                        {d.time} · {title}
                      </Typography>
                      <Typography
                        variant="caption"
                        className="data-readout"
                        sx={{
                          display: "block",
                          fontSize: 11,
                          fontWeight: 800,
                          color: TELEMETRY_MINT,
                        }}
                      >
                        {format(d.numeric)} {unit}
                      </Typography>
                    </Box>
                  }
                >
                  <Box
                    role="img"
                    aria-label={`${d.time}: ${format(d.numeric)} ${unit}`}
                    sx={{
                      position: "relative",
                      flex: 1,
                      minWidth: 3,
                      height: "100%",
                      cursor: "crosshair",
                    }}
                  >
                    <Box
                      sx={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: "1px",
                        backgroundColor: withAlpha(TELEMETRY_INK, 0.65),
                      }}
                    >
                      {[0, 1, 2].map((band) => (
                        <Box
                          key={band}
                          sx={{
                            flex: 1,
                            backgroundColor:
                              band === 1
                                ? withAlpha(TELEMETRY_INK, 0.7)
                                : withAlpha(
                                    TELEMETRY_GREEN,
                                    band === 0 ? 0.08 : 0.18,
                                  ),
                          }}
                        />
                      ))}
                    </Box>
                    <Box
                      sx={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: `${Math.max(pct, 1)}%`,
                        borderRadius: "1px 1px 0 0",
                        backgroundColor: TELEMETRY_GREEN,
                        boxShadow:
                          index === series.length - 1
                            ? `0 0 10px ${withAlpha(TELEMETRY_GREEN, 0.55)}`
                            : "none",
                      }}
                    >
                      <Box
                        sx={{
                          position: "absolute",
                          left: -1,
                          right: -1,
                          top: 0,
                          height: 2,
                          backgroundColor: withAlpha(TELEMETRY_INK, 0.85),
                        }}
                      />
                    </Box>
                  </Box>
                </MuiTooltip>
              );
            })}
          </Box>
          {series.length > 0 && (
            <Box
              sx={{
                position: "absolute",
                left: 0,
                right: 0,
                top: `${100 - peakPct}%`,
                borderTop: `2px solid ${withAlpha(TELEMETRY_INK, 0.9)}`,
                boxShadow: `0 1px 0 ${withAlpha("#ffffff", 0.12)}`,
                zIndex: 2,
                pointerEvents: "none",
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  position: "absolute",
                  left: 0,
                  top: -12,
                  fontSize: 8,
                  color: withAlpha(TELEMETRY_MINT, 0.95),
                }}
              >
                PEAK {format(peak)} {unit}
              </Typography>
            </Box>
          )}
          {target != null && Number.isFinite(target) && (
            <Box
              sx={{
                position: "absolute",
                left: 0,
                right: 0,
                top: `${100 - targetPct}%`,
                borderTop: `1px dashed ${withAlpha(TELEMETRY_MINT, 0.9)}`,
                zIndex: 2,
                pointerEvents: "none",
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  position: "absolute",
                  right: 0,
                  top: -12,
                  fontSize: 8,
                  color: TELEMETRY_MINT,
                }}
              >
                AVG {format(target)}
              </Typography>
            </Box>
          )}
        </Box>
        <Stack
          sx={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 14,
            width: 30,
            justifyContent: "space-between",
            alignItems: "flex-end",
            pr: 0.5,
          }}
        >
          <Typography
            variant="caption"
            sx={{ fontSize: 8, color: "text.secondary" }}
          >
            {format(hi)}
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontSize: 8, color: "text.secondary" }}
          >
            {format((lo + hi) / 2)}
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontSize: 8, color: "text.secondary" }}
          >
            {format(lo)}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          justifyContent="space-between"
          sx={{
            position: "absolute",
            left: 34,
            right: 0,
            bottom: 0,
            height: 12,
          }}
        >
          <Typography
            variant="caption"
            sx={{ fontSize: 8, color: "text.secondary" }}
          >
            {series[0]?.time || "--:--"}
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontSize: 8, color: withAlpha(TELEMETRY_MINT, 0.9) }}
          >
            AVG {format(target)} {unit}
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontSize: 8, color: "text.secondary" }}
          >
            {latest?.time || "--:--"}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}

function TelemetryCard({
  title,
  icon,
  color,
  unit,
  gradientId,
  metric,
  points,
  pmRows,
  singleSeries,
  defaultRoomId,
  compact = false,
}) {
  const [roomId, setRoomId] = useState(
    defaultRoomId || points[0]?.id || "master",
  );
  const isPm = metric === "pm25" || metric === "pm10";
  const isSingle = Array.isArray(singleSeries);
  const room = points.find((p) => p.id === roomId) || points[0];
  const data = isSingle
    ? singleSeries
    : isPm
      ? pmRows
          .map((h) => ({ time: h.time, value: h[metric] }))
          .filter((d) => d.value !== null)
      : room?.[`${metric}Series`] || [];
  const last = data.length ? data[data.length - 1].value : null;
  const digits = metric === "gas" || isPm ? 0 : 1;
  const emptyText = isPm ? "No data" : "No data";
  const values = data
    .map((d) => Number(d.value))
    .filter((v) => Number.isFinite(v));
  const avg = values.length
    ? values.reduce((sum, v) => sum + v, 0) / values.length
    : null;
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 1;
  const spread = maxValue - minValue || Math.max(Math.abs(maxValue) * 0.08, 1);
  const yDomain = [
    Math.max(0, minValue - spread * 0.18),
    maxValue + spread * 0.24,
  ];

  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: compact ? "100%" : 232,
      }}
    >
      <div className="sweep-line" />
      <Box
        sx={{
          p: compact ? 1 : 1.25,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          sx={{ mb: 0.5 }}
        >
          <Box sx={{ color, display: "flex" }}>{icon}</Box>
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 11 }}
          >
            {title}
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <Typography
            variant="caption"
            className="data-readout"
            sx={{ color: TELEMETRY_GREEN, fontWeight: 800 }}
          >
            {last === null
              ? "No data"
              : `${Number(last).toFixed(digits)} ${unit}`}
          </Typography>
        </Stack>
        <Stack
          direction="row"
          spacing={0.4}
          flexWrap="wrap"
          useFlexGap
          sx={{ mb: 0.5 }}
        >
          {isSingle ? (
            <Chip
              label="MQ-2 · WHOLE HOME"
              size="small"
              sx={{
                height: 18,
                fontSize: 8,
                fontWeight: 800,
                color: withAlpha(color, 0.95),
                backgroundColor: withAlpha(color, 0.08),
                border: `1px solid ${withAlpha(color, 0.4)}`,
              }}
            />
          ) : isPm ? (
            <Chip
              label="OUTDOOR · ALL ROOMS"
              size="small"
              sx={{
                height: 18,
                fontSize: 8,
                fontWeight: 800,
                color: withAlpha(color, 0.95),
                backgroundColor: withAlpha(color, 0.08),
                border: `1px solid ${withAlpha(color, 0.4)}`,
              }}
            />
          ) : (
            points.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                size="small"
                onClick={() => setRoomId(p.id)}
                sx={{
                  height: 18,
                  fontSize: 8,
                  fontWeight: 800,
                  color: p.id === roomId ? "#0a0a0a" : withAlpha(color, 0.9),
                  backgroundColor:
                    p.id === roomId ? color : withAlpha(color, 0.08),
                  border: `1px solid ${withAlpha(color, p.id === roomId ? 0.9 : 0.4)}`,
                  "&:hover": { backgroundColor: withAlpha(color, 0.24) },
                }}
              />
            ))
          )}
        </Stack>
        {data.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px dashed rgba(var(--accent-rgb),0.25)",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ fontSize: 9 }}
            >
              {emptyText}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ width: "100%", flex: 1, minHeight: 0 }}>
            <BulletBarChart
              title={title}
              data={data}
              avg={avg}
              min={yDomain[0]}
              max={yDomain[1]}
              unit={unit}
              digits={digits}
            />
          </Box>
        )}
      </Box>
    </Paper>
  );
}

function MiniTrend({ title, color, data, unit }) {
  const gradientId = `mini-trend-${useId().replace(/:/g, "")}`;
  const values = data.map((d) => d.value).filter((v) => Number.isFinite(v));
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const pad = Math.max((max - min) * 0.3, Math.abs(max) * 0.01, 0.2);
  const digits = title === "GAS" ? 0 : 1;

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.4 }}>
        <Typography
          variant="caption"
          sx={{ fontSize: 9, color, fontWeight: 800, letterSpacing: "0.6px" }}
        >
          {title}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Typography
          variant="caption"
          sx={{ fontSize: 9, color: "text.disabled" }}
        >
          {unit}
        </Typography>
      </Stack>
      <Box sx={{ width: "100%", height: 86 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 5, right: 0, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.34} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 5"
              vertical={false}
              stroke={withAlpha(color, 0.14)}
            />
            <XAxis dataKey="time" hide />
            <YAxis
              orientation="right"
              width={32}
              domain={[min - pad, max + pad]}
              tickCount={3}
              tickFormatter={(v) => Number(v).toFixed(digits)}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 8, fill: "#8a8a8a" }}
            />
            <ReTooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(v) => [`${Number(v).toFixed(digits)} ${unit}`, title]}
              cursor={{ stroke: withAlpha(color, 0.4), strokeDasharray: "3 3" }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              strokeDasharray="5 4"
              strokeLinecap="round"
              fill={`url(#${gradientId})`}
              dot={false}
              activeDot={{
                r: 3,
                fill: color,
                stroke: "#0b0b0d",
                strokeWidth: 1,
              }}
              connectNulls
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.2 }}>
        <Typography
          variant="caption"
          sx={{ fontSize: 8, color: "text.disabled" }}
        >
          {data[0]?.time}
        </Typography>
        <Typography
          variant="caption"
          sx={{ fontSize: 8, color: "text.disabled" }}
        >
          {data[data.length - 1]?.time}
        </Typography>
      </Stack>
    </Box>
  );
}

function Stat({ label, value, unit, color, status, decimals = 1 }) {
  const noData = value === null || value === undefined;
  const shown = noData
    ? "No data"
    : typeof value === "number"
      ? value.toFixed(decimals)
      : value;
  return (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Stack direction="row" alignItems="center" spacing={0.4}>
        <Typography
          variant="caption"
          sx={{ color, fontWeight: 800, letterSpacing: "0.5px", fontSize: 8.5 }}
        >
          {label}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Box
          sx={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            backgroundColor: status.color,
            boxShadow: `0 0 6px ${status.color}`,
          }}
        />
      </Stack>
      <Typography
        className="data-readout"
        sx={{
          fontSize: noData ? 12 : 18,
          fontWeight: 800,
          lineHeight: 1.15,
          color: noData ? "#a3a3a3" : color,
          textShadow: noData ? "none" : `0 0 10px ${withAlpha(color, 0.4)}`,
        }}
      >
        {shown}
        {!noData && (
          <Typography component="span" variant="caption" sx={{ ml: 0.3 }}>
            {unit}
          </Typography>
        )}
      </Typography>
      <Typography
        variant="caption"
        sx={{ fontSize: 8, letterSpacing: "0.4px", color: status.color }}
      >
        {status.label}
      </Typography>
    </Box>
  );
}

function RoomCard({ p, selected, onSelect }) {
  const ts = tempStatus(p.temp, p.climate.tempRange);
  const hs = humStatus(p.hum, p.climate.humRange);
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      onClick={() => onSelect(p.id)}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: "100%",
        p: 1.25,
        cursor: "pointer",
        borderLeft: `3px solid ${p.color}`,
        outline: selected ? `1px solid ${withAlpha(p.color, 0.8)}` : "none",
        background: `linear-gradient(150deg, ${withAlpha(
          p.color,
          selected ? 0.16 : 0.08,
        )} 0%, rgba(10,7,8,0.6) 70%)`,
        "&:hover": { backgroundColor: "rgba(var(--accent-rgb),0.08)" },
      }}
    >
      <div className="sweep-line" />
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
        <Box
          sx={{
            width: 32,
            height: 32,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: p.color,
            backgroundColor: withAlpha(p.color, 0.16),
            border: `1px solid ${withAlpha(p.color, 0.5)}`,
            boxShadow: `0 0 12px ${withAlpha(p.color, 0.25)}`,
          }}
        >
          {ROOM_ICONS[p.type]}
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="body2" fontWeight={700} noWrap>
            {p.name}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 9, letterSpacing: "0.4px" }}
          >
            {p.meta.label}
          </Typography>
        </Box>
        {selected ? (
          <Chip
            label="3D"
            size="small"
            sx={{
              height: 18,
              fontSize: 8,
              fontWeight: 800,
              backgroundColor: withAlpha(p.color, 0.2),
              color: p.color,
            }}
          />
        ) : (
          <span className="live-dot" />
        )}
      </Stack>

      <Stack direction="row" spacing={1}>
        <Stat
          label="TEMP"
          value={p.temp}
          unit="°C"
          color={TEMP_COLOR}
          status={ts}
        />
        <Divider orientation="vertical" flexItem />
        <Stat
          label="HUM"
          value={p.hum}
          unit="%"
          color={HUM_COLOR}
          status={hs}
        />
        {p.gas !== null && (
          <>
            <Divider orientation="vertical" flexItem />
            <Stat
              label="GAS"
              value={p.gas.toFixed(0)}
              unit="ppm"
              color={GAS_COLOR}
              status={gasStatus(p.gas)}
            />
          </>
        )}
      </Stack>

      <Divider sx={{ my: 1, borderColor: "rgba(255,255,255,0.06)" }} />
      <Stack direction="column" spacing={1.25}>
        <MiniTrend
          title="TEMP"
          color={TEMP_COLOR}
          data={p.tempSeries}
          unit="°C"
        />
        <MiniTrend title="HUM" color={HUM_COLOR} data={p.humSeries} unit="%" />
        {p.gasSeries && (
          <MiniTrend
            title="GAS"
            color={GAS_COLOR}
            data={p.gasSeries}
            unit="ppm"
          />
        )}
      </Stack>

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 1 }}>
        {p.devices.map((d) => {
          const accent = d.kind === "actuator" ? GAS_COLOR : HUM_COLOR;
          return (
            <Box
              key={d.id}
              className="device-chip"
              sx={{
                px: 0.7,
                py: 0.25,
                fontSize: 8.5,
                fontWeight: 700,
                color: accent,
                border: `1px solid ${withAlpha(accent, 0.35)}`,
                background: withAlpha(accent, 0.08),
              }}
            >
              {d.label}
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

function DetailCell({ label, value, color = "#fff" }) {
  return (
    <Box sx={{ flex: 1, minWidth: 90 }}>
      <Typography
        variant="caption"
        sx={{ fontSize: 8, color: "text.secondary", letterSpacing: "0.6px" }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{ fontSize: 11, fontWeight: 700, color }}
        noWrap
      >
        {value}
      </Typography>
    </Box>
  );
}

function GateMeter({ label, value, unit, color, range, decimals = 1 }) {
  const [min, max] = range;
  const safe = value === null || value === undefined ? null : toNum(value);
  const clamped = safe === null ? min : Math.max(min, Math.min(max, safe));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  return (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Stack direction="row" alignItems="baseline" spacing={0.5}>
        <Typography
          variant="caption"
          sx={{
            fontSize: 8.5,
            color: "text.secondary",
            letterSpacing: "0.6px",
          }}
        >
          {label}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Typography
          className="data-readout"
          sx={{
            fontSize: safe === null ? 11 : 17,
            fontWeight: 800,
            lineHeight: 1.4,
            color: safe === null ? "#a3a3a3" : color,
            textShadow:
              safe === null ? "none" : `0 0 10px ${withAlpha(color, 0.35)}`,
          }}
        >
          {safe === null ? "No data" : safe.toFixed(decimals)}
        </Typography>
        {safe !== null && (
          <Typography
            variant="caption"
            sx={{ fontSize: 8.5, color: withAlpha(color, 0.9) }}
          >
            {unit}
          </Typography>
        )}
      </Stack>
      <Box
        sx={{
          position: "relative",
          height: 10,
          mt: 0.65,
          border: `1px solid ${withAlpha(color, 0.42)}`,
          backgroundColor: "rgba(255,255,255,0.02)",
        }}
      >
        <Box sx={{ position: "absolute", inset: 2 }}>
          <Box
            sx={{
              width: `${pct}%`,
              height: "100%",
              backgroundColor: withAlpha(color, 0.45),
              boxShadow: `0 0 10px ${withAlpha(color, 0.35)}`,
            }}
          />
        </Box>
        {[0, 25, 50, 75, 100].map((t) => (
          <Box
            key={t}
            sx={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${t}%`,
              width: "1px",
              backgroundColor: withAlpha(color, 0.18),
            }}
          />
        ))}
      </Box>
      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.25 }}>
        <Typography
          variant="caption"
          sx={{ fontSize: 8, color: "text.disabled" }}
        >
          {min}
        </Typography>
        <Typography
          variant="caption"
          sx={{ fontSize: 8, color: "text.disabled" }}
        >
          {max}
        </Typography>
      </Stack>
    </Box>
  );
}

function DigitalTwinPanel({ room, rooms, onSelect, leds, sensorData, isDay }) {
  const accent = room.color;
  const ledIds = ROOM_LEDS[room.id] || [];
  const corners = [
    { top: 4, left: 4, borderTop: "1px solid", borderLeft: "1px solid" },
    { top: 4, right: 4, borderTop: "1px solid", borderRight: "1px solid" },
    { bottom: 4, left: 4, borderBottom: "1px solid", borderLeft: "1px solid" },
    {
      bottom: 4,
      right: 4,
      borderBottom: "1px solid",
      borderRight: "1px solid",
    },
  ];
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{ position: "relative", overflow: "hidden", borderRadius: 0, p: 1.5 }}
    >
      <div className="sweep-line" />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "360px minmax(0, 1fr)" },
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            position: "relative",
            height: 262,
            overflow: "hidden",
            backgroundColor: "#0a0a0c",
            border: `1px solid ${withAlpha(accent, 0.35)}`,
            boxShadow: `inset 0 0 30px ${withAlpha(accent, 0.12)}`,
          }}
        >
          <Box sx={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            <MiniRoomPreview
              key={room.id}
              room={room}
              leds={leds}
              sensorData={sensorData}
              isDay={isDay}
            />
          </Box>
          <Box
            className="cctv-scanlines"
            sx={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          />
          <div className="sweep-line" />
          {corners.map((c, i) => (
            <Box
              key={i}
              sx={{
                position: "absolute",
                width: 14,
                height: 14,
                borderColor: accent,
                opacity: 0.8,
                ...c,
              }}
            />
          ))}
          <Box
            sx={{
              position: "absolute",
              top: 10,
              left: 10,
              pointerEvents: "none",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontSize: 9,
                color: accent,
                fontWeight: 800,
                letterSpacing: "1px",
              }}
            >
              3D PREVIEW
            </Typography>
            <Typography
              variant="caption"
              sx={{ display: "block", fontSize: 8, color: "text.secondary" }}
            >
              {room.name.toUpperCase()} • AUTO ORBIT / LOCKED
            </Typography>
          </Box>
          <Box
            sx={{
              position: "absolute",
              bottom: 10,
              left: 10,
              pointerEvents: "none",
            }}
          >
            <Typography variant="caption" sx={{ fontSize: 8, color: accent }}>
              {room.meta.label}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 11, color: accent }}
          >
            SELECT ROOM
          </Typography>
          <Stack
            direction="row"
            spacing={0.6}
            flexWrap="wrap"
            useFlexGap
            sx={{ mt: 0.75, mb: 1.25 }}
          >
            {rooms.map((r) => (
              <Chip
                key={r.id}
                label={r.name}
                size="small"
                onClick={() => onSelect(r.id)}
                sx={{
                  height: 22,
                  fontSize: 9,
                  fontWeight: 800,
                  borderRadius: 0,
                  color:
                    r.id === room.id ? "#0a0a0a" : withAlpha(r.color, 0.95),
                  backgroundColor:
                    r.id === room.id ? r.color : withAlpha(r.color, 0.1),
                  border: `1px solid ${withAlpha(r.color, 0.45)}`,
                }}
              />
            ))}
          </Stack>
          <Divider sx={{ borderColor: "rgba(255,255,255,0.07)", mb: 1.25 }} />
          <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
            <DetailCell label="TYPE" value={room.meta.label} color={accent} />
            <DetailCell
              label="FOOTPRINT"
              value={`${(room.cols * GRID.cell).toFixed(1)} × ${(room.rows * GRID.cell).toFixed(1)} m`}
            />
            <DetailCell
              label="DEVICES"
              value={`${room.devices.length} nodes`}
              color={HUM_COLOR}
            />
          </Stack>
          <Stack direction="row" spacing={1.5} sx={{ mb: 1 }}>
            <GateMeter
              label="TEMPERATURE"
              value={room.temp}
              unit="°C"
              color={TEMP_COLOR}
              range={room.climate.tempRange}
            />
            <GateMeter
              label="HUMIDITY"
              value={room.hum}
              unit="%"
              color={HUM_COLOR}
              range={room.climate.humRange}
            />
            {room.gas !== null && (
              <GateMeter
                label="GAS"
                value={room.gas}
                unit="ppm"
                color={GAS_COLOR}
                range={[200, 1000]}
                decimals={0}
              />
            )}
          </Stack>
          <Divider sx={{ borderColor: "rgba(255,255,255,0.07)", my: 1 }} />
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 10, color: GAS_COLOR }}
          >
            LIGHTING NODES
          </Typography>
          <Stack
            direction="row"
            spacing={0.6}
            flexWrap="wrap"
            useFlexGap
            sx={{ mt: 0.75, maxWidth: "100%", overflow: "hidden" }}
          >
            {ledIds.length === 0 && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontSize: 9 }}
              >
                ไม่มีไฟที่ควบคุมได้ในห้องนี้
              </Typography>
            )}
            {ledIds.map((id) => (
              <Chip
                key={id}
                label={`${LED_DEVICES[id]?.code || id} ${leds?.[id] ? "ON" : "OFF"}`}
                size="small"
                sx={{
                  height: 20,
                  maxWidth: "100%",
                  fontSize: 8.5,
                  fontWeight: 800,
                  color: leds?.[id] ? LED_DEVICES[id]?.glow : "#6b7280",
                  backgroundColor: leds?.[id]
                    ? withAlpha(LED_DEVICES[id]?.glow || "#fff", 0.12)
                    : "transparent",
                  border: `1px solid ${withAlpha(LED_DEVICES[id]?.glow || "#6b7280", 0.35)}`,
                  "& .MuiChip-label": {
                    px: 0.75,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  },
                }}
              />
            ))}
          </Stack>
        </Box>
      </Box>
    </Paper>
  );
}

const PLAN_GEOMETRY = (() => {
  const { cols, rows, cell } = GRID;
  const x0 = -(cols * cell) / 2;
  const z0 = -(rows * cell) / 2;
  const t = WALL.thickness;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  ROOMS.forEach((room) => {
    for (let r = room.row; r < room.row + room.rows; r += 1) {
      for (let c = room.col; c < room.col + room.cols; c += 1) {
        if (grid[r] && c < cols) grid[r][c] = room.id;
      }
    }
  });
  const openings = new Map();
  ["doors", "windows", "open"].forEach((k) =>
    OPENINGS[k].forEach((o) => openings.set(`${o.o}-${o.line}-${o.cell}`, k)),
  );
  const roomKind = (id) => ROOMS.find((r) => r.id === id)?.type;
  const walls = [];
  const doors = [];
  const windows = [];
  const pushWall = (x1, y1, x2, y2) =>
    walls.push({
      x: Math.min(x1, x2),
      y: Math.min(y1, y2),
      w: Math.abs(x2 - x1),
      h: Math.abs(y2 - y1),
    });

  const swingH = (r, c) => {
    const above = r > 0 ? grid[r - 1][c] : null;
    const below = r < rows ? grid[r][c] : null;
    if (above && !below) return -1;
    if (below && !above) return 1;
    if (roomKind(above) === "hallway" && roomKind(below) !== "hallway")
      return 1;
    if (roomKind(below) === "hallway" && roomKind(above) !== "hallway")
      return -1;
    return -1;
  };
  const swingV = (c, r) => {
    const left = c > 0 ? grid[r][c - 1] : null;
    const right = c < cols ? grid[r][c] : null;
    if (left && !right) return -1;
    if (right && !left) return 1;
    if (roomKind(left) === "hallway" && roomKind(right) !== "hallway") return 1;
    if (roomKind(right) === "hallway" && roomKind(left) !== "hallway")
      return -1;
    return -1;
  };

  for (let r = 0; r <= rows; r += 1) {
    let c = 0;
    while (c < cols) {
      const boundary = (idx) =>
        (r > 0 ? grid[r - 1][idx] : null) !== (r < rows ? grid[r][idx] : null);
      if (!boundary(c)) {
        c += 1;
        continue;
      }
      const c0 = c;
      while (c < cols && boundary(c)) c += 1;
      const yt = z0 + r * cell - t / 2;
      const yb = z0 + r * cell + t / 2;
      for (let cc = c0; cc < c; cc += 1) {
        const kind = openings.get(`h-${r}-${cc}`) ?? null;
        if (kind === "open") continue;
        const px1 = x0 + cc * cell;
        const px2 = px1 + cell;
        const mid = (px1 + px2) / 2;
        const a = cc === c0 ? px1 - t / 2 : px1;
        const b = cc === c - 1 ? px2 + t / 2 : px2;
        if (kind === "door") {
          const dw = Math.min(0.95, cell - 0.3);
          const g1 = mid - dw / 2;
          const g2 = mid + dw / 2;
          if (g1 > a) pushWall(a, yt, g1, yb);
          if (b > g2) pushWall(g2, yt, b, yb);
          const dir = swingH(r, cc);
          doors.push({
            x: g1,
            y: z0 + r * cell,
            tx: g2,
            ox: g1,
            oy: z0 + r * cell + dir * dw,
            r: dw,
          });
        } else if (kind === "window") {
          const ww = Math.max(0.4, cell - 0.5);
          const g1 = mid - ww / 2;
          const g2 = mid + ww / 2;
          if (g1 > a) pushWall(a, yt, g1, yb);
          if (b > g2) pushWall(g2, yt, b, yb);
          windows.push({ x1: g1, y1: yt, x2: g2, y2: yb, horizontal: true });
        } else {
          pushWall(a, yt, b, yb);
        }
      }
    }
  }

  for (let c = 0; c <= cols; c += 1) {
    let r = 0;
    while (r < rows) {
      const boundary = (idx) =>
        (c > 0 ? grid[idx][c - 1] : null) !== (c < cols ? grid[idx][c] : null);
      if (!boundary(r)) {
        r += 1;
        continue;
      }
      const r0 = r;
      while (r < rows && boundary(r)) r += 1;
      const xl = x0 + c * cell - t / 2;
      const xr = x0 + c * cell + t / 2;
      for (let rr = r0; rr < r; rr += 1) {
        const kind = openings.get(`v-${c}-${rr}`) ?? null;
        if (kind === "open") continue;
        const py1 = z0 + rr * cell;
        const py2 = py1 + cell;
        const mid = (py1 + py2) / 2;
        const a = rr === r0 ? py1 - t / 2 : py1;
        const b = rr === r - 1 ? py2 + t / 2 : py2;
        if (kind === "door") {
          const dw = Math.min(0.95, cell - 0.3);
          const g1 = mid - dw / 2;
          const g2 = mid + dw / 2;
          if (g1 > a) pushWall(xl, a, xr, g1);
          if (b > g2) pushWall(xl, g2, xr, b);
          const dir = swingV(c, rr);
          doors.push({
            x: x0 + c * cell,
            y: g1,
            tx: x0 + c * cell,
            oy: g1,
            ox: x0 + c * cell + dir * dw,
            ty: g2,
            r: dw,
          });
        } else if (kind === "window") {
          const ww = Math.max(0.4, cell - 0.5);
          const g1 = mid - ww / 2;
          const g2 = mid + ww / 2;
          if (g1 > a) pushWall(xl, a, xr, g1);
          if (b > g2) pushWall(xl, g2, xr, b);
          windows.push({ x1: xl, y1: g1, x2: xr, y2: g2, horizontal: false });
        } else {
          pushWall(xl, a, xr, b);
        }
      }
    }
  }
  return { walls, doors, windows };
})();

const PLAN_FURNITURE = {
  living: [
    { k: "rect", lx: -3.2, lz: 0.15, w: 3.8, d: 2.2, rug: true, label: "RUG" },
    { k: "rect", lx: -3.4, lz: 0.7, w: 2.6, d: 0.9, label: "SOFA" },
    { k: "rect", lx: -3.4, lz: -0.35, w: 1.4, d: 0.7, label: "COFFEE TBL" },
    { k: "rect", lx: -3.5, lz: -1.42, w: 2.4, d: 0.4, label: "TV" },
    { k: "rect", lx: 3.6, lz: -1.24, w: 2.2, d: 0.4, label: "SIDEBOARD" },
    { k: "circle", lx: -4.85, lz: -1.2, r: 0.2 },
    { k: "circle", lx: 4.8, lz: 1.1, r: 0.2 },
  ],
  kitchen: [
    { k: "rect", lx: 0, lz: -1.9, w: 2.6, d: 0.6, label: "COUNTER" },
    { k: "rect", lx: -1.15, lz: -1.4, w: 0.55, d: 1.2, label: "CAB" },
    { k: "rect", lx: -1.05, lz: 1.75, w: 0.7, d: 0.7, label: "FRIDGE" },
    { k: "rect", lx: 0.1, lz: 0.2, w: 1.3, d: 0.6, label: "ISLAND" },
    { k: "circle", lx: -0.25, lz: 0.95, r: 0.18 },
    { k: "circle", lx: 0.45, lz: 0.95, r: 0.18 },
  ],
  bathroom: [
    {
      k: "rect",
      lx: -0.55,
      lz: -1.75,
      w: 1.8,
      d: 0.9,
      inner: true,
      label: "TUB",
    },
    {
      k: "rect",
      lx: 0.97,
      lz: -1.7,
      w: 0.95,
      d: 0.95,
      cross: true,
      label: "SHOWER",
    },
    { k: "rect", lx: -1.17, lz: 1.35, w: 0.52, d: 1.2, label: "VANITY" },
    { k: "circle", lx: 1.2, lz: 0.3, r: 0.2 },
    { k: "rect", lx: 1.2, lz: 0.3, w: 0.5, d: 0.7, label: "WC" },
    { k: "rect", lx: 0, lz: 0.5, w: 0.8, d: 0.5, rug: true, label: "MAT" },
  ],
  hallway: [
    { k: "rect", lx: 0, lz: 0, w: 8, d: 0.5, rug: true, label: "RUG" },
    { k: "rect", lx: 0, lz: -0.52, w: 1.4, d: 0.34, label: "CONSOLE" },
    { k: "rect", lx: -4, lz: 0.52, w: 1, d: 0.35, label: "SHOE CAB" },
    { k: "circle", lx: 4.8, lz: 0.5, r: 0.2 },
  ],
};

const PLAN_TEMP_OFFSET = { kitchen: 0.8 };

function FloorPlanDrawing({ points }) {
  const byId = Object.fromEntries(points.map((p) => [p.id, p]));
  const sheet = { x: -7.85, y: -5.55, w: 20.6, h: 10.8 };
  const wallColor = "#dbe7f3";
  const doorColor = "#f59e0b";
  const windowColor = "#38bdf8";
  const dimColor = "rgba(148,163,184,0.7)";
  const furnitureColor = "rgba(148,163,184,0.42)";
  const x0 = -(GRID.cols * GRID.cell) / 2;

  const dimTick = (x, y) => (
    <line
      x1={x - 0.09}
      y1={y + 0.09}
      x2={x + 0.09}
      y2={y - 0.09}
      stroke={dimColor}
      strokeWidth={0.018}
    />
  );

  return (
    <Box sx={{ width: "100%", maxWidth: 980, mx: "auto" }}>
      <svg
        viewBox="-8 -5.7 20.9 11.1"
        style={{ width: "100%", height: "auto", display: "block" }}
        role="img"
        aria-label="Floor plan with average temperature by room"
      >
        <defs>
          <pattern
            id="plan-grid-minor"
            width={0.25}
            height={0.25}
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0.25 0 L 0 0 0 0.25"
              fill="none"
              stroke="rgba(56,189,248,0.05)"
              strokeWidth={0.008}
            />
          </pattern>
          <pattern
            id="plan-grid-major"
            width={GRID.cell}
            height={GRID.cell}
            patternUnits="userSpaceOnUse"
          >
            <rect
              width={GRID.cell}
              height={GRID.cell}
              fill="url(#plan-grid-minor)"
            />
            <path
              d={`M ${GRID.cell} 0 L 0 0 0 ${GRID.cell}`}
              fill="none"
              stroke="rgba(56,189,248,0.12)"
              strokeWidth={0.012}
            />
          </pattern>
          <pattern
            id="plan-hatch"
            width={0.18}
            height={0.18}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1={0}
              y1={0}
              x2={0}
              y2={0.18}
              stroke="rgba(148,163,184,0.18)"
              strokeWidth={0.02}
            />
          </pattern>
        </defs>

        <rect
          x={sheet.x}
          y={sheet.y}
          width={sheet.w}
          height={sheet.h}
          fill="#080b10"
        />
        <rect
          x={sheet.x}
          y={sheet.y}
          width={sheet.w}
          height={sheet.h}
          fill="url(#plan-grid-major)"
        />
        <rect
          x={sheet.x}
          y={sheet.y}
          width={sheet.w}
          height={sheet.h}
          fill="none"
          stroke="rgba(var(--accent-rgb),0.55)"
          strokeWidth={0.025}
        />
        <rect
          x={sheet.x + 0.12}
          y={sheet.y + 0.12}
          width={sheet.w - 0.24}
          height={sheet.h - 0.24}
          fill="none"
          stroke="rgba(var(--accent-rgb),0.22)"
          strokeWidth={0.012}
        />

        {ROOMS.map((room) => {
          const b = roomBounds(room);
          const accent = ROOM_TYPES[room.type]?.color || "#6b7280";
          return (
            <g key={`fill-${room.id}`}>
              <rect
                x={b.minX}
                y={b.minZ}
                width={b.width}
                height={b.height}
                fill={withAlpha(accent, 0.07)}
              />
              {room.unmonitored && (
                <rect
                  x={b.minX}
                  y={b.minZ}
                  width={b.width}
                  height={b.height}
                  fill="url(#plan-hatch)"
                />
              )}
            </g>
          );
        })}

        {ROOMS.map((room) => {
          const items = PLAN_FURNITURE[room.type] || [];
          if (!items.length) return null;
          const b = roomBounds(room);
          return (
            <g key={`furn-${room.id}`}>
              {items.map((it, i) => {
                const wx = b.cx + it.lx;
                const wz = b.cz + it.lz;
                if (it.k === "circle") {
                  return (
                    <circle
                      key={i}
                      cx={wx}
                      cy={wz}
                      r={it.r}
                      fill="none"
                      stroke={furnitureColor}
                      strokeWidth={0.022}
                    />
                  );
                }
                return (
                  <g key={i}>
                    <rect
                      x={wx - it.w / 2}
                      y={wz - it.d / 2}
                      width={it.w}
                      height={it.d}
                      fill={
                        it.rug
                          ? "rgba(255,255,255,0.015)"
                          : "rgba(148,163,184,0.05)"
                      }
                      stroke={furnitureColor}
                      strokeWidth={0.022}
                      strokeDasharray={it.rug ? "0.12 0.08" : undefined}
                    />
                    {it.inner && (
                      <rect
                        x={wx - it.w / 2 + 0.12}
                        y={wz - it.d / 2 + 0.12}
                        width={it.w - 0.24}
                        height={it.d - 0.24}
                        fill="none"
                        stroke={furnitureColor}
                        strokeWidth={0.018}
                      />
                    )}
                    {it.cross && (
                      <>
                        <line
                          x1={wx - it.w / 2}
                          y1={wz - it.d / 2}
                          x2={wx + it.w / 2}
                          y2={wz + it.d / 2}
                          stroke={furnitureColor}
                          strokeWidth={0.018}
                        />
                        <line
                          x1={wx + it.w / 2}
                          y1={wz - it.d / 2}
                          x2={wx - it.w / 2}
                          y2={wz + it.d / 2}
                          stroke={furnitureColor}
                          strokeWidth={0.018}
                        />
                      </>
                    )}
                    {it.label && (
                      <text
                        x={wx}
                        y={wz + 0.055}
                        textAnchor="middle"
                        fill="rgba(148,163,184,0.55)"
                        fontSize={0.15}
                        fontFamily="monospace"
                      >
                        {it.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {PLAN_GEOMETRY.walls.map((w, i) => (
          <rect
            key={`wall-${i}`}
            x={w.x}
            y={w.y}
            width={w.w}
            height={w.h}
            fill={wallColor}
            opacity={0.88}
          />
        ))}

        {PLAN_GEOMETRY.windows.map((w, i) => {
          const yy = w.horizontal ? [w.y1, (w.y1 + w.y2) / 2, w.y2] : [];
          const xx = w.horizontal ? [] : [w.x1, (w.x1 + w.x2) / 2, w.x2];
          return (
            <g key={`win-${i}`} stroke={windowColor} strokeWidth={0.026}>
              {yy.map((y, j) => (
                <line key={j} x1={w.x1} y1={y} x2={w.x2} y2={y} />
              ))}
              {xx.map((x, j) => (
                <line key={j} x1={x} y1={w.y1} x2={x} y2={w.y2} />
              ))}
            </g>
          );
        })}

        {PLAN_GEOMETRY.doors.map((d, i) => {
          const a0 = Math.atan2((d.ty ?? d.y) - d.y, d.tx - d.x);
          const a1 = Math.atan2(d.oy - d.y, d.ox - d.x);
          const arc = Array.from({ length: 17 }, (_, s) => {
            const a = a0 + ((a1 - a0) * s) / 16;
            return `${s ? "L" : "M"}${(d.x + Math.cos(a) * d.r).toFixed(3)} ${(d.y + Math.sin(a) * d.r).toFixed(3)}`;
          }).join(" ");
          return (
            <g key={`door-${i}`}>
              <line
                x1={d.x}
                y1={d.y}
                x2={d.ox}
                y2={d.oy}
                stroke={doorColor}
                strokeWidth={0.035}
              />
              <path
                d={arc}
                fill="none"
                stroke={doorColor}
                strokeWidth={0.018}
                strokeDasharray="0.07 0.05"
                opacity={0.8}
              />
            </g>
          );
        })}

        {ROOMS.map((room) => {
          const b = roomBounds(room);
          const point = byId[room.id];
          const accent = ROOM_TYPES[room.type]?.color || "#6b7280";
          const temp = point?.temp ?? null;
          const status = tempStatus(
            temp,
            point?.climate?.tempRange || [22, 30],
          );
          const area = room.cols * GRID.cell * room.rows * GRID.cell;
          const cy = b.cz + (PLAN_TEMP_OFFSET[room.type] || 0);
          if (room.unmonitored) {
            return (
              <text
                key={`temp-${room.id}`}
                x={b.cx}
                y={cy + 0.07}
                textAnchor="middle"
                fill="rgba(148,163,184,0.65)"
                fontSize={0.2}
                fontFamily="monospace"
                letterSpacing={0.04}
              >
                HALLWAY · NO SENSOR
              </text>
            );
          }
          return (
            <g key={`temp-${room.id}`}>
              <rect
                x={b.cx - 1.02}
                y={cy - 0.88}
                width={2.04}
                height={1.44}
                fill="rgba(8,11,16,0.78)"
                stroke={withAlpha(accent, 0.28)}
                strokeWidth={0.012}
              />
              <text
                x={b.cx}
                y={cy - 0.62}
                textAnchor="middle"
                fill={withAlpha(accent, 0.95)}
                fontSize={0.22}
                fontWeight={800}
                fontFamily="monospace"
                letterSpacing={0.05}
              >
                {room.name.toUpperCase()}
              </text>
              <text
                x={b.cx}
                y={cy + 0.16}
                textAnchor="middle"
                fill={status.color}
                fontSize={temp === null ? 0.34 : 0.86}
                fontWeight={800}
                fontFamily="monospace"
                style={{
                  filter: `drop-shadow(0 0 5px ${withAlpha(status.color, 0.55)})`,
                }}
              >
                {temp === null ? "No data" : temp.toFixed(1)}
              </text>
              <text
                x={b.cx}
                y={cy + 0.46}
                textAnchor="middle"
                fill="rgba(203,213,225,0.75)"
                fontSize={0.17}
                fontFamily="monospace"
                letterSpacing={0.06}
              >
                °C AVG
              </text>
              <text
                x={b.cx}
                y={cy + 0.78}
                textAnchor="middle"
                fill={dimColor}
                fontSize={0.16}
                fontFamily="monospace"
              >
                {area.toFixed(2)} m² · {status.label}
              </text>
            </g>
          );
        })}

        {[
          [0, 3, "4.50"],
          [3, 5, "3.00"],
          [5, 7, "3.00"],
        ].map(([c1, c2, label], i) => {
          const x1 = x0 + c1 * GRID.cell;
          const x2 = x0 + c2 * GRID.cell;
          return (
            <g
              key={`dimh-${i}`}
              stroke={dimColor}
              strokeWidth={0.014}
              fill="none"
            >
              <line x1={x1} y1={-4.5} x2={x1} y2={-5.02} />
              <line x1={x2} y1={-4.5} x2={x2} y2={-5.02} />
              <line x1={x1} y1={-4.92} x2={x2} y2={-4.92} />
              {dimTick(x1, -4.92)}
              {dimTick(x2, -4.92)}
              <text
                x={(x1 + x2) / 2}
                y={-5.08}
                textAnchor="middle"
                fill={dimColor}
                stroke="none"
                fontSize={0.2}
                fontFamily="monospace"
              >
                {label}
              </text>
            </g>
          );
        })}
        <g stroke={dimColor} strokeWidth={0.014} fill="none">
          <line x1={x0} y1={-4.5} x2={x0} y2={-5.34} />
          <line x1={-x0} y1={-4.5} x2={-x0} y2={-5.34} />
          <line x1={x0} y1={-5.26} x2={-x0} y2={-5.26} />
          {dimTick(x0, -5.26)}
          {dimTick(-x0, -5.26)}
          <text
            x={0}
            y={-5.42}
            textAnchor="middle"
            fill={dimColor}
            stroke="none"
            fontSize={0.2}
            fontFamily="monospace"
          >
            10.50
          </text>
        </g>

        {[
          [0, 3, "4.50"],
          [3, 4, "1.50"],
          [4, 6, "3.00"],
        ].map(([r1, r2, label], i) => {
          const z0 = -(GRID.rows * GRID.cell) / 2;
          const y1 = z0 + r1 * GRID.cell;
          const y2 = z0 + r2 * GRID.cell;
          return (
            <g
              key={`dimv-${i}`}
              stroke={dimColor}
              strokeWidth={0.014}
              fill="none"
            >
              <line x1={x0} y1={y1} x2={-6.02} y2={y1} />
              <line x1={x0} y1={y2} x2={-6.02} y2={y2} />
              <line x1={-5.94} y1={y1} x2={-5.94} y2={y2} />
              {dimTick(-5.94, y1)}
              {dimTick(-5.94, y2)}
              <text
                x={-6.12}
                y={(y1 + y2) / 2}
                textAnchor="middle"
                fill={dimColor}
                stroke="none"
                fontSize={0.2}
                fontFamily="monospace"
                transform={`rotate(-90 -6.12 ${(y1 + y2) / 2})`}
              >
                {label}
              </text>
            </g>
          );
        })}
        <g stroke={dimColor} strokeWidth={0.014} fill="none">
          <line x1={x0} y1={-4.5} x2={-7.02} y2={-4.5} />
          <line x1={x0} y1={4.5} x2={-7.02} y2={4.5} />
          <line x1={-6.94} y1={-4.5} x2={-6.94} y2={4.5} />
          {dimTick(-6.94, -4.5)}
          {dimTick(-6.94, 4.5)}
          <text
            x={-7.12}
            y={0}
            textAnchor="middle"
            fill={dimColor}
            stroke="none"
            fontSize={0.2}
            fontFamily="monospace"
            transform="rotate(-90 -7.12 0)"
          >
            9.00
          </text>
        </g>

        <g transform="translate(11.85 -4.6)">
          <circle
            r={0.34}
            fill="none"
            stroke="rgba(203,213,225,0.55)"
            strokeWidth={0.02}
          />
          <circle r={0.05} fill="rgba(203,213,225,0.75)" />
          <path
            d="M 0 -0.29 L -0.1 0.14 L 0 0.05 L 0.1 0.14 Z"
            fill="rgba(203,213,225,0.8)"
          />
          <text
            x={0}
            y={-0.48}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={0.24}
            fontWeight={800}
            fontFamily="monospace"
          >
            N
          </text>
        </g>

        <g>
          <text
            x={6.1}
            y={-4.05}
            fill="#cbd5e1"
            fontSize={0.26}
            fontWeight={800}
            fontFamily="monospace"
            letterSpacing={0.06}
          >
            ROOM SCHEDULE
          </text>
          <rect
            x={6.1}
            y={-3.78}
            width={6.3}
            height={4.4}
            fill="rgba(8,11,16,0.65)"
            stroke="rgba(var(--accent-rgb),0.35)"
            strokeWidth={0.016}
          />
          <line
            x1={6.1}
            y1={-3.22}
            x2={12.4}
            y2={-3.22}
            stroke="rgba(var(--accent-rgb),0.3)"
            strokeWidth={0.014}
          />
          <line
            x1={9.35}
            y1={-3.78}
            x2={9.35}
            y2={0.62}
            stroke="rgba(var(--accent-rgb),0.2)"
            strokeWidth={0.012}
          />
          <line
            x1={11.2}
            y1={-3.78}
            x2={11.2}
            y2={0.62}
            stroke="rgba(var(--accent-rgb),0.2)"
            strokeWidth={0.012}
          />
          {[
            ["ROOM", 6.25, "start"],
            ["AREA m²", 9.25, "end"],
            ["AVG °C", 12.25, "end"],
          ].map(([label, x, anchor]) => (
            <text
              key={label}
              x={x}
              y={-3.46}
              textAnchor={anchor}
              fill="rgba(var(--accent-rgb),0.95)"
              fontSize={0.18}
              fontWeight={800}
              fontFamily="monospace"
            >
              {label}
            </text>
          ))}
          {ROOMS.map((room, i) => {
            const point = byId[room.id];
            const temp = point?.temp ?? null;
            const status = tempStatus(
              temp,
              point?.climate?.tempRange || [22, 30],
            );
            const y = -2.86 + i * 0.6;
            const accent = ROOM_TYPES[room.type]?.color || "#6b7280";
            return (
              <g key={`sched-${room.id}`}>
                <circle cx={6.36} cy={y - 0.05} r={0.055} fill={accent} />
                <text
                  x={6.55}
                  y={y}
                  fill="#cbd5e1"
                  fontSize={0.19}
                  fontFamily="monospace"
                >
                  {room.name.toUpperCase()}
                </text>
                <text
                  x={9.25}
                  y={y}
                  textAnchor="end"
                  fill="rgba(203,213,225,0.7)"
                  fontSize={0.19}
                  fontFamily="monospace"
                >
                  {(room.cols * GRID.cell * room.rows * GRID.cell).toFixed(2)}
                </text>
                <text
                  x={12.25}
                  y={y}
                  textAnchor="end"
                  fill={temp === null ? "#6b7280" : status.color}
                  fontSize={0.21}
                  fontWeight={800}
                  fontFamily="monospace"
                >
                  {temp === null ? "No data" : temp.toFixed(1)}
                </text>
                {i < ROOMS.length - 1 && (
                  <line
                    x1={6.1}
                    y1={y + 0.17}
                    x2={12.4}
                    y2={y + 0.17}
                    stroke="rgba(148,163,184,0.12)"
                    strokeWidth={0.01}
                  />
                )}
              </g>
            );
          })}
        </g>

        <g>
          <text
            x={6.1}
            y={0.98}
            fill="#cbd5e1"
            fontSize={0.24}
            fontWeight={800}
            fontFamily="monospace"
            letterSpacing={0.06}
          >
            STATUS LEGEND
          </text>
          {[
            [OK_COLOR, "COMFORT"],
            [HUM_COLOR, "COOL"],
            [WARN_COLOR, "HOT"],
            ["#6b7280", "NO DATA"],
          ].map(([color, label], i) => (
            <g key={label}>
              <rect
                x={6.12}
                y={1.24 + i * 0.4}
                width={0.28}
                height={0.18}
                fill={withAlpha(color, 0.28)}
                stroke={color}
                strokeWidth={0.012}
              />
              <text
                x={6.55}
                y={1.39 + i * 0.4}
                fill="rgba(203,213,225,0.8)"
                fontSize={0.18}
                fontFamily="monospace"
              >
                {label}
              </text>
            </g>
          ))}
          <line
            x1={9.35}
            y1={1.12}
            x2={9.35}
            y2={2.78}
            stroke="rgba(var(--accent-rgb),0.2)"
            strokeWidth={0.012}
          />
          <text
            x={9.6}
            y={1.36}
            fill="rgba(203,213,225,0.7)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            WALL 120 mm
          </text>
          <text
            x={9.6}
            y={1.72}
            fill={windowColor}
            fontSize={0.16}
            fontFamily="monospace"
          >
            GLAZED WINDOW
          </text>
          <text
            x={9.6}
            y={2.08}
            fill={doorColor}
            fontSize={0.16}
            fontFamily="monospace"
          >
            DOOR + SWING
          </text>
          <text
            x={9.6}
            y={2.44}
            fill="rgba(148,163,184,0.7)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            SCALE 1:50 @ A3
          </text>
        </g>

        <g>
          <rect
            x={6.1}
            y={3.02}
            width={6.3}
            height={1.9}
            fill="rgba(8,11,16,0.8)"
            stroke="rgba(var(--accent-rgb),0.45)"
            strokeWidth={0.02}
          />
          <line
            x1={6.1}
            y1={3.92}
            x2={12.4}
            y2={3.92}
            stroke="rgba(var(--accent-rgb),0.3)"
            strokeWidth={0.014}
          />
          <line
            x1={9.4}
            y1={3.02}
            x2={9.4}
            y2={4.92}
            stroke="rgba(var(--accent-rgb),0.3)"
            strokeWidth={0.014}
          />
          <text
            x={6.28}
            y={3.34}
            fill="rgba(203,213,225,0.7)"
            fontSize={0.17}
            fontFamily="monospace"
          >
            SMART HOME · GROUND FLOOR
          </text>
          <text
            x={6.28}
            y={3.72}
            fill="#f5f5f5"
            fontSize={0.25}
            fontWeight={800}
            fontFamily="monospace"
            letterSpacing={0.04}
          >
            AVG TEMPERATURE BY ROOM
          </text>
          <text
            x={6.28}
            y={4.3}
            fill="rgba(203,213,225,0.65)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            DWG NO. TH-01
          </text>
          <text
            x={6.28}
            y={4.66}
            fill="rgba(203,213,225,0.65)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            THERMAL OVERLAY / MQTT
          </text>
          <text
            x={9.58}
            y={3.34}
            fill="rgba(203,213,225,0.65)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            REV · LIVE
          </text>
          <text
            x={9.58}
            y={3.72}
            fill="rgba(203,213,225,0.65)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            UNITS · °C
          </text>
          <text
            x={9.58}
            y={4.3}
            fill="rgba(203,213,225,0.65)"
            fontSize={0.16}
            fontFamily="monospace"
          >
            FROM 3D MODEL
          </text>
          <text
            x={9.58}
            y={4.66}
            fill="#10b981"
            fontSize={0.16}
            fontFamily="monospace"
          >
            ● TELEMETRY ONLINE
          </text>
        </g>
      </svg>
    </Box>
  );
}

function ComparisonPanel({ points }) {
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: "100%",
      }}
    >
      <div className="sweep-line" />
      <Box sx={{ p: 1.5 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          sx={{ mb: 1 }}
        >
          <GridViewIcon sx={{ fontSize: 16, color: "primary.main" }} />
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 11, flexGrow: 1 }}
          >
            AVG TEMPERATURE BY ROOM
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 9 }}
          >
            DWG TH-01 · SCALE 1:50 · LIVE
          </Typography>
        </Stack>
        <FloorPlanDrawing points={points} />
      </Box>
    </Paper>
  );
}

function ClimatePanel({ points, compact = false }) {
  const plotted = points.filter((p) => p.hasData);
  const temps = plotted.length ? plotted.map((p) => p.temp) : [23, 27];
  const hums = plotted.length ? plotted.map((p) => p.hum) : [45, 60];
  const xDomain = [
    Math.floor(Math.min(...temps) - 1),
    Math.ceil(Math.max(...temps) + 1),
  ];
  const yDomain = [
    Math.floor(Math.min(...hums) - 4),
    Math.ceil(Math.max(...hums) + 4),
  ];
  const data = plotted.map((p) => ({
    x: p.temp,
    y: p.hum,
    temp: p.temp,
    hum: p.hum,
    name: p.name,
    color: p.color,
  }));
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 0,
        height: "100%",
      }}
    >
      <div className="sweep-line" />
      <Box
        sx={{
          p: compact ? 1.25 : 1.5,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          sx={{ mb: 0.75 }}
        >
          <SensorsIcon sx={{ fontSize: 16, color: HUM_COLOR }} />
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 11, flexGrow: 1 }}
          >
            CLIMATE MAP · TEMP × HUMIDITY
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 9 }}
          >
            hover a point
          </Typography>
        </Stack>
        <Box sx={{ width: "100%", flex: 1, minHeight: 0 }}>
          {!plotted.length ? (
            <Box
              sx={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#a3a3a3",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              No data
            </Box>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 30, left: 4, bottom: 4 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Temp"
                  domain={xDomain}
                  unit="°C"
                  tick={{ fontSize: 9, fill: "#8a8a8a" }}
                  stroke={withAlpha(TEMP_COLOR, 0.3)}
                  label={{
                    value: "°C",
                    fontSize: 9,
                    fill: "#8a8a8a",
                    position: "insideBottomRight",
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="Humidity"
                  domain={yDomain}
                  unit="%"
                  tick={{ fontSize: 9, fill: "#8a8a8a" }}
                  stroke={withAlpha(HUM_COLOR, 0.3)}
                  width={38}
                />
                <ZAxis range={[160, 160]} />
                <ReTooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={<ClimatePointTooltip />}
                />
                <Scatter
                  data={data}
                  isAnimationActive={false}
                  shape={<ClimateDot />}
                >
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                  <LabelList
                    dataKey="name"
                    position="right"
                    fill="#d4d4d4"
                    fontSize={9}
                  />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </Box>
      </Box>
    </Paper>
  );
}

export default function AnalyticsPage({
  sensorData,
  gasHistory = [],
  pmHistory = [],
  pzemHistory = [],
  connected = false,
  alertLogs,
  onAcknowledgeAlerts,
  onDeleteAlertLog,
  onClearAlertLogs,
  leds = {},
  isDay = true,
}) {
  const { t } = useSettings();
  const [selectedId, setSelectedId] = useState("master");

  const gasRows = useMemo(
    () =>
      (gasHistory || [])
        .map((h) => ({
          time: h.time || "--:--",
          value: toNum(h.value ?? h.ppm ?? h.gas),
        }))
        .filter((d) => d.value !== null),
    [gasHistory],
  );

  const points = useMemo(() => {
    const rooms = sensorData?.rooms || {};
    const gasVal = toNum(sensorData?.mq2?.ppm);
    return MONITORED_ROOMS.map((room, idx) => {
      const climate = ROOM_CLIMATE[room.id] || ROOM_CLIMATE.living;
      const live = rooms[room.id];
      const hasData = Boolean(live?.hasData);
      const temp = hasData ? toNum(live.temp) : null;
      const hum = hasData ? toNum(live.humidity) : null;
      return {
        id: room.id,
        name: room.name,
        type: room.type,
        cols: room.cols,
        rows: room.rows,
        meta: ROOM_TYPES[room.type],
        color: ROOM_TYPES[room.type].color,
        climate,
        hasData,
        temp,
        hum,
        devices: ROOM_DEVICES[room.id] || [],
        gas: room.id === "kitchen" ? gasVal : null,
        tempSeries: hasData ? live.tempHistory || [] : [],
        humSeries: hasData ? live.humHistory || [] : [],
        gasSeries: room.id === "kitchen" ? gasRows : null,
      };
    });
  }, [sensorData, gasRows]);

  const pmRows = useMemo(
    () =>
      sensorData?.outdoorPm?.hasData
        ? (pmHistory || []).map((h) => ({
            time: h.time || "--:--",
            pm25: toNum(h.pm25 ?? h.value),
            pm10: toNum(h.pm10),
          }))
        : [],
    [pmHistory, sensorData?.outdoorPm?.hasData],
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

  const dataPoints = points.filter((p) => p.hasData);
  const avgTemp = dataPoints.length
    ? mean(dataPoints.map((p) => p.temp))
    : null;
  const avgHum = dataPoints.length ? mean(dataPoints.map((p) => p.hum)) : null;
  const gasVal = toNum(sensorData?.mq2?.ppm);
  const totalDevices = points.reduce((a, p) => a + p.devices.length, 0);
  const alerts = Array.isArray(alertLogs)
    ? alertLogs.filter((l) => l.level === "alert" && !l.acknowledged).length
    : 0;
  const selectedRoom = points.find((p) => p.id === selectedId) || points[0];

  const openMonitor = () => {
    window.open(
      `${window.location.origin}${window.location.pathname}?view=monitor`,
      "_blank",
      "noopener,noreferrer",
    );
    pushAudit("NAV", "Opened standalone environment monitor");
  };

  const openDashboardInNewTab = () => {
    window.open(
      `${window.location.origin}${window.location.pathname}?view=analytics`,
      "_blank",
      "noopener,noreferrer",
    );
    pushAudit("NAV", "Opened analytics dashboard in a new tab");
  };

  return (
    <Box
      className="hud-grid analytics-scroll"
      sx={{
        position: "absolute",
        top: 58,
        left: 0,
        right: 0,
        bottom: 0,
        overflowY: "auto",
        zIndex: 0,
        backgroundColor: "#0b0b0d",
        px: 2,
        py: 2,
      }}
    >
      <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
        <Box
          sx={{
            width: 300,
            flexShrink: 0,
            position: "sticky",
            top: 0,
            display: { xs: "none", lg: "block" },
          }}
        >
          <AuditLogPanel />
        </Box>

        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: 2,
            pb: 2,
          }}
        >
          {/* ======================== Unified Dashboard Header + Circular Gauges ======================== */}
          <Paper
            className="hud-frame hud-sweep"
            elevation={0}
            sx={{
              position: "relative",
              overflow: "hidden",
              borderRadius: 0,
              p: 1.5,
            }}
          >
            <div className="sweep-line" />

            {/* Top Title Bar */}
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              sx={{ minWidth: 0 }}
            >
              <InsightsIcon
                sx={{
                  fontSize: 22,
                  color: HUD_LIGHT,
                  filter: `drop-shadow(0 0 6px ${withAlpha(HUD_WHITE, 0.35)})`,
                }}
              />
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  variant="subtitle1"
                  fontWeight={800}
                  letterSpacing="2px"
                  className="text-glow-soft"
                  sx={{ color: HUD_LIGHT }}
                >
                  ANALYTICS DASHBOARD
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: withAlpha(HUD_LIGHT, 0.65) }}
                >
                  {t("digitalTwin")} · {t("envTelemetry")}
                </Typography>
              </Box>
              <Button
                variant="outlined"
                size="small"
                startIcon={<OpenInNewIcon sx={{ fontSize: 12 }} />}
                onClick={openDashboardInNewTab}
                sx={{
                  flexShrink: 0,
                  minWidth: 0,
                  height: 24,
                  px: 1,
                  borderRadius: 0,
                  textTransform: "none",
                  fontWeight: 800,
                  fontSize: 9,
                  letterSpacing: "0.5px",
                  whiteSpace: "nowrap",
                  color: HUD_LIGHT,
                  borderColor: withAlpha(HUD_WHITE, 0.35),
                  "&:hover": {
                    color: HUD_WHITE,
                    borderColor: HUD_WHITE,
                    backgroundColor: withAlpha(HUD_WHITE, 0.06),
                  },
                }}
              >
                EXPORT
              </Button>
              <Chip
                icon={<RouterIcon sx={{ fontSize: 12 }} />}
                label={connected ? "LIVE" : "STANDBY"}
                size="small"
                sx={{
                  height: 20,
                  fontSize: 8.5,
                  fontWeight: 800,
                  letterSpacing: "0.8px",
                  color: HUD_LIGHT,
                  backgroundColor: connected
                    ? withAlpha(OK_COLOR, 0.18)
                    : withAlpha(HUD_LIGHT, 0.1),
                  border: `1px solid ${connected ? withAlpha(OK_COLOR, 0.45) : "transparent"}`,
                  "& .MuiChip-icon": {
                    color: connected ? OK_COLOR : HUD_LIGHT,
                  },
                }}
              />
            </Stack>

            <Divider
              sx={{ my: 1.25, borderColor: withAlpha(HUD_WHITE, 0.16) }}
            />

            {/* Telemetry Header Strip: จัดวางแบบ 3 : 2 : 3 สมดุลกันและขนาดเท่ากันทั้งแถว */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "1fr 1fr",
                  lg: "minmax(0, 3fr) auto minmax(0, 2fr) auto minmax(0, 3fr)",
                },
                alignItems: "center",
                gap: { xs: 1.5, lg: 1 },
              }}
            >
              {/* กลุ่มที่ 1: สภาพอากาศภายในห้อง (3 วงกลม) */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 0.5,
                  minWidth: 0,
                }}
              >
                <HeaderGauge
                  size={68}
                  icon={<ThermostatIcon sx={{ fontSize: 13 }} />}
                  label="AVG TEMP"
                  value={avgTemp === null ? "No data" : avgTemp.toFixed(1)}
                  unit="°C"
                  progress={avgTemp === null ? 0 : (avgTemp / 45) * 100}
                  sub="เฉลี่ยทุกห้อง"
                />
                <HeaderGauge
                  size={68}
                  icon={<WaterDropIcon sx={{ fontSize: 13 }} />}
                  label="AVG HUMIDITY"
                  value={avgHum === null ? "No data" : avgHum.toFixed(1)}
                  unit="%"
                  progress={avgHum === null ? 0 : avgHum}
                  sub="เฉลี่ยทุกห้อง"
                />
                <HeaderGauge
                  size={68}
                  icon={<Co2Icon sx={{ fontSize: 14 }} />}
                  label="AIR QUALITY"
                  value={gasVal === null ? "--" : gasVal.toFixed(0)}
                  unit="ppm"
                  progress={gasVal === null ? 0 : (gasVal / 1200) * 100}
                  sub={gasStatus(gasVal).label}
                />
              </Box>

              <Divider
                orientation="vertical"
                flexItem
                sx={{
                  display: { xs: "none", lg: "block" },
                  borderColor: withAlpha(HUD_WHITE, 0.14),
                  my: 0.5,
                }}
              />

              {/* กลุ่มที่ 2: ค่าฝุ่นภายนอก (2 วงกลม) */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 0.5,
                  minWidth: 0,
                }}
              >
                <HeaderGauge
                  size={68}
                  icon={<AirIcon sx={{ fontSize: 13 }} />}
                  label="PM2.5"
                  value={pm25 === null ? "No data" : pm25}
                  unit="µg/m³"
                  progress={pm25 === null ? 0 : (pm25 / 150) * 100}
                  sub="OUTDOOR"
                />
                <HeaderGauge
                  size={68}
                  icon={<AirIcon sx={{ fontSize: 13 }} />}
                  label="PM10"
                  value={pm10 === null ? "No data" : pm10}
                  unit="µg/m³"
                  progress={pm10 === null ? 0 : (pm10 / 250) * 100}
                  sub="OUTDOOR"
                />
              </Box>

              <Divider
                orientation="vertical"
                flexItem
                sx={{
                  display: { xs: "none", lg: "block" },
                  borderColor: withAlpha(HUD_WHITE, 0.14),
                  my: 0.5,
                }}
              />

              {/* กลุ่มที่ 3: สถานะระบบและอุปกรณ์ (3 วงกลมขนาดเท่ากัน ไม่โดนตัดคำ) */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: 0.5,
                  minWidth: 0,
                }}
              >
                <HeaderGauge
                  size={68}
                  icon={<SensorsIcon sx={{ fontSize: 13 }} />}
                  label="DEVICES"
                  value={totalDevices}
                  unit="NODES"
                  progress={totalDevices > 0 ? 100 : 0}
                  sub={`${points.length} rooms`}
                />
                <HeaderGauge
                  size={68}
                  icon={<WarningAmberIcon sx={{ fontSize: 13 }} />}
                  label="ALERTS"
                  value={alerts}
                  unit="ACTIVE"
                  progress={alerts > 0 ? Math.min(100, alerts * 20) : 0}
                  sub={alerts > 0 ? "ต้องตรวจสอบ" : "ปกติ"}
                  accentColor={alerts > 0 ? ALERT_COLOR : HUD_WHITE}
                />
                <HeaderGauge
                  size={68}
                  icon={<RouterIcon sx={{ fontSize: 13 }} />}
                  label="LINK STATUS"
                  value={connected ? "LIVE" : "STBY"}
                  unit={connected ? "ONLINE" : "IDLE"}
                  progress={connected ? 100 : 25}
                  sub="MQTT / Sensors"
                  accentColor={connected ? OK_COLOR : HUD_WHITE}
                />
              </Box>
            </Box>
          </Paper>

          <SectionTitle
            index="01"
            icon={<AccountTreeIcon sx={{ fontSize: 16 }} />}
            title={t("digitalTwin")}
            sub="ห้องที่เลือก • หมุนช้าแบบล็อคมุมมอง"
          />
          <DigitalTwinPanel
            room={selectedRoom}
            rooms={points}
            onSelect={setSelectedId}
            leds={leds}
            sensorData={sensorData}
            isDay={isDay}
          />

          <SectionTitle
            index="02"
            icon={<InsightsIcon sx={{ fontSize: 16 }} />}
            title={t("envTelemetry")}
            sub="แนวโน้มเซนเซอร์แบบเรียลไทม์"
            action={
              <Button
                variant="outlined"
                size="small"
                endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                onClick={openMonitor}
                className="btn-glow-outlined"
                sx={{
                  borderRadius: 0,
                  textTransform: "none",
                  fontWeight: 800,
                  fontSize: 10,
                  letterSpacing: "0.6px",
                  whiteSpace: "nowrap",
                }}
              >
                OPEN LIVE MONITOR
              </Button>
            }
          />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, minmax(0, 1fr))",
              },
              alignItems: "start",
              gap: 2,
            }}
          >
            {/* คอลัมน์ซ้าย: Temp / Humid / Gas เรียงลงมา */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 2,
                minWidth: 0,
              }}
            >
              <TelemetryCard
                title="TEMPERATURE TREND"
                icon={<ThermostatIcon sx={{ fontSize: 14 }} />}
                color={TEMP_COLOR}
                metric="temp"
                unit="°C"
                gradientId="an-temp"
                points={points}
                pmRows={pmRows}
              />
              <TelemetryCard
                title="HUMIDITY TREND"
                icon={<WaterDropIcon sx={{ fontSize: 14 }} />}
                color={HUM_COLOR}
                metric="hum"
                unit="%"
                gradientId="an-hum"
                points={points}
                pmRows={pmRows}
              />
              <TelemetryCard
                title="GAS / SMOKE TREND"
                icon={<Co2Icon sx={{ fontSize: 14 }} />}
                color={GAS_COLOR}
                metric="gas"
                unit="ppm"
                gradientId="an-gas"
                points={points}
                pmRows={pmRows}
                singleSeries={gasRows}
              />
            </Box>

            {/* คอลัมน์ขวา: PM2.5 / PM10 เรียงลงมา */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 2,
                minWidth: 0,
              }}
            >
              <PmTrendPanel metric="pm25" rows={pmRows} idPrefix="an-pm25" />
              <PmTrendPanel metric="pm10" rows={pmRows} idPrefix="an-pm10" />
            </Box>
          </Box>

          <SectionTitle
            index="03"
            icon={<GridViewIcon sx={{ fontSize: 16 }} />}
            title="SPATIAL CLIMATE · TEMP × HUMIDITY"
            sub="แผนที่ห้องและตำแหน่งค่าเฉลี่ย • ชี้ที่จุดเพื่อดูค่า"
          />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                lg: "minmax(0, 0.9fr) minmax(0, 1.1fr)",
              },
              alignItems: "stretch",
              gap: 2,
            }}
          >
            <Box sx={{ height: 360, minWidth: 0 }}>
              <ComparisonPanel points={points} />
            </Box>
            <Box sx={{ height: 360, minWidth: 0 }}>
              <ClimatePanel points={points} />
            </Box>
          </Box>

          <SectionTitle
            index="04"
            icon={
              <ElectricMeterIcon sx={{ fontSize: 16, color: "primary.main" }} />
            }
            title={`${t("energyFlow")} · PZEM AC`}
            sub="แบบ Drawing 2D จริง • เส้น AC/DC • ค่า AC เท่านั้น"
            action={
              <Chip
                label="PZEM-004T v3 / AC ONLY"
                size="small"
                sx={{
                  height: 22,
                  fontSize: 9,
                  fontWeight: 800,
                  color: ENERGY_COLORS.ac,
                  backgroundColor: withAlpha(ENERGY_COLORS.ac, 0.08),
                  border: `1px solid ${withAlpha(ENERGY_COLORS.ac, 0.4)}`,
                }}
              />
            }
          />
          <Box sx={{ height: 340 }}>
            <EnergyPanel sensorData={sensorData} pzemHistory={pzemHistory} />
          </Box>

          <SectionTitle
            index="05"
            icon={<SensorsIcon sx={{ fontSize: 16 }} />}
            title={t("roomClimateDetail")}
            sub="กราฟอุณหภูมิ / ความชื้น / แก๊ส แยกตามห้อง (กดการ์ดเพื่อดู 3D)"
          />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                lg: "repeat(4, minmax(0, 1fr))",
              },
              alignItems: "stretch",
              gap: 2,
            }}
          >
            {points.map((p) => (
              <RoomCard
                key={p.id}
                p={p}
                selected={p.id === selectedRoom.id}
                onSelect={setSelectedId}
              />
            ))}
          </Box>

          <AlertLogPanel
            logs={alertLogs}
            sensorData={sensorData}
            leds={leds}
            isDay={isDay}
            onAcknowledge={onAcknowledgeAlerts}
            onDelete={onDeleteAlertLog}
            onClear={onClearAlertLogs}
          />
        </Box>
      </Box>
    </Box>
  );
}

export { CompactTwinPanel, RoomStrip };
