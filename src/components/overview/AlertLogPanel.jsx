// src/components/overview/AlertLogPanel.jsx
// Log ตรวจจับ/แจ้งเตือนพฤติกรรม (temp, hum, gas, motion, system)
// NOTE: ตอนนี้ใช้ข้อมูลตัวอย่าง (DEMO) ไว้ก่อน
//       ภายหลังจะรับค่าจริงจาก MQTT (อุปกรณ์) และ log จริงจาก Supabase
//       โดยส่งเข้ามาทาง prop `logs` (ดู LogEntry ด้านล่าง)
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Paper,
  Box,
  Typography,
  Stack,
  Chip,
  Divider,
  Tooltip,
  IconButton,
} from "@mui/material";
import ThermostatIcon from "@mui/icons-material/Thermostat";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import Co2Icon from "@mui/icons-material/Co2";
import DirectionsRunIcon from "@mui/icons-material/DirectionsRun";
import SensorsIcon from "@mui/icons-material/Sensors";
import StraightenIcon from "@mui/icons-material/Straighten";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseIcon from "@mui/icons-material/Close";

import { ROOMS } from "./floorPlanData";

const LEVELS = {
  info: { color: "#38bdf8", label: "INFO" },
  warn: { color: "#f59e0b", label: "WARN" },
  alert: { color: "#ef4444", label: "ALERT" },
};

const CATEGORIES = {
  temp: { icon: <ThermostatIcon sx={{ fontSize: 14 }} />, label: "TEMP" },
  hum: { icon: <WaterDropIcon sx={{ fontSize: 14 }} />, label: "HUM" },
  gas: { icon: <Co2Icon sx={{ fontSize: 14 }} />, label: "GAS" },
  motion: { icon: <DirectionsRunIcon sx={{ fontSize: 14 }} />, label: "MOTION" },
  distance: {
    icon: <StraightenIcon sx={{ fontSize: 14 }} />,
    label: "DISTANCE",
  },
  light: { icon: <LightbulbIcon sx={{ fontSize: 14 }} />, label: "LIGHT" },
  system: { icon: <SensorsIcon sx={{ fontSize: 14 }} />, label: "SYSTEM" },
};

/**
 * LogEntry (โครงสร้างที่เตรียมไว้สำหรับข้อมูลจริง)
 * {
 *   id: string,
 *   time: string,              // "HH:MM"
 *   date: string,              // "20 พ.ย. 2026"
 *   fullTime: string,          // "20 พ.ย. 2026, 14:32:07"
 *   level: "info" | "warn" | "alert",
 *   category: "temp" | "hum" | "gas" | "motion" | "distance" | "light" | "system",
 *   roomId?: string,           // อ้างอิง ROOMS[].id
 *   device?: string,           // e.g. "MQ-2 Gas/Smoke", "LED 1 · Main Ceiling"
 *   message: string,
 *   detail: string,            // รายละเอียดเฉพาะอุปกรณ์
 *   reading?: string,          // ค่าที่วัดได้ e.g. "3,420 PPM"
 * }
 */

const toNum = (v) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

function fmtTime(d) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

const dateFmt = new Intl.DateTimeFormat("th-TH", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  calendar: "gregory",
});

const fullFmt = new Intl.DateTimeFormat("th-TH", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  calendar: "gregory",
});

