// src/components/cctv/NvrPage.jsx
// หน้า NVR — ดูกล้องหน้าบ้าน/หลังบ้านแบบสตรีมจริง (iframe) 2 ตัว
// - ซ้าย: รายการ path กล้อง (หน้าบ้าน = cam1, หลังบ้าน = cam2)
// - ขวา: แสดงภาพแบบเดียว หรือสองภาพคู่กัน
// - ภาพแสดงอัตโนมัติ (Auto) และมีปุ่ม Disable ต่อกล้องถ้าต้องการซ่อนภาพ
import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import GridViewIcon from "@mui/icons-material/GridView";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";

import {
  DEFAULT_STREAM_CAMS,
  STREAM_CAMS_DISABLED_KEY,
} from "../../config/cctvConfig";

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function formatTime(d) {
  return timeFormatter.format(d).replace(",", "");
}

function loadDisabled() {
  try {
    const raw = localStorage.getItem(STREAM_CAMS_DISABLED_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

// ---------- หน้าจอสตรีมกล้อง 1 ตัว ----------
function StreamScreen({ cam, disabled, now, onToggleDisabled }) {
  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        borderRadius: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        minHeight: 0,
        height: "100%",
      }}
    >
      <div className="sweep-line" />

      <Stack
        direction="row"
        alignItems="center"
        spacing={0.8}
        sx={{
          px: 1.2,
          py: 0.7,
          backgroundColor: "rgba(20, 20, 23, 0.95)",
          borderBottom: "1px solid rgba(var(--accent-rgb), 0.35)",
        }}
      >
        <VideocamIcon
          sx={{
            fontSize: 15,
            color: disabled ? "text.disabled" : "primary.light",
          }}
        />
        <Typography
          variant="caption"
          fontWeight={800}
          letterSpacing="1px"
          noWrap
          sx={{ flexGrow: 1, fontSize: "0.72rem" }}
        >
          {cam.name}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          className="btn-glow-outlined"
          onClick={() => onToggleDisabled(cam.id)}
          sx={{ minWidth: 0, px: 0.8, py: 0.1, fontSize: "0.6rem", fontWeight: 800 }}
        >
          {disabled ? "ENABLE" : "DISABLE"}
        </Button>
        <Chip
          label={disabled ? "DISABLED" : "LIVE"}
          size="small"
          sx={{
            height: 18,
            fontSize: "9px",
            fontWeight: 800,
            letterSpacing: "1px",
            color: "#fff",
            backgroundColor: disabled ? "#4b5563" : "var(--accent)",
            boxShadow: disabled
              ? "none"
              : "0 0 8px rgba(var(--accent-rgb), 0.7)",
          }}
        />
      </Stack>

      <Box
        className="cctv-scanlines"
        sx={{
          position: "relative",
          width: "100%",
          flexGrow: 1,
          minHeight: 0,
          backgroundColor: "#050505",
          overflow: "hidden",
        }}
      >
        {disabled ? (
          <Stack
            className="cctv-static"
            alignItems="center"
            justifyContent="center"
            spacing={0.8}
            sx={{ position: "absolute", inset: 0 }}
          >
            <VideocamOffIcon sx={{ fontSize: 30, color: "#6b7280" }} />
            <Typography
              variant="caption"
              fontWeight={800}
              letterSpacing="1px"
              color="text.secondary"
            >
              ปิดการแสดงภาพ
            </Typography>
            <Typography
              variant="caption"
              letterSpacing="2px"
              color="text.disabled"
              sx={{ fontSize: "0.6rem", fontFamily: "ui-monospace, Consolas, monospace" }}
            >
              {cam.url}
            </Typography>
          </Stack>
        ) : (
          <Box
            component="iframe"
            title={`${cam.name} stream`}
            src={cam.url}
            allow="autoplay; fullscreen"
            sx={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: 0,
              backgroundColor: "#000",
            }}
          />
        )}

        {/* Overlay HUD */}
        <span className="cctv-corner tl" />
        <span className="cctv-corner tr" />
        <span className="cctv-corner bl" />
        <span className="cctv-corner br" />

        {!disabled && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.6}
            sx={{
              position: "absolute",
              top: 10,
              left: 36,
              pointerEvents: "none",
            }}
          >
            <span className="rec-dot" />
            <Typography
              variant="caption"
              fontWeight={800}
              letterSpacing="1.5px"
              sx={{ color: "#ff8f98", fontSize: "0.65rem" }}
            >
              REC
            </Typography>
          </Stack>
        )}

        <Typography
          variant="caption"
          sx={{
            position: "absolute",
            bottom: 8,
            left: 36,
            pointerEvents: "none",
            color: "rgba(255, 255, 255, 0.85)",
            fontSize: "0.65rem",
            fontWeight: 700,
            letterSpacing: "1px",
            textShadow: "0 1px 3px rgba(0, 0, 0, 0.9)",
          }}
        >
          {cam.name}
        </Typography>

        <Typography
          component="time"
          dateTime={now.toISOString()}
          variant="caption"
          className="data-readout"
          sx={{
            position: "absolute",
            bottom: 8,
            right: 36,
            pointerEvents: "none",
            color: "rgba(255, 255, 255, 0.85)",
            fontSize: "0.65rem",
            textShadow: "0 1px 3px rgba(0, 0, 0, 0.9)",
          }}
        >
          {formatTime(now)}
        </Typography>
      </Box>

      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{
          px: 1.2,
          py: 0.55,
          backgroundColor: "rgba(20, 20, 23, 0.95)",
          borderTop: "1px solid rgba(var(--accent-rgb), 0.35)",
        }}
      >
        <Typography
          variant="caption"
          color="text.secondary"
          noWrap
          sx={{
            fontWeight: 700,
            fontSize: "0.65rem",
            fontFamily: "ui-monospace, Consolas, monospace",
          }}
        >
          {cam.url}
        </Typography>
        <Typography
          variant="caption"
          noWrap
          sx={{
            fontWeight: 800,
            letterSpacing: "1px",
            fontSize: "0.65rem",
            color: disabled ? "#9ca3af" : "#10b981",
          }}
        >
          {disabled ? "○ DISABLED" : "● LIVE"}
        </Typography>
      </Stack>
    </Paper>
  );
}

