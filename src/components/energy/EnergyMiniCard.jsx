import React, { useMemo } from "react";
import {
  Box,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";

import EnergyDiagram from "../energy/EnergyDiagram";
import { ENERGY_COLORS, formatNumber, getEnergySnapshot } from "../energy/energyData";
import { pushAudit } from "../../hooks/auditLog";
import { useSettings } from "../../context/SettingsContext";

function MiniMetric({ label, value, color }) {
  return (
    <Box
      sx={{
        minWidth: 0,
        px: 0.4,
        py: 0.15,
        border: "1px solid rgba(255,255,255,0.08)",
        borderLeft: `1px solid ${color}`,
        backgroundColor: "rgba(255,255,255,0.03)",
        backdropFilter: "blur(8px)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <Typography noWrap sx={{ fontSize: 6.5, letterSpacing: 0.3, color: "#737373" }}>
        {label}
      </Typography>
      <Typography
        className="data-readout"
        noWrap
        sx={{ fontSize: 10, fontWeight: 800, color }}
      >
        {value}
      </Typography>
    </Box>
  );
}

export default function EnergyMiniCard({ onOpenEnergy, pzem }) {
  const { t } = useSettings();
  const snapshot = useMemo(() => getEnergySnapshot(pzem), [pzem]);
  const withUnit = (value, digits, unit) => {
    const text = formatNumber(value, digits);
    return text === "No data" ? text : `${text} ${unit}`;
  };

  const handleOpen = () => {
    pushAudit("ENERGY", "Opened full dashboard from overview mini card", "info");
    onOpenEnergy?.();
  };

  return (
    <Paper
      className="hud-frame hud-sweep header-entry overview-mini-panel"
      elevation={0}
      sx={{
        position: "relative",
        minWidth: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        borderRadius: 0,
        overflow: "hidden",
      }}
    >
      <div className="sweep-line" />
      <Box
        sx={{
          p: 0.8,
          height: "100%",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 0.4,
          minHeight: 0,
        }}
      >
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
          <ElectricMeterIcon sx={{ fontSize: 13, color: "primary.main" }} />
          <Typography
            noWrap
            className="hud-title"
            sx={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1, flexGrow: 1 }}
          >
            {t("energyFlow")}
          </Typography>
          <Typography
            noWrap
            variant="caption"
            sx={{ display: { xs: "none", md: "block" }, fontSize: 7.5, color: "text.secondary" }}
          >
            PZEM · AC
          </Typography>
          <Tooltip title={t("openFullEnergy")}>
            <IconButton
              size="small"
              onClick={handleOpen}
              sx={{
                p: 0.3,
                color: "primary.light",
                border: "1px solid rgba(var(--accent-rgb), 0.5)",
                backgroundColor: "rgba(var(--accent-rgb), 0.12)",
                "&:hover": {
                  backgroundColor: "rgba(var(--accent-rgb), 0.24)",
                  boxShadow: "0 0 12px rgba(var(--accent-rgb), 0.35)",
                },
              }}
            >
              <OpenInFullIcon sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        </Stack>

        <Stack direction="row" spacing={0.5} sx={{ flex: 1, minHeight: 0 }}>
          <Box
            sx={{
              width: "46%",
              minWidth: 0,
              minHeight: 62,
              border: "1px solid rgba(255,255,255,0.08)",
              backgroundColor: "rgba(0,0,0,0.18)",
              overflow: "hidden",
              pointerEvents: "none",
            }}
          >
            <EnergyDiagram snapshot={snapshot} selectedId={null} onSelectNode={undefined} />
          </Box>
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gridTemplateRows: "repeat(2, minmax(0, 1fr))",
              gap: 0.35,
            }}
          >
            <MiniMetric label={t("voltage")} value={withUnit(snapshot.pzem.voltage, 1, "V")} color={ENERGY_COLORS.ac} />
            <MiniMetric label={t("current")} value={formatNumber(snapshot.pzem.current, 3)} color="var(--accent-light, #ff4d5a)" />
            <MiniMetric label={t("power")} value={formatNumber(snapshot.pzem.power)} color={ENERGY_COLORS.dc} />
            <MiniMetric label={t("energyKwh")} value={formatNumber(snapshot.pzem.energy, 2)} color={ENERGY_COLORS.load} />
          </Box>
        </Stack>
      </Box>
    </Paper>
  );
}
