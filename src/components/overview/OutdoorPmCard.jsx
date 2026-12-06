// src/components/overview/OutdoorPmCard.jsx
// Info graphic ฝุ่น PM นอกบ้าน — แผงย่อแบบแท็บ + ขยายเต็มจอ
// Theme: Matte Black & Matte Red | Graphs: Blue (PM2.5) & Deep Green (PM10) | Map: Google Maps Dark Style
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Paper,
  Box,
  Typography,
  Stack,
  Chip,
  Tooltip,
  IconButton,
  Button,
} from "@mui/material";
import AirIcon from "@mui/icons-material/Air";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseIcon from "@mui/icons-material/Close";
import SentimentVerySatisfiedIcon from "@mui/icons-material/SentimentVerySatisfied";
import SentimentSatisfiedIcon from "@mui/icons-material/SentimentSatisfied";
import SentimentNeutralIcon from "@mui/icons-material/SentimentNeutral";
import SentimentDissatisfiedIcon from "@mui/icons-material/SentimentDissatisfied";
import SentimentVeryDissatisfiedIcon from "@mui/icons-material/SentimentVeryDissatisfied";
import SickIcon from "@mui/icons-material/Sick";
import DangerousIcon from "@mui/icons-material/Dangerous";
import MasksIcon from "@mui/icons-material/Masks";
import PersonalInjuryIcon from "@mui/icons-material/PersonalInjury";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
} from "recharts";

// --- THEME PALETTE: MATTE BLACK & MATTE RED ---
const MATTE_BG = "#0A0A0C";
const MATTE_CARD = "rgba(19,18,20,0.96)";
const MATTE_PANEL = "rgba(17,16,18,0.92)";
const MATTE_BORDER = "rgba(var(--accent-rgb), 0.22)";
const MATTE_RED = "var(--accent)";
const MATTE_RED_DARK = "var(--accent-dark)";
const MATTE_RED_TEXT = "var(--accent-light)";

// --- GRAPH SPECIFIC COLORS ---
const PM25_COLOR = "#38BDF8"; // ฟ้าอ่อน
const PM25_GRADIENT = ["#0284C7", "#38BDF8"]; // ฟ้าเข้ม -> ฟ้าอ่อน
const PM10_COLOR = "#10B981"; // เขียวเข้ม/มรกต
const PM10_GRADIENT = ["#065F46", "#10B981"]; // เขียวเข้มจัด -> เขียวเข้ม

function withAlpha(hex, alpha) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const AQI_LEVELS = [
  { max: 25, label: "GOOD", th: "ดี", color: "#10b981" },
  { max: 50, label: "MODERATE", th: "ปานกลาง", color: "#facc15" },
  { max: 100, label: "SENSITIVE", th: "เริ่มส่งผลต่อสุขภาพ", color: "#f59e0b" },
  { max: 150, label: "UNHEALTHY", th: "ไม่ดีต่อสุขภาพ", color: "#ef4444" },
  { max: 350, label: "VERY HIGH", th: "ไม่ดีมาก", color: "#991b1b" },
  { max: Infinity, label: "HAZARDOUS", th: "อันตราย", color: "#7f1d1d" },
];

const TOOLTIP_STYLE = {
  fontSize: "11px",
  borderRadius: 0,
  backgroundColor: "#0F0E10",
  color: "#F8FAFC",
  border: "1px solid rgba(var(--accent-rgb), 0.55)",
};

const expandButtonSx = {
  color: "#E4E4E7",
  border: "1px solid rgba(var(--accent-rgb), 0.35)",
  backgroundColor: "rgba(var(--accent-rgb), 0.12)",
  "&:hover": {
    color: "#FFFFFF",
    backgroundColor: "var(--accent)",
    borderColor: "var(--accent)",
  },
};

const UI_FONT = '"Chakra Petch", "Kanit", sans-serif';
const MONO_FONT = '"IBM Plex Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace';

const sectionTitleSx = {
  fontFamily: UI_FONT,
  fontSize: 9.5,
  fontWeight: 800,
  letterSpacing: "1.2px",
  color: "#e4e4e7",
  textTransform: "uppercase",
};

const topicChipSx = {
  height: 16,
  fontFamily: UI_FONT,
  fontSize: 7.5,
  fontWeight: 800,
  color: "var(--accent-light)",
  backgroundColor: "rgba(var(--accent-rgb), 0.12)",
  border: "1px solid rgba(var(--accent-rgb), 0.35)",
  "& .MuiChip-label": { px: 0.6 },
};

const SCALE_SEGMENTS = [
  { label: "GOOD", color: "#10B981", Icon: SentimentVerySatisfiedIcon },
  { label: "MODERATE", color: "#FACC15", Icon: AirIcon },
  { label: "SENSITIVE", color: "#F59E0B", Icon: PersonalInjuryIcon },
  { label: "UNHEALTHY", color: "#EF4444", Icon: MasksIcon },
  { label: "VERY HIGH", color: "#991B1B", Icon: WarningAmberIcon },
  { label: "HAZARDOUS", color: "#7F1D1D", Icon: DangerousIcon },
];

// ขนาดหน้าปัดวงกลมแบบ 2 ชั้น (วงนอก PM2.5 / วงใน PM10)
const GAUGE_SIZE = 66;
const OUTER_RADIUS = 28;
const OUTER_CIRCUMFERENCE = 2 * Math.PI * OUTER_RADIUS;
const INNER_RADIUS = 21.5;
const INNER_CIRCUMFERENCE = 2 * Math.PI * INNER_RADIUS;
const SCALE_COUNT = SCALE_SEGMENTS.length;

function levelIndexFor(value) {
  const found = AQI_LEVELS.findIndex((level) => value <= level.max);
  return found < 0 ? AQI_LEVELS.length - 1 : found;
}

