// src/components/connectionStatusCard.jsx
import React from "react";
import {
  Paper,
  Typography,
  Box,
  CircularProgress,
  Stack,
  Chip,
  Divider,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DeveloperBoardIcon from "@mui/icons-material/DeveloperBoard";
import CloudDoneIcon from "@mui/icons-material/CloudDone";

export default function ConnectionStatusCard({
  isConnected,
  connecting,
  hasWokwiResponded,
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.2,
        borderRadius: 0,
        backgroundColor: "rgba(10, 5, 16, 0.6)",
        borderColor: isConnected
          ? hasWokwiResponded
            ? "#10b981"
            : "#38bdf8"
          : "rgba(168, 85, 247, 0.3)",
        boxShadow: isConnected
          ? hasWokwiResponded
            ? "0 0 14px rgba(16, 185, 129, 0.15), inset 0 0 20px rgba(16, 185, 129, 0.04)"
            : "0 0 14px rgba(56, 189, 248, 0.15), inset 0 0 20px rgba(56, 189, 248, 0.04)"
          : "none",
        transition: "all 0.3s ease",
      }}
    >
      <Stack spacing={1}>
        {/* แถวที่ 1: MQTT Broker */}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Box display="flex" alignItems="center" gap={0.8}>
            <CloudDoneIcon
              fontSize="small"
              color={isConnected ? "primary" : "action"}
              sx={
                isConnected
                  ? { filter: "drop-shadow(0 0 4px rgba(255, 77, 90, 0.6))" }
                  : undefined
              }
            />
            <Typography
              variant="body2"
              fontWeight="bold"
              letterSpacing="0.5px"
            >
              MQTT BROKER
            </Typography>
          </Box>

          <Chip
            label={
              connecting
                ? "CONNECTING..."
                : isConnected
                  ? "CONNECTED"
                  : "OFFLINE"
            }
            color={connecting ? "warning" : isConnected ? "success" : "default"}
            size="small"
            sx={{
              height: 20,
              fontSize: "10px",
              fontWeight: 800,
              letterSpacing: "0.8px",
            }}
          />
        </Stack>

        <Divider />

        {/* แถวที่ 2: ESP32 (Wokwi) */}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Box display="flex" alignItems="center" gap={0.8}>
            <DeveloperBoardIcon
              fontSize="small"
              color={hasWokwiResponded ? "success" : "action"}
              sx={
                hasWokwiResponded
                  ? { filter: "drop-shadow(0 0 4px rgba(16, 185, 129, 0.6))" }
                  : undefined
              }
            />
            <Typography
              variant="body2"
              fontWeight="bold"
              letterSpacing="0.5px"
            >
              ESP32 / WOKWI
            </Typography>
          </Box>

          {hasWokwiResponded ? (
            <Chip
              icon={<CheckCircleIcon style={{ fontSize: 12 }} />}
              label="BOARD READY"
              color="success"
              variant="outlined"
              size="small"
              sx={{
                height: 20,
                fontSize: "10px",
                fontWeight: 800,
                letterSpacing: "0.8px",
              }}
            />
          ) : isConnected ? (
            <Box display="flex" alignItems="center" gap={0.6}>
              <CircularProgress size={12} color="info" />
              <Typography
                variant="caption"
                color="info.main"
                fontWeight="bold"
                className="pulse"
              >
                SYNCING...
              </Typography>
            </Box>
          ) : (
            <Typography
              variant="caption"
              color="text.secondary"
              letterSpacing="0.8px"
            >
              STANDBY
            </Typography>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
