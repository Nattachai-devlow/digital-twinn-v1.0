// src/components/analytics/AuditLogPanel.jsx
import React, { useMemo, useState } from "react";
import { Paper, Box, Typography, Stack, Chip } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ArticleIcon from "@mui/icons-material/Article";
import { useAuditLog } from "../../hooks/auditLog";

const FILTERS = ["all", "NAV", "ROOM", "SCENE", "SYSTEM", "DEVICE"];

export default function AuditLogPanel() {
  const theme = useTheme();
  const entries = useAuditLog();
  const [filter, setFilter] = useState("all");

  const tones = useMemo(
    () => ({
      NAV: "#a78bfa",
      ROOM: theme.palette.success.main,
      SCENE: theme.palette.warning.main,
      SYSTEM: theme.palette.info.main,
      DEVICE: theme.palette.primary.light,
    }),
    [theme],
  );

  const levels = useMemo(
    () => ({
      info: { color: theme.palette.info.main, label: "INFO" },
      warn: { color: theme.palette.warning.main, label: "WARN" },
      alert: { color: theme.palette.error.main, label: "ALERT" },
    }),
    [theme],
  );

  const filtered = useMemo(
    () =>
      filter === "all" ? entries : entries.filter((e) => e.action === filter),
    [entries, filter],
  );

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
          py: 1.25,
          flexShrink: 0,
          borderBottom: "1px solid rgba(225,29,46,0.35)",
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
            backgroundColor: "rgba(225,29,46,0.1)",
            border: "1px solid rgba(225,29,46,0.4)",
            boxShadow: "0 0 12px rgba(225,29,46,0.18)",
          }}
        >
          <ArticleIcon sx={{ fontSize: 17 }} />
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
            บันทึกกิจกรรมระบบ
          </Typography>
        </Box>
        <Chip
          label={`${entries.length} entries`}
          size="small"
          sx={{
            height: 22,
            fontSize: 9,
            color: theme.palette.primary.light,
            backgroundColor: "rgba(225,29,46,0.1)",
            border: "1px solid rgba(225,29,46,0.4)",
          }}
        />
      </Stack>

      <Stack
        direction="row"
        spacing={0.75}
        sx={{ px: 1.5, py: 1, flexShrink: 0, flexWrap: "wrap", gap: 0.75 }}
      >
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <Chip
              key={f}
              label={f === "all" ? "ALL" : f}
              size="small"
              clickable
              onClick={() => setFilter(f)}
              sx={{
                height: 22,
                fontSize: 9,
                letterSpacing: "0.6px",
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
                    : "rgba(225,29,46,0.1)",
                  borderColor: "rgba(225,29,46,0.6)",
                },
              }}
            />
          );
        })}
      </Stack>

      <Box
        sx={{
          flexGrow: 1,
          minHeight: 0,
          overflowY: "auto",
          px: 1.5,
          pb: 1.5,
          display: "flex",
          flexDirection: "column",
          gap: 0.75,
        }}
      >
        {filtered.length === 0 && (
          <Stack
            alignItems="center"
            justifyContent="center"
            sx={{ py: 4, gap: 0.5 }}
          >
            <ArticleIcon sx={{ fontSize: 26, color: "text.disabled" }} />
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontSize: 11 }}
            >
              ไม่มีข้อมูลในหมวดนี้
            </Typography>
          </Stack>
        )}
        {filtered.map((entry) => {
          const actionColor =
            tones[entry.action] || theme.palette.text.secondary;
          const level = levels[entry.level] || levels.info;
          return (
            <Box
              key={entry.id}
              className="audit-entry"
              sx={{
                p: 1,
                border: "1px solid rgba(255,255,255,0.06)",
                borderLeft: `2px solid ${actionColor}`,
                background: "rgba(255,255,255,0.02)",
                transition: "background 0.2s ease, border-color 0.2s ease",
                "&:hover": {
                  background: "rgba(225,29,46,0.06)",
                  borderColor: "rgba(225,29,46,0.35)",
                  borderLeftColor: actionColor,
                },
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={0.75}
                sx={{ mb: 0.5 }}
              >
                <Chip
                  label={entry.action}
                  size="small"
                  sx={{
                    height: 17,
                    fontSize: 8,
                    fontWeight: 800,
                    color: actionColor,
                    backgroundColor: withAlphaSafe(actionColor, 0.12),
                    border: `1px solid ${withAlphaSafe(actionColor, 0.4)}`,
                  }}
                />
                <Box sx={{ flexGrow: 1 }} />
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: 9,
                    color: "text.secondary",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {entry.time}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ fontSize: 8, fontWeight: 800, color: level.color }}
                >
                  {level.label}
                </Typography>
              </Stack>
              <Typography
                sx={{
                  fontSize: 11,
                  lineHeight: 1.5,
                  color: "text.primary",
                  wordBreak: "break-word",
                }}
              >
                {entry.detail}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

function withAlphaSafe(hex, alpha) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
