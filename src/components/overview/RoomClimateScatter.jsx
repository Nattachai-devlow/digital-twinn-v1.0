// src/components/overview/RoomClimateScatter.jsx
// Scatter plot: ค่าเฉลี่ยอุณหภูมิ × ความชื้น ของแต่ละห้อง
// - ย่อ: แผงเล็กด้านล่าง แสดงแต่กราฟ
// - ขยาย: เด้งเต็มจอ แสดงกราฟใหญ่ + รายละเอียดต่อห้อง (ธีมเดียวกัน)
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Paper,
  Box,
  Typography,
  Stack,
  Divider,
  IconButton,
  Tooltip,
} from "@mui/material";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseIcon from "@mui/icons-material/Close";
import ScatterPlotIcon from "@mui/icons-material/ScatterPlot";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
  ReferenceArea,
} from "recharts";

import { MONITORED_ROOMS, ROOM_TYPES, ROOM_CLIMATE } from "./floorPlanData";

const TEMP_COLOR = "#ff4d5a";
const HUM_COLOR = "#38bdf8";
const COMFORT_COLOR = "#10b981";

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

function tempStatus(v, [min, max]) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v < min) return { label: "COOL", color: HUM_COLOR };
  if (v > max) return { label: "HOT", color: "#f59e0b" };
  return { label: "COMFORT", color: COMFORT_COLOR };
}

function humStatus(v, [min, max]) {
  if (v === null) return { label: "NO DATA", color: "#a3a3a3" };
  if (v < min) return { label: "DRY", color: "#f59e0b" };
  if (v > max) return { label: "HUMID", color: HUM_COLOR };
  return { label: "COMFORT", color: COMFORT_COLOR };
}

function buildPoints(sensorData) {
  return MONITORED_ROOMS.map((room) => {
    const climate = ROOM_CLIMATE[room.id] || ROOM_CLIMATE.living;
    const live = sensorData?.rooms?.[room.id];
    const hasData = Boolean(live?.hasData);
    return {
      id: room.id,
      name: room.name,
      type: room.type,
      color: ROOM_TYPES[room.type].color,
      temp: hasData ? toNum(live.temp) : null,
      hum: hasData ? toNum(live.humidity) : null,
      hasData,
      tempRange: climate.tempRange,
      humRange: climate.humRange,
    };
  });
}

