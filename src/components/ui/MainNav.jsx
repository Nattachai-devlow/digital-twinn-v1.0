// src/components/ui/MainNav.jsx
import React, { useState } from "react";
import {
  Typography,
  Box,
  Menu,
  MenuItem,
  Divider,
  Chip,
  Tooltip,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import HomeIcon from "@mui/icons-material/Home";
import VideocamIcon from "@mui/icons-material/Videocam";
import InsightsIcon from "@mui/icons-material/Insights";
import BoltIcon from "@mui/icons-material/Bolt";
import SettingsIcon from "@mui/icons-material/Settings";
import SettingsInputAntennaIcon from "@mui/icons-material/SettingsInputAntenna";
import TuneIcon from "@mui/icons-material/Tune";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useSettings } from "../../context/SettingsContext";

const NAV_HEIGHT = 58;
const NAV_DARK = "#0B0B0D";
const NAV_SURFACE = "#131316";
const NAV_FONT = '"Chakra Petch", "Kanit", sans-serif';
const TAB_CLIP = "polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%)";

const navTabSx = (active, overlap = false, navRed = "var(--accent)") => ({
  minHeight: NAV_HEIGHT,
  minWidth: { xs: 52, sm: 84, md: 108, lg: 124 },
  ml: overlap ? { xs: "-6px", sm: "-10px", md: "-14px" } : 0,
  px: { xs: 0.75, sm: 1.25, md: 2 },
  position: "relative",
  zIndex: active ? 2 : 0,
  display: "flex",
  flexShrink: 0,
  alignItems: "center",
  justifyContent: "center",
  gap: { xs: 0.5, md: 1 },
  border: "none",
  outline: "none",
  cursor: "pointer",
  color: "#ffffff !important",
  fontFamily: NAV_FONT,
  fontSize: { xs: 11, sm: 12, md: 13 },
  fontWeight: 800,
  letterSpacing: { xs: "0.5px", md: "1px" },
  textTransform: "none",
  whiteSpace: "nowrap",
  backgroundColor: active ? `${navRed} !important` : `${NAV_SURFACE} !important`,
  clipPath: TAB_CLIP,
  pointerEvents: "auto",
  transition: "background-color 0.25s ease",
  "&::before": {
    content: '""',
    position: "absolute",
    left: { xs: 5, md: 7 },
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: active ? "#ffffff !important" : `${navRed} !important`,
    transform: "skewX(-13.5deg)",
    zIndex: 1,
  },
  "&:hover": {
    backgroundColor: active ? `${navRed} !important` : "#1F1F24 !important",
  },
});

