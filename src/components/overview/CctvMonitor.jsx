// src/components/overview/CctvMonitor.jsx
// จอ Monitor ดูภาพกล้อง CCTV — ลอยอยู่ข้างๆ โมเดล (ไม่บัง 3D) + ลากย้ายได้
// - เชื่อมต่อแล้ว: live feed 3D จากมุมกล้องตัวนั้น + overlay REC / timestamp
// - ไม่เชื่อมต่อ: จอ noise "ไม่มีการเชื่อมต่อ"
import React, { useEffect, useRef, useState } from "react";
import { Paper, Typography, Stack, Box, IconButton, Chip } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import VideocamIcon from "@mui/icons-material/Videocam";

import CameraFeed3D from "../cctv/CameraFeed3D";

const PANEL_W = 376;
const PANEL_H_EST = 300; // header + 16:9 screen + footer (โดยประมาณ)

function formatTime(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export default function CctvMonitor({
  camera,
  connected,
  onClose,
  leds,
  sensorData,
  isDay = true,
}) {
  const [now, setNow] = useState(() => new Date());
  const isStream = Boolean(camera.streamUrl);
  const live = isStream || connected;

  // ตำแหน่งจอ — เริ่มที่ขอบขวา กลางจอแนวตั้ง (ไม่บังโมเดลกล้องที่อยู่กลางจอ)
  const [pos, setPos] = useState(() => ({
    x: Math.max(240, window.innerWidth - PANEL_W - 56),
    y: Math.max(
      70,
      Math.round((window.innerHeight - PANEL_H_EST) / 2)
    ),
  }));
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ dx: 0, dy: 0 });

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // ปิดจอด้วยปุ่ม ESC
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // ---- ระบบลากย้ายจอ (pointer events รองรับเมาส์ + ทัช) ----
  useEffect(() => {
    if (!dragging) return undefined;
    const move = (e) => {
      const { dx, dy } = dragOffset.current;
      setPos({
        x: Math.max(
          8,
          Math.min(e.clientX - dx, window.innerWidth - PANEL_W - 8)
        ),
        y: Math.max(60, Math.min(e.clientY - dy, window.innerHeight - 80)),
      });
    };
    const up = () => setDragging(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging]);

  const onDragStart = (e) => {
    if (e.target.closest("button")) return; // ไม่ลากเมื่อกดปุ่มปิด
    dragOffset.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    setDragging(true);
  };

  // ทิศหน้ากล้อง (local +Z หมุนตาม yaw)
  return (
    // container โปร่งใส ปล่อยให้หมุน 3D ด้านหลังได้ — จอลอยข้างๆ ไม่บังโมเดล
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 70,
        pointerEvents: "none",
      }}
    >
      <Paper
        elevation={8}
        onPointerDown={onDragStart}
        sx={{
          position: "absolute",
          left: pos.x,
          top: pos.y,
          width: PANEL_W,
          borderRadius: "10px",
          overflow: "hidden",
          pointerEvents: "auto",
          backgroundColor: "#131316",
          border: "1px solid rgba(var(--accent-rgb), 0.45)",
          boxShadow:
            "0 24px 60px rgba(0, 0, 0, 0.8), 0 0 28px rgba(var(--accent-rgb), 0.3)",
          cursor: dragging ? "grabbing" : "grab",
          userSelect: "none",
          transition: dragging ? "none" : "box-shadow 0.25s ease",
          "&:hover": {
            boxShadow:
              "0 24px 60px rgba(0, 0, 0, 0.85), 0 0 34px rgba(var(--accent-rgb), 0.45)",
          },
        }}
      >
        {/* Header bar — จุดจับลาก */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{
            px: 1.5,
            py: 0.9,
            backgroundColor: "rgba(20, 20, 23, 0.95)",
            borderBottom: "1px solid rgba(var(--accent-rgb), 0.35)",
          }}
        >
          <DragIndicatorIcon
            sx={{ fontSize: 15, color: "text.disabled" }}
          />
          <VideocamIcon sx={{ fontSize: 17, color: "primary.light" }} />
          <Typography
            variant="caption"
            fontWeight={800}
            letterSpacing="1.5px"
            sx={{ flexGrow: 1, color: "text.primary" }}
          >
            {camera.label}
          </Typography>
          <Chip
            label={live ? "LIVE" : "OFFLINE"}
            size="small"
            sx={{
              height: 18,
              fontSize: "9px",
              fontWeight: 800,
              letterSpacing: "1.5px",
              color: "#fff",
              backgroundColor: live ? "var(--accent)" : "#4b5563",
              boxShadow: live ? "0 0 8px rgba(var(--accent-rgb), 0.7)" : "none",
            }}
          />
          <IconButton
            size="small"
            onClick={onClose}
            aria-label="close"
            sx={{ p: 0.3 }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>

        {/* หน้าจอภาพ */}
        <Box
          className="cctv-scanlines"
          sx={{
            position: "relative",
            width: "100%",
            aspectRatio: "16 / 9",
            backgroundColor: "#050505",
            cursor: "default",
            "& canvas": { pointerEvents: "none" },
          }}
        >
          {isStream ? (
            <Box
              component="iframe"
              title={`${camera.label} stream`}
              src={camera.streamUrl}
              allow="autoplay; fullscreen"
              sx={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                border: 0,
                backgroundColor: "#000",
                pointerEvents: "none",
              }}
            />
          ) : connected ? (
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                "& canvas": { display: "block" },
                pointerEvents: "none",
              }}
            >
              <CameraFeed3D
                camera={camera}
                leds={leds}
                sensorData={sensorData}
                isDay={isDay}
              />
            </Box>
          ) : (
            <Box
              className="cctv-static"
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
              }}
            >
              <VideocamOffIcon sx={{ fontSize: 34, color: "#6b7280" }} />
              <Typography
                variant="body2"
                fontWeight={800}
                letterSpacing="1px"
                color="text.secondary"
              >
                ไม่มีการเชื่อมต่อ
              </Typography>
              <Typography variant="caption" letterSpacing="2px" color="text.disabled">
                NO SIGNAL
              </Typography>
            </Box>
          )}

          {/* Overlay HUD บนจอ */}
          <span className="cctv-corner tl" />
          <span className="cctv-corner tr" />
          <span className="cctv-corner bl" />
          <span className="cctv-corner br" />

          <Stack
            direction="row"
            alignItems="center"
            spacing={0.6}
            sx={{ position: "absolute", top: 10, left: 36, pointerEvents: "none" }}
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

          <Typography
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
            CAM {camera.name}
          </Typography>
        </Box>

        {/* Footer bar — จุดจับลากเช่นกัน */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: 1.5,
            py: 0.7,
            backgroundColor: "rgba(20, 20, 23, 0.95)",
            borderTop: "1px solid rgba(var(--accent-rgb), 0.35)",
          }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={700}
            noWrap
            sx={{ maxWidth: 220, fontFamily: isStream ? "ui-monospace, Consolas, monospace" : "inherit", fontSize: isStream ? "9px" : undefined }}
          >
            {isStream ? camera.streamUrl : "DIGITAL TWIN — CCTV MONITOR"}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: live ? "#10b981" : "#9ca3af",
              fontWeight: 800,
              letterSpacing: "1px",
            }}
          >
            {live ? "● ONLINE" : "○ OFFLINE"}
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}
