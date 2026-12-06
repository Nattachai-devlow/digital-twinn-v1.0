import React from "react";
import {
  Box,
  Card,
  CardContent,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

function withAlpha(hex, alpha) {
  const clean = String(hex).replace("#", "");
  const value = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const int = parseInt(value, 16);
  if (!Number.isFinite(int)) return hex;
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const SEGMENTS = 14;
const WAVE = [0.34, 0.5, 0.44, 0.66, 0.58, 0.8, 0.7, 0.92, 0.78, 1];

export default function EnergyCard({
  icon,
  label,
  accent,
  value,
  unit,
  metrics = [],
  progress,
  footer,
}) {
  const clamped = Math.max(0, Math.min(100, Number(progress) || 0));
  const filled = Math.round((clamped / 100) * SEGMENTS);
  const points = WAVE.map((step, index) => {
    const x = index * 11;
    const y = 40 - step * (clamped / 100) * 30;
    return `${x},${y}`;
  }).join(" ");
  const area = `0,46 ${points} 99,46`;

  return (
    <Card
      className="hud-frame hud-sweep header-entry"
      elevation={0}
      sx={{
        "--energy-accent": accent,
        "--energy-glow": withAlpha(accent, 0.55),
        position: "relative",
        height: "100%",
        minHeight: 0,
        minWidth: 0,
        borderRadius: 0,
        overflow: "hidden",
        backgroundColor: "rgba(11, 11, 13, 0.94)",
        backgroundImage: `radial-gradient(circle at 100% 0%, ${withAlpha(accent, 0.14)}, transparent 45%)`,
        borderColor: withAlpha(accent, 0.38),
        boxShadow: `0 6px 20px rgba(0,0,0,0.65), inset 0 0 18px ${withAlpha(accent, 0.06)}`,
        transition: "transform 180ms ease, border-color 180ms ease",
        "&:hover": {
          transform: "translateY(-2px)",
          borderColor: withAlpha(accent, 0.7),
        },
      }}
    >
      <div className="sweep-line" />
      <div className="energy-card-sheen" />
      <Box
        className="energy-live-dot"
        sx={{
          position: "absolute",
          top: 7,
          right: 7,
          zIndex: 2,
          width: 4,
          height: 4,
          borderRadius: "50%",
          backgroundColor: accent,
          boxShadow: `0 0 7px ${accent}`,
        }}
      />
      <CardContent
        sx={{
          p: "9px !important",
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 0.55,
          overflow: "hidden",
        }}
      >
        <Stack direction="row" spacing={0.8} sx={{ alignItems: "center", flexShrink: 0 }}>
          <Box
            className="energy-card-icon"
            sx={{
              width: 28,
              height: 28,
              flexShrink: 0,
              alignItems: "center",
              justifyContent: "center",
              color: accent,
              borderRadius: 1.2,
              border: `1px solid ${withAlpha(accent, 0.45)}`,
              backgroundColor: withAlpha(accent, 0.1),
              "& svg": { fontSize: 16 },
            }}
          >
            {icon}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Tooltip title={label} enterDelay={300}>
              <Typography
                className="data-readout"
                noWrap
                sx={{ fontSize: 9, fontWeight: 800, letterSpacing: 1.1, color: "#a3a3a3" }}
              >
                {label}
              </Typography>
            </Tooltip>
            <Stack direction="baseline" spacing={0.4} sx={{ alignItems: "baseline" }}>
              <Typography
                className="data-readout"
                noWrap
                sx={{
                  fontSize: 20,
                  fontWeight: 900,
                  lineHeight: 1.05,
                  letterSpacing: -0.4,
                  background: `linear-gradient(92deg, ${accent} 12%, #ffffff 92%)`,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {value}
              </Typography>
              {value === "No data" ? null : (
                <Typography noWrap sx={{ fontSize: 8.5, fontWeight: 800, color: "#a3a3a3" }}>
                  {unit}
                </Typography>
              )}
            </Stack>
          </Box>
          <Box
            sx={{
              width: { xs: 74, sm: 88, lg: 82, xl: 92 },
              height: 44,
              flexShrink: 0,
              borderRadius: 0.8,
              border: `1px solid ${withAlpha(accent, 0.2)}`,
              backgroundColor: withAlpha(accent, 0.05),
              overflow: "hidden",
            }}
          >
            <svg
              viewBox="0 0 100 46"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ width: "100%", height: "100%", display: "block" }}
            >
              <polygon points={area} fill={withAlpha(accent, 0.14)} />
              <polyline
                points={points}
                fill="none"
                stroke={accent}
                strokeWidth={1.4}
                strokeOpacity={0.95}
              />
              {points.split(" ").map((point, index) => {
                const [cx, cy] = point.split(",").map(Number);
                return <circle key={index} cx={cx} cy={cy} r={1.1} fill={accent} />;
              })}
              <text
                x={96}
                y={10}
                textAnchor="end"
                fontFamily="Chakra Petch, monospace"
                fontSize={8}
                fontWeight={800}
                fill={accent}
              >
                {formatPercent(clamped)}
              </text>
            </svg>
          </Box>
        </Stack>

        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 0.35,
            alignContent: "center",
          }}
        >
          {metrics.map((metric) => (
            <Box
              key={metric.label}
              sx={{
                minWidth: 0,
                px: 0.55,
                py: 0.25,
                borderRadius: 0.4,
                backgroundColor: "rgba(255,255,255,0.025)",
                borderLeft: `1px solid ${withAlpha(accent, 0.35)}`,
                transition: "background-color 160ms ease",
                "&:hover": { backgroundColor: withAlpha(accent, 0.09) },
              }}
            >
              <Typography noWrap sx={{ fontSize: 7.5, letterSpacing: 0.5, color: "#737373" }}>
                {metric.label}
              </Typography>
              <Typography
                className="data-readout"
                noWrap
                sx={{ fontSize: 10.5, fontWeight: 800, color: "#f5f5f5" }}
              >
                {metric.value}
                {metric.unit && metric.value !== "No data" ? (
                  <Typography
                    component="span"
                    sx={{ fontSize: 7.5, ml: 0.25, color: "#a3a3a3" }}
                  >
                    {metric.unit}
                  </Typography>
                ) : null}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.3, flexShrink: 0 }}>
          {Array.from({ length: SEGMENTS }, (_, index) => (
            <Box
              key={index}
              className={index === filled - 1 ? "energy-segment-live" : undefined}
              sx={{
                flex: 1,
                height: index === filled - 1 ? 4.5 : 3,
                borderRadius: 0.5,
                backgroundColor: index < filled ? accent : "rgba(255,255,255,0.08)",
                boxShadow: index < filled ? `0 0 5px ${withAlpha(accent, 0.75)}` : "none",
                opacity: index < filled ? 1 : 0.55,
              }}
            />
          ))}
        </Box>

        {footer && (
          <Box sx={{ borderTop: "1px solid rgba(255,255,255,0.06)", pt: 0.45, flexShrink: 0 }}>
            <Typography noWrap sx={{ fontSize: 8, color: "#a3a3a3" }}>
              {footer}
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

function formatPercent(value) {
  return `${Math.round(value)}%`;
}