// สร้าง log ตัวอย่าง (จะถูกแทนที่ด้วยข้อมูลจริงจาก MQTT/Supabase)
// รายละเอียดถูกกำหนดให้ตรงกับอุปกรณ์ที่ติดตั้งจริงในแต่ละห้อง
function buildDemoLogs(sensorData) {
  const now = Date.now();
  const t = toNum(sensorData?.dht22?.temp);
  const h = toNum(sensorData?.dht22?.humidity);
  const gas = toNum(sensorData?.mq2?.ppm);
  const dist = toNum(sensorData?.ultrasonic?.distance);

  const kitchenTemp = t !== null ? +(t + 2.4).toFixed(1) : 30.6;
  const bathHum = h !== null ? Math.round(h + 14) : 82;
  const gasPpm = gas !== null ? gas : 3420;
  const distance = dist !== null && dist >= 0 ? dist : 24;

  const mk = (
    mins,
    level,
    category,
    roomId,
    device,
    message,
    detail,
    reading
  ) => {
    const d = new Date(now - mins * 60000);
    return {
      id: `${category}-${mins}`,
      time: fmtTime(d),
      date: dateFmt.format(d),
      fullTime: fullFmt.format(d),
      level,
      category,
      roomId,
      device,
      message,
      detail,
      reading,
    };
  };

  return [
    mk(
      2,
      "alert",
      "gas",
      "kitchen",
      "MQ-2 Gas/Smoke",
      "Gas / smoke level elevated",
      `ค่าก๊าซ/ควันในห้องครัวสูงถึง ${gasPpm.toLocaleString()} PPM เกินเกณฑ์ danger 3,000 PPM ควรตรวจสอบเตาทำอาหารและระบายอากาศ`,
      `${gasPpm.toLocaleString()} PPM`
    ),
    mk(
      7,
      "warn",
      "temp",
      "kitchen",
      "DHT22",
      `Temp above optimal (${kitchenTemp.toFixed(1)}°C)`,
      `อุณหภูมิห้องครัว ${kitchenTemp.toFixed(1)}°C สูงกว่าช่วงเหมาะสม 26–31°C (offset +2.4°C จากเซนเซอร์หลัก)`,
      `${kitchenTemp.toFixed(1)} °C`
    ),
    mk(
      14,
      "warn",
      "hum",
      "bath",
      "Humidity Probe",
      `Humidity spike (${bathHum}%)`,
      `ความชื้นในห้องน้ำเพิ่มถึง ${bathHum}% เกินช่วง 60–80% อาจเกิดจากไอน้ำหลังอาบน้ำ`,
      `${bathHum} %`
    ),
    mk(
      23,
      "info",
      "distance",
      "living",
      "Ultrasonic",
      "Ultrasonic distance updated",
      `เซนเซอร์วัดระยะในห้อง Living Room ตรวจจับวัตถุที่ ${distance} cm บริเวณโซนนั่ง`,
      `${distance} cm`
    ),
    mk(
      41,
      "info",
      "light",
      "master",
      "LED 1 · Main Ceiling",
      "Bedroom ceiling light turned ON",
      "สถานะไฟเพดานห้องนอนเปลี่ยนเป็น ON ผ่านคำสั่ง MQTT topic home/actuator/control/led/1",
      "ON"
    ),
    mk(
      1500,
      "info",
      "system",
      "master",
      "DHT22",
      "DHT22 sensor reconnected",
      "เซนเซอร์อุณหภูมิ/ความชื้นกลับมาเชื่อมต่อและเริ่มส่งค่า telemetry ผ่าน home/sensor/temp และ home/sensor/humidity",
      "ONLINE"
    ),
  ];
}