function RoomPoint(props) {
  const { cx, cy, showLabel, compact = false } = props;
  const datum = props.payload || props;
  if (cx == null || cy == null) return null;
  const color = datum.color || "var(--accent)";
  const label = datum.name || "";
  return (
    <g style={{ cursor: "pointer", pointerEvents: "auto" }}>
      <circle cx={cx} cy={cy} r={compact ? 13 : 11} fill="transparent" />
      <circle cx={cx} cy={cy} r={11} fill={color} fillOpacity={0.16} />
      <circle
        cx={cx}
        cy={cy}
        r={compact ? 6.5 : 5.5}
        fill={color}
        stroke="#08080a"
        strokeWidth={1.4}
      />
      {showLabel && (
        <text
          x={cx}
          y={cy - 12}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          fill="#f0f0f0"
          style={{
            paintOrder: "stroke",
            stroke: "rgba(0,0,0,0.9)",
            strokeWidth: 2.6,
            strokeLinejoin: "round",
          }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

function ScatterTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <Paper
      className="hud-frame"
      elevation={0}
      sx={{ px: 1.25, py: 0.9, borderRadius: 0, minWidth: 132 }}
    >
      <Stack direction="row" alignItems="center" spacing={0.6} sx={{ mb: 0.5 }}>
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: d.color,
            boxShadow: `0 0 8px ${d.color}`,
          }}
        />
        <Typography variant="caption" fontWeight={800} letterSpacing="0.5px">
          {d.name}
        </Typography>
      </Stack>
      <Typography
        variant="caption"
        className="data-readout"
        display="block"
        sx={{ color: TEMP_COLOR, fontWeight: 700 }}
      >
        TEMP {d.hasData ? `${d.temp.toFixed(1)} °C` : "No data"}
      </Typography>
      <Typography
        variant="caption"
        className="data-readout"
        display="block"
        sx={{ color: HUM_COLOR, fontWeight: 700 }}
      >
        HUM {d.hasData ? `${d.hum.toFixed(1)} %` : "No data"}
      </Typography>
    </Paper>
  );
}

function ClimateScatterChart({ points, showLabels = false, compact = false }) {
  const plotted = points.filter((p) => p.hasData);
  const temps = plotted.length ? plotted.map((p) => p.temp) : [23, 27];
  const hums = plotted.length ? plotted.map((p) => p.hum) : [45, 60];
  const tMin = Math.floor(Math.min(...temps)) - 1;
  const tMax = Math.ceil(Math.max(...temps)) + 1;
  const hMin = Math.floor(Math.min(...hums)) - 4;
  const hMax = Math.ceil(Math.max(...hums)) + 4;

  if (!plotted.length) {
    return (
      <Box
        sx={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#a3a3a3",
          fontSize: compact ? 11 : 14,
          fontWeight: 700,
          letterSpacing: "0.5px",
        }}
      >
        No data
      </Box>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart
        margin={{
          top: compact ? 6 : 18,
          right: compact ? 10 : 18,
          bottom: compact ? 0 : 26,
          left: compact ? -26 : 0,
        }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
        {/* โซนสบาย (comfort zone) อ้างอิงคร่าวๆ */}
        <ReferenceArea
          x1={23}
          x2={27}
          y1={45}
          y2={60}
          fill={withAlpha(COMFORT_COLOR, 0.07)}
          stroke={withAlpha(COMFORT_COLOR, 0.3)}
          strokeDasharray="4 4"
          ifOverflow="extendDomain"
        />
        <XAxis
          type="number"
          dataKey="temp"
          name="Temp"
          unit="°C"
          domain={[tMin, tMax]}
          tick={{ fontSize: compact ? 8 : 11, fill: "#8a8a8a" }}
          stroke={withAlpha(TEMP_COLOR, 0.4)}
          tickCount={compact ? 4 : 8}
          label={
            compact
              ? undefined
              : {
                  value: "TEMPERATURE (°C)",
                  position: "insideBottom",
                  offset: -14,
                  fill: TEMP_COLOR,
                  fontSize: 11,
                  fontWeight: 700,
                }
          }
        />
        <YAxis
          type="number"
          dataKey="hum"
          name="Hum"
          unit="%"
          domain={[hMin, hMax]}
          tick={{ fontSize: compact ? 8 : 11, fill: "#8a8a8a" }}
          stroke={withAlpha(HUM_COLOR, 0.4)}
          width={compact ? 24 : 44}
          label={
            compact
              ? undefined
              : {
                  value: "HUMIDITY (%)",
                  angle: -90,
                  position: "insideLeft",
                  offset: 12,
                  fill: HUM_COLOR,
                  fontSize: 11,
                  fontWeight: 700,
                }
          }
        />
        <ZAxis range={[1, 1]} />
        <ReTooltip
          cursor={{ strokeDasharray: "3 3", stroke: "rgba(255,255,255,0.25)" }}
          content={<ScatterTooltip />}
        />
        <Scatter
          data={plotted}
          isAnimationActive={false}
          shape={(p) => (
            <RoomPoint {...p} showLabel={showLabels} compact={compact} />
          )}
        />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

function RoomDetailRow({ point }) {
  const ts = tempStatus(point.temp, point.tempRange);
  const hs = humStatus(point.hum, point.humRange);
  return (
    <Box
      sx={{
        p: 1,
        border: `1px solid ${withAlpha(point.color, 0.4)}`,
        background: `linear-gradient(150deg, ${withAlpha(
          point.color,
          0.1,
        )} 0%, rgba(8,6,7,0.5) 70%)`,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.75}
        sx={{ mb: 0.6 }}
      >
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            backgroundColor: point.color,
            boxShadow: `0 0 8px ${point.color}`,
            flexShrink: 0,
          }}
        />
        <Typography
          variant="body2"
          fontWeight={700}
          sx={{ flexGrow: 1 }}
          noWrap
        >
          {point.name}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          letterSpacing="0.5px"
          sx={{ fontSize: 9 }}
        >
          {ROOM_TYPES[point.type].label}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1}>
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <ThermostatIcon sx={{ fontSize: 13, color: TEMP_COLOR }} />
            <Typography
              variant="caption"
              sx={{ color: TEMP_COLOR, fontWeight: 700, fontSize: 9.5 }}
            >
              TEMP
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: ts.color,
                boxShadow: `0 0 6px ${ts.color}`,
              }}
            />
          </Stack>
          <Typography
            className="data-readout"
            sx={{
              fontSize: point.hasData ? 20 : 14,
              fontWeight: 800,
              lineHeight: 1.45,
              color: point.hasData ? TEMP_COLOR : "#a3a3a3",
              textShadow: point.hasData
                ? `0 0 10px ${withAlpha(TEMP_COLOR, 0.45)}`
                : "none",
            }}
          >
            {point.hasData ? point.temp.toFixed(1) : "No data"}
            {point.hasData && (
              <Typography component="span" variant="caption" sx={{ ml: 0.3 }}>
                °C
              </Typography>
            )}
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontSize: 8.5, letterSpacing: "0.5px", color: ts.color }}
          >
            {ts.label}
          </Typography>
        </Box>

        <Divider orientation="vertical" flexItem />

        <Box sx={{ flex: 1 }}>
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <WaterDropIcon sx={{ fontSize: 13, color: HUM_COLOR }} />
            <Typography
              variant="caption"
              sx={{ color: HUM_COLOR, fontWeight: 700, fontSize: 9.5 }}
            >
              HUM
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: hs.color,
                boxShadow: `0 0 6px ${hs.color}`,
              }}
            />
          </Stack>
          <Typography
            className="data-readout"
            sx={{
              fontSize: point.hasData ? 20 : 14,
              fontWeight: 800,
              lineHeight: 1.45,
              color: point.hasData ? HUM_COLOR : "#a3a3a3",
              textShadow: point.hasData
                ? `0 0 10px ${withAlpha(HUM_COLOR, 0.45)}`
                : "none",
            }}
          >
            {point.hasData ? point.hum.toFixed(1) : "No data"}
            {point.hasData && (
              <Typography component="span" variant="caption" sx={{ ml: 0.3 }}>
                %
              </Typography>
            )}
          </Typography>
          <Typography
            variant="caption"
            sx={{ fontSize: 8.5, letterSpacing: "0.5px", color: hs.color }}
          >
            {hs.label}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}

