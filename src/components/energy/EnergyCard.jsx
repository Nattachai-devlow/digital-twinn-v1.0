import React, { useId, useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Grow,
  Popper,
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

function buildLine(values, width = 120, height = 52, pad = 6) {
  const nums = values.filter((v) => Number.isFinite(v));
  if (nums.length < 2) return null;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || Math.max(Math.abs(max), 1) * 0.2 || 1;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const points = values.map((v, i) => {
    const x = pad + (i * innerW) / Math.max(values.length - 1, 1);
    const y = pad + innerH - ((v - min) / span) * innerH;
    return [x, y, v];
  });
  const line = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const area = `${points[0][0].toFixed(2)},${(height - pad).toFixed(2)} ${line} ${points[points.length - 1][0].toFixed(2)},${(height - pad).toFixed(2)}`;
  return { line, area, points, min, max, last: points[points.length - 1] };
}

function fmt(v, digits = 2) {
  if (!Number.isFinite(v)) return "-";
  const abs = Math.abs(v);
  const d = abs >= 100 ? 1 : abs >= 10 ? 2 : digits;
  return Number(v.toFixed(d)).toString();
}

export default function EnergyCard({
  icon,
  label,
  accent,
  value,
  unit,
  metrics = [],
  progress,
  footer,
  series = [],
}) {
  const uid = useId().replace(/:/g, "");
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const clamped = Math.max(0, Math.min(100, Number(progress) || 0));
  const filled = Math.round((clamped / 100) * SEGMENTS);
  const points = WAVE.map((step, index) => {
    const x = index * 11;
    const y = 40 - step * (clamped / 100) * 30;
    return `${x},${y}`;
  }).join(" ");
  const area = `0,46 ${points} 99,46`;
  const values = useMemo(
    () =>
      series
        .map((d) => (typeof d === "number" ? d : d?.value))
        .filter((v) => Number.isFinite(v))
        .slice(-30),
    [series]
  );
  const chart = useMemo(() => buildLine(values, 120, 52, 6), [values]);
  const detail = useMemo(() => buildLine(values, 360, 180, 28), [values]);
  const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  const latest = values.length ? values[values.length - 1] : null;
  const yTicks = detail
    ? [detail.max, detail.min + (detail.max - detail.min) / 2, detail.min]
    : [];

  return (
    <>
    <Card
      className="hud-frame header-entry energy-metric-card"
      elevation={0}
      onMouseEnter={(e) => setAnchorEl(e.currentTarget)}
      onMouseLeave={() => setAnchorEl(null)}
      sx={{
        "--energy-accent": accent,
        "--energy-glow": withAlpha(accent, 0.55),
        position: "relative",
        height: "100%",
        minHeight: 0,
        minWidth: 0,
        borderRadius: 0,
        overflow: "visible",
        backgroundColor: "rgba(11, 11, 13, 0.94)",
        backgroundImage: `radial-gradient(circle at 100% 0%, ${withAlpha(accent, 0.14)}, transparent 45%)`,
        borderColor: withAlpha(accent, open ? 0.75 : 0.38),
        boxShadow: open
          ? `0 12px 30px rgba(0,0,0,0.78), 0 0 22px ${withAlpha(accent, 0.16)}`
          : `0 6px 20px rgba(0,0,0,0.65), inset 0 0 18px ${withAlpha(accent, 0.06)}`,
        transition: "transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
        "&:hover": { transform: "translateY(-2px)" },
      }}
    >

      <Box className="energy-live-dot" sx={{ position: "absolute", top: 7, right: 7, zIndex: 2, width: 4, height: 4, borderRadius: "50%", backgroundColor: accent, boxShadow: `0 0 7px ${accent}` }} />
      <CardContent sx={{ p: "9px !important", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 0.55, overflow: "hidden" }}>
        <Stack direction="row" spacing={0.8} sx={{ alignItems: "center", flexShrink: 0 }}>
          <Box className="energy-card-icon" sx={{ width: 28, height: 28, flexShrink: 0, alignItems: "center", justifyContent: "center", color: accent, borderRadius: 1.2, border: `1px solid ${withAlpha(accent, 0.45)}`, backgroundColor: withAlpha(accent, 0.1), "& svg": { fontSize: 16 } }}>
            {icon}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Tooltip title={label} enterDelay={300}>
              <Typography className="data-readout" noWrap sx={{ fontSize: 9, fontWeight: 800, letterSpacing: 1.1, color: "#a3a3a3" }}>{label}</Typography>
            </Tooltip>
            <Stack direction="baseline" spacing={0.4} sx={{ alignItems: "baseline" }}>
              <Typography className="data-readout" noWrap sx={{ fontSize: 20, fontWeight: 900, lineHeight: 1.05, letterSpacing: -0.4, background: `linear-gradient(92deg, ${accent} 12%, #ffffff 92%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{value}</Typography>
              {value === "No data" ? null : <Typography noWrap sx={{ fontSize: 8.5, fontWeight: 800, color: "#a3a3a3" }}>{unit}</Typography>}
            </Stack>
          </Box>
          <Box className="energy-hover-graph" sx={{ width: { xs: 74, sm: 88, lg: 82, xl: 92 }, height: 44, flexShrink: 0, borderRadius: 0.8, border: `1px solid ${withAlpha(accent, 0.2)}`, backgroundColor: withAlpha(accent, 0.05), overflow: "hidden", position: "relative" }}>
            {chart ? (
              <svg viewBox="0 0 120 52" preserveAspectRatio="none" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
                <defs>
                  <linearGradient id={`eg-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[13, 26, 39].map((y) => <line key={y} x1="0" y1={y} x2="120" y2={y} stroke={withAlpha(accent, 0.12)} strokeWidth="0.8" strokeDasharray="3 3" />)}
                <polygon points={chart.area} fill={`url(#eg-fill-${uid})`} />
                <polyline points={chart.line} fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 3" />
                <circle cx={chart.last[0]} cy={chart.last[1]} r="2.2" fill={accent} />
                <text x="116" y="10" textAnchor="end" fontFamily="Chakra Petch, monospace" fontSize="8" fontWeight={800} fill={accent}>{formatPercent(clamped)}</text>
              </svg>
            ) : (
              <svg viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
                <polygon points={area} fill={withAlpha(accent, 0.14)} />
                <polyline points={points} fill="none" stroke={accent} strokeWidth={1.4} strokeOpacity={0.95} />
                {points.split(" ").map((point, index) => { const [cx, cy] = point.split(",").map(Number); return <circle key={index} cx={cx} cy={cy} r={1.1} fill={accent} />; })}
                <text x={96} y={10} textAnchor="end" fontFamily="Chakra Petch, monospace" fontSize={8} fontWeight={800} fill={accent}>{formatPercent(clamped)}</text>
              </svg>
            )}
          </Box>
        </Stack>

        <Box sx={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 0.35, alignContent: "center" }}>
          {metrics.map((metric) => (
            <Box key={metric.label} sx={{ minWidth: 0, px: 0.55, py: 0.25, borderRadius: 0.4, backgroundColor: "rgba(255,255,255,0.025)", borderLeft: `1px solid ${withAlpha(accent, 0.35)}`, transition: "background-color 160ms ease", "&:hover": { backgroundColor: withAlpha(accent, 0.09) } }}>
              <Typography noWrap sx={{ fontSize: 7.5, letterSpacing: 0.5, color: "#737373" }}>{metric.label}</Typography>
              <Typography className="data-readout" noWrap sx={{ fontSize: 10.5, fontWeight: 800, color: "#f5f5f5" }}>
                {metric.value}
                {metric.unit && metric.value !== "No data" ? <Typography component="span" sx={{ fontSize: 7.5, ml: 0.25, color: "#a3a3a3" }}>{metric.unit}</Typography> : null}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.3, flexShrink: 0 }}>
          {Array.from({ length: SEGMENTS }, (_, index) => (
            <Box key={index} className={index === filled - 1 ? "energy-segment-live" : undefined} sx={{ flex: 1, height: index === filled - 1 ? 4.5 : 3, borderRadius: 0.5, backgroundColor: index < filled ? accent : "rgba(255,255,255,0.08)", boxShadow: index < filled ? `0 0 5px ${withAlpha(accent, 0.75)}` : "none", opacity: index < filled ? 1 : 0.55 }} />
          ))}
        </Box>

        {footer && <Box sx={{ borderTop: "1px solid rgba(255,255,255,0.06)", pt: 0.45, flexShrink: 0 }}><Typography noWrap sx={{ fontSize: 8, color: "#a3a3a3" }}>{footer}</Typography></Box>}
      </CardContent>
    </Card>

    <Popper open={open} anchorEl={anchorEl} placement="bottom" transition modifiers={[{ name: "offset", options: { offset: [0, 10] } }, { name: "preventOverflow", options: { padding: 12 } }]} sx={{ zIndex: 1600, pointerEvents: "none" }}>
      {({ TransitionProps }) => (
        <Grow {...TransitionProps} timeout={260} style={{ transformOrigin: "top center" }}>
          <Box className="hud-frame" sx={{ width: { xs: 300, sm: 360, md: 400 }, p: 1.1, borderRadius: 0, border: `1px solid ${withAlpha(accent, 0.55)}`, backgroundColor: "rgba(10,10,12,0.96)", backgroundImage: `radial-gradient(circle at 100% 0%, ${withAlpha(accent, 0.18)}, transparent 45%)`, boxShadow: `0 18px 44px rgba(0,0,0,0.72), 0 0 24px ${withAlpha(accent, 0.14)}`, backdropFilter: "blur(10px)" }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.8 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: accent, boxShadow: `0 0 10px ${accent}` }} />
              <Typography className="data-readout" sx={{ fontSize: 10, fontWeight: 900, letterSpacing: 1.2, color: "#f5f5f5", flex: 1 }}>{label}</Typography>
              <Typography className="data-readout" sx={{ fontSize: 14, fontWeight: 900, color: accent }}>
                {value}{value !== "No data" && unit ? <Box component="span" sx={{ fontSize: 9, color: "#a3a3a3", ml: 0.4 }}>{unit}</Box> : null}
              </Typography>
            </Stack>
            <Box sx={{ height: 190, border: `1px solid ${withAlpha(accent, 0.18)}`, backgroundColor: "rgba(0,0,0,0.28)", position: "relative", overflow: "hidden" }}>
              {detail ? (
                <svg viewBox="0 0 360 180" preserveAspectRatio="none" aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }}>
                  <defs>
                    <linearGradient id={`egp-fill-${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={accent} stopOpacity="0.34" /><stop offset="100%" stopColor={accent} stopOpacity="0.0" /></linearGradient>
                    <filter id={`egp-glow-${uid}`}><feGaussianBlur stdDeviation="2.5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
                  </defs>
                  {[28, 76, 124, 152].map((y, i) => <line key={y} x1="28" y1={y} x2="348" y2={y} stroke={withAlpha(accent, i === 3 ? 0.18 : 0.1)} strokeWidth="1" strokeDasharray="4 4" />)}
                  {yTicks.map((t, i) => { const y = [28, 90, 152][i]; return <text key={i} x="24" y={y + 3} textAnchor="end" fontFamily="Chakra Petch, monospace" fontSize="8" fill="#8a8a8a">{fmt(t)}</text>; })}
                  <polygon points={detail.area} fill={`url(#egp-fill-${uid})`} className="energy-graph-area" />
                  <polyline points={detail.line} fill="none" stroke={withAlpha(accent, 0.35)} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" filter={`url(#egp-glow-${uid})`} />
                  <polyline points={detail.line} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="7 4" className="energy-graph-line" />
                  {detail.points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === detail.points.length - 1 ? 0 : 1.8} fill={withAlpha(accent, 0.55)} />)}
                  <circle cx={detail.last[0]} cy={detail.last[1]} r="4.5" fill={withAlpha(accent, 0.18)} />
                  <circle cx={detail.last[0]} cy={detail.last[1]} r="2.6" fill={accent} stroke="#0b0b0d" strokeWidth="1" />
                  <text x="332" y="170" textAnchor="end" fontFamily="Chakra Petch, monospace" fontSize="8" fill="#8a8a8a">RECENT SAMPLES</text>
                </svg>
              ) : (
                <Box sx={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#8a8a8a", fontSize: 11, letterSpacing: 1 }}>NO DATA</Box>
              )}
            </Box>
            <Stack direction="row" spacing={1} sx={{ mt: 0.9 }}>
              {[{ k: "MIN", v: fmt(detail?.min) }, { k: "AVG", v: fmt(avg) }, { k: "MAX", v: fmt(detail?.max) }, { k: "LATEST", v: fmt(latest) }].map((item) => (
                <Box key={item.k} sx={{ flex: 1, minWidth: 0, px: 0.7, py: 0.45, borderLeft: `2px solid ${withAlpha(accent, 0.45)}`, backgroundColor: "rgba(255,255,255,0.03)" }}>
                  <Typography sx={{ fontSize: 7, letterSpacing: 0.7, color: "#8a8a8a" }}>{item.k}</Typography>
                  <Typography className="data-readout" noWrap sx={{ fontSize: 11, fontWeight: 800, color: item.k === "LATEST" ? accent : "#f5f5f5" }}>
                    {item.v}{item.v !== "-" && unit ? <Box component="span" sx={{ fontSize: 7, color: "#8a8a8a", ml: 0.3 }}>{unit}</Box> : null}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        </Grow>
      )}
    </Popper>
    </>
  );
}

function formatPercent(value) {
  return `${Math.round(value)}%`;
}
