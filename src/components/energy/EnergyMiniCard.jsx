import React, { useMemo } from "react";
import {
  Box,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import BoltIcon from "@mui/icons-material/Bolt";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";

import EnergyDiagram from "../energy/EnergyDiagram";
import { ENERGY_COLORS, formatNumber, getEnergySnapshot } from "../energy/energyData";
import { pushAudit } from "../../hooks/auditLog";

function MiniMetric({ label, value, color }) {
  return (
    <Box
      sx={{
        minWidth: 0,
        px: 0.4,
        py: 0.15,
        border: "1px solid rgba(225,29,46,0.18)",
        borderLeft: `1px solid ${color}`,
        backgroundColor: "rgba(11,11,13,0.85)",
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

export default function EnergyMiniCard({ onOpenEnergy }) {
  const snapshot = useMemo(() => getEnergySnapshot(), []);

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
          <BoltIcon sx={{ fontSize: 13, color: ENERGY_COLORS.ac }} />
          <Typography
            noWrap
            className="hud-title"
            sx={{ fontSize: 9.5, fontWeight: 800, letterSpacing: 1, flexGrow: 1 }}
          >
            ENERGY FLOW
          </Typography>
          <Typography
            noWrap
            variant="caption"
            sx={{ display: { xs: "none", md: "block" }, fontSize: 7.5, color: "text.secondary" }}
          >
            PZEM · AC ONLY
          </Typography>
          <Tooltip title="เปิดหน้า Energy แบบเต็ม">
            <IconButton
              size="small"
              onClick={handleOpen}
              sx={{
                p: 0.3,
                color: "primary.light",
                border: "1px solid rgba(225, 29, 46, 0.5)",
                backgroundColor: "rgba(225, 29, 46, 0.12)",
                "&:hover": {
                  backgroundColor: "rgba(225, 29, 46, 0.28)",
                  boxShadow: "0 0 12px rgba(225, 29, 46, 0.5)",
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
              border: "1px solid rgba(225,29,46,0.18)",
              backgroundColor: "#0b0b0d",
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
            <MiniMetric label="VOLTAGE" value={`${formatNumber(snapshot.pzem.voltage)} V`} color={ENERGY_COLORS.ac} />
            <MiniMetric label="CURRENT" value={formatNumber(snapshot.pzem.current, 3)} color="#ff4d5a" />
            <MiniMetric label="POWER" value={formatNumber(snapshot.pzem.power)} color={ENERGY_COLORS.dc} />
            <MiniMetric label="ENERGY" value={formatNumber(snapshot.pzem.energy, 2)} color={ENERGY_COLORS.load} />
          </Box>
        </Stack>
      </Box>
    </Paper>
  );
}
