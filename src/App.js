// src/App.js
import React, { useState, useMemo } from "react";
import { ThemeProvider, CssBaseline, Box } from "@mui/material";

import SmartRoomCanvas from "./components/canvas/smartCanvas";
import EnvironmentDashboard from "./components/environmentDashboard";

import theme from "./components/ui/theme";
import ProjectHeaderCard from "./components/ui/ProjectHeaderCard";
import ActuatorControlBar from "./components/ui/ActuatorControlBar";
import MqttControlPanel from "./components/ui/MqttControlPanel";
import { useMqtt } from "./hooks/useMqtt";

export default function App() {
  const [showNetworkInfo, setShowNetworkInfo] = useState(true);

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
    tempHistory,
    humHistory,
    gasHistory,
    systemInfo,
    toggleLED,
    toggleMQTTConnection,
  } = useMqtt();

  const displaySensorData = useMemo(() => {
    if (!hasWokwiResponded) {
      return {
        dht22: { temp: "N/A", humidity: "N/A" },
        pir: { detected: false },
        ultrasonic: { distance: "N/A" },
        mq2: { ppm: "N/A", status: "OFFLINE" },
      };
    }
    return sensorData;
  }, [hasWokwiResponded, sensorData]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          position: "relative",
          width: "100vw",
          height: "100vh",
          overflow: "hidden",
        }}
      >
        <SmartRoomCanvas leds={leds} sensorData={displaySensorData} />

        {/* 1. Header Card (Top Left) */}
        <ProjectHeaderCard />

        {/* 2. Environment Dashboard (Bottom Left) */}
        <EnvironmentDashboard
          temp={displaySensorData.dht22.temp}
          humidity={displaySensorData.dht22.humidity}
          gas={displaySensorData.mq2.ppm}
          tempHistory={hasWokwiResponded ? tempHistory : []}
          humHistory={hasWokwiResponded ? humHistory : []}
          gasHistory={hasWokwiResponded ? gasHistory : []}
        />

        {/* 3. MQTT Panel & Status (Top Right) */}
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
        />

        {/* 4. Actuator Control Bar (Bottom Center) */}
        <ActuatorControlBar leds={leds} onToggleLED={toggleLED} />
      </Box>
    </ThemeProvider>
  );
}
