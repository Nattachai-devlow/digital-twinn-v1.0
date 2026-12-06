import React from "react";
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Box,
  Divider,
} from "@mui/material";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Co2Icon from "@mui/icons-material/Co2";
import MapIcon from "@mui/icons-material/Map";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const TOOLTIP_STYLE = {
  fontSize: "12px",
  borderRadius: 0,
  backgroundColor: "rgba(12, 12, 14, 0.96)",
  color: "#f5f5f5",
  border: "1px solid rgba(var(--accent-rgb), 0.55)",
  boxShadow: "0 0 12px rgba(var(--accent-rgb), 0.25)",
};

export default function EnvironmentDashboard({
  temp,
  humidity,
  gas,
  tempHistory,
  humHistory,
  gasHistory,
  showGas = false,
  roomName,
  top = 176,
  inline = false,
}) {
  return (
    <Card
      className="hud-frame hud-sweep header-entry"
      elevation={0}
      sx={{
        position: inline ? "relative" : "absolute",
        top: inline ? undefined : top,
        right: inline ? undefined : 16,
        width: 360,
        flex: inline ? "1 1 auto" : "0 0 auto",
        minHeight: inline ? 0 : undefined,
        flexShrink: inline ? 1 : 0,
        zIndex: 10,
        borderRadius: 0,
        maxHeight: inline ? "none" : "calc(100vh - 200px)",
        overflowY: "auto",
        backgroundColor: "rgba(12, 12, 12, 0.92)",
      }}
    >
      <div className="sweep-line" />
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 }, position: "relative" }}>
        <Typography
          variant="subtitle1"
          fontWeight="bold"
          color="text.primary"
          className="hud-title"
          mb={1.5}
          sx={{ fontSize: 14 }}
        >
          <MapIcon sx={{ fontSize: 16, color: "primary.main" }} />{" "}
          {roomName ? `${roomName} — ENV DATA` : "ENVIRONMENT TELEMETRY"}
        </Typography>

        <Stack spacing={2}>
          {/* กราฟที่ 1: อุณหภูมิ */}
          <Box>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              mb={0.5}
            >
              <Typography
                variant="caption"
                fontWeight="bold"
                display="flex"
                alignItems="center"
                gap={0.5}
                letterSpacing="1px"
                sx={{ color: "#ff4d5a" }}
              >
                <ThermostatIcon fontSize="small" /> TEMPERATURE (°C)
              </Typography>
              <Typography
                variant="caption"
                fontWeight="bold"
                className="data-readout"
                sx={{ color: "#ff4d5a" }}
              >
                {temp === null || temp === undefined ? "No data" : `${temp} °C`}
              </Typography>
            </Box>

            <Box sx={{ width: "100%", height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tempHistory}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(var(--accent-rgb), 0.14)"
                  />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: "#a3a3a3" }}
                    stroke="rgba(163, 163, 163, 0.3)"
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10, fill: "#a3a3a3" }}
                    width={25}
                    stroke="rgba(163, 163, 163, 0.3)"
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Temp"
                    stroke="#ff4d5a"
                    strokeWidth={2}
                    dot={{ r: 2, fill: "#ff4d5a" }}
                    activeDot={{ r: 4, fill: "#ff4d5a" }}
                    filter="url(#glow-temp)"
                  />
                  <defs>
                    <filter id="glow-temp" x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Box>

          <Divider />

          {/* กราฟที่ 2: ความชื้น */}
          <Box>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              mb={0.5}
            >
              <Typography
                variant="caption"
                fontWeight="bold"
                display="flex"
                alignItems="center"
                gap={0.5}
                letterSpacing="1px"
                sx={{ color: "#38bdf8" }}
              >
                <WaterDropIcon fontSize="small" /> HUMIDITY (%)
              </Typography>
              <Typography
                variant="caption"
                fontWeight="bold"
                className="data-readout"
                sx={{ color: "#38bdf8" }}
              >
                {humidity === null || humidity === undefined
                  ? "No data"
                  : `${humidity} %`}
              </Typography>
            </Box>

            <Box sx={{ width: "100%", height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={humHistory}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(56, 189, 248, 0.14)"
                  />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: "#a3a3a3" }}
                    stroke="rgba(163, 163, 163, 0.3)"
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10, fill: "#a3a3a3" }}
                    width={25}
                    stroke="rgba(163, 163, 163, 0.3)"
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Humidity"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    dot={{ r: 2, fill: "#38bdf8" }}
                    activeDot={{ r: 4, fill: "#38bdf8" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Box>

          {showGas && (
            <>
              <Divider />

              {/* กราฟที่ 3: ก๊าซ/ควัน MQ2 (เฉพาะห้องครัว) */}
              <Box>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={0.5}
                >
                  <Typography
                    variant="caption"
                    fontWeight="bold"
                    display="flex"
                    alignItems="center"
                    gap={0.5}
                    letterSpacing="1px"
                    sx={{ color: "#f59e0b" }}
                  >
                    <Co2Icon fontSize="small" /> GAS / SMOKE (PPM)
                  </Typography>
                  <Typography
                    variant="caption"
                    fontWeight="bold"
                    className="data-readout"
                    sx={{ color: "#f59e0b" }}
                  >
                    {gas} PPM
                  </Typography>
                </Box>

                <Box sx={{ width: "100%", height: 100 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={gasHistory}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="rgba(245, 158, 11, 0.14)"
                      />
                      <XAxis
                        dataKey="time"
                        tick={{ fontSize: 10, fill: "#a3a3a3" }}
                        stroke="rgba(163, 163, 163, 0.3)"
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 10, fill: "#a3a3a3" }}
                        width={28}
                        stroke="rgba(163, 163, 163, 0.3)"
                      />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Line
                        type="monotone"
                        dataKey="value"
                        name="Gas"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        dot={{ r: 2, fill: "#f59e0b" }}
                        activeDot={{ r: 4, fill: "#f59e0b" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
              </Box>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