function AlertEntries({ entries, expanded = false }) {
  const metaSize = expanded ? 9.5 : 8.5;

  return (
    <Box
      sx={{
        flexGrow: 1,
        minHeight: 0,
        overflowY: "auto",
        px: expanded ? 2 : 1.5,
        py: expanded ? 2 : 1,
      }}
    >
      {entries.length === 0 ? (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontSize: expanded ? 12 : 10 }}
        >
          ยังไม่มีการแจ้งเตือน
        </Typography>
      ) : (
        <Box
          sx={{
            display: expanded ? "grid" : "block",
            gridTemplateColumns: expanded
              ? { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" }
              : undefined,
            gap: expanded ? 1.25 : 0,
          }}
        >
          {entries.map((entry, idx) => {
            const level = LEVELS[entry.level] || LEVELS.info;
            const cat = CATEGORIES[entry.category] || CATEGORIES.system;
            const room = ROOMS.find((r) => r.id === entry.roomId);
            return expanded ? (
              <Box
                key={entry.id || idx}
                sx={{
                  p: 1.25,
                  border: "1px solid rgba(225,29,46,0.2)",
                  background:
                    "linear-gradient(150deg, rgba(225,29,46,0.08), rgba(8,8,10,0.4))",
                  "&:hover": {
                    borderColor: level.color,
                    boxShadow: `0 0 18px ${level.color}22`,
                  },
                }}
              >
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.9}
                  sx={{ mb: 0.9 }}
                >
                  <Box
                    sx={{
                      width: 28,
                      height: 28,
                      flexShrink: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: level.color,
                      border: `1px solid ${level.color}66`,
                      background: `${level.color}1a`,
                    }}
                  >
                    {cat.icon}
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      letterSpacing: "0.5px",
                      color: level.color,
                    }}
                  >
                    {level.label}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontSize: 9.5, color: "text.secondary" }}
                  >
                    {cat.label}
                  </Typography>
                  {room && (
                    <Chip
                      label={room.name}
                      size="small"
                      sx={{
                        height: 17,
                        fontSize: 9,
                        fontWeight: 700,
                        color: "#ededed",
                        backgroundColor: "rgba(255,255,255,0.07)",
                        "& .MuiChip-label": { px: 0.7 },
                      }}
                    />
                  )}
                  <Box sx={{ flexGrow: 1 }} />
                  <Typography
                    variant="caption"
                    className="data-readout"
                    sx={{ fontSize: 10, color: "text.disabled" }}
                  >
                    {entry.time} น.
                  </Typography>
                </Stack>

                <Typography
                  variant="body2"
                  sx={{
                    fontSize: 13,
                    fontWeight: 700,
                    lineHeight: 1.4,
                    color: "#f5f5f5",
                  }}
                >
                  {entry.message}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    display: "block",
                    mt: 0.6,
                    fontSize: 11,
                    lineHeight: 1.65,
                    color: "text.secondary",
                  }}
                >
                  {entry.detail}
                </Typography>

                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.8}
                  sx={{
                    mt: 1.1,
                    pt: 0.8,
                    borderTop: "1px dashed rgba(225,29,46,0.22)",
                    flexWrap: "wrap",
                    rowGap: 0.5,
                  }}
                >
                  <CalendarTodayIcon
                    sx={{ fontSize: 13, color: "primary.light" }}
                  />
                  <Typography
                    variant="caption"
                    sx={{ fontSize: 10, color: "text.secondary" }}
                  >
                    {entry.fullTime || entry.date}
                  </Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      letterSpacing: "0.4px",
                      color: "primary.light",
                    }}
                  >
                    {entry.device}
                  </Typography>
                  {entry.reading && (
                    <Chip
                      label={entry.reading}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: 9.5,
                        fontWeight: 800,
                        color: level.color,
                        border: `1px solid ${level.color}66`,
                        backgroundColor: `${level.color}14`,
                        "& .MuiChip-label": { px: 0.7 },
                      }}
                    />
                  )}
                </Stack>
              </Box>
            ) : (
              <Box
                key={entry.id || idx}
                sx={{
                  display: "flex",
                  gap: 0.9,
                  py: 0.7,
                  borderBottom:
                    idx !== entries.length - 1
                      ? "1px solid rgba(255,255,255,0.05)"
                      : "none",
                }}
              >
                <Box
                  sx={{
                    width: 22,
                    height: 22,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: level.color,
                    border: `1px solid ${level.color}66`,
                    background: `${level.color}1a`,
                    mt: 0.2,
                  }}
                >
                  {cat.icon}
                </Box>

                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      display: "block",
                      fontSize: 10.5,
                      fontWeight: 600,
                      lineHeight: 1.35,
                      color: "#ededed",
                    }}
                  >
                    {entry.message}
                  </Typography>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.6}
                    sx={{ mt: 0.2 }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontSize: metaSize,
                        fontWeight: 800,
                        letterSpacing: "0.5px",
                        color: level.color,
                      }}
                    >
                      {level.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontSize: metaSize, color: "text.secondary" }}
                    >
                      {room?.name || entry.device}
                    </Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Typography
                      variant="caption"
                      className="data-readout"
                      sx={{ fontSize: metaSize, color: "text.disabled" }}
                    >
                      {entry.time}
                    </Typography>
                  </Stack>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