// ---------- หน้า NVR ----------
export default function NvrPage() {
  const [now, setNow] = useState(() => new Date());
  const [layout, setLayout] = useState("dual");
  const [selectedId, setSelectedId] = useState(DEFAULT_STREAM_CAMS[0].id);
  const [disabledIds, setDisabledIds] = useState(loadDisabled);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const streamsRef = useRef(null);

  useEffect(() => {
    let timerId;
    const syncClock = () => {
      const current = new Date();
      setNow(current);
      timerId = setTimeout(syncClock, 1000 - (current.getTime() % 1000) + 20);
    };
    syncClock();
    return () => clearTimeout(timerId);
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = () => {
    const el = streamsRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    localStorage.setItem(
      STREAM_CAMS_DISABLED_KEY,
      JSON.stringify([...disabledIds])
    );
  }, [disabledIds]);

  const toggleDisabled = (id) => {
    setDisabledIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectedCam =
    DEFAULT_STREAM_CAMS.find((c) => c.id === selectedId) ||
    DEFAULT_STREAM_CAMS[0];

  const nowText = formatTime(now);
  const visibleCams =
    layout === "single" ? [selectedCam] : DEFAULT_STREAM_CAMS;

  return (
    <Box
      className="hud-grid"
      sx={{
        position: "absolute",
        top: 58,
        left: 0,
        right: 0,
        bottom: 0,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        px: 2,
        py: 1.5,
        zIndex: 0,
        backgroundColor: "#0b0b0d",
      }}
    >
      {/* Toolbar */}
      <Paper
        className="hud-frame hud-sweep"
        elevation={0}
        sx={{
          mb: 1.5,
          p: 1.2,
          borderRadius: 0,
          flexShrink: 0,
          zIndex: 5,
        }}
      >
        <div className="sweep-line" />
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ position: "relative" }}
        >
          <GridViewIcon
            sx={{
              color: "primary.light",
              filter:
                "drop-shadow(0 0 5px rgba(var(--accent-light-rgb), 0.5))",
            }}
          />
          <Typography
            variant="subtitle2"
            fontWeight={800}
            letterSpacing="2px"
            className="text-glow-soft"
          >
            CCTV NVR MONITOR
          </Typography>
          <Chip
            label={`${DEFAULT_STREAM_CAMS.length} CAMS`}
            size="small"
            sx={{
              height: 20,
              fontSize: "9px",
              fontWeight: 800,
              letterSpacing: "1.5px",
              color: "#fff",
              backgroundColor: "rgba(var(--accent-rgb), 0.25)",
              border: "1px solid rgba(var(--accent-rgb), 0.5)",
            }}
          />
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ textAlign: "right", lineHeight: 1 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", fontSize: 8, fontWeight: 700, letterSpacing: "1px" }}
            >
              PC TIME
            </Typography>
            <Typography
              component="time"
              dateTime={now.toISOString()}
              variant="caption"
              className="data-readout"
              sx={{ fontSize: 11, fontWeight: 700, color: "text.primary" }}
            >
              {nowText}
            </Typography>
          </Box>
          <Typography
            variant="caption"
            color="text.secondary"
            letterSpacing="1px"
            fontWeight={700}
          >
            LAYOUT
          </Typography>
          <Button
            size="small"
            variant={layout === "single" ? "contained" : "outlined"}
            className={
              layout === "single" ? "btn-glow-contained" : "btn-glow-outlined"
            }
            onClick={() => setLayout("single")}
            sx={{ minWidth: 36, px: 0.8, fontWeight: 800, fontSize: "0.7rem" }}
          >
            1×
          </Button>
          <Button
            size="small"
            variant={layout === "dual" ? "contained" : "outlined"}
            className={
              layout === "dual" ? "btn-glow-contained" : "btn-glow-outlined"
            }
            onClick={() => setLayout("dual")}
            sx={{ minWidth: 36, px: 0.8, fontWeight: 800, fontSize: "0.7rem" }}
          >
            2×
          </Button>
          <Button
            size="small"
            variant="outlined"
            className="btn-glow-outlined"
            startIcon={
              isFullscreen ? (
                <FullscreenExitIcon sx={{ fontSize: 16 }} />
              ) : (
                <FullscreenIcon sx={{ fontSize: 16 }} />
              )
            }
            onClick={toggleFullscreen}
            sx={{ ml: 1, fontWeight: 800, fontSize: "0.65rem", letterSpacing: "1px" }}
          >
            {isFullscreen ? "EXIT FULL" : "FULL SCREEN"}
          </Button>
        </Stack>
      </Paper>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "320px minmax(0, 1fr)" },
          gap: 1.5,
          flexGrow: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        {/* Path list */}
        <Paper
          className="hud-frame hud-sweep"
          elevation={0}
          sx={{ p: 1.25, borderRadius: 0, minWidth: 0, alignSelf: "start" }}
        >
          <div className="sweep-line" />
          <Typography
            variant="caption"
            className="hud-title"
            sx={{ fontSize: 11, mb: 1, display: "flex" }}
          >
            CAMERA PATHS
          </Typography>
          <Stack spacing={0.75}>
            {DEFAULT_STREAM_CAMS.map((cam) => {
              const active = cam.id === selectedCam.id;
              const off = disabledIds.has(cam.id);
              return (
                <Box
                  key={cam.id}
                  onClick={() => setSelectedId(cam.id)}
                  sx={{
                    px: 1,
                    py: 0.9,
                    cursor: "pointer",
                    opacity: off ? 0.55 : 1,
                    border: "1px solid",
                    borderColor: active
                      ? "primary.main"
                      : "rgba(255,255,255,0.12)",
                    backgroundColor: active
                      ? "rgba(var(--accent-rgb), 0.12)"
                      : "rgba(255,255,255,0.02)",
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 10,
                      fontWeight: 800,
                      color: active ? "primary.light" : "#f5f5f5",
                    }}
                    noWrap
                  >
                    {cam.name}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 9,
                      color: "text.secondary",
                      fontFamily: "ui-monospace, Consolas, monospace",
                    }}
                    noWrap
                    title={cam.url}
                  >
                    {cam.url}
                  </Typography>
                </Box>
              );
            })}
          </Stack>
          <Typography
            variant="caption"
            sx={{
              mt: 1,
              display: "block",
              color: "text.secondary",
              fontSize: 9,
              lineHeight: 1.5,
            }}
          >
            หน้าบ้าน = cam1, หลังบ้าน = cam2 (แสดงภาพอัตโนมัติ).
          </Typography>
        </Paper>

        {/* Streams */}
        <Box
          ref={streamsRef}
          sx={{
            position: "relative",
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: layout === "dual" ? "repeat(2, minmax(0, 1fr))" : "1fr",
            },
            gridAutoRows: "minmax(0, 1fr)",
            gap: 1.5,
            minWidth: 0,
            minHeight: 0,
            height: "100%",
            overflow: "hidden",
            backgroundColor: "#0b0b0d",
            "&:fullscreen": {
              width: "100%",
              height: "100%",
              padding: "12px",
              boxSizing: "border-box",
              backgroundColor: "#0b0b0d",
            },
          }}
        >
          {visibleCams.map((cam) => (
            <StreamScreen
              key={cam.id}
              cam={cam}
              disabled={disabledIds.has(cam.id)}
              now={now}
              onToggleDisabled={toggleDisabled}
            />
          ))}
          {isFullscreen && (
            <IconButton
              size="small"
              onClick={toggleFullscreen}
              aria-label="exit fullscreen"
              sx={{
                position: "absolute",
                top: 6,
                right: 6,
                zIndex: 20,
                color: "#fff",
                backgroundColor: "rgba(0, 0, 0, 0.6)",
                "&:hover": { backgroundColor: "rgba(0, 0, 0, 0.85)" },
              }}
            >
              <FullscreenExitIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
        </Box>
      </Box>
    </Box>
  );
}
