// src/components/ui/MainNav.jsx
import React, { useState } from "react";
import { Typography, Box, Menu, MenuItem, Divider } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import VideocamIcon from "@mui/icons-material/Videocam";
import InsightsIcon from "@mui/icons-material/Insights";
import BoltIcon from "@mui/icons-material/Bolt";
import SettingsIcon from "@mui/icons-material/Settings";
import SettingsInputAntennaIcon from "@mui/icons-material/SettingsInputAntenna";
import SettingsEthernetIcon from "@mui/icons-material/SettingsEthernet";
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
  onOpenNetworkConfig,
  onOpenMqttConfig,
  onOpenSystemSettings,
}) {
  const { t, accent } = useSettings();
  const NAV_RED = accent.main;
  const [settingsAnchor, setSettingsAnchor] = useState(null);
  const settingsOpen = Boolean(settingsAnchor);
  const highlightSetting = settingsActive || settingsOpen;

  const closeSettings = () => setSettingsAnchor(null);

  const handleNetworkConfig = () => {
    closeSettings();
    if (onOpenNetworkConfig) onOpenNetworkConfig();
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
      {/* Brand — พื้นหลังสีแดงเข้ม ตัดเฉียงขวา */}
      <Box
        sx={{
          alignSelf: "stretch",
          width: { xs: 104, sm: 148, md: 220, lg: 252 },
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          pl: { xs: 1.5, md: 3 },
          pr: { xs: 2.5, md: 4 },
          backgroundColor: `${NAV_RED} !important`,
          clipPath: "polygon(0 0, calc(100% - 22px) 0, 100% 100%, 0 100%)",
        }}
      >
        <Typography
          sx={{
            fontFamily: NAV_FONT,
            fontSize: { xs: 11, sm: 13, md: 17 },
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: { xs: "1px", md: "2px" },
            color: "#ffffff !important",
            whiteSpace: "nowrap",
          }}
        >
          DIGITAL TWIN
        </Typography>
        <Typography
          sx={{
            fontFamily: NAV_FONT,
            fontSize: 9,
            fontWeight: 700,
            lineHeight: 1.4,
            letterSpacing: "2.2px",
            color: "rgba(255, 255, 255, 0.85) !important",
            whiteSpace: "nowrap",
            display: { xs: "none", sm: "block" },
          }}
        >
          SMART HOME IoT
        </Typography>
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
          onClick={handleNetworkConfig}
          sx={{
            fontFamily: NAV_FONT,
            fontSize: 13,
            fontWeight: 700,
            gap: 1.5,
            py: 1.25,
            "&:hover": { backgroundColor: `rgba(${accent.rgb}, 0.2)` },
          }}
        >
          <SettingsEthernetIcon sx={{ fontSize: 18, color: NAV_RED }} />
          {t("networkConfig")}
        </MenuItem>
        <Divider sx={{ borderColor: "#27272A", my: "0 !important" }} />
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