function scalePosition(value) {
  if (value === null || !Number.isFinite(value)) return 100 / SCALE_COUNT / 2;
  const v = Math.max(0, value);
  const levelIndex = levelIndexFor(v);
  const previousMax = levelIndex === 0 ? 0 : AQI_LEVELS[levelIndex - 1].max;
  const levelMax = AQI_LEVELS[levelIndex].max;
  const span =
    levelMax === Infinity ? 350 - previousMax : levelMax - previousMax;
  const fraction =
    levelMax === Infinity
      ? 1
      : Math.min(1, Math.max(0, (v - previousMax) / span));
  return ((levelIndex + fraction) / SCALE_COUNT) * 100;
}

function clampMarker(pos) {
  return Math.min(91, Math.max(9, pos));
}

const LEVEL_ICONS = [
  SentimentVerySatisfiedIcon,
  SentimentSatisfiedIcon,
  SentimentNeutralIcon,
  SentimentDissatisfiedIcon,
  SentimentVeryDissatisfiedIcon,
  SickIcon,
];

function getStatusRange(status) {
  if (status.index < 0 || !AQI_LEVELS[status.index]) return "No data";
  const level = AQI_LEVELS[status.index];
  if (level.max === Infinity) return `>${AQI_LEVELS[status.index - 1].max}`;
  return `${status.index === 0 ? 0 : AQI_LEVELS[status.index - 1].max + 1}–${level.max}`;
}

function MoodFace({ status, size = 15 }) {
  const index = status.index ?? -1;
  const Icon =
    index < 0
      ? SentimentNeutralIcon
      : LEVEL_ICONS[index] || SentimentNeutralIcon;
  const color = index < 0 ? "#a3a3a3" : status.color;

  return (
    <Icon
      aria-hidden="true"
      sx={{
        fontSize: size,
        color,
      }}
    />
  );
}

