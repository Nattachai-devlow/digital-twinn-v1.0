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
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function EnvironmentDashboard({
  temp,
  humidity,
  gas,
  tempHistory,
  humHistory,
  gasHistory,
}) {
  return (
    <Card
      elevation={3}
      sx={{
        position: "absolute",
        bottom: 30,
        left: 20,
        width: 360,
        zIndex: 10,
        backdropFilter: "blur(12px)",
        backgroundColor: "rgba(255, 255, 255, 0.88)",
        borderRadius: 1,
      }}
    >
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Typography
          variant="subtitle1"
          fontWeight="bold"
          color="text.primary"
          mb={1.5}
        >
          📊 Environment Dashboard
        </Typography>

        <Stack spacing={2}>
          {/* กราฟที่ 1: อุณหภูมิ (เส้นประสีน้ำเงิน) */}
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
                sx={{ color: "#1976d2" }}
              >
                <ThermostatIcon fontSize="small" /> Temperature (°C)
              </Typography>
              <Typography variant="caption" fontWeight="bold">
                {temp} °C
              </Typography>
            </Box>

            <Box sx={{ width: "100%", height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tempHistory}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10 }}
                    width={25}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Temp"
                    stroke="#1976d2"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Box>

          <Divider />

          {/* กราฟที่ 2: ความชื้น (เส้นประสีม่วง) */}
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
                sx={{ color: "#9c27b0" }}
              >
                <WaterDropIcon fontSize="small" /> Humidity (%)
              </Typography>
              <Typography variant="caption" fontWeight="bold">
                {humidity} %
              </Typography>
            </Box>

            <Box sx={{ width: "100%", height: 110 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={humHistory}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10 }}
                    width={25}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Humidity"
                    stroke="#9c27b0"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Box>

          <Divider />

          {/* กราฟที่ 3: ก๊าซ/ควัน MQ2 (เส้นประสีเทาเข้ม) */}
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
                sx={{ color: "#424242" }}
              >
                <Co2Icon fontSize="small" /> Gas / Smoke (PPM)
              </Typography>
              <Typography variant="caption" fontWeight="bold">
                {gas} PPM
              </Typography>
            </Box>

            <Box sx={{ width: "100%", height: 100 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gasHistory}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10 }}
                    width={28}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: "12px",
                      borderRadius: "8px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Gas"
                    stroke="#424242"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
