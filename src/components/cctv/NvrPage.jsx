// src/components/cctv/NvrPage.jsx
// หน้า NVR — รีโมทดูกล้อง CCTV แบบตาราง
// - กล้องในโมเดล (Digital Twin): 2 ตัว แสดง live feed 3D (โมเดลไม่เพิ่มกล้องใหม่)
// - กล้อง IP เพิ่มเติม: ผู้ใช้ Add เอง (กรอกชื่อ + IP Address ของกล้องที่ Config Static IP ไว้)
//   เก็บใน localStorage รอการเชื่อมต่อภาพจริงในอนาคต — ตอนนี้แสดงจอ "ไม่มีการเชื่อมต่อ"
import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import DeleteIcon from "@mui/icons-material/Delete";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import GridViewIcon from "@mui/icons-material/GridView";
import LanIcon from "@mui/icons-material/Lan";
import MemoryIcon from "@mui/icons-material/Memory";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";

import CameraFeed3D from "./CameraFeed3D";
import { CCTV_CAMERAS } from "../overview/floorPlanData";

const LS_KEY = "embeddedapp_nvr_ip_cams";

function loadIpCams() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr)
      ? arr.filter((c) => c && c.id && c.name && c.ip)
      : [];
  } catch {
    return [];
  }
}

function formatTime(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
function isValidIp(ip) {
  const m = ip.trim().match(IPV4_RE);
  if (!m) return false;
  return m.slice(1).every((o) => Number(o) <= 255);
}

function autoColumns(n) {
  if (n <= 1) return 1;
  if (n <= 4) return 2;
  if (n <= 9) return 3;
  return 4;
}

// ---------- หน้าจอภาพ (ใช้ร่วมทั้ง tile และจอขยาย) ----------
function FeedScreen({
  cam,
  live,
  nowText,
  leds,
  sensorData,
  isDay,
  showCamLabel = false,
}) {
  return (
    <Box
      className="cctv-scanlines"
      sx={{
        position: "relative",
        width: "100%",
        aspectRatio: "16 / 9",
        backgroundColor: "#050505",
        overflow: "hidden",
        "& canvas": { display: "block", pointerEvents: "none" },
      }}
    >
      {live ? (
        <Box sx={{ position: "absolute", inset: 0 }}>
          <CameraFeed3D
            camera={cam}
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
            gap: 0.8,
          }}
        >
          <VideocamOffIcon sx={{ fontSize: 26, color: "#6b7280" }} />
          <Typography
            variant="caption"
            fontWeight={800}
            letterSpacing="1px"
            color="text.secondary"
          >
            ไม่มีการเชื่อมต่อ
          </Typography>
          <Typography
            variant="caption"
            letterSpacing="2px"
            color="text.disabled"
            sx={{ fontSize: "0.6rem" }}
          >
            NO SIGNAL
          </Typography>
        </Box>
      )}

      {/* Overlay HUD */}
      <span className="cctv-corner tl" />
      <span className="cctv-corner tr" />
      <span className="cctv-corner bl" />
      <span className="cctv-corner br" />

      {live && (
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

      {showCamLabel && (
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
          CAM {cam.name}
        </Typography>
      )}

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
        {nowText}
      </Typography>
    </Box>
  );
}

// ---------- Tile กล้อง 1 ตัวในตาราง ----------
function NvrTile({
  cam,
  live,
  nowText,
  leds,
  sensorData,
  isDay,
  onDelete,
  onExpand,
}) {
  const isTwin = cam.source === "twin";

  return (
    <Paper
      className="hud-frame hud-sweep"
      elevation={0}
      sx={{
        borderRadius: "10px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div className="sweep-line" />

      {/* Header */}
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.8}
        sx={{
          px: 1.2,
          py: 0.7,
          backgroundColor: "rgba(20, 20, 23, 0.95)",
          borderBottom: "1px solid rgba(225, 29, 46, 0.35)",
        }}
      >
        <VideocamIcon
          sx={{
            fontSize: 15,
            color: live ? "primary.light" : "text.disabled",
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
        <Chip
          icon={
            isTwin ? (
              <MemoryIcon style={{ fontSize: 10 }} />
            ) : (
              <LanIcon style={{ fontSize: 10 }} />
            )
          }
          label={isTwin ? "TWIN MODEL" : cam.ip}
          size="small"
          sx={{
            height: 18,
            fontSize: "9px",
            fontWeight: 700,
            letterSpacing: "0.5px",
            maxWidth: 140,
            color: isTwin ? "primary.light" : "#a3a3a3",
            backgroundColor: isTwin
              ? "rgba(225, 29, 46, 0.12)"
              : "rgba(163, 163, 163, 0.08)",
            border: `1px solid ${
              isTwin ? "rgba(225, 29, 46, 0.45)" : "rgba(163, 163, 163, 0.3)"
            }`,
            "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis" },
          }}
        />
        <Tooltip title="ขยายจอ">
          <IconButton size="small" onClick={() => onExpand(cam)} sx={{ p: 0.4 }}>
            <OpenInFullIcon sx={{ fontSize: 13 }} />
          </IconButton>
        </Tooltip>
        {!isTwin && (
          <Tooltip title="ลบกล้อง">
            <IconButton
              size="small"
              onClick={() => onDelete(cam.id)}
              sx={{ p: 0.4, color: "text.secondary", "&:hover": { color: "#ef4444" } }}
            >
              <DeleteIcon sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {/* จอภาพ */}
      <FeedScreen
        cam={cam}
        live={live}
        nowText={nowText}
        leds={leds}
        sensorData={sensorData}
        isDay={isDay}
      />

      {/* Footer */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{
          px: 1.2,
          py: 0.55,
          backgroundColor: "rgba(20, 20, 23, 0.95)",
          borderTop: "1px solid rgba(225, 29, 46, 0.35)",
        }}
      >
        <Typography
          variant="caption"
          color="text.secondary"
          noWrap
          sx={{ fontWeight: 700, fontSize: "0.65rem" }}
        >
          {isTwin ? `SRC: DIGITAL TWIN MODEL` : `SRC: ${cam.ip} (STATIC IP)`}
        </Typography>
        <Typography
          variant="caption"
          noWrap
          sx={{
            fontWeight: 800,
            letterSpacing: "1px",
            fontSize: "0.65rem",
            color: live ? "#10b981" : "#9ca3af",
          }}
        >
          {live ? "● ONLINE" : "○ OFFLINE"}
        </Typography>
      </Stack>
    </Paper>
  );
}

// ---------- Dialog เพิ่มกล้อง IP ----------
function AddCameraDialog({ open, onClose, onAdd }) {
  const [name, setName] = useState("");
  const [ip, setIp] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setName("");
      setIp("");
      setError("");
    }
  }, [open]);

  const submit = () => {
    const n = name.trim();
    const i = ip.trim();
    if (!n) {
      setError("กรุณาตั้งชื่อกล้อง");
      return;
    }
    if (!isValidIp(i)) {
      setError("IP Address ไม่ถูกต้อง (เช่น 192.168.1.108)");
      return;
    }
    onAdd({ id: `ip_${Date.now()}`, name: n, ip: i, source: "ip" });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth
      PaperProps={{
        sx: {
          borderRadius: "10px",
          backgroundColor: "#131316",
          backgroundImage: "none",
          border: "1px solid rgba(225, 29, 46, 0.45)",
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 800,
          letterSpacing: "1.5px",
          fontSize: "0.95rem",
          color: "primary.light",
        }}
      >
        ADD CCTV CAMERA
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} pt={1}>
          <TextField
            label="ชื่อกล้อง (Camera Name)"
            size="small"
            fullWidth
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label="IP Address (Static IP)"
            size="small"
            fullWidth
            placeholder="192.168.1.108"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            helperText="สำหรับกล้อง CCTV ที่ Config Static IP ไว้แล้ว (รอการเชื่อมต่อภาพจริง)"
          />
          {error && (
            <Typography variant="caption" color="error" fontWeight={700}>
              {error}
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit" size="small">
          ยกเลิก
        </Button>
        <Button
          onClick={submit}
          variant="contained"
          className="btn-glow-contained"
          size="small"
          startIcon={<AddIcon />}
          sx={{
            letterSpacing: "1px",
            clipPath:
              "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
          }}
        >
          ADD
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ---------- Dialog ขยายจอเต็ม ----------
function ExpandDialog({ cam, live, leds, sensorData, isDay, nowText, onClose }) {
  return (
    <Dialog
      open={!!cam}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: "10px",
          backgroundColor: "#131316",
          backgroundImage: "none",
          border: "1px solid rgba(225, 29, 46, 0.45)",
          overflow: "hidden",
        },
      }}
    >
      {cam && (
        <Stack>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{
              px: 1.5,
              py: 0.9,
              backgroundColor: "rgba(20, 20, 23, 0.95)",
              borderBottom: "1px solid rgba(225, 29, 46, 0.35)",
            }}
          >
            <VideocamIcon sx={{ fontSize: 17, color: "primary.light" }} />
            <Typography
              variant="caption"
              fontWeight={800}
              letterSpacing="1.5px"
              sx={{ flexGrow: 1 }}
            >
              {cam.name}
              {cam.source === "ip" && ` — ${cam.ip}`}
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
                backgroundColor: live ? "#e11d2e" : "#4b5563",
                boxShadow: live ? "0 0 8px rgba(225, 29, 46, 0.7)" : "none",
              }}
            />
            <IconButton size="small" onClick={onClose} sx={{ p: 0.3 }}>
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Stack>
          <FeedScreen
            cam={cam}
            live={live}
            nowText={nowText}
            leds={leds}
            sensorData={sensorData}
            isDay={isDay}
            showCamLabel
          />
        </Stack>
      )}
    </Dialog>
  );
}

