// src/components/ui/MqttControlPanel.jsx
import React from "react";
import {
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Stack,
  Box,
  Paper,
  InputAdornment,
  IconButton,
  Divider,
  Collapse,
} from "@mui/material";
import SensorsIcon from "@mui/icons-material/Sensors";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import NetworkCheckIcon from "@mui/icons-material/NetworkCheck";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

import ConnectionStatusCard from "../connectionStatusCard";

export default function MqttControlPanel({
  broker,
  setBroker,
  port,
  setPort,
  username,
  setUsername,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  isConnected,
  connecting,
  hasWokwiResponded,
  onToggleConnect,
  systemInfo,
  showNetworkInfo,
  setShowNetworkInfo,
}) {
  return (
    <Card
      elevation={3}
      sx={{
        position: "absolute",
        top: 20,
        right: 20,
        width: 320,
        zIndex: 10,
        backdropFilter: "blur(12px)",
        backgroundColor: "rgba(255, 255, 255, 0.88)",
        maxHeight: "90vh",
        overflowY: "auto",
      }}
    >
      <CardContent>
        <Stack spacing={1.5}>
          {/* Header จัดแนวระดับเดียวกันกับไอคอนแนวนอนสมบูรณ์แบบ */}
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ mb: 0.5 }}
          >
            <SensorsIcon
              color="primary"
              sx={{ fontSize: 28, display: "flex" }}
            />
            <Typography
              variant="subtitle1"
              fontWeight="bold"
              sx={{
                m: 0,
                p: 0,
                lineHeight: 1.9,
                display: "inline-block",
              }}
            >
              HiveMQ / Wokwi
            </Typography>
          </Stack>

          <ConnectionStatusCard
            isConnected={isConnected}
            connecting={connecting}
            hasWokwiResponded={hasWokwiResponded}
          />

          <TextField
            label="MQTT Broker"
            size="small"
            fullWidth
            value={broker}
            onChange={(e) => setBroker(e.target.value)}
            disabled={isConnected}
          />
          <TextField
            label="Port (WebSocket WSS)"
            size="small"
            type="number"
            fullWidth
            value={port}
            onChange={(e) => setPort(e.target.value)}
            disabled={isConnected}
            helperText="HiveMQ Cloud WebSocket ใช้ Port 8884"
          />
          <TextField
            label="Username"
            size="small"
            fullWidth
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isConnected}
          />
          <TextField
            label="Password"
            size="small"
            type={showPassword ? "text" : "password"}
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isConnected}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                  >
                    {showPassword ? (
                      <VisibilityOff fontSize="small" />
                    ) : (
                      <Visibility fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Button
            variant={isConnected ? "outlined" : "contained"}
            color={isConnected ? "error" : "primary"}
            fullWidth
            onClick={onToggleConnect}
          >
            {isConnected
              ? "Disconnect"
              : connecting
                ? "Connecting..."
                : "Connect Broker"}
          </Button>

          {isConnected && (
            <>
              <Divider sx={{ my: 0.5 }} />
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                sx={{ cursor: "pointer" }}
                onClick={() => setShowNetworkInfo(!showNetworkInfo)}
              >
                <Typography
                  variant="body2"
                  fontWeight="bold"
                  color="primary"
                  display="flex"
                  alignItems="center"
                  gap={0.5}
                >
                  <NetworkCheckIcon fontSize="small" /> Wokwi Network Info
                </Typography>
                <IconButton size="small">
                  {showNetworkInfo ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                </IconButton>
              </Box>

              <Collapse in={showNetworkInfo}>
                <Paper
                  variant="outlined"
                  sx={{ p: 1.5, bg: "#f8fafc", borderRadius: 2 }}
                >
                  <Stack spacing={0.5}>
                    <Typography variant="caption" color="text.secondary">
                      <b>Client ID:</b> {systemInfo.clientId}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <b>IP Address:</b> {systemInfo.ip}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <b>Subnet Mask:</b> {systemInfo.subnet}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <b>Gateway:</b> {systemInfo.gateway}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <b>MAC Address:</b> {systemInfo.mac}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <b>Wi-Fi RSSI:</b> {systemInfo.rssi} dBm
                    </Typography>
                  </Stack>
                </Paper>
              </Collapse>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
