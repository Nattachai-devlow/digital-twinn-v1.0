import React, { useMemo, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import BoltIcon from "@mui/icons-material/Bolt";
import InsightsIcon from "@mui/icons-material/Insights";
import SettingsInputAntennaIcon from "@mui/icons-material/SettingsInputAntenna";
import SpeedIcon from "@mui/icons-material/Speed";
import RouterIcon from "@mui/icons-material/Router";

import EnergyCard from "./EnergyCard";
import EnergyDiagram from "./EnergyDiagram";
import { ENERGY_COLORS, formatNumber, getEnergySnapshot } from "./energyData";
import { pushAudit } from "../../hooks/auditLog";

function withAlpha(hex, alpha) {
  const clean = String(hex).replace("#", "");
  const value = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const int = parseInt(value, 16);
  if (!Number.isFinite(int)) return hex;
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const LEGEND_ITEMS = [
  { color: ENERGY_COLORS.ac, label: "AC MAINS / LED FEEDER" },
  { color: ENERGY_COLORS.dc, label: "DC OUT FROM PANEL" },
  { color: ENERGY_COLORS.sensor, label: "SENSOR NODE" },
  { color: ENERGY_COLORS.cabinet, label: "CONTROL CABINET" },
];

export default function EnergyPage({ sensorData }) {
  const snapshot = useMemo(
    () => getEnergySnapshot(sensorData?.pzem),
    [sensorData?.pzem]
  );
  const [selectedNode, setSelectedNode] = useState(null);

  const handleSelectNode = (node) => {
    setSelectedNode(node);
    pushAudit("ENERGY", `Inspect ${node.roomName} · ${node.label}`, "info");
  };

  const pzem = snapshot.pzem;
  const percent = (value, min, max) =>
    value === null || value === undefined
      ? 0
      : ((value - min) / (max - min)) * 100;
  const voltagePercent = percent(pzem.voltage, 80, 260);
  const powerPercent = percent(pzem.power, 0, 2300);
  const energyPercent = percent(pzem.energy, 0, 9999.99);
  const withUnit = (value, digits, unit) => {
    const text = formatNumber(value, digits);
    return text === "No data" ? text : `${text} ${unit}`;
  };

  return (
    <Box
      className="hud-grid net-page energy-page"
      sx={{
        position: "absolute",
        inset: 0,
        pt: "68px",
        px: 1.5,
        pb: 1.5,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        backgroundColor: "#0b0b0d",
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", mb: 1, flexShrink: 0 }}
      >
        <BoltIcon
          sx={{
            fontSize: 24,
            color: ENERGY_COLORS.ac,
            filter: "drop-shadow(0 0 6px rgba(245,158,11,0.65))",
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h6"
            className="text-glow"
            sx={{ fontSize: 17, lineHeight: 1.1, letterSpacing: 1.6 }}
          >
            ENVIRONMENT / ENERGY
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ fontSize: 9.5, letterSpacing: 0.6 }}
          >
            PZEM-004T AC METER · AC FEED INTO CONTROL CABINET · DC FEEDERS SHOWN UNMETERED ·{" "}
            {snapshot.hasData ? snapshot.syncedAt : "NO DATA"}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Tooltip title="PZEM-004T v3 · built-in CT 10 A · AC measurement only">
          <Chip
            label="AC MEASURED ONLY"
            size="small"
            className="data-readout"
            sx={{
              fontSize: 9,
              fontWeight: 800,
              color: ENERGY_COLORS.ac,
              border: `1px solid ${withAlpha(ENERGY_COLORS.ac, 0.45)}`,
            }}
          />
        </Tooltip>
      </Stack>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1.4fr) minmax(380px, 1.05fr)",
          },
          gap: 1.2,
        }}
      >
        <Paper
          className="hud-frame hud-sweep header-entry"
          elevation={0}
          sx={{
            position: "relative",
            minWidth: 0,
            minHeight: 0,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            p: 1.2,
            borderRadius: 0,
            overflow: "hidden",
            backgroundColor: "rgba(11, 11, 13, 0.94)",
            backgroundImage: "none",
            borderColor: "rgba(var(--accent-rgb),0.32)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.7)",
          }}
        >
          <div className="sweep-line" />
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.8, flexShrink: 0 }}>
            <Typography
              className="data-readout"
              sx={{ fontSize: 10, fontWeight: 900, letterSpacing: 1.3, color: "#f5f5f5" }}
            >
              HOUSE FLOOR PLAN · FEEDER OVERLAY
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Chip
              label="HOUSE ONLY"
              size="small"
              className="data-readout"
              sx={{
                fontSize: 8.5,
                fontWeight: 800,
                color: "#a3a3a3",
                border: "1px solid rgba(163,163,163,0.22)",
              }}
            />
          </Stack>
          <Divider sx={{ mb: 0.8 }} />
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              display: "flex",
              alignItems: "stretch",
              justifyContent: "center",
              border: "1px solid rgba(var(--accent-rgb),0.18)",
              backgroundColor: "#0b0b0d",
            }}
          >
            <EnergyDiagram
              snapshot={snapshot}
              selectedId={selectedNode?.id}
              onSelectNode={handleSelectNode}
            />
          </Box>
        </Paper>

        <Box
          sx={{
            minWidth: 0,
            minHeight: 0,
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: "repeat(2, minmax(0, 1fr))",
            },
            gridTemplateRows: {
              xs: "auto",
              lg: "repeat(2, minmax(0, 1fr)) auto",
            },
            gap: 0.9,
          }}
        >
          <EnergyCard
            icon={<BoltIcon sx={{ fontSize: 16 }} />}
            label="AC VOLTAGE"
            accent={ENERGY_COLORS.ac}
            value={withUnit(pzem.voltage, 1, "V")}
            unit="AC RMS"
            metrics={[
              { label: "CURRENT", value: formatNumber(pzem.current, 3), unit: "A" },
              { label: "ACTIVE POWER", value: formatNumber(pzem.power), unit: "W" },
              { label: "POWER FACTOR", value: formatNumber(pzem.powerFactor, 2) },
              { label: "RANGE", value: "80–260 V" },
            ]}
            progress={voltagePercent}
            footer="PZEM-004T voltage input"
          />
          <EnergyCard
            icon={<InsightsIcon sx={{ fontSize: 16 }} />}
            label="ACTIVE POWER"
            accent="#ff4d5a"
            value={formatNumber(pzem.power)}
            unit="W"
            metrics={[
              { label: "VOLTAGE", value: formatNumber(pzem.voltage), unit: "V" },
              { label: "CURRENT", value: formatNumber(pzem.current, 3), unit: "A" },
              { label: "FREQUENCY", value: formatNumber(pzem.frequency), unit: "Hz" },
              { label: "RANGE", value: "0–2300 W" },
            ]}
            progress={powerPercent}
            footer={
              pzem.power === null
                ? "No data"
                : `${formatNumber(powerPercent, 1)}% of PZEM power range`
            }
          />
          <EnergyCard
            icon={<SettingsInputAntennaIcon sx={{ fontSize: 16 }} />}
            label="ENERGY TOTAL"
            accent={ENERGY_COLORS.dc}
            value={formatNumber(pzem.energy, 3)}
            unit="kWh"
            metrics={[
              { label: "POWER", value: formatNumber(pzem.power), unit: "W" },
              { label: "POWER FACTOR", value: formatNumber(pzem.powerFactor, 2) },
              { label: "CT RATING", value: formatNumber(snapshot.ctRating, 0), unit: "A" },
              { label: "RANGE", value: "0–9999.99" },
            ]}
            progress={energyPercent}
            footer="Accumulated AC energy from PZEM"
          />
          <EnergyCard
            icon={<SpeedIcon sx={{ fontSize: 16 }} />}
            label="POWER QUALITY"
            accent={ENERGY_COLORS.load}
            value={formatNumber(pzem.powerFactor, 2)}
            unit="PF"
            metrics={[
              { label: "FREQUENCY", value: formatNumber(pzem.frequency), unit: "Hz" },
              { label: "VOLTAGE", value: formatNumber(pzem.voltage), unit: "V" },
              { label: "CURRENT", value: formatNumber(pzem.current, 3), unit: "A" },
              { label: "RANGE", value: "45–65 Hz" },
            ]}
            progress={pzem.powerFactor === null ? 0 : pzem.powerFactor * 100}
            footer="Power factor and mains frequency"
          />

          <Card
            className="hud-frame hud-sweep header-entry"
            elevation={0}
            sx={{
              position: "relative",
              gridColumn: { sm: "1 / -1" },
              height: "100%",
              minHeight: 0,
              borderRadius: 0,
              overflow: "hidden",
              backgroundColor: "rgba(11, 11, 13, 0.94)",
              backgroundImage: "none",
              borderColor: "rgba(var(--accent-rgb),0.32)",
            }}
          >
            <div className="sweep-line" />
            <CardContent
              sx={{
                p: "9px !important",
                height: "100%",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                gap: 0.55,
                overflow: "hidden",
              }}
            >
              <Stack direction="row" spacing={0.8} sx={{ alignItems: "center", flexShrink: 0 }}>
                <RouterIcon sx={{ fontSize: 15, color: "#f5f5f5" }} />
                <Typography
                  className="data-readout"
                  sx={{ fontSize: 9, fontWeight: 900, letterSpacing: 1.3, color: "#f5f5f5" }}
                >
                  FEEDER LEGEND
                </Typography>
                <Box sx={{ flexGrow: 1 }} />
                <Chip
                  label={selectedNode ? selectedNode.code : "--"}
                  size="small"
                  className="data-readout"
                  sx={{
                    fontSize: 8.5,
                    fontWeight: 900,
                    color: selectedNode ? selectedNode.color : "#737373",
                    border: `1px solid ${selectedNode ? withAlpha(selectedNode.color, 0.45) : "rgba(115,115,115,0.25)"}`,
                  }}
                />
              </Stack>
              <Divider />
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: 0.45,
                  alignContent: "center",
                }}
              >
                {LEGEND_ITEMS.map((item) => (
                  <Stack key={item.label} direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                    <Box
                      sx={{
                        width: 14,
                        height: 0,
                        borderTop: `1px dashed ${item.color}`,
                        flexShrink: 0,
                      }}
                    />
                    <Typography noWrap sx={{ fontSize: 8, color: "#a3a3a3" }}>
                      {item.label}
                    </Typography>
                  </Stack>
                ))}
              </Box>
              <Divider />
              <Box sx={{ flexShrink: 0 }}>
                <Typography sx={{ fontSize: 7.5, letterSpacing: 0.6, color: "#737373" }}>
                  SELECTED NODE
                </Typography>
                <Typography
                  className="data-readout"
                  noWrap
                  sx={{ fontSize: 10, fontWeight: 800, color: selectedNode ? selectedNode.color : "#737373" }}
                >
                  {selectedNode ? `${selectedNode.roomName} · ${selectedNode.label}` : "CLICK A DEVICE NODE"}
                </Typography>
                <Typography noWrap sx={{ fontSize: 7.5, color: "#737373" }}>
                  AC MEASURED BY PZEM · DC FEEDERS NOT METERED
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}
