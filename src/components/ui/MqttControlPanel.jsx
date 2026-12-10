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
import CloseIcon from "@mui/icons-material/Close";
import { MQTT_TOPIC_LIST } from "../../config/mqttConfig";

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
  onClose,
}) {
  return (
    <Card
      className="hud-frame hud-sweep"
      elevation={3}
      sx={{
        position: "absolute",
        top: 76,
        right: 16,
        width: 320,
        zIndex: 60,
        borderRadius: 0,
        maxHeight: "calc(100vh - 100px)",
        overflowY: "auto",
        backgroundColor: "rgba(12, 12, 12, 0.96)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="sweep-line" />
      <CardContent>
        <Stack spacing={1.5}>
          {/* Header ชื่อ Configuration MQTT + ปุ่มปิด */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", mb: 0.5 }}
          >
            <SensorsIcon
              color="primary"
              sx={{
                fontSize: 28,
                display: "flex",
                filter: "drop-shadow(0 0 6px rgba(var(--accent-light-rgb), 0.55))",
              }}
            />
            <Typography
              variant="subtitle1"
              className="text-glow-soft"
              sx={{
                m: 0,
                p: 0,
                lineHeight: 1.9,
                display: "inline-block",
                flexGrow: 1,
                letterSpacing: "1.5px",
                fontWeight: "bold",
              }}
            >
              Configuration MQTT
            </Typography>
            {onClose && (
              <IconButton size="small" onClick={onClose} aria-label="close">
                <CloseIcon fontSize="small" />
              </IconButton>
            )}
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
            className={isConnected ? "btn-glow-outlined" : "btn-glow-contained"}
            fullWidth
            onClick={onToggleConnect}
            sx={{
              letterSpacing: "1px",
              clipPath:
                "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
            }}
          >
            {isConnected
              ? "DISCONNECT"
              : connecting
                ? "CONNECTING..."
                : "CONNECT BROKER"}
          </Button>

          {isConnected && (
            <>
              <Divider sx={{ my: 0.5 }} />
              <Box sx={{ mb: 1.5 }}>
                <Typography variant="body2" color="primary" sx={{ mb: 0.75, fontWeight: "bold" }}>MQTT Topics (.env)</Typography>
                <Box sx={{ maxHeight: 150, overflowY: "auto", border: "1px solid rgba(255,255,255,0.08)", p: 1 }}>
                  <Stack spacing={0.4}>
                    {MQTT_TOPIC_LIST.map((item) => (
                      <Box key={item.key} sx={{ display: "grid", gridTemplateColumns: "52px 110px 1fr", gap: 0.75, alignItems: "baseline" }}>
                        <Typography variant="caption" sx={{ color: "primary.light", fontSize: 9 }}>{item.dir.toUpperCase()}</Typography>
                        <Typography variant="caption" sx={{ color: "text.secondary", fontSize: 10 }}>{item.label}</Typography>
                        <Typography variant="caption" sx={{ fontFamily: "monospace", fontSize: 10, wordBreak: "break-all" }}>{item.topic}</Typography>
                      </Box>
                    ))}
                  </Stack>
                </Box>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                }}
                onClick={() => setShowNetworkInfo(!showNetworkInfo)}
              >
                <Typography
                  variant="body2"
                  color="primary"
                  sx={{
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                  }}
                >
                  <NetworkCheckIcon fontSize="small" /> Network Info (ESP32)
                </Typography>
                <IconButton size="small">
                  {showNetworkInfo ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                </IconButton>
              </Box>

              <Collapse in={showNetworkInfo}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    bgcolor: "rgba(7, 7, 7, 0.7)",
                    borderRadius: 0,
                  }}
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
