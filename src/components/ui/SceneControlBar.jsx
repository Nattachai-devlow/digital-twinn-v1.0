// src/components/ui/SceneControlBar.jsx
// Gaming HUD console: แถบควบคุมแนวนอนกลางจอ ใต้ Nav Bar — ย่อ/ขยายได้ (ไม่ใหญ่)
import React, { useEffect, useState } from "react";
import {
  Paper,
  Stack,
  IconButton,
  Divider,
  Tooltip,
  Typography,
  Box,
  Grow,
  Chip,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import AutorenewIcon from "@mui/icons-material/Autorenew";
import RotateRightIcon from "@mui/icons-material/RotateRight";
import VideogameAssetIcon from "@mui/icons-material/VideogameAsset";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

const TIME_MODES = [
  { value: "auto", label: "Auto", icon: <AutorenewIcon sx={{ fontSize: 14 }} /> },
  { value: "day", label: "Day", icon: <LightModeIcon sx={{ fontSize: 14 }} /> },
  { value: "night", label: "Night", icon: <DarkModeIcon sx={{ fontSize: 14 }} /> },
];

const bangkokFmt = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const controlButtonSx = {
  width: 26,
  height: 26,
  borderRadius: 0,
  color: "#a3a3a3",
  border: "1px solid rgba(var(--accent-rgb), 0.4)",
  backgroundColor: "rgba(var(--accent-rgb), 0.08)",
  transition: "all 0.2s ease",
  "&:hover": {
    color: "#ffffff",
    backgroundColor: "rgba(var(--accent-rgb), 0.28)",
    boxShadow: "0 0 12px rgba(var(--accent-rgb), 0.5)",
  },
};

const activeButtonSx = {
  ...controlButtonSx,
  color: "#ffffff",
  border: "1px solid rgba(var(--accent-rgb), 0.7)",
  backgroundColor: "rgba(var(--accent-rgb), 0.42)",
  boxShadow: "0 0 12px rgba(var(--accent-rgb), 0.5)",
};

export default function SceneControlBar({
  autoRotate,
  onToggleAutoRotate,
  timeMode,
  onTimeModeChange,
  isDay = true,
}) {
  const [open, setOpen] = useState(false);
  const [bangkokClock, setBangkokClock] = useState(() =>
    bangkokFmt.format(new Date())
  );

  useEffect(() => {
    const id = setInterval(() => setBangkokClock(bangkokFmt.format(new Date())), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Box
      sx={{
        position: "absolute",
        top: 68,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 20,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <Paper
        className="hud-frame hud-sweep header-entry"
        elevation={0}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          px: 0.75,
          py: 0.5,
          borderRadius: 0,
          width: "max-content",
          maxWidth: "94vw",
          background: "rgba(12, 12, 14, 0.92)",
          backdropFilter: "blur(12px)",
          boxShadow:
            "0 10px 28px rgba(0, 0, 0, 0.7), 0 0 18px rgba(var(--accent-rgb), 0.2)",
        }}
      >
        <div className="sweep-line" />

        <Box
          sx={{
            width: 28,
            height: 28,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "primary.light",
            border: "1px solid rgba(var(--accent-rgb), 0.5)",
            backgroundColor: "rgba(var(--accent-rgb), 0.16)",
          }}
        >
          <VideogameAssetIcon sx={{ fontSize: 16 }} />
        </Box>

        <Divider
          orientation="vertical"
          flexItem
          sx={{ borderColor: "rgba(var(--accent-rgb), 0.25)" }}
        />

        <AccessTimeIcon sx={{ fontSize: 14, color: "primary.light" }} />
        <Stack sx={{ minWidth: 0, lineHeight: 1 }}>
          <Typography
            className="data-readout"
            sx={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "1px",
              color: "#ff8a92",
              whiteSpace: "nowrap",
            }}
          >
            {bangkokClock}
          </Typography>
          <Typography
            sx={{
              fontSize: 8.5,
              letterSpacing: "0.4px",
              color: "text.secondary",
              whiteSpace: "nowrap",
            }}
          >
            Asia/Bangkok
          </Typography>
        </Stack>

        <Grow
          in={open}
          unmountOnExit
          timeout={200}
          style={{ transformOrigin: "left center" }}
        >
          <Stack direction="row" alignItems="center" spacing={0.6}>
            <Divider
              orientation="vertical"
              flexItem
              sx={{ borderColor: "rgba(var(--accent-rgb), 0.25)" }}
            />

            <Tooltip
              title={autoRotate ? "หยุดหมุนอัตโนมัติ" : "หมุนอัตโนมัติ"}
            >
              <IconButton
                size="small"
                onClick={onToggleAutoRotate}
                sx={autoRotate ? activeButtonSx : controlButtonSx}
              >
                {autoRotate ? (
                  <PauseIcon sx={{ fontSize: 14 }} />
                ) : (
                  <PlayArrowIcon sx={{ fontSize: 14 }} />
                )}
              </IconButton>
            </Tooltip>
            <RotateRightIcon
              sx={{
                fontSize: 14,
                color: autoRotate ? "primary.light" : "text.disabled",
              }}
            />

            {TIME_MODES.map((m) => {
              const active = timeMode === m.value;
              return (
                <Tooltip key={m.value} title={m.label}>
                  <IconButton
                    size="small"
                    onClick={() => onTimeModeChange(m.value)}
                    sx={active ? activeButtonSx : controlButtonSx}
                  >
                    {m.icon}
                  </IconButton>
                </Tooltip>
              );
            })}

            <Chip
              size="small"
              label={isDay ? "DAY" : "NIGHT"}
              sx={{
                height: 20,
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: "0.6px",
                color: "#0a0a0a",
                backgroundColor: isDay ? "#ffcf5c" : "#9fb8ff",
                "& .MuiChip-label": { px: 0.7 },
              }}
            />
          </Stack>
        </Grow>

        <Tooltip title={open ? "ย่อแถบควบคุม" : "ขยายแถบควบคุม"}>
          <IconButton
            size="small"
            onClick={() => setOpen((v) => !v)}
            sx={{
              ...controlButtonSx,
              color: "primary.light",
              width: 24,
              height: 24,
            }}
          >
            {open ? (
              <ExpandLessIcon sx={{ fontSize: 15 }} />
            ) : (
              <ExpandMoreIcon sx={{ fontSize: 15 }} />
            )}
          </IconButton>
        </Tooltip>
      </Paper>
    </Box>
  );
}
