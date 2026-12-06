// src/components/analytics/AuditLogPanel.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Paper,
  Box,
  Typography,
  Stack,
  Chip,
  IconButton,
  Tooltip,
  InputBase,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import TerminalIcon from "@mui/icons-material/Terminal";
import SearchIcon from "@mui/icons-material/Search";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import {
  clearBrokerLog,
  deleteBrokerLogEntry,
  getBrokerStatus,
  loadBrokerLogHistory,
  useBrokerLog,
} from "../../hooks/brokerLog";

const MONO =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

const FILTERS = [
  { key: "all", label: "ALL" },
  { key: "RX", label: "RX" },
  { key: "TX", label: "TX" },
  { key: "SYS", label: "SYS" },
];

const AuditLogRow = React.memo(function AuditLogRow({
  entry,
  theme,
  directionTone,
  onDelete,
}) {
  const tone =
    entry.level === "alert"
      ? theme.palette.error.main
      : entry.level === "warn"
        ? theme.palette.warning.main
        : entry.level === "success"
          ? theme.palette.success.main
          : directionTone[entry.direction] || theme.palette.text.secondary;
  const directionColor =
    directionTone[entry.direction] || theme.palette.text.secondary;

  return (
    <Box
      className="audit-entry"
      title={`${entry.date} ${entry.time} · ${entry.direction} · ${entry.event}`}
      sx={{
        py: 0.55,
        px: 0.7,
        borderLeft: `2px solid ${tone}`,
        borderBottom: "1px solid rgba(255,255,255,0.045)",
        backgroundColor:
          entry.level === "alert"
            ? withAlphaSafe(theme.palette.error.main, 0.07)
            : "transparent",
        "&:hover": {
          backgroundColor: "rgba(var(--accent-rgb),0.06)",
        },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.6}
        sx={{ minWidth: 0 }}
      >
        <Typography
          className="data-readout"
          sx={{
            fontSize: 8,
            color: "text.disabled",
            flexShrink: 0,
            fontFamily: MONO,
          }}
        >
          {entry.time}
        </Typography>
        <Box
          sx={{
            px: 0.4,
            py: 0.05,
            flexShrink: 0,
            border: `1px solid ${withAlphaSafe(directionColor, 0.55)}`,
            color: directionColor,
            fontFamily: MONO,
            fontSize: 7,
            fontWeight: 900,
            lineHeight: 1.2,
            letterSpacing: "0.5px",
          }}
        >
          {entry.direction}
        </Box>
        <Typography
          noWrap
          sx={{
            fontFamily: MONO,
            fontSize: 8.5,
            fontWeight: 700,
            color: directionColor,
            flexGrow: 1,
            minWidth: 0,
          }}
        >
          {entry.topic || entry.event}
        </Typography>
        <Typography
          sx={{
            fontFamily: MONO,
            fontSize: 7,
            color: "text.disabled",
            flexShrink: 0,
          }}
        >
          {entry.size}B
        </Typography>
        <Tooltip title="Delete log">
          <IconButton
            size="small"
            aria-label="Delete log"
            onClick={(event) => {
              event.stopPropagation();
              onDelete(entry.id);
            }}
            sx={{
              p: 0.1,
              flexShrink: 0,
              color: "text.disabled",
              "&:hover": { color: theme.palette.error.main },
            }}
          >
            <DeleteOutlineIcon sx={{ fontSize: 12 }} />
          </IconButton>
        </Tooltip>
      </Stack>

      <Box
        component="pre"
        title={entry.payload || undefined}
        sx={{
          m: 0,
          mt: 0.2,
          fontFamily: MONO,
          fontSize: 8,
          fontWeight: 500,
          lineHeight: 1.45,
          color: "text.secondary",
          whiteSpace: "pre-wrap",
          wordBreak: "break-all",
          maxHeight: 48,
          overflow: "hidden",
        }}
      >
        {entry.payload || "—"}
      </Box>

      <Stack
        direction="row"
        spacing={0.6}
        alignItems="center"
        sx={{ mt: 0.2, minWidth: 0, overflow: "hidden" }}
      >
        <Typography
          sx={{
            fontFamily: MONO,
            fontSize: 6.8,
            fontWeight: 800,
            letterSpacing: "0.4px",
            color: tone,
            flexShrink: 0,
          }}
        >
          {entry.event}
        </Typography>
        <Typography
          sx={{
            fontFamily: MONO,
            fontSize: 6.8,
            color: "text.disabled",
            flexShrink: 0,
          }}
        >
          {entry.category}
        </Typography>
        {entry.qos !== null && entry.qos !== undefined && (
          <Typography
            sx={{
              fontFamily: MONO,
              fontSize: 6.8,
              color: "text.disabled",
              flexShrink: 0,
            }}
          >
            QoS {entry.qos}
          </Typography>
        )}
        {entry.retained && (
          <Typography
            sx={{
              fontFamily: MONO,
              fontSize: 6.8,
              fontWeight: 800,
              color: theme.palette.warning.main,
              flexShrink: 0,
            }}
          >
            RETAINED
          </Typography>
        )}
        {entry.truncated && (
          <Typography
            sx={{
              fontFamily: MONO,
              fontSize: 6.8,
              fontWeight: 800,
              color: theme.palette.warning.main,
              flexShrink: 0,
            }}
          >
            TRUNCATED
          </Typography>
        )}
        {entry.note && (
          <Typography
            noWrap
            sx={{
              fontFamily: MONO,
              fontSize: 6.8,
              color: "text.disabled",
            }}
          >
            {entry.note}
          </Typography>
        )}
      </Stack>
    </Box>
  );
});

function AuditLogPanel() {
  const theme = useTheme();
  const entries = useBrokerLog();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    loadBrokerLogHistory();
  }, []);

  const directionTone = useMemo(
    () => ({
      RX: theme.palette.info.main,
      TX: theme.palette.primary.light,
      SYS: theme.palette.warning.main,
    }),
    [theme],
  );

  const statusLabel = getBrokerStatus();
  const status = {
    label: statusLabel,
    color:
      statusLabel === "LIVE"
        ? theme.palette.success.main
        : statusLabel === "ERROR"
          ? theme.palette.error.main
          : statusLabel === "CONNECTING"
            ? theme.palette.warning.main
            : theme.palette.text.secondary,
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter !== "all" && entry.direction !== filter) return false;
      if (!q) return true;
      return (
        entry.topic.toLowerCase().includes(q) ||
        entry.payload.toLowerCase().includes(q) ||
        entry.event.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  return (
    <Paper
      className="hud-frame hud-sweep header-entry"
      elevation={0}
      sx={{
        borderRadius: 0,
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 58px - 32px)",
        overflow: "hidden",
      }}
    >
      <div className="sweep-line" />
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{
          px: 1.5,
          py: 1.1,
          flexShrink: 0,
          borderBottom: "1px solid rgba(var(--accent-rgb),0.35)",
        }}
      >
        <Box
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: theme.palette.primary.light,
            backgroundColor: "rgba(var(--accent-rgb),0.1)",
            border: "1px solid rgba(var(--accent-rgb),0.4)",
            boxShadow: "0 0 12px rgba(var(--accent-rgb),0.18)",
          }}
        >
          <TerminalIcon sx={{ fontSize: 17 }} />
        </Box>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography
            variant="subtitle2"
            sx={{ fontSize: 12, letterSpacing: "1.2px", lineHeight: 1.2 }}
          >
            AUDIT LOG
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: 9 }}
          >
            MQTT broker traffic · 1 day retention
          </Typography>
        </Box>
        <Stack alignItems="flex-end" sx={{ flexShrink: 0 }}>
          <Stack direction="row" alignItems="center" spacing={0.4}>
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: status.color,
                boxShadow: `0 0 8px ${withAlphaSafe(status.color, 0.9)}`,
                animation:
                  status.label === "LIVE"
                    ? "rec-blink 1.4s steps(1) infinite"
                    : "none",
              }}
            />
            <Typography
              sx={{
                fontSize: 8,
                fontWeight: 900,
                letterSpacing: "0.6px",
                color: status.color,
              }}
            >
              {status.label}
            </Typography>
          </Stack>
          <Typography
            className="data-readout"
            sx={{ fontSize: 8.5, color: "text.secondary" }}
          >
            {filtered.length}/{entries.length}
          </Typography>
        </Stack>
      </Stack>

      <Stack
        direction="row"
        spacing={0.6}
        alignItems="center"
        sx={{
          px: 1.5,
          py: 0.8,
          flexShrink: 0,
          borderBottom: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Chip
              key={f.key}
              label={f.label}
              size="small"
              clickable
              onClick={() => setFilter(f.key)}
              sx={{
                height: 20,
                fontSize: 8,
                fontWeight: 800,
                letterSpacing: "0.5px",
                color: active ? "#0b0b0d" : "text.secondary",
                backgroundColor: active
                  ? theme.palette.primary.light
                  : "rgba(255,255,255,0.03)",
                border: `1px solid ${
                  active
                    ? theme.palette.primary.light
                    : "rgba(255,255,255,0.12)"
                }`,
                "&:hover": {
                  color: active ? "#0b0b0d" : theme.palette.primary.light,
                  backgroundColor: active
                    ? theme.palette.primary.light
                    : "rgba(var(--accent-rgb),0.1)",
                  borderColor: "rgba(var(--accent-rgb),0.6)",
                },
              }}
            />
          );
        })}
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title="Clear broker log">
          <IconButton
            size="small"
            onClick={clearBrokerLog}
            sx={{
              p: 0.35,
              color: "text.secondary",
              border: "1px solid rgba(255,255,255,0.12)",
              "&:hover": {
                color: theme.palette.primary.light,
                borderColor: "rgba(var(--accent-rgb),0.5)",
              },
            }}
          >
            <DeleteSweepIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Tooltip>
      </Stack>

      <Box sx={{ px: 1.5, py: 0.8, flexShrink: 0 }}>
        <InputBase
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="filter topic / payload"
          startAdornment={
            <SearchIcon
              sx={{ fontSize: 13, mr: 0.6, color: "text.disabled" }}
            />
          }
          sx={{
            width: "100%",
            px: 0.8,
            py: 0.25,
            fontFamily: MONO,
            fontSize: 9,
            color: "text.primary",
            border: "1px solid rgba(255,255,255,0.12)",
            backgroundColor: "rgba(0,0,0,0.35)",
            "&:focus-within": {
              borderColor: "rgba(var(--accent-rgb),0.6)",
              boxShadow: "0 0 10px rgba(var(--accent-rgb),0.18)",
            },
          }}
        />
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          minHeight: 0,
          overflowY: "auto",
          px: 1,
          pb: 1,
          backgroundColor: "rgba(0,0,0,0.28)",
          borderTop: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        {filtered.length === 0 && (
          <Stack
            alignItems="center"
            justifyContent="center"
            sx={{ py: 4, gap: 0.75, px: 1.5, textAlign: "center" }}
          >
            <TerminalIcon sx={{ fontSize: 26, color: "text.disabled" }} />
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontSize: 10, fontFamily: MONO, lineHeight: 1.6 }}
            >
              {entries.length === 0
                ? "No broker traffic yet."
                : "No log lines match this filter."}
            </Typography>
            <Typography
              variant="caption"
              sx={{ fontSize: 8.5, color: "text.disabled", fontFamily: MONO }}
            >
              {entries.length === 0
                ? "Connect to the broker to start capturing RX/TX data."
                : "Try ALL or clear the search filter."}
            </Typography>
          </Stack>
        )}

        {filtered.map((entry) => (
          <AuditLogRow
            key={entry.id}
            entry={entry}
            theme={theme}
            directionTone={directionTone}
            onDelete={deleteBrokerLogEntry}
          />
        ))}
      </Box>
    </Paper>
  );
}

export default React.memo(AuditLogPanel);

function withAlphaSafe(hex, alpha) {
  const h = String(hex || "").replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  if (!Number.isFinite(n)) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