export default function AlertLogPanel({ logs }) {
  const [expanded, setExpanded] = useState(false);

  const usingDemo = !Array.isArray(logs) || logs.length === 0;
  const entries = useMemo(
    () => (usingDemo ? buildDemoLogs(undefined) : logs),
    [usingDemo, logs]
  );

  const alerts = entries.filter((e) => e.level === "alert").length;

  useEffect(() => {
    if (!expanded) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  return (
    <>
      <Paper
        className="hud-frame hud-sweep header-entry"
        elevation={0}
        sx={{
          flex: "0 0 auto",
          height: 248,
          display: "flex",
          flexDirection: "column",
          borderRadius: 0,
          overflow: "hidden",
        }}
      >
        <div className="sweep-line" />

        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          sx={{ p: 1.5, pb: 1, flexShrink: 0 }}
        >
          <NotificationsActiveIcon
            sx={{ fontSize: 16, color: "primary.main" }}
          />
          <Typography
            variant="caption"
            className="hud-title"
            noWrap
            sx={{ fontSize: 11, flexGrow: 1 }}
          >
            Alert Log
          </Typography>
          {usingDemo ? (
            <Tooltip title="ใช้ข้อมูลตัวอย่าง — รอเชื่อม MQTT / Supabase">
              <Chip
                label="DEMO"
                size="small"
                sx={{
                  height: 16,
                  fontSize: 8.5,
                  fontWeight: 800,
                  letterSpacing: "0.5px",
                  color: "#a3a3a3",
                  backgroundColor: "rgba(255,255,255,0.08)",
                  "& .MuiChip-label": { px: 0.6 },
                }}
              />
            </Tooltip>
          ) : null}
          {alerts > 0 && (
            <Chip
              icon={<WarningAmberIcon sx={{ fontSize: 13, color: "#0a0a0a" }} />}
              label={alerts}
              size="small"
              sx={{
                height: 18,
                fontSize: 10,
                fontWeight: 800,
                color: "#0a0a0a",
                backgroundColor: LEVELS.alert.color,
                "& .MuiChip-label": { px: 0.6 },
              }}
            />
          )}
          <Tooltip title="ขยายเต็มจอ">
            <IconButton
              size="small"
              onClick={() => setExpanded(true)}
              sx={{
                color: "primary.light",
                border: "1px solid rgba(225, 29, 46, 0.5)",
                backgroundColor: "rgba(225, 29, 46, 0.12)",
                "&:hover": {
                  backgroundColor: "rgba(225, 29, 46, 0.28)",
                  boxShadow: "0 0 14px rgba(225, 29, 46, 0.5)",
                },
              }}
            >
              <OpenInFullIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        </Stack>

        <Divider sx={{ borderColor: "rgba(225,29,46,0.2)" }} />

        <AlertEntries entries={entries} />
      </Paper>

      {expanded &&
        createPortal(
          <Box
            onClick={() => setExpanded(false)}
            sx={{
              position: "fixed",
              inset: 0,
              zIndex: 2000,
              backgroundColor: "rgba(4, 2, 3, 0.82)",
              backdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              p: { xs: 1.5, md: 3 },
              animation: "fade-in-up 0.25s ease-out",
            }}
          >
            <Paper
              onClick={(e) => e.stopPropagation()}
              className="hud-frame hud-sweep"
              elevation={0}
              sx={{
                width: "min(1080px, 96vw)",
                height: "min(720px, 92vh)",
                borderRadius: 0,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow:
                  "0 24px 70px rgba(0,0,0,0.8), 0 0 34px rgba(225,29,46,0.22)",
              }}
            >
              <div className="sweep-line" />

              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{
                  px: 2,
                  py: 1.25,
                  borderBottom: "1px solid rgba(225, 29, 46, 0.25)",
                  flexShrink: 0,
                }}
              >
                <NotificationsActiveIcon
                  sx={{ fontSize: 20, color: "primary.main" }}
                />
                <Typography
                  variant="subtitle1"
                  fontWeight={800}
                  letterSpacing="1.5px"
                  className="text-glow-soft"
                >
                  ALERT LOG
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: "none", sm: "block" } }}
                >
                  การแจ้งเตือนทั้งหมด • {entries.length} รายการ
                  {entries[0]?.date ? ` • อัปเดต ${entries[0].date}` : ""}
                </Typography>
                <Box sx={{ flexGrow: 1 }} />
                {alerts > 0 && (
                  <Chip
                    icon={
                      <WarningAmberIcon sx={{ fontSize: 13, color: "#0a0a0a" }} />
                    }
                    label={`${alerts} ALERT`}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 10,
                      fontWeight: 800,
                      color: "#0a0a0a",
                      backgroundColor: LEVELS.alert.color,
                      "& .MuiChip-label": { px: 0.75 },
                    }}
                  />
                )}
                <Tooltip title="ปิด (Esc)">
                  <IconButton
                    onClick={() => setExpanded(false)}
                    sx={{
                      color: "primary.light",
                      border: "1px solid rgba(225, 29, 46, 0.5)",
                      "&:hover": {
                        backgroundColor: "rgba(225, 29, 46, 0.28)",
                        boxShadow: "0 0 14px rgba(225, 29, 46, 0.5)",
                      },
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <AlertEntries entries={entries} expanded />
            </Paper>
          </Box>,
          document.body
        )}
    </>
  );
}