export default function RoomClimateScatter({ sensorData }) {
  const [expanded, setExpanded] = useState(false);

  const points = useMemo(() => buildPoints(sensorData), [sensorData]);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <>
      {/* แผงย่อ: ด้านล่าง แสดงแต่กราฟ (สี่เหลี่ยมผืนผ้าแนวนอน) */}
      <Paper
        className="hud-frame hud-sweep header-entry overview-mini-panel"
        elevation={0}
        sx={{
          position: "relative",
          width: "100%",
          height: "100%",
          minWidth: 0,
          borderRadius: 0,
        }}
      >
        <div className="sweep-line" />
        <Box sx={{ p: 0.8 }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.5}
            sx={{ mb: 0.2 }}
          >
            <ScatterPlotIcon sx={{ fontSize: 13, color: "primary.main" }} />
            <Typography
              variant="caption"
              className="hud-title"
              sx={{ fontSize: 9.5, flexGrow: 1 }}
            >
              Climate Matrix
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              sx={{ fontSize: 7.5, letterSpacing: "0.4px" }}
            >
              AVG / ROOM · TEMP × HUM
            </Typography>
            <Tooltip title="ขยายเต็มจอ">
              <IconButton
                size="small"
                onClick={() => setExpanded(true)}
                sx={{
                  p: 0.3,
                  color: "primary.light",
                  border: "1px solid rgba(var(--accent-rgb), 0.5)",
                  backgroundColor: "rgba(var(--accent-rgb), 0.12)",
                  "&:hover": {
                    backgroundColor: "rgba(var(--accent-rgb), 0.28)",
                    boxShadow: "0 0 14px rgba(var(--accent-rgb), 0.5)",
                  },
                }}
              >
                <OpenInFullIcon sx={{ fontSize: 13 }} />
              </IconButton>
            </Tooltip>
          </Stack>

          <Box sx={{ width: "100%", height: 135 }}>
            <ClimateScatterChart points={points} compact />
          </Box>
        </Box>
      </Paper>

      {/* แผงขยายเต็มจอ — portal ไปที่ body เพื่ออยู่เหนือ MainNav */}
      {expanded &&
        createPortal(
          <Box
            onClick={() => setExpanded(false)}
            sx={{
              position: "fixed",
              inset: 0,
              zIndex: 2000,
              backgroundColor: "rgba(4, 2, 3, 0.82)",
              backdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              p: { xs: 1.5, md: 3 },
              animation: "fade-in-up 0.25s ease-out",
            }}
          >
            <Paper
              onClick={(e) => e.stopPropagation()}
              className="hud-frame hud-sweep"
              elevation={0}
              sx={{
                width: "min(1180px, 96vw)",
                height: "min(760px, 92vh)",
                borderRadius: 0,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow:
                  "0 24px 70px rgba(0,0,0,0.8), 0 0 34px rgba(var(--accent-rgb),0.22)",
              }}
            >
              <div className="sweep-line" />

              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{
                  px: 2,
                  py: 1.25,
                  borderBottom: "1px solid rgba(var(--accent-rgb), 0.25)",
                  flexShrink: 0,
                }}
              >
                <ScatterPlotIcon sx={{ fontSize: 20, color: "primary.main" }} />
                <Typography
                  variant="subtitle1"
                  fontWeight={800}
                  letterSpacing="1.5px"
                  className="text-glow-soft"
                >
                  CLIMATE MATRIX
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: "none", sm: "block" } }}
                >
                  ค่าเฉลี่ยอุณหภูมิ–ความชื้นต่อห้อง
                </Typography>
                <Box sx={{ flexGrow: 1 }} />
                <Tooltip title="ปิด (Esc)">
                  <IconButton
                    onClick={() => setExpanded(false)}
                    sx={{
                      color: "primary.light",
                      border: "1px solid rgba(var(--accent-rgb), 0.5)",
                      "&:hover": {
                        backgroundColor: "rgba(var(--accent-rgb), 0.28)",
                        boxShadow: "0 0 14px rgba(var(--accent-rgb), 0.5)",
                      },
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <Box
                sx={{
                  flexGrow: 1,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: { xs: "column", md: "row" },
                }}
              >
                <Box
                  sx={{
                    flexGrow: 1,
                    minWidth: 0,
                    minHeight: 0,
                    p: 1.5,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Box sx={{ flexGrow: 1, minHeight: { xs: 200, md: 0 } }}>
                    <ClimateScatterChart points={points} showLabels />
                  </Box>
                </Box>

                <Divider
                  orientation="vertical"
                  flexItem
                  sx={{ display: { xs: "none", md: "block" } }}
                />

                <Box
                  sx={{
                    width: { xs: "100%", md: 350 },
                    flexShrink: 0,
                    overflowY: "auto",
                    p: 1.5,
                    borderTop: {
                      xs: "1px solid rgba(var(--accent-rgb),0.25)",
                      md: "none",
                    },
                  }}
                >
                  <Typography
                    variant="caption"
                    className="hud-title"
                    sx={{ fontSize: 11, mb: 1 }}
                  >
                    Room Breakdown
                  </Typography>
                  <Stack spacing={1}>
                    {points.map((p) => (
                      <RoomDetailRow key={p.id} point={p} />
                    ))}
                  </Stack>
                </Box>
              </Box>
            </Paper>
          </Box>,
          document.body,
        )}
    </>
  );
}