// ---------- หน้า NVR ----------
export default function NvrPage({
  leds,
  sensorData,
  isDay = true,
  twinConnected = false,
}) {
  const [ipCams, setIpCams] = useState(loadIpCams);
  const [cols, setCols] = useState("auto");
  const [addOpen, setAddOpen] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(ipCams));
  }, [ipCams]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const allCams = useMemo(
    () => [...CCTV_CAMERAS.map((c) => ({ ...c, source: "twin" })), ...ipCams],
    [ipCams]
  );

  const colCount =
    cols === "auto" ? autoColumns(allCams.length) : Number(cols);
  const nowText = formatTime(now);

  const handleAdd = (cam) => setIpCams((prev) => [...prev, cam]);

  const handleDelete = (id) => {
    setIpCams((prev) => prev.filter((c) => c.id !== id));
    if (expanded && expanded.id === id) setExpanded(null);
  };

  return (
    <Box
      className="hud-grid"
      sx={{
        position: "absolute",
        top: 58,
        left: 0,
        right: 0,
        bottom: 0,
        overflowY: "auto",
        px: 2,
        py: 2,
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
          position: "sticky",
          top: 8,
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
              filter: "drop-shadow(0 0 5px rgba(255, 77, 90, 0.5))",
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
            label={`${allCams.length} CAMS`}
            size="small"
            sx={{
              height: 20,
              fontSize: "9px",
              fontWeight: 800,
              letterSpacing: "1.5px",
              color: "#fff",
              backgroundColor: "rgba(225, 29, 46, 0.25)",
              border: "1px solid rgba(225, 29, 46, 0.5)",
            }}
          />
          <Box sx={{ flexGrow: 1 }} />
          <Typography
            variant="caption"
            color="text.secondary"
            letterSpacing="1px"
            fontWeight={700}
          >
            LAYOUT
          </Typography>
          {["auto", 1, 2, 3, 4].map((c) => (
            <Button
              key={String(c)}
              size="small"
              variant={cols === c ? "contained" : "outlined"}
              className={cols === c ? "btn-glow-contained" : "btn-glow-outlined"}
              onClick={() => setCols(c)}
              sx={{ minWidth: 36, px: 0.8, fontWeight: 800, fontSize: "0.7rem" }}
            >
              {c === "auto" ? "AUTO" : `${c}×`}
            </Button>
          ))}
          <Divider orientation="vertical" flexItem />
          <Button
            size="small"
            variant="contained"
            className="btn-glow-contained"
            startIcon={<AddIcon />}
            onClick={() => setAddOpen(true)}
            sx={{
              letterSpacing: "1px",
              clipPath:
                "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
            }}
          >
            ADD CAMERA
          </Button>
        </Stack>
      </Paper>

      {/* ตารางกล้อง */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
          gap: "12px",
        }}
      >
        {allCams.map((cam) => (
          <NvrTile
            key={cam.id}
            cam={cam}
            live={cam.source === "twin" && twinConnected}
            nowText={nowText}
            leds={leds}
            sensorData={sensorData}
            isDay={isDay}
            onDelete={handleDelete}
            onExpand={setExpanded}
          />
        ))}
      </Box>

      <AddCameraDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={handleAdd}
      />

      <ExpandDialog
        cam={expanded}
        live={expanded?.source === "twin" && twinConnected}
        leds={leds}
        sensorData={sensorData}
        isDay={isDay}
        nowText={nowText}
        onClose={() => setExpanded(null)}
      />
    </Box>
  );
}