// ตัวชี้สเกล: PM2.5 อยู่ด้านบน (ชี้ลง) / PM10 อยู่ด้านล่าง (ชี้ขึ้น)
function ScaleMarker({ pos, label, variant, color }) {
  const isTop = variant === "top";
  const markerColor = color || (isTop ? PM25_COLOR : PM10_COLOR);

  return (
    <Box
      sx={{
        position: "absolute",
        left: `${clampMarker(pos)}%`,
        ...(isTop ? { top: 0 } : { bottom: 0 }),
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        zIndex: 5,
        pointerEvents: "none",
      }}
    >
      {isTop ? (
        <>
          <Box
            component="span"
            sx={{
              fontFamily: MONO_FONT,
              fontSize: 7.5,
              fontWeight: 900,
              lineHeight: "10px",
              letterSpacing: "0.4px",
              px: 0.45,
              py: "1px",
              backgroundColor: "#0D0C0E",
              border: `1px solid ${withAlpha(markerColor, 0.55)}`,
              color: "#F4F4F5",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </Box>
          <Box
            sx={{
              width: "1.5px",
              height: "3px",
              backgroundColor: markerColor,
            }}
          />
          <Box
            sx={{
              width: 0,
              height: 0,
              borderLeft: "4px solid transparent",
              borderRight: "4px solid transparent",
              borderTop: `4.5px solid ${markerColor}`,
            }}
          />
        </>
      ) : (
        <>
          <Box
            sx={{
              width: 0,
              height: 0,
              borderLeft: "4px solid transparent",
              borderRight: "4px solid transparent",
              borderBottom: `4.5px solid ${markerColor}`,
            }}
          />
          <Box
            sx={{
              width: "1.5px",
              height: "3px",
              backgroundColor: markerColor,
            }}
          />
          <Box
            component="span"
            sx={{
              fontFamily: MONO_FONT,
              fontSize: 7.5,
              fontWeight: 900,
              lineHeight: "10px",
              letterSpacing: "0.4px",
              px: 0.45,
              py: "1px",
              backgroundColor: "#0D0C0E",
              border: `1px solid ${withAlpha(markerColor, 0.55)}`,
              color: "#F4F4F5",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </Box>
        </>
      )}
    </Box>
  );
}

const toNum = (v) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

function pm25Status(v) {
  if (v === null) {
    return { label: "NO DATA", th: "ไม่มีข้อมูล", color: "#a3a3a3", index: -1 };
  }
  const index = levelIndexFor(v);
  return { ...AQI_LEVELS[index], index };
}

function pm10Status(v) {
  if (v === null) {
    return { label: "NO DATA", th: "ไม่มีข้อมูล", color: "#a3a3a3", index: -1 };
  }
  const index = levelIndexFor(v);
  return { ...AQI_LEVELS[index], index };
}

function normalize(history) {
  const rows = (history || [])
    .map((h) => ({
      time: h.time || "--:--",
      pm25: toNum(h.pm25 ?? h.value),
      pm10: toNum(h.pm10),
    }))
    .filter((r) => r.pm25 !== null || r.pm10 !== null);
  return rows.slice(-36);
}

function latest(rows, key) {
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (rows[i][key] !== null) return rows[i][key];
  }
  return null;
}

function statsFor(rows, key) {
  const values = rows
    .map((row) => row[key])
    .filter((value) => Number.isFinite(value));
  if (!values.length) return { min: null, avg: null, max: null, last: null };
  return {
    min: Math.min(...values),
    avg: Math.round(values.reduce((a, b) => a + b, 0) / values.length),
    max: Math.max(...values),
    last: values[values.length - 1],
  };
}

function pctDelta(current, previous) {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0)
    return null;
  return ((current - previous) / previous) * 100;
}

function splitPeriods(rows) {
  if (rows.length <= 1) return { previousRows: rows, currentRows: rows };
  const mid = Math.floor(rows.length / 2);
  return { previousRows: rows.slice(0, mid), currentRows: rows.slice(mid) };
}

function buildPeriodSeries(rows) {
  const { previousRows, currentRows } = splitPeriods(rows);
  const length = Math.max(previousRows.length, currentRows.length);

  return Array.from({ length }, (_, index) => {
    const current = currentRows[index] || null;
    const previous = previousRows[index] || null;
    return {
      time: current?.time || previous?.time || "--:--",
      pm25: current?.pm25 ?? null,
      pm25Prev: previous?.pm25 ?? null,
      pm10: current?.pm10 ?? null,
      pm10Prev: previous?.pm10 ?? null,
    };
  });
}

function aqiRange(level, idx) {
  if (level.max === Infinity) return ">350";
  return `${idx === 0 ? 0 : AQI_LEVELS[idx - 1].max + 1}–${level.max}`;
}

function TrendChart({
  rows,
  metric,
  previousKey,
  color,
  gradient = [color, color],
  idPrefix,
}) {
  const [gradientStart, gradientEnd] = gradient;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={rows}
        margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
      >
        <defs>
          <linearGradient id={`${idPrefix}-stroke`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={gradientStart} />
            <stop offset="100%" stopColor={gradientEnd} />
          </linearGradient>
          <linearGradient id={`${idPrefix}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={gradientEnd} stopOpacity={0.28} />
            <stop offset="60%" stopColor={gradientStart} stopOpacity={0.1} />
            <stop offset="100%" stopColor={gradientStart} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="2 6"
          stroke="rgba(255, 255, 255, 0.06)"
          vertical={false}
        />
        <XAxis
          dataKey="time"
          tick={{ fontSize: 9, fill: "#71717A", fontFamily: MONO_FONT }}
          stroke="rgba(255, 255, 255, 0.1)"
          tickLine={false}
          interval="preserveStartEnd"
          minTickGap={24}
        />
        <YAxis
          domain={[0, "auto"]}
          tick={{ fontSize: 9, fill: "#71717A", fontFamily: MONO_FONT }}
          stroke="rgba(255, 255, 255, 0.1)"
          tickLine={false}
          width={34}
        />
        <ReTooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#A1A1AA", fontSize: 10, fontFamily: MONO_FONT }}
          itemStyle={{ fontFamily: MONO_FONT, fontSize: 10 }}
          cursor={{ stroke: withAlpha(gradientEnd, 0.35), strokeWidth: 1 }}
        />
        <Area
          type="monotone"
          dataKey={previousKey}
          name="PREVIOUS PERIOD"
          stroke={withAlpha(gradientEnd, 0.42)}
          strokeWidth={1.1}
          strokeDasharray="5 5"
          fill="transparent"
          dot={false}
          connectNulls
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey={metric}
          name="CURRENT PERIOD"
          stroke={`url(#${idPrefix}-stroke)`}
          strokeWidth={2.4}
          fill={`url(#${idPrefix}-fill)`}
          dot={false}
          connectNulls
          isAnimationActive={false}
          activeDot={{
            r: 4,
            fill: gradientEnd,
            stroke: MATTE_BG,
            strokeWidth: 2,
          }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function PmTrendPanel({ rows = [], metric = "pm25", idPrefix }) {
  const isPm25 = metric === "pm25";
  const { previousRows, currentRows } = useMemo(
    () => splitPeriods(rows),
    [rows],
  );
  const periodSeries = useMemo(() => buildPeriodSeries(rows), [rows]);
  const stats = useMemo(
    () => statsFor(currentRows, metric),
    [currentRows, metric],
  );
  const prevStats = useMemo(
    () => statsFor(previousRows, metric),
    [previousRows, metric],
  );
  const current = latest(rows, metric);
  const status = isPm25 ? pm25Status(current) : pm10Status(current);
  const deltaCurrent = pctDelta(current, prevStats.last);
  const deltaAvg = pctDelta(stats.avg, prevStats.avg);

  return (
    <TrendPanel
      title={isPm25 ? "PM2.5 CONCENTRATION" : "PM10 CONCENTRATION"}
      subtitle={
        isPm25
          ? "Fine particulate matter ≤ 2.5 µm"
          : "Coarse particulate matter ≤ 10 µm"
      }
      color={isPm25 ? PM25_COLOR : PM10_COLOR}
      gradient={isPm25 ? PM25_GRADIENT : PM10_GRADIENT}
      status={status}
      current={current}
      stats={stats}
      deltaCurrent={deltaCurrent}
      deltaAvg={deltaAvg}
      rows={periodSeries}
      metric={metric}
      previousKey={`${metric}Prev`}
      idPrefix={idPrefix || `${metric}-trend`}
    />
  );
}

function DeltaLine({ delta }) {
  const improving = Number.isFinite(delta) && delta < 0;
  const worsening = Number.isFinite(delta) && delta > 0;
  const color = improving ? "#10B981" : worsening ? "#EF4444" : "#71717A";
  const arrow = improving ? "▼" : worsening ? "▲" : "◆";

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.35}
      sx={{ mt: 0.6, minWidth: 0 }}
    >
      <Box component="span" sx={{ color, fontSize: 8, lineHeight: 1 }}>
        {arrow}
      </Box>
      <Typography
        sx={{
          fontFamily: MONO_FONT,
          fontSize: 8.5,
          fontWeight: 900,
          color,
          whiteSpace: "nowrap",
        }}
      >
        {Number.isFinite(delta) ? `${Math.abs(delta).toFixed(1)}%` : "No data"}
      </Typography>
      <Typography
        sx={{
          fontFamily: MONO_FONT,
          fontSize: 7.5,
          color: "#71717A",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        vs previous period
      </Typography>
    </Stack>
  );
}

// --- ล็อคสี Card ด้านบนให้เป็นสีดำ-แดงด้านเหมือนกันทั้งหมดทุกใบ ---
function TrendKpiCard({ label, value, unit = "µg/m³", status, delta, peak }) {
  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        position: "relative",
        overflow: "hidden",
        p: 1,
        border: `1px solid ${MATTE_BORDER}`,
        backgroundColor: "#161315",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "36%",
          height: 2,
          backgroundColor: "var(--accent)"
        }}
      />
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={0.5}
      >
        <Typography
          sx={{
            fontFamily: MONO_FONT,
            fontSize: 8.5,
            fontWeight: 900,
            letterSpacing: "0.7px",
            color: "#A1A1AA",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </Typography>
        {status ? (
          <Chip
            label={status.label}
            size="small"
            sx={{
              height: 16,
              fontSize: 8,
              fontWeight: 900,
              color: "#09090B",
              backgroundColor: status.color,
              "& .MuiChip-label": { px: 0.6 },
            }}
          />
        ) : (
          peak !== null &&
          peak !== undefined && (
            <Typography
              sx={{
                fontFamily: MONO_FONT,
                fontSize: 7,
                fontWeight: 800,
                color: "#71717A",
                whiteSpace: "nowrap",
              }}
            >
              PEAK {peak}
            </Typography>
          )
        )}
      </Stack>
      <Stack
        direction="row"
        alignItems="baseline"
        spacing={0.4}
        sx={{ mt: 0.5 }}
      >
        <Typography
          className="data-readout"
          sx={{
            fontFamily: MONO_FONT,
            fontSize: { xs: 24, sm: 28 },
            fontWeight: 900,
            lineHeight: 1,
            color: "#F4F4F5",
          }}
        >
          {value === null || value === undefined ? "No data" : value}
        </Typography>
        <Typography
          sx={{ fontFamily: MONO_FONT, fontSize: 8, color: "#71717A" }}
        >
          {unit}
        </Typography>
      </Stack>
      {status && (
        <Typography
          sx={{
            fontFamily: MONO_FONT,
            fontSize: 7.5,
            color: "#8A8A8E",
            mt: 0.2,
            whiteSpace: "nowrap",
          }}
        >
          PEAK {peak === null || peak === undefined ? "No data" : peak} µg/m³
        </Typography>
      )}
      <DeltaLine delta={delta} />
    </Box>
  );
}

function TrendPanel({
  title,
  subtitle,
  color,
  gradient,
  status,
  current,
  stats,
  deltaCurrent,
  deltaAvg,
  rows,
  metric,
  previousKey,
  idPrefix,
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        minWidth: 0,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        p: 1.15,
        border: `1px solid ${MATTE_BORDER}`,
        background: "linear-gradient(160deg, #131214 0%, #0B0A0C 100%)",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={0.7} sx={{ mb: 0.9 }}>
        <Box
          sx={{
            width: 3,
            height: 16,
            backgroundColor: color,
          }}
        />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: MONO_FONT,
              fontSize: 10,
              fontWeight: 900,
              letterSpacing: "1px",
              color: "#F4F4F5",
            }}
          >
            {title}
          </Typography>
          <Typography
            sx={{
              fontFamily: MONO_FONT,
              fontSize: 7.5,
              color: "#71717A",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {subtitle}
          </Typography>
        </Box>
        <Typography
          sx={{ fontFamily: MONO_FONT, fontSize: 7.5, color: "#71717A" }}
        >
          PMS5003 G5
        </Typography>
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={0.8}>
        <TrendKpiCard
          label={`${title.split(" ")[0]} CURRENT`}
          value={current}
          status={status}
          delta={deltaCurrent}
          peak={stats.max}
        />
        <TrendKpiCard
          label={`${title.split(" ")[0]} AVG`}
          value={stats.avg}
          delta={deltaAvg}
          peak={stats.max}
        />
      </Stack>

      <Box
        sx={{
          flexGrow: 1,
          minHeight: 170,
          mt: 0.9,
          p: 0.6,
          backgroundColor: "#0D0D10",
          border: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <TrendChart
          rows={rows}
          metric={metric}
          previousKey={previousKey}
          color={color}
          gradient={gradient}
          idPrefix={idPrefix}
        />
      </Box>

      <Stack direction="row" alignItems="center" spacing={1.2} sx={{ mt: 0.6 }}>
        <Stack direction="row" alignItems="center" spacing={0.4}>
          <Box sx={{ width: 14, height: 2, backgroundColor: color }} />
          <Typography
            sx={{ fontFamily: MONO_FONT, fontSize: 7.5, color: "#A1A1AA" }}
          >
            CURRENT
          </Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.4}>
          <Box
            sx={{
              width: 14,
              height: 1,
              backgroundImage: `repeating-linear-gradient(90deg, ${withAlpha(
                color,
                0.65,
              )} 0 4px, transparent 4px 7px)`,
            }}
          />
          <Typography
            sx={{ fontFamily: MONO_FONT, fontSize: 7.5, color: "#71717A" }}
          >
            PREVIOUS
          </Typography>
        </Stack>
      </Stack>
    </Paper>
  );
}

function ThresholdList({ active25, active10 }) {
  return (
    <Stack spacing={0.4}>
      {AQI_LEVELS.map((level, idx) => {
        const current25 = active25 === idx;
        const current10 = active10 === idx;
        const active = current25 || current10;
        return (
          <Box
            key={level.label}
            sx={{
              display: "flex",
              alignItems: "stretch",
              gap: 0.7,
              px: 0.75,
              py: 0.4,
              border: `1px solid ${active ? MATTE_RED : "#22181A"}`,
              backgroundColor: active ? "#1E1315" : "#111012",
              transition: "all 160ms ease",
            }}
          >
            <Box
              sx={{
                width: 3,
                flexShrink: 0,
                backgroundColor: level.color,
              }}
            />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Stack direction="row" alignItems="center" spacing={0.4}>
                <Typography
                  sx={{
                    fontFamily: MONO_FONT,
                    fontSize: 8.5,
                    fontWeight: 900,
                    letterSpacing: "0.5px",
                    color: level.color,
                    whiteSpace: "nowrap",
                  }}
                >
                  {level.label}
                </Typography>
                {current25 && (
                  <Chip
                    label="PM2.5"
                    size="small"
                    sx={{
                      height: 13,
                      fontSize: 6.5,
                      fontWeight: 900,
                      color: "#080808",
                      backgroundColor: PM25_COLOR,
                      "& .MuiChip-label": { px: 0.45 },
                    }}
                  />
                )}
                {current10 && (
                  <Chip
                    label="PM10"
                    size="small"
                    sx={{
                      height: 13,
                      fontSize: 6.5,
                      fontWeight: 900,
                      color: "#080808",
                      backgroundColor: PM10_COLOR,
                      "& .MuiChip-label": { px: 0.45 },
                    }}
                  />
                )}
              </Stack>
              <Typography
                sx={{
                  fontFamily: MONO_FONT,
                  fontSize: 7.5,
                  color: "#A1A1AA",
                  lineHeight: 1.3,
                }}
              >
                {level.th}
              </Typography>
            </Box>
            <Typography
              className="data-readout"
              sx={{
                fontFamily: MONO_FONT,
                fontSize: 7.5,
                color: "#71717A",
                whiteSpace: "nowrap",
                alignSelf: "center",
              }}
            >
              {aqiRange(level, idx)}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  );
}

// --- GOOGLE MAPS DARK NIGHT THEME + SEGMENTED RING PIN ---
function BangkokMap({ status25, status10, pm25, pm10, connected }) {
  const HEALTH_STEPS = [100, 80, 60, 40, 20, 10];
  const activeIndex = status25.index >= 0 ? status25.index : 0;
  const healthPct = status25.index < 0 ? 0 : (HEALTH_STEPS[activeIndex] ?? 10);
  const activeColor = status25.index < 0 ? "#64748B" : status25.color;

  const TOTAL_SEGMENTS = 10;
  const activeSegments = Math.round((healthPct / 100) * TOTAL_SEGMENTS);
  const cx = 24;
  const cy = 22;
  const radius = 15.5;
  const circumference = 2 * Math.PI * radius;
  const gap = 2.2;
  const segLength = circumference / TOTAL_SEGMENTS - gap;

  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 280,
        overflow: "hidden",
        backgroundColor: "#1D232A",
      }}
    >
      <svg
        viewBox="0 0 420 300"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: "100%", height: "100%", display: "block" }}
        aria-label="Bangkok Google Maps Dark View"
      >
        <rect width="420" height="300" fill="#1D232A" />

        <path
          d="M168 42 L262 38 L295 118 L322 185 L245 215 L172 175 Z"
          fill="#232A32"
        />
        <path d="M78 72 L158 68 L162 188 L68 195 Z" fill="#222830" />

        <path
          d="M210 183 C224 179, 234 191, 225 203 C214 209, 202 196, 210 183 Z"
          fill="#1A2E28"
          stroke="#233E36"
          strokeWidth="0.8"
        />
        <rect x="204" y="142" width="11" height="8" rx="1.5" fill="#1A2E28" />
        <rect x="206" y="72" width="12" height="10" rx="2" fill="#1A2E28" />

        <path
          d="M162 0 C166 28, 152 46, 158 72 C164 95, 178 104, 173 126 C168 145, 162 158, 176 174 C192 190, 206 176, 222 182 C238 188, 235 212, 214 214 C195 216, 188 228, 198 248 C206 266, 202 285, 196 300"
          fill="none"
          stroke="#13283C"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M174 128 L255 124 L340 116"
          fill="none"
          stroke="#13283C"
          strokeWidth="2.5"
        />
        <path
          d="M166 118 L112 108 L45 104"
          fill="none"
          stroke="#13283C"
          strokeWidth="2.2"
        />

        <path
          d="M0 266 Q110 256 196 274 Q295 290 420 262 L420 300 L0 300 Z"
          fill="#13283C"
        />

        <g stroke="#2F3741" strokeWidth="1.2" fill="none">
          <path d="M175 112 L255 110" />
          <path d="M180 135 L268 134" />
          <path d="M185 156 L260 158" />
          <path d="M225 90 L228 175" />
          <path d="M248 95 L252 180" />
          <path d="M115 65 L120 190" />
          <path d="M85 122 L168 124" />
        </g>

        <g stroke="#3D4652" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <path d="M196 146 L256 158 L338 204 L420 232" />
          <path d="M0 132 L112 135 L172 140" />
          <path d="M62 90 L158 83 L212 74 L298 80" />
          <path d="M212 95 L285 102 L365 92" />
        </g>

        <g transform="translate(298, 146)">
          <rect
            x="0"
            y="0"
            width="16"
            height="10"
            rx="2"
            fill="#2A323D"
            stroke="#64748B"
            strokeWidth="0.7"
          />
          <text
            x="8"
            y="7.5"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="6"
            fontFamily="sans-serif"
            fontWeight="700"
          >
            9
          </text>
        </g>
        <g transform="translate(215, 42)">
          <rect
            x="0"
            y="0"
            width="20"
            height="10"
            rx="2"
            fill="#2A323D"
            stroke="#64748B"
            strokeWidth="0.7"
          />
          <text
            x="10"
            y="7.5"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="6"
            fontFamily="sans-serif"
            fontWeight="700"
          >
            31
          </text>
        </g>
        <g transform="translate(274, 182)">
          <rect
            x="0"
            y="0"
            width="20"
            height="10"
            rx="2"
            fill="#2A323D"
            stroke="#64748B"
            strokeWidth="0.7"
          />
          <text
            x="10"
            y="7.5"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="6"
            fontFamily="sans-serif"
            fontWeight="700"
          >
            34
          </text>
        </g>

        <text
          x="236"
          y="28"
          fill="#9AA5B1"
          fontSize="6.5"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Don Mueang
        </text>
        <text
          x="222"
          y="84"
          fill="#CBD5E1"
          fontSize="7"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Chatuchak
        </text>
        <text
          x="104"
          y="66"
          fill="#9AA5B1"
          fontSize="7"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Nonthaburi
        </text>
        <text
          x="102"
          y="152"
          fill="#9AA5B1"
          fontSize="7"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Thon Buri
        </text>
        <text
          x="208"
          y="136"
          fill="#F8FAFC"
          fontSize="8"
          fontFamily="sans-serif"
          fontWeight="700"
        >
          Bangkok
        </text>
        <text
          x="234"
          y="153"
          fill="#CBD5E1"
          fontSize="6.5"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Sukhumvit
        </text>
        <text
          x="268"
          y="198"
          fill="#9AA5B1"
          fontSize="6.5"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Bang Na
        </text>
        <text
          x="236"
          y="236"
          fill="#9AA5B1"
          fontSize="7"
          fontFamily="sans-serif"
          fontWeight="600"
        >
          Samut Prakan
        </text>
        <text
          x="96"
          y="286"
          fill="#4B7B9E"
          fontSize="7"
          fontFamily="sans-serif"
          fontWeight="600"
          letterSpacing="0.5"
        >
          Gulf of Thailand
        </text>

        <g transform="translate(352, 286)">
          <text x="0" y="0" fill="#9AA5B1" fontSize="6" fontFamily="sans-serif">
            5 km
          </text>
          <path
            d="M22 -4 L22 0 L52 0 L52 -4"
            fill="none"
            stroke="#9AA5B1"
            strokeWidth="1"
          />
        </g>
      </svg>

      {/* ป้ายสถานะ Node มุมซ้ายบน */}
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.5}
        sx={{
          position: "absolute",
          left: 8,
          top: 8,
          zIndex: 3,
          px: 0.7,
          py: 0.3,
          backgroundColor: "#14181D",
          border: "1px solid #323B46",
        }}
      >
        <Box
          sx={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            backgroundColor: connected ? "#10B981" : "#64748B",
          }}
        />
        <Typography
          sx={{
            fontFamily: MONO_FONT,
            fontSize: 6.5,
            fontWeight: 800,
            letterSpacing: "0.6px",
            color: "#E2E8F0",
          }}
        >
          BANGKOK • LIVE
        </Typography>
      </Stack>

      {/* การ์ดพิกัดมุมขวาบน */}
      <Box
        sx={{
          position: "absolute",
          right: 8,
          top: 8,
          zIndex: 4,
          p: 0.7,
          border: "1px solid #323B46",
          backgroundColor: "#14181D",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.45)",
        }}
      >
        <Typography
          sx={{
            fontFamily: MONO_FONT,
            fontSize: 7.5,
            fontWeight: 900,
            color: "#F8FAFC",
            whiteSpace: "nowrap",
          }}
        >
          13.7563° N, 100.5018° E
        </Typography>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.3 }}>
          <Typography
            sx={{ fontFamily: MONO_FONT, fontSize: 7, color: "#94A3B8" }}
          >
            PM2.5{" "}
            <Box component="span" sx={{ color: PM25_COLOR, fontWeight: 900 }}>
              {pm25 ?? "No data"}
            </Box>
          </Typography>
          <Typography
            sx={{ fontFamily: MONO_FONT, fontSize: 7, color: "#94A3B8" }}
          >
            PM10{" "}
            <Box component="span" sx={{ color: PM10_COLOR, fontWeight: 900 }}>
              {pm10 ?? "No data"}
            </Box>
          </Typography>
        </Stack>
      </Box>

      {/* หมุดวงแหวนแบ่ง 10 ขีด พร้อมปลายแหลมปักพิกัด */}
      <Box
        sx={{
          position: "absolute",
          left: "46.6%",
          top: "48.5%",
          transform: "translate(-50%, -92%)",
          zIndex: 5,
          pointerEvents: "none",
        }}
      >
        <svg
          width="48"
          height="56"
          viewBox="0 0 48 56"
          style={{
            display: "block",
            filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.75))",
          }}
        >
          <ellipse cx={cx} cy="52" rx="6" ry="2.2" fill="rgba(0, 0, 0, 0.55)" />
          <circle cx={cx} cy="52" r="2.2" fill={activeColor} />

          <polygon
            points={`${cx - 5.5},39.5 ${cx + 5.5},39.5 ${cx},49`}
            fill="#14181D"
            stroke={activeColor}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          <circle
            cx={cx}
            cy={cy}
            r="19.5"
            fill="#14181D"
            stroke="#2D3642"
            strokeWidth="1"
          />

          {Array.from({ length: TOTAL_SEGMENTS }).map((_, i) => {
            const isFilled = i < activeSegments;
            const rotateAngle = -90 + i * (360 / TOTAL_SEGMENTS) + 1.5;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={isFilled ? activeColor : "#374151"}
                strokeWidth="4.6"
                strokeDasharray={`${segLength} ${circumference - segLength}`}
                transform={`rotate(${rotateAngle} ${cx} ${cy})`}
              />
            );
          })}

          <circle cx={cx} cy={cy} r="12" fill="#14181D" />

          <text
            x={cx}
            y={cy + 3}
            textAnchor="middle"
            fill={activeColor}
            fontSize="8.5"
            fontFamily={MONO_FONT}
            fontWeight="900"
          >
            {status25.index < 0 ? "No data" : `${healthPct}%`}
          </text>
        </svg>
      </Box>
    </Box>
  );
}

