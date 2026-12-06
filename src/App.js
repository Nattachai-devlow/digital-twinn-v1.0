// src/App.js
import React, { useEffect, useState, useMemo } from "react";
import { ThemeProvider, CssBaseline, Box, Button } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import SmartRoomCanvas from "./components/canvas/smartCanvas";
import RoomDetailCanvas from "./components/canvas/RoomDetailCanvas";
import EnvironmentDashboard from "./components/environmentDashboard";
import OverviewCanvas from "./components/overview/OverviewCanvas";
import NvrPage from "./components/cctv/NvrPage";
import AnalyticsPage from "./components/analytics/AnalyticsPage";
import EnergyPage from "./components/energy/EnergyPage";
import MonitorPage from "./components/analytics/MonitorPage";
import NetworkConfigPage from "./components/network/NetworkConfigPage";
import { MONITORED_ROOMS } from "./components/overview/floorPlanData";

import { createAppTheme } from "./components/ui/theme";
import MainNav from "./components/ui/MainNav";
import LedControlCard from "./components/ui/LedControlCard";
import MqttControlPanel from "./components/ui/MqttControlPanel";
import AlertLogPanel from "./components/overview/AlertLogPanel";
import SceneControlBar from "./components/ui/SceneControlBar";
import SystemSettingsDialog from "./components/ui/SystemSettingsDialog";
import { SettingsProvider, useSettings } from "./context/SettingsContext";
import { useMqtt } from "./hooks/useMqtt";
import { pushAudit } from "./hooks/auditLog";

const getInitialView = () =>
  new URLSearchParams(window.location.search).get("view");

