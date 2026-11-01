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
        borderRadius: 1,
        backgroundColor: "rgba(248, 250, 252, 0.9)",
        borderColor: isConnected
          ? hasWokwiResponded
            ? "#66bb6a"
            : "#29b6f6"
          : "#e0e0e0",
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
            />
            <Typography variant="body2" fontWeight="bold">
              MQTT Broker
            </Typography>
          </Box>

          <Chip
            label={
              connecting
                ? "Connecting..."
                : isConnected
                  ? "Connected"
                  : "Disconnected"
            }
            color={connecting ? "warning" : isConnected ? "success" : "default"}
            size="small"
            sx={{ height: 20, fontSize: "10px", fontWeight: "bold" }}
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
            />
            <Typography variant="body2" fontWeight="bold">
              ESP32 (Wokwi)
            </Typography>
          </Box>

          {hasWokwiResponded ? (
            <Chip
              icon={<CheckCircleIcon style={{ fontSize: 12 }} />}
              label="Board Ready"
              color="success"
              variant="outlined"
              size="small"
              sx={{ height: 20, fontSize: "10px", fontWeight: "bold" }}
            />
          ) : isConnected ? (
            <Box display="flex" alignItems="center" gap={0.6}>
              <CircularProgress size={12} color="info" />
              <Typography variant="caption" color="info.main" fontWeight="bold">
                Waiting Run...
              </Typography>
            </Box>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Offline
            </Typography>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