export default function MainNav({
  value,
  onChange,
  settingsActive = false,
  onOpenMqttConfig,
  onOpenSystemSettings,
  isConnected = false,
  connecting = false,
}) {
  const { t, accent } = useSettings();
  const theme = useTheme();
  const NAV_RED = accent.main;
  const [settingsAnchor, setSettingsAnchor] = useState(null);
  const settingsOpen = Boolean(settingsAnchor);
  const highlightSetting = settingsActive || settingsOpen;

  const closeSettings = () => setSettingsAnchor(null);

  const mqttStatus = connecting
    ? {
        label: "CONNECTING",
        color: theme.palette.warning.main,
        title: "MQTT • กำลังเชื่อมต่อ",
        pulse: true,
      }
    : isConnected
      ? {
          label: "ONLINE",
          color: theme.palette.success.main,
          title: "MQTT • ออนไลน์",
          pulse: false,
        }
      : {
          label: "OFFLINE",
          color: "#71717a",
          title: "MQTT • ออฟไลน์",
          pulse: false,
        };

  const handleMqttConfig = () => {
    closeSettings();
    if (onOpenMqttConfig) onOpenMqttConfig();
  };

  const handleSystemSettings = () => {
    closeSettings();
    if (onOpenSystemSettings) onOpenSystemSettings();
  };

  return (
    <Box
      component="header"
      className="main-nav-entry"
      sx={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        borderRadius: 0,
        borderTop: "1px solid #27272A",
        borderBottom: "1px solid #27272A",
        backgroundColor: `${NAV_DARK} !important`,
        backgroundImage: "none !important",
        boxShadow: "none",
        fontFamily: NAV_FONT,
        height: NAV_HEIGHT,
        display: "flex",
        alignItems: "center",
        pr: { xs: 1, md: 2 },
        overflow: "hidden",
      }}
    >
      {/* Brand â€” à¸žà¸·à¹‰à¸™à¸«à¸¥à¸±à¸‡à¸ªà¸µà¹à¸”à¸‡à¹€à¸‚à¹‰à¸¡ à¸•à¸±à¸”à¹€à¸‰à¸µà¸¢à¸‡à¸‚à¸§à¸² */}      <Box
        sx={{
          alignSelf: "stretch",
          width: { xs: 120, sm: 176, md: 252, lg: 286 },
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: { xs: 0.75, md: 1.25 },
          pl: { xs: 1.25, md: 2.25 },
          pr: { xs: 2.5, md: 4 },
          backgroundColor: `${NAV_RED} !important`,
          clipPath: "polygon(0 0, calc(100% - 22px) 0, 100% 100%, 0 100%)",
        }}
      >
        <Box
          component="img"
          src="/logo.svg"
          alt="IoT Digital Twinn Smrth"
          sx={{
            width: { xs: 28, md: 36 },
            height: { xs: 28, md: 36 },
            flexShrink: 0,
            filter: "drop-shadow(0 0 6px rgba(0,0,0,0.45))",
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: NAV_FONT,
              fontSize: { xs: 10, sm: 12, md: 16 },
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: { xs: "0.8px", md: "1.6px" },
              color: "#ffffff !important",
              whiteSpace: "nowrap",
            }}
          >
            DIGITAL TWINN
          </Typography>
          <Typography
            sx={{
              fontFamily: NAV_FONT,
              fontSize: 9,
              fontWeight: 700,
              lineHeight: 1.4,
              letterSpacing: "2px",
              color: "rgba(255, 255, 255, 0.85) !important",
              whiteSpace: "nowrap",
              display: { xs: "none", sm: "block" },
            }}
          >
            SMRTH IoT
          </Typography>
        </Box>
      </Box>

      {/* Navigation Tabs */}
      <Box
        sx={{
          display: "flex",
          alignItems: "stretch",
          height: NAV_HEIGHT,
          ml: { xs: 0.5, md: 1 },
          flexShrink: 0,
        }}
      >
        <Box
          component="button"
          type="button"
          className="nav-tab"
          aria-label="Overview"
          aria-pressed={value === "overview"}
          onClick={() => onChange("overview")}
          sx={navTabSx(value === "overview", false, NAV_RED)}
        >
          <HomeIcon sx={{ fontSize: { xs: 15, md: 18 } }} />
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            Overview
          </Box>
        </Box>
        <Box
          component="button"
          type="button"
          className="nav-tab"
          aria-label="Live View"
          aria-pressed={value === "cctv"}
          onClick={() => onChange("cctv")}
          sx={navTabSx(value === "cctv", true, NAV_RED)}
        >
          <VideocamIcon sx={{ fontSize: { xs: 15, md: 18 } }} />
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            Security
          </Box>
        </Box>
        <Box
          component="button"
          type="button"
          className="nav-tab"
          aria-label="Analytics"
          aria-pressed={value === "analytics"}
          onClick={() => onChange("analytics")}
          sx={navTabSx(value === "analytics", true, NAV_RED)}
        >
          <InsightsIcon sx={{ fontSize: { xs: 15, md: 18 } }} />
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            Incidents
          </Box>
        </Box>
        <Box
          component="button"
          type="button"
          className="nav-tab"
          aria-label="Energy"
          aria-pressed={value === "energy"}
          onClick={() => onChange("energy")}
          sx={navTabSx(value === "energy", true, NAV_RED)}
        >
          <BoltIcon sx={{ fontSize: { xs: 15, md: 18 } }} />
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            Energy
          </Box>
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 4 }} />

      {/* MQTT connection status — small online pill next to Setting */}
      {(isConnected || connecting) && (
        <Tooltip title={mqttStatus.title} arrow>
          <Chip
            size="small"
            label={mqttStatus.label}
            icon={
              <Box
                component="span"
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  backgroundColor: mqttStatus.color,
                  boxShadow: `0 0 6px ${mqttStatus.color}`,
                  "@keyframes mqttDotPulse": {
                    "0%, 100%": { opacity: 1 },
                    "50%": { opacity: 0.3 },
                  },
                  animation: mqttStatus.pulse
                    ? "mqttDotPulse 1.2s ease-in-out infinite"
                    : "none",
                }}
              />
            }
            sx={{
              height: 22,
              mr: { xs: 0.5, md: 1 },
              flexShrink: 0,
              px: 0.25,
              fontFamily: NAV_FONT,
              fontSize: 9,
              fontWeight: 800,
              letterSpacing: "0.6px",
              color: `${mqttStatus.color} !important`,
              backgroundColor: `${alpha(mqttStatus.color, 0.12)} !important`,
              border: `1px solid ${alpha(mqttStatus.color, 0.5)}`,
              borderRadius: "4px",
              "& .MuiChip-icon": {
                ml: 0.6,
                mr: -0.1,
                color: "inherit",
              },
              "& .MuiChip-label": {
                px: 0.6,
                display: { xs: "none", sm: "block" },
              },
            }}
          />
        </Tooltip>
      )}

      {/* Right Controls: Setting Button */}
      <Box
        component="button"
        type="button"
        className={`nav-setting-btn${highlightSetting ? " is-active" : ""}`}
        aria-label="Setting"
        aria-controls={settingsOpen ? "main-nav-settings-menu" : undefined}
        aria-expanded={settingsOpen ? "true" : undefined}
        aria-haspopup="true"
        onClick={(event) => setSettingsAnchor(event.currentTarget)}
        sx={{
          position: "relative",
          display: "flex",
          flexShrink: 0,
          alignItems: "center",
          gap: { xs: 0.5, md: 1 },
          color: "#ffffff !important",
          fontFamily: NAV_FONT,
          backgroundColor: highlightSetting
            ? `${NAV_RED} !important`
            : `${NAV_SURFACE} !important`,
          border: "none",
          outline: "none",
          cursor: "pointer",
          fontWeight: 800,
          fontSize: { xs: 11, md: 13 },
          letterSpacing: { xs: "0.5px", md: "1px" },
          textTransform: "none",
          whiteSpace: "nowrap",
          px: { xs: 0.75, sm: 1.25, md: 2.25 },
          minHeight: 36,
          clipPath: "polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)",
          transition: "background-color 0.25s ease",
          "&::before": {
            content: '""',
            position: "absolute",
            left: 5,
            top: 0,
            bottom: 0,
            width: 3,
            backgroundColor: highlightSetting
              ? "#ffffff !important"
              : `${NAV_RED} !important`,
            transform: "skewX(-15.5deg)",
          },
          "&:hover": {
            backgroundColor: highlightSetting
              ? `${NAV_RED} !important`
              : "#1F1F24 !important",
          },
        }}
      >
        <SettingsIcon sx={{ fontSize: { xs: 15, md: 18 } }} />
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
          {t("setting")}
        </Box>
        <ExpandMoreIcon
          sx={{
            fontSize: { xs: 14, md: 16 },
            transform: settingsOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.25s ease",
          }}
        />
      </Box>

      {/* Settings Dropdown Menu */}
      <Menu
        id="main-nav-settings-menu"
        anchorEl={settingsAnchor}
        open={settingsOpen}
        onClose={closeSettings}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          sx: {
            mt: 1,
            minWidth: 210,
            borderRadius: 0,
            backgroundColor: NAV_SURFACE,
            color: "#ffffff",
            border: `1px solid ${NAV_RED}`,
            fontFamily: NAV_FONT,
          },
        }}
      >
        <MenuItem
          onClick={handleMqttConfig}
          sx={{
            fontFamily: NAV_FONT,
            fontSize: 13,
            fontWeight: 700,
            gap: 1.5,
            py: 1.25,
            "&:hover": { backgroundColor: `rgba(${accent.rgb}, 0.2)` },
          }}
        >
          <SettingsInputAntennaIcon sx={{ fontSize: 18, color: NAV_RED }} />
          {t("mqttConfig")}
        </MenuItem>
        <Divider sx={{ borderColor: "#27272A", my: "0 !important" }} />
        <MenuItem
          onClick={handleSystemSettings}
          sx={{
            fontFamily: NAV_FONT,
            fontSize: 13,
            fontWeight: 700,
            gap: 1.5,
            py: 1.25,
            "&:hover": { backgroundColor: `rgba(${accent.rgb}, 0.2)` },
          }}
        >
          <TuneIcon sx={{ fontSize: 18, color: NAV_RED }} />
          {t("system")}
        </MenuItem>
      </Menu>
    </Box>
  );
}