function AppContent() {
  const { accentId } = useSettings();
  const theme = useMemo(() => createAppTheme(accentId), [accentId]);
  const [showNetworkInfo, setShowNetworkInfo] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [timeMode, setTimeMode] = useState("auto");
  const [isDay, setIsDay] = useState(true);
  const [skyProgress, setSkyProgress] = useState(0.42);
  const [skyClock, setSkyClock] = useState("");
  const [roomDetailId, setRoomDetailId] = useState(null);
  const [showMqttConfig, setShowMqttConfig] = useState(false);
  const [showSystemSettings, setShowSystemSettings] = useState(false);
  const [navTab, setNavTab] = useState(() =>
    getInitialView() === "analytics" ? "analytics" : "overview",
  );
  const [monitorView, setMonitorView] = useState(
    () => getInitialView() === "monitor",
  );

  const handleNavChange = (tab) => {
    setNavTab(tab);
    if (tab !== "overview") setRoomDetailId(null);
    const labels = {
      overview: "Overview",
      cctv: "Live View",
      network: "Network Configuration",
      analytics: "Analytics Dashboard",
      energy: "Energy Dashboard",
    };
    pushAudit("NAV", `Opened ${labels[tab] || tab}`);
  };

  const handleTimeModeChange = (mode) => {
    setTimeMode(mode);
    pushAudit("SCENE", `Time mode → ${String(mode).toUpperCase()}`);
  };

  const handleToggleAutoRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    pushAudit("SCENE", `Auto-rotate ${next ? "enabled" : "disabled"}`);
  };

  const handleOpenMqttConfig = () => {
    setShowMqttConfig(true);
    pushAudit("SYSTEM", "Opened MQTT configuration");
  };

  const handleOpenSystemSettings = () => {
    setShowSystemSettings(true);
    pushAudit("SYSTEM", "Opened system settings");
  };

  useEffect(() => {
    const apply = () => {
      if (timeMode === "day") {
        setIsDay(true);
        setSkyProgress(0.42);
        setSkyClock("");
        return;
      }
      if (timeMode === "night") {
        setIsDay(false);
        setSkyProgress(0.5);
        setSkyClock("");
        return;
      }

      // Auto: อ้างอิงเวลาจริง (เขตเวลาไทย UTC+7)
      const now = new Date();
      const utc = now.getTime() + now.getTimezoneOffset() * 60000;
      const thai = new Date(utc + 7 * 3600000);
      const hour = thai.getHours() + thai.getMinutes() / 60;
      const day = hour >= 6 && hour < 18;
      const progress = day
        ? (hour - 6) / 12
        : hour >= 18
          ? (hour - 18) / 12
          : (hour + 6) / 12;

      setIsDay(day);
      setSkyProgress(progress);
      setSkyClock(
        `${String(thai.getHours()).padStart(2, "0")}:${String(
          thai.getMinutes(),
        ).padStart(2, "0")}`,
      );
    };

    apply();
    if (timeMode !== "auto") return undefined;
    const id = setInterval(apply, 60000);
    return () => clearInterval(id);
  }, [timeMode]);

  const {
    hasWokwiResponded,
    isConnected,
    connecting,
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
    leds,
    sensorData,
    roomClimate,
    tempHistory,
    humHistory,
    gasHistory,
    pmHistory,
    pzemHistory,
    alertLogs,
    acknowledgeAlerts,
    deleteAlertLog,
    clearAlertLogs,
    systemInfo,
    toggleLED,
    toggleMQTTConnection,
  } = useMqtt();

  const displaySensorData = useMemo(
    () => ({ ...sensorData, rooms: roomClimate }),
    [sensorData, roomClimate]
  );

  const detailRoom = useMemo(
    () => MONITORED_ROOMS.find((r) => r.id === roomDetailId),
    [roomDetailId],
  );

  const detailClimate = detailRoom
    ? displaySensorData.rooms?.[detailRoom.id]
    : null;

  // เปิดหน้ารายละเอียดห้องจาก location pin — บันทึก audit + ใช้ key ทำ page transition
  const handleOpenRoomDetail = (id) => {
    const room = MONITORED_ROOMS.find((r) => r.id === id);
    if (!room) return;
    setRoomDetailId(id);
    pushAudit("ROOM", `Opened ${room.name} detail`);
  };

  // เปลี่ยน key เมื่อเปลี่ยนหน้า → remount wrapper ให้ animation ทำงานทุกครั้ง
  const viewKey =
    navTab !== "overview"
      ? navTab
      : detailRoom
        ? `room:${detailRoom.id}`
        : "overview";

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {monitorView ? (
        <MonitorPage
          sensorData={displaySensorData}
          gasHistory={hasWokwiResponded ? gasHistory : []}
          pmHistory={displaySensorData.outdoorPm?.hasData ? pmHistory : []}
          connected={isConnected && hasWokwiResponded}
          mqtt={{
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
            toggleMQTTConnection,
            systemInfo,
            showNetworkInfo,
            setShowNetworkInfo,
          }}
          onExit={() => {
            const url = new URL(window.location.href);
            url.searchParams.delete("view");
            window.history.replaceState({}, "", url.pathname + url.hash);
            setMonitorView(false);
          }}
        />
      ) : (
        <Box
          sx={{
            position: "relative",
            width: "100vw",
            height: "100vh",
            overflow: "hidden",
          }}
        >
          <MainNav
            value={navTab}
            onChange={handleNavChange}
            settingsActive={navTab === "network" || showMqttConfig}
            onOpenNetworkConfig={() => handleNavChange("network")}
            onOpenMqttConfig={handleOpenMqttConfig}
            onOpenSystemSettings={handleOpenSystemSettings}
          />

          {/* Page transition wrapper — key เปลี่ยนตามหน้า ทำให้ animation เล่นทุกครั้ง */}
          <Box
            key={viewKey}
            className="page-transition"
            sx={{ position: "absolute", inset: 0 }}
          >
            {navTab === "network" ? (
              <NetworkConfigPage />
            ) : navTab === "cctv" ? (
              /* หน้า NVR — ดูกล้องหน้าบ้าน/หลังบ้าน (cam1/cam2) */
              <NvrPage />
            ) : navTab === "analytics" ? (
              /* หน้า Analytics Dashboard — info graphic ละเอียด + Alert Log + Audit Log */
              <AnalyticsPage
                sensorData={displaySensorData}
                tempHistory={hasWokwiResponded ? tempHistory : []}
                humHistory={hasWokwiResponded ? humHistory : []}
                gasHistory={hasWokwiResponded ? gasHistory : []}
                pmHistory={displaySensorData.outdoorPm?.hasData ? pmHistory : []}
                pzemHistory={displaySensorData.pzem?.hasData ? pzemHistory : []}
                alertLogs={alertLogs}
                onAcknowledgeAlerts={acknowledgeAlerts}
                onDeleteAlertLog={deleteAlertLog}
                onClearAlertLogs={clearAlertLogs}
                connected={isConnected && hasWokwiResponded}
                leds={leds}
                isDay={isDay}
              />
            ) : navTab === "energy" ? (
              <EnergyPage sensorData={displaySensorData} />
            ) : detailRoom ? (
              <>
                {/* หน้ารายละเอียดห้องย่อย — Bedroom ใช้โมเดล Smart Room,
                ห้องอื่นๆ ดึงเฉพาะส่วนของห้องมาแสดง 3D แบบเดียวกัน */}
                {detailRoom.type === "master_bedroom" ? (
                  <SmartRoomCanvas
                    leds={leds}
                    sensorData={displaySensorData}
                    autoRotate={autoRotate}
                    isDay={isDay}
                    skyProgress={skyProgress}
                  />
                ) : (
                  <RoomDetailCanvas
                    room={detailRoom}
                    leds={leds}
                    sensorData={displaySensorData}
                    autoRotate={autoRotate}
                    isDay={isDay}
                    skyProgress={skyProgress}
                  />
                )}

                <Button
                  variant="outlined"
                  color="primary"
                  className="btn-glow-outlined"
                  size="small"
                  startIcon={<ArrowBackIcon />}
                  onClick={() => setRoomDetailId(null)}
                  sx={{
                    position: "absolute",
                    top: 76,
                    left: 16,
                    zIndex: 40,
                    fontWeight: 700,
                    letterSpacing: "1px",
                    textTransform: "none",
                    borderRadius: 0,
                    backgroundColor: "rgba(16, 16, 19, 0.85)",
                    backdropFilter: "blur(10px)",
                    clipPath:
                      "polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)",
                    "&:hover": {
                      boxShadow: "0 0 16px rgba(var(--accent-rgb), 0.45)",
                      borderColor: "primary.light",
                      backgroundColor: "rgba(var(--accent-rgb), 0.12)",
                    },
                  }}
                >
                  Back to Overview
                </Button>

                {/* 1. Alert Log (ด้านซ้าย — เหมือนหน้า Overview) */}
                <Box
                  sx={{
                    position: "absolute",
                    top: 124,
                    left: 16,
                    width: 250,
                    zIndex: 10,
                  }}
                >
                  <AlertLogPanel
                    logs={alertLogs}
                    sensorData={displaySensorData}
                    leds={leds}
                    isDay={isDay}
                    onAcknowledge={acknowledgeAlerts}
                    onDelete={deleteAlertLog}
                    onClear={clearAlertLogs}
                  />
                </Box>

                {/* 2. แถบขวา: ENV DATA อยู่บน + LED CONTROL อยู่ด้านล่าง
- ทุกห้อง: Temp + Hum
- ห้องครัว: เพิ่ม Smoke/Gas */}
                <Box
                  sx={{
                    position: "absolute",
                    top: 108,
                    right: 16,
                    zIndex: 10,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                    width: 360,
                    maxHeight: "calc(100vh - 124px)",
                  }}
                >
                  <EnvironmentDashboard
                    temp={detailClimate?.hasData ? detailClimate.temp : null}
                    humidity={
                      detailClimate?.hasData ? detailClimate.humidity : null
                    }
                    gas={displaySensorData.mq2.ppm}
                    tempHistory={detailClimate?.tempHistory || []}
                    humHistory={detailClimate?.humHistory || []}
                    gasHistory={hasWokwiResponded ? gasHistory : []}
                    showGas={detailRoom.type === "kitchen"}
                    roomName={detailRoom.name}
                    inline
                  />
                  <LedControlCard
                    room={detailRoom}
                    leds={leds}
                    onToggleLED={toggleLED}
                    inline
                  />
                </Box>
              </>
            ) : (
              <OverviewCanvas
                leds={leds}
                sensorData={displaySensorData}
                tempHistory={hasWokwiResponded ? tempHistory : []}
                humHistory={hasWokwiResponded ? humHistory : []}
                gasHistory={hasWokwiResponded ? gasHistory : []}
                pmHistory={displaySensorData.outdoorPm?.hasData ? pmHistory : []}
                pzemHistory={displaySensorData.pzem?.hasData ? pzemHistory : []}
                alertLogs={alertLogs}
                onAcknowledgeAlerts={acknowledgeAlerts}
                onDeleteAlertLog={deleteAlertLog}
                onClearAlertLogs={clearAlertLogs}
                autoRotate={autoRotate}
                isDay={isDay}
                skyProgress={skyProgress}
                onRoomSelect={handleOpenRoomDetail}
                onOpenEnergy={() => handleNavChange("energy")}
                cctvConnected={isConnected && hasWokwiResponded}
                connected={isConnected && hasWokwiResponded}
              />
            )}
          </Box>

          {/* Configuration MQTT — Card เชื่อมต่อ HiveMQ เปิดจากเมนู Setting (ใช้ได้ทุกหน้า) */}
          {showMqttConfig && (
            <MqttControlPanel
              broker={broker}
              setBroker={setBroker}
              port={port}
              setPort={setPort}
              username={username}
              setUsername={setUsername}
              password={password}
              setPassword={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              isConnected={isConnected}
              connecting={connecting}
              hasWokwiResponded={hasWokwiResponded}
              onToggleConnect={toggleMQTTConnection}
              systemInfo={systemInfo}
              showNetworkInfo={showNetworkInfo}
              setShowNetworkInfo={setShowNetworkInfo}
              onClose={() => setShowMqttConfig(false)}
            />
          )}
          <SystemSettingsDialog
            open={showSystemSettings}
            onClose={() => setShowSystemSettings(false)}
          />

          {navTab === "overview" && (
            <SceneControlBar
              autoRotate={autoRotate}
              onToggleAutoRotate={handleToggleAutoRotate}
              timeMode={timeMode}
              onTimeModeChange={handleTimeModeChange}
              clockText={skyClock}
              isDay={isDay}
            />
          )}
        </Box>
      )}
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <AppContent />
    </SettingsProvider>
  );
}
