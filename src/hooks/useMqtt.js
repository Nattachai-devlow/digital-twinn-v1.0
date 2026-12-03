// src/hooks/useMqtt.js
import { useState, useRef, useCallback } from "react";

export function useMqtt() {
  const [hasWokwiResponded, setHasWokwiResponded] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const [broker, setBroker] = useState(
    "61906e373b6445c7b7bd659ebc3a46a3.s1.eu.hivemq.cloud"
  );
  const [port, setPort] = useState(8884);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("JuniorG4me@PRM");
  const [showPassword, setShowPassword] = useState(false);

  const [leds, setLeds] = useState({
    1: false,
    2: false,
    3: false,
    4: false,
  });
  const [sensorData, setSensorData] = useState({
    dht22: { temp: "N/A", humidity: "N/A" },
    pir: { detected: false },
    ultrasonic: { distance: "N/A" },
    mq2: { ppm: "N/A", status: "N/A" },
    outdoorPm: { pm25: "N/A", pm10: "N/A" },
  });

  const [tempHistory, setTempHistory] = useState([]);
  const [humHistory, setHumHistory] = useState([]);
  const [gasHistory, setGasHistory] = useState([]);
  const [pmHistory, setPmHistory] = useState([]);

  const [systemInfo, setSystemInfo] = useState({
    ip: "-",
    subnet: "-",
    gateway: "-",
    mac: "-",
    rssi: "-",
    clientId: "-",
  });

  const mqttClientRef = useRef(null);
  const manualLockRef = useRef({ 1: 0, 2: 0, 3: 0, 4: 0 });

  const publishMQTT = useCallback((topicName, msg) => {
    if (mqttClientRef.current && mqttClientRef.current.isConnected()) {
      const message = new window.Paho.MQTT.Message(msg);
      message.destinationName = topicName;
      mqttClientRef.current.send(message);
    }
  }, []);

  const toggleLED = useCallback(
    (id) => {
      setLeds((prev) => {
        const nextState = !prev[id];
        manualLockRef.current[id] = Date.now() + 1500;
        publishMQTT(`home/actuator/control/led/${id}`, nextState ? "1" : "0");
        return { ...prev, [id]: nextState };
      });
    },
    [publishMQTT]
  );

  const toggleMQTTConnection = useCallback(() => {
    if (isConnected) {
      if (mqttClientRef.current) mqttClientRef.current.disconnect();
      setIsConnected(false);
      setHasWokwiResponded(false);
      setSensorData({
        dht22: { temp: "N/A", humidity: "N/A" },
        pir: { detected: false },
        ultrasonic: { distance: "N/A" },
        mq2: { ppm: "N/A", status: "N/A" },
        outdoorPm: { pm25: "N/A", pm10: "N/A" },
      });
      setTempHistory([]);
      setHumHistory([]);
      setGasHistory([]);
      setPmHistory([]);
      return;
    }

    if (!window.Paho) {
      alert("Paho MQTT Library ยังไม่ถูกโหลดใน index.html");
      return;
    }

    setConnecting(true);
    setHasWokwiResponded(false);

    const clientId =
      "react_smartroom_" + Math.random().toString(16).substring(2, 8);
    const client = new window.Paho.MQTT.Client(
      broker.trim(),
      Number(port),
      clientId
    );

    client.onConnectionLost = () => {
      setIsConnected(false);
      setConnecting(false);
      setHasWokwiResponded(false);
      setSensorData({
        dht22: { temp: "N/A", humidity: "N/A" },
        pir: { detected: false },
        ultrasonic: { distance: "N/A" },
        mq2: { ppm: "N/A", status: "N/A" },
        outdoorPm: { pm25: "N/A", pm10: "N/A" },
      });
    };

    client.onMessageArrived = (message) => {
      const rxTopic = message.destinationName;
      const payload = message.payloadString.trim();
      const isRetained = message.retained;

      const timeStr = new Date().toLocaleTimeString("th-TH", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      try {
        if (!isRetained) {
          setHasWokwiResponded(true);
        }

        if (rxTopic === "home/system/info") {
          const sysData = JSON.parse(payload);
          setSystemInfo(sysData);
        } else if (rxTopic === "home/sensor/temp") {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((prev) => ({
              ...prev,
              dht22: { ...prev.dht22, temp: val },
            }));
            setTempHistory((prev) => [
              ...prev.slice(-14),
              { time: timeStr, value: val },
            ]);
          }
        } else if (rxTopic === "home/sensor/humidity") {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((prev) => ({
              ...prev,
              dht22: { ...prev.dht22, humidity: val },
            }));
            setHumHistory((prev) => [
              ...prev.slice(-14),
              { time: timeStr, value: val },
            ]);
          }
        } else if (rxTopic === "home/sensor/pir") {
          const detected = payload === "1" || payload.toLowerCase() === "true";
          setSensorData((prev) => ({ ...prev, pir: { detected } }));
        } else if (rxTopic === "home/sensor/distance") {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            const validDist = val < 0 ? "N/A" : val;
            setSensorData((prev) => ({
              ...prev,
              ultrasonic: { distance: validDist },
            }));
          }
        } else if (rxTopic === "home/sensor/gas") {
          const rawVal = parseFloat(payload);
          if (!isNaN(rawVal)) {
            const ppmVal = Math.round(rawVal);
            setSensorData((prev) => ({
              ...prev,
              mq2: {
                ppm: ppmVal,
                status: ppmVal > 3000 ? "DANGER" : "NORMAL",
              },
            }));
            setGasHistory((prev) => [
              ...prev.slice(-14),
              { time: timeStr, value: ppmVal },
            ]);
          }
        } else if (rxTopic === "home/sensor/pm25") {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            const pm25 = Math.round(val);
            setSensorData((prev) => ({
              ...prev,
              outdoorPm: { ...prev.outdoorPm, pm25 },
            }));
            setPmHistory((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.time === timeStr) {
                return [...prev.slice(0, -1), { ...last, pm25 }];
              }
              return [
                ...prev.slice(-14),
                { time: timeStr, pm25, pm10: last?.pm10 ?? null },
              ];
            });
          }
        } else if (rxTopic === "home/sensor/pm10") {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            const pm10 = Math.round(val);
            setSensorData((prev) => ({
              ...prev,
              outdoorPm: { ...prev.outdoorPm, pm10 },
            }));
            setPmHistory((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.time === timeStr) {
                return [...prev.slice(0, -1), { ...last, pm10 }];
              }
              return [
                ...prev.slice(-14),
                { time: timeStr, pm25: last?.pm25 ?? null, pm10 },
              ];
            });
          }
        } else if (rxTopic.startsWith("home/actuator/status/led")) {
          const ledId = rxTopic.replace("home/actuator/status/led", "");
          if (Date.now() > (manualLockRef.current[ledId] || 0)) {
            const isOn = payload === "1" || payload.toUpperCase() === "ON";
            setLeds((prev) => ({ ...prev, [ledId]: isOn }));
          }
        }
      } catch (e) {
        console.error("MQTT Error:", e);
      }
    };

    const options = {
      onSuccess: () => {
        setIsConnected(true);
        setConnecting(false);
        client.subscribe("home/system/#");
        client.subscribe("home/sensor/#");
        client.subscribe("home/actuator/status/#");
      },
      onFailure: (err) => {
        setIsConnected(false);
        setConnecting(false);
        setHasWokwiResponded(false);
        alert("Failed to connect to MQTT: " + err.errorMessage);
      },
      timeout: 5,
      useSSL:
        Number(port) === 8884 || Number(port) === 8883 || Number(port) === 443,
    };

    if (username.trim()) options.userName = username.trim();
    if (password.trim()) options.password = password.trim();

    client.connect(options);
    mqttClientRef.current = client;
  }, [broker, isConnected, password, port, username]);

  return {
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
    pmHistory,
    systemInfo,
    toggleLED,
    toggleMQTTConnection,
  };
}