export default function OutdoorPmCard({ pmHistory, connected = true }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  const rows = useMemo(() => normalize(pmHistory), [pmHistory]);

  const isDemo = rows.length === 0;

  const pm25 = latest(rows, "pm25");
  const pm10 = latest(rows, "pm10");
  const status25 = pm25Status(pm25);
  const status10 = pm10Status(pm10);

  const pm25Pos = scalePosition(pm25);
  const pm10Pos = scalePosition(pm10);

  const { previousRows, currentRows } = useMemo(
    () => splitPeriods(rows),
    [rows],
  );
  const periodSeries = useMemo(() => buildPeriodSeries(rows), [rows]);

  const stats25 = useMemo(() => statsFor(currentRows, "pm25"), [currentRows]);
  const prevStats25 = useMemo(
    () => statsFor(previousRows, "pm25"),
    [previousRows],
  );
  const stats10 = useMemo(() => statsFor(currentRows, "pm10"), [currentRows]);
  const prevStats10 = useMemo(
    () => statsFor(previousRows, "pm10"),
    [previousRows],
  );

  const delta25Current = pctDelta(pm25, prevStats25.last);
  const delta25Avg = pctDelta(stats25.avg, prevStats25.avg);
  const delta10Current = pctDelta(pm10, prevStats10.last);
  const delta10Avg = pctDelta(stats10.avg, prevStats10.avg);

  // คำนวณระยะเส้นโค้งวงนอก (PM2.5) และวงใน (PM10)
  const outerProgress = Math.min(100, Math.max(0, pm25Pos)) / 100;
  const outerOffset = OUTER_CIRCUMFERENCE * (1 - outerProgress);
  const innerProgress = Math.min(100, Math.max(0, pm10Pos)) / 100;
  const innerOffset = INNER_CIRCUMFERENCE * (1 - innerProgress);

  return (
    <>
      {/* แผงการ์ดย่อ */}
      <Paper
        elevation={0}
        sx={{
          p: 1.15,
          pb: 1.3,
          height: "auto !important",
          minHeight: "fit-content",
          overflow: "visible !important",
          display: "flex",
          flexDirection: "column",
          gap: 0.85,
          position: "relative",
          backgroundColor: MATTE_CARD,
          border: `1px solid ${MATTE_BORDER}`,
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "38%",
            height: 2,
            backgroundColor: "var(--accent)"
          }}
        />

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.75}
            sx={{ minWidth: 0 }}
          >
            <AirIcon sx={{ fontSize: 16, color: MATTE_RED_TEXT }} />
            <Typography sx={sectionTitleSx}>OUTDOOR AIR QUALITY</Typography>
            <Chip
              label={isDemo ? "NO DATA" : "PMS5003 G5"}
              size="small"
              sx={topicChipSx}
            />
          </Stack>
          <Tooltip title="ขยายดูรายละเอียดเต็มจอ">
            <IconButton
              size="small"
              onClick={() => setExpanded(true)}
              sx={{ ...expandButtonSx, p: 0.45, borderRadius: 0 }}
            >
              <OpenInFullIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1.5}>
          {/* หน้าปัดวงกลม 2 ชั้น: วงนอก PM2.5 / วงใน PM10 + ไอคอนคู่บน-ล่าง */}
          <Box
            sx={{
              position: "relative",
              width: GAUGE_SIZE,
              height: GAUGE_SIZE,
              flexShrink: 0,
            }}
          >
            <svg
              width={GAUGE_SIZE}
              height={GAUGE_SIZE}
              viewBox={`0 0 ${GAUGE_SIZE} ${GAUGE_SIZE}`}
            >
              {/* พื้นหลังหน้าปัด */}
              <circle
                cx={GAUGE_SIZE / 2}
                cy={GAUGE_SIZE / 2}
                r={OUTER_RADIUS}
                fill="#0D0C0E"
                stroke="#261A1C"
                strokeWidth="3.5"
              />
              {/* วงนอก: PM2.5 */}
              <circle
                cx={GAUGE_SIZE / 2}
                cy={GAUGE_SIZE / 2}
                r={OUTER_RADIUS}
                fill="none"
                stroke={status25.color}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={OUTER_CIRCUMFERENCE}
                strokeDashoffset={outerOffset}
                transform={`rotate(-90 ${GAUGE_SIZE / 2} ${GAUGE_SIZE / 2})`}
              />
              {/* รางวงใน */}
              <circle
                cx={GAUGE_SIZE / 2}
                cy={GAUGE_SIZE / 2}
                r={INNER_RADIUS}
                fill="none"
                stroke="#1F1719"
                strokeWidth="3"
              />
              {/* วงใน: PM10 */}
              <circle
                cx={GAUGE_SIZE / 2}
                cy={GAUGE_SIZE / 2}
                r={INNER_RADIUS}
                fill="none"
                stroke={status10.color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={INNER_CIRCUMFERENCE}
                strokeDashoffset={innerOffset}
                transform={`rotate(-90 ${GAUGE_SIZE / 2} ${GAUGE_SIZE / 2})`}
              />
            </svg>

            {/* ไอคอนสถานะ PM2.5 (บน) และ PM10 (ล่าง) ตรงกลางหน้าปัด */}
            <Stack
              alignItems="center"
              justifyContent="center"
              spacing={0.1}
              sx={{
                position: "absolute",
                inset: 0,
              }}
            >
              <Tooltip title={`PM2.5: ${status25.label}`}>
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <MoodFace status={status25} size={14} />
                </Box>
              </Tooltip>
              <Box
                sx={{
                  width: 16,
                  height: "1px",
                  backgroundColor: "rgba(255,255,255,0.12)",
                }}
              />
              <Tooltip title={`PM10: ${status10.label}`}>
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <MoodFace status={status10} size={14} />
                </Box>
              </Tooltip>
            </Stack>
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack
              direction="row"
              alignItems="baseline"
              justifyContent="space-between"
              spacing={1}
            >
              <Box>
                <Typography
                  sx={{
                    fontFamily: MONO_FONT,
                    fontSize: 8,
                    color: PM25_COLOR,
                    fontWeight: 800,
                  }}
                >
                  PM2.5
                </Typography>
                <Stack direction="row" alignItems="baseline" spacing={0.4}>
                  <Typography
                    sx={{
                      fontFamily: MONO_FONT,
                      fontSize: 23,
                      fontWeight: 900,
                      lineHeight: 1,
                      color: "#F4F4F5",
                    }}
                  >
                    {pm25 ?? "No data"}
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: MONO_FONT,
                      fontSize: 8,
                      color: "#71717A",
                    }}
                  >
                    µg/m³
                  </Typography>
                </Stack>
              </Box>

              <Box sx={{ textAlign: "right" }}>
                <Typography
                  sx={{
                    fontFamily: MONO_FONT,
                    fontSize: 8,
                    color: PM10_COLOR,
                    fontWeight: 800,
                  }}
                >
                  PM10
                </Typography>
                <Stack
                  direction="row"
                  alignItems="baseline"
                  justifyContent="flex-end"
                  spacing={0.4}
                >
                  <Typography
                    sx={{
                      fontFamily: MONO_FONT,
                      fontSize: 18,
                      fontWeight: 900,
                      lineHeight: 1,
                      color: "#E4E4E7",
                    }}
                  >
                    {pm10 ?? "No data"}
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: MONO_FONT,
                      fontSize: 8,
                      color: "#71717A",
                    }}
                  >
                    µg/m³
                  </Typography>
                </Stack>
              </Box>
            </Stack>

            <Stack
              direction="row"
              alignItems="center"
              spacing={0.6}
              sx={{ mt: 0.5 }}
            >
              <Chip
                label={status25.label}
                size="small"
                sx={{
                  height: 16,
                  fontFamily: MONO_FONT,
                  fontSize: 7.5,
                  fontWeight: 900,
                  color: "#09090B",
                  backgroundColor: status25.color,
                  "& .MuiChip-label": { px: 0.6 },
                }}
              />
              <Typography
                sx={{ fontFamily: MONO_FONT, fontSize: 8, color: "#A1A1AA" }}
              >
                {status25.th} ({getStatusRange(status25)})
              </Typography>
            </Stack>
          </Box>
        </Stack>

        {/* แถบระดับ AQI ด้านล่าง: PM2.5 อยู่ด้านบน / แถบสีอยู่ตรงกลาง / PM10 อยู่ด้านล่าง */}
        <Box
          sx={{
            position: "relative",
            height: 54,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <ScaleMarker
            pos={pm25Pos}
            label={`PM2.5 ${pm25 ?? "No data"}`}
            variant="top"
            color={PM25_COLOR}
          />
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: `repeat(${SCALE_COUNT}, 1fr)`,
              gap: "2px",
              height: 15,
            }}
          >
            {SCALE_SEGMENTS.map((seg) => {
              const SegIcon = seg.Icon;
              return (
                <Box
                  key={seg.label}
                  sx={{
                    display: "grid",
                    placeItems: "center",
                    backgroundColor: seg.color,
                  }}
                >
                  <SegIcon sx={{ fontSize: 10.5, color: "#09090B" }} />
                </Box>
              );
            })}
          </Box>
          <ScaleMarker
            pos={pm10Pos}
            label={`PM10 ${pm10 ?? "No data"}`}
            variant="bottom"
            color={PM10_COLOR}
          />
        </Box>
      </Paper>

      {/* หน้าต่างขยายเต็มจอ */}
      {expanded &&
        createPortal(
          <Box
            role="dialog"
            aria-modal="true"
            sx={{
              position: "fixed",
              inset: 0,
              zIndex: 1400,
              display: "flex",
              flexDirection: "column",
              p: { xs: 1.25, md: 2 },
              backgroundColor: MATTE_BG,
              overflowY: "auto",
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{
                width: "100%",
                pb: 1.2,
                mb: 1.5,
                borderBottom: `1px solid ${MATTE_RED_DARK}`,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <Box
                  sx={{
                    width: 4,
                    height: 22,
                    backgroundColor: "var(--accent)"
                  }}
                />
                <AirIcon sx={{ fontSize: 20, color: MATTE_RED_TEXT }} />
                <Box>
                  <Typography
                    sx={{
                      fontFamily: MONO_FONT,
                      fontSize: 12,
                      fontWeight: 900,
                      letterSpacing: "1.2px",
                      color: "#F4F4F5",
                    }}
                  >
                    OUTDOOR PARTICULATE TELEMETRY // PMS5003 G5
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: MONO_FONT,
                      fontSize: 8.5,
                      color: "#A1A1AA",
                    }}
                  >
                    REAL-TIME LASER SCATTERING MONITOR •{" "}
                    {isDemo ? "NO DATA" : "LIVE SENSOR"}
                  </Typography>
                </Box>
              </Stack>

              <Button
                size="small"
                startIcon={<CloseIcon sx={{ fontSize: 15 }} />}
                onClick={() => setExpanded(false)}
                sx={{
                  ...expandButtonSx,
                  ml: "auto",
                  flexShrink: 0,
                  fontFamily: MONO_FONT,
                  fontSize: 9.5,
                  fontWeight: 900,
                  borderRadius: 0,
                  px: 1.2,
                  "&:hover": {
                    backgroundColor: "rgba(var(--accent-rgb), 0.2)"
                  },
                }}
              >
                CLOSE [ESC]
              </Button>
            </Stack>

            <Box
              sx={{
                flex: 1,
                minHeight: 0,
                display: "grid",
                gap: 1.5,
                gridTemplateColumns: {
                  xs: "1fr",
                  lg: "1fr 1fr 350px",
                },
              }}
            >
              <TrendPanel
                title="PM2.5 CONCENTRATION"
                subtitle="Fine particulate matter ≤ 2.5 µm"
                color={PM25_COLOR}
                gradient={PM25_GRADIENT}
                status={status25}
                current={pm25}
                stats={stats25}
                deltaCurrent={delta25Current}
                deltaAvg={delta25Avg}
                rows={periodSeries}
                metric="pm25"
                previousKey="pm25Prev"
                idPrefix="pm25-trend"
              />

              <TrendPanel
                title="PM10 CONCENTRATION"
                subtitle="Coarse particulate matter ≤ 10 µm"
                color={PM10_COLOR}
                gradient={PM10_GRADIENT}
                status={status10}
                current={pm10}
                stats={stats10}
                deltaCurrent={delta10Current}
                deltaAvg={delta10Avg}
                rows={periodSeries}
                metric="pm10"
                previousKey="pm10Prev"
                idPrefix="pm10-trend"
              />

              <Stack spacing={1.5} sx={{ minWidth: 0 }}>
                <Paper
                  elevation={0}
                  sx={{
                    flex: 1,
                    minHeight: 280,
                    overflow: "hidden",
                    border: `1px solid ${MATTE_BORDER}`,
                    backgroundColor: "#1D232A",
                  }}
                >
                  <BangkokMap
                    status25={status25}
                    status10={status10}
                    pm25={pm25}
                    pm10={pm10}
                    connected={connected}
                  />
                </Paper>

                <Paper
                  elevation={0}
                  sx={{
                    p: 1.1,
                    border: `1px solid ${MATTE_BORDER}`,
                    backgroundColor: MATTE_PANEL,
                  }}
                >
                  <Typography sx={{ ...sectionTitleSx, mb: 0.8 }}>
                    AQI THRESHOLD REFERENCE (µg/m³)
                  </Typography>
                  <ThresholdList
                    active25={status25.index}
                    active10={status10.index}
                  />
                </Paper>
              </Stack>
            </Box>
          </Box>,
          document.body,
        )}
    </>
  );
}
