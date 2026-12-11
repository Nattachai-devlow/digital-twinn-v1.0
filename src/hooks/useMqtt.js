// src/hooks/useMqtt.js
import {
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
  startTransition,
} from "react";
import {
  MQTT_CONFIG,
  MQTT_TOPICS,
  SENSOR_STALE_MS,
  mqttLedControlTopic,
  mqttLedIdFromStatusTopic,
} from "../config/mqttConfig";
import { evaluateSensorAlerts } from "../config/alertThresholds";
import {
  acknowledgeAlertLogs as acknowledgeAlertLogsRemote,
  deleteAlertLog as deleteAlertLogRemote,
  fetchAlertLogs,
  insertAlertLogs,
  isSupabaseConfigured,
  pruneAlertLogsOlderThan,
  subscribeAlertLogChanges,
} from "../services/logService";
import { pushBrokerLog } from "./brokerLog";

const NO_DATA_MS = SENSOR_STALE_MS;
const MAX_ALERT_LOGS = 500;
const ALERT_LOG_RETENTION_MS = 24 * 60 * 60 * 1000;
const ALERT_SYNC_INTERVAL_MS = 4000;
const alertDateFmt = new Intl.DateTimeFormat("th-TH", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  calendar: "gregory",
});
const alertFullFmt = new Intl.DateTimeFormat("th-TH", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  calendar: "gregory",
});
const alertTime = (d) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const alertTimeSec = (d) =>
  `${alertTime(d)}:${String(d.getSeconds()).padStart(2, "0")}`;

function detectRoomData(data, now = Date.now()) {
  const hasData =
    data.lastUpdate !== null &&
    data.lastUpdate !== undefined &&
    now - data.lastUpdate <= NO_DATA_MS;
  return {
    ...data,
    temp: hasData ? data.temp : "N/A",
    humidity: hasData ? data.humidity : "N/A",
    hasData,
  };
}

function makeEmptySensorData() {
  return {
    dht22: { temp: "N/A", humidity: "N/A" },
    mq2: { ppm: "N/A", status: "OFFLINE" },
    outdoorPm: { pm1: null, pm25: null, pm10: null, lastUpdate: null },
    pzem: {
      voltage: null,
      current: null,
      power: null,
      energy: null,
      frequency: null,
      powerFactor: null,
      lastUpdate: null,
    },
  };
}

function detectOutdoorPm(data, now = Date.now()) {
  const fresh =
    data?.lastUpdate !== null &&
    data?.lastUpdate !== undefined &&
    now - data.lastUpdate <= NO_DATA_MS;
  return {
    pm1: fresh ? data.pm1 : null,
    pm25: fresh ? data.pm25 : null,
    pm10: fresh ? data.pm10 : null,
    hasData: fresh,
    lastUpdate: data.lastUpdate ?? null,
  };
}

function detectPzem(data, now = Date.now()) {
  const fresh =
    data?.lastUpdate !== null &&
    data?.lastUpdate !== undefined &&
    now - data.lastUpdate <= NO_DATA_MS;
  if (!fresh) {
    return {
      voltage: null,
      current: null,
      power: null,
      energy: null,
      frequency: null,
      powerFactor: null,
      hasData: false,
      lastUpdate: data?.lastUpdate ?? null,
    };
  }
  return {
    voltage: data.voltage ?? null,
    current: data.current ?? null,
    power: data.power ?? null,
    energy: data.energy ?? null,
    frequency: data.frequency ?? null,
    powerFactor: data.powerFactor ?? null,
    hasData: true,
    lastUpdate: data.lastUpdate ?? null,
  };
}

function makeEmptyRoomClimate() {
  return { temp: "N/A", humidity: "N/A", lastUpdate: null };
}

function makeEmptyRoomHistories() {
  return {
    master: { temp: [], hum: [] },
    bath: { temp: [], hum: [] },
    kitchen: { temp: [], hum: [] },
    living: { temp: [], hum: [] },
  };
}

function makeEmptyRooms() {
  return {
    master: makeEmptyRoomClimate(),
    bath: makeEmptyRoomClimate(),
    kitchen: makeEmptyRoomClimate(),
    living: makeEmptyRoomClimate(),
  };
}

function alertTimestamp(log) {
  const created = Number(log?.createdAt);
  if (Number.isFinite(created) && created > 0) return created;
  const match = String(log?.id || "").match(/-(\d+)$/);
  return match ? Number(match[1]) : 0;
}

function isAlertExpired(log, now = Date.now()) {
  return now - alertTimestamp(log) > ALERT_LOG_RETENTION_MS;
}

function pruneAlertLogList(logs, now = Date.now()) {
  return logs.filter((log) => !isAlertExpired(log, now));
}

function alertSignature(log) {
  return [
    log?.level ?? "",
    log?.message ?? "",
    log?.detail ?? "",
    log?.roomId ?? "",
    alertTimestamp(log),
  ].join("|");
}

function mergeAlertLogs(primary = [], secondary = []) {
  const byKey = new Map();
  const seenSignatures = new Set();
  [
    ...(Array.isArray(primary) ? primary : []),
    ...(Array.isArray(secondary) ? secondary : []),
  ].forEach((log) => {
    if (!log) return;
    const signature = alertSignature(log);
    const key = log.id || signature;
    if (byKey.has(key) || seenSignatures.has(signature)) return;
    seenSignatures.add(signature);
    byKey.set(key, log);
  });
  return pruneAlertLogList(Array.from(byKey.values()))
    .sort((a, b) => alertTimestamp(b) - alertTimestamp(a))
    .slice(0, MAX_ALERT_LOGS);
}

export function useMqtt() {
  const [hasWokwiResponded, setHasWokwiResponded] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);

  const [broker, setBroker] = useState(MQTT_CONFIG.broker);
  const [port, setPort] = useState(MQTT_CONFIG.port);
  const [username, setUsername] = useState(MQTT_CONFIG.username);
  const [password, setPassword] = useState(MQTT_CONFIG.password);
  const [showPassword, setShowPassword] = useState(false);

  const [leds, setLeds] = useState({
    1: false,
    2: false,
    3: false,
    4: false,
  });
  const [sensorData, setSensorData] = useState(makeEmptySensorData);

  const [roomClimate, setRoomClimate] = useState(makeEmptyRooms);
  const [roomHistory, setRoomHistory] = useState(makeEmptyRoomHistories);
  const [roomClimateTick, setRoomClimateTick] = useState(0);

  const [tempHistory, setTempHistory] = useState([]);
  const [humHistory, setHumHistory] = useState([]);
  const [gasHistory, setGasHistory] = useState([]);
  const [pmHistory, setPmHistory] = useState([]);
  const [pzemHistory, setPzemHistory] = useState([]);
  const [alertLogs, setAlertLogs] = useState([]);
  const alertStateRef = useRef(new Map());
  const alertSeqRef = useRef(0);
  const pendingAlertIdsRef = useRef(new Set());

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let cancelled = false;
    let pollTimer = null;

    const applyRemote = (remote) => {
      if (cancelled) return;
      setAlertLogs((prev) => {
        const remoteIds = new Set(remote.map((log) => log.id));
        const notYetPersisted = prev.filter(
          (log) =>
            !remoteIds.has(log.id) &&
            pendingAlertIdsRef.current.has(log.id),
        );
        return mergeAlertLogs(remote, notYetPersisted);
      });
    };

    const sync = async () => {
      const remote = await fetchAlertLogs(MAX_ALERT_LOGS);
      applyRemote(remote);
    };

    const unsubscribe = subscribeAlertLogChanges({
      onUpsert: (log) => {
        if (cancelled) return;
        setAlertLogs((prev) => {
          const rest = prev.filter((item) => item.id !== log.id);
          return mergeAlertLogs([log], rest);
        });
      },
      onDelete: (row) => {
        if (cancelled || !row?.id) return;
        setAlertLogs((prev) => prev.filter((item) => item.id !== row.id));
      },
    });

    (async () => {
      await pruneAlertLogsOlderThan(ALERT_LOG_RETENTION_MS);
      if (cancelled) return;
      await sync();
      if (cancelled) return;
      pollTimer = setInterval(sync, ALERT_SYNC_INTERVAL_MS);
    })();

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setAlertLogs((prev) => {
        const next = pruneAlertLogList(prev);
        return next.length === prev.length ? prev : next;
      });
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    alertSeqRef.current = alertLogs.reduce(
      (max, log) => Math.max(max, Number(log.total) || 0),
      0,
    );
  }, [alertLogs]);

  const acknowledgeAlerts = useCallback(() => {
    const acknowledgedAt = Date.now();
    setAlertLogs((prev) =>
      prev.map((log) =>
        log.level === "alert" && !log.acknowledged
          ? { ...log, acknowledged: true, acknowledgedAt }
          : log,
      ),
    );
    if (isSupabaseConfigured) acknowledgeAlertLogsRemote();
  }, []);

  const deleteAlertLog = useCallback((id) => {
    if (!id) return;
    setAlertLogs((prev) => prev.filter((log) => log.id !== id));
    if (isSupabaseConfigured) deleteAlertLogRemote(id);
  }, []);

  // Retention is time-based (1 day). Manual global clear is intentionally disabled.

  const [systemInfo, setSystemInfo] = useState({
    ip: "-",
    subnet: "-",
    gateway: "-",
    mac: "-",
    rssi: "-",
    clientId: "-",
  });

  const mqttClientRef = useRef(null);
  const manualDisconnectRef = useRef(false);
  const manualLockRef = useRef({ 1: 0, 2: 0, 3: 0, 4: 0 });

  const hasWokwiRespondedRef = useRef(false);
  const setWokwiResponded = useCallback((value) => {
    if (hasWokwiRespondedRef.current === value) return;
    hasWokwiRespondedRef.current = value;
    setHasWokwiResponded(value);
  }, []);

  // Sensor data arrives in bursts. Queue React updates and flush them at a
  // capped rate so high-frequency MQTT traffic does not re-render the whole
  // dashboard on every message.
  const batchQueueRef = useRef({});
  const batchTimerRef = useRef(null);
  const batchGenerationRef = useRef(0);
  const stateSettersRef = useRef({});
  stateSettersRef.current = {
    leds: setLeds,
    sensorData: setSensorData,
    roomClimate: setRoomClimate,
    roomHistory: setRoomHistory,
    tempHistory: setTempHistory,
    humHistory: setHumHistory,
    gasHistory: setGasHistory,
    pmHistory: setPmHistory,
    pzemHistory: setPzemHistory,
    systemInfo: setSystemInfo,
  };

  const flushBatchedState = useCallback(() => {
    batchTimerRef.current = null;
    const pending = batchQueueRef.current;
    const generation = batchGenerationRef.current;
    batchQueueRef.current = {};
    startTransition(() => {
      Object.entries(pending).forEach(([key, updates]) => {
        const setter = stateSettersRef.current[key];
        if (!setter || !updates.length) return;
        setter((prev) => {
          if (batchGenerationRef.current !== generation) return prev;
          return updates.reduce(
            (next, update) =>
              typeof update === "function" ? update(next) : update,
            prev,
          );
        });
      });
    });
  }, []);

  const queueBatchedUpdate = useCallback(
    (key, update) => {
      const queue = batchQueueRef.current;
      if (!queue[key]) queue[key] = [];
      queue[key].push(update);
      if (batchTimerRef.current === null) {
        batchTimerRef.current = setTimeout(flushBatchedState, 100);
      }
    },
    [flushBatchedState],
  );

  const cancelBatchedState = useCallback(() => {
    batchGenerationRef.current += 1;
    if (batchTimerRef.current !== null) {
      clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    batchQueueRef.current = {};
  }, []);

  const batchedSetters = useMemo(() => {
    const make = (key) => (update) => queueBatchedUpdate(key, update);
    return {
      leds: make("leds"),
      sensorData: make("sensorData"),
      roomClimate: make("roomClimate"),
      roomHistory: make("roomHistory"),
      tempHistory: make("tempHistory"),
      humHistory: make("humHistory"),
      gasHistory: make("gasHistory"),
      pmHistory: make("pmHistory"),
      pzemHistory: make("pzemHistory"),
      systemInfo: make("systemInfo"),
    };
  }, [queueBatchedUpdate]);

  const publishMQTT = useCallback((topicName, msg) => {
    const payload = typeof msg === "string" ? msg : JSON.stringify(msg);
    if (mqttClientRef.current && mqttClientRef.current.isConnected()) {
      const message = new window.Paho.MQTT.Message(payload);
      message.destinationName = topicName;
      pushBrokerLog({
        direction: "TX",
        event: "PUBLISH",
        topic: topicName,
        payload,
        qos: message.qos ?? 0,
        retained: Boolean(message.retained),
      });
      mqttClientRef.current.send(message);
    } else {
      pushBrokerLog({
        direction: "TX",
        event: "PUBLISH_DROPPED",
        topic: topicName,
        payload,
        level: "warn",
        note: "client not connected",
      });
    }
  }, []);

  const publishAlert = useCallback(
    (log) => publishMQTT(MQTT_TOPICS.alert, JSON.stringify(log)),
    [publishMQTT],
  );

  const toggleLED = useCallback(
    (id) => {
      setLeds((prev) => {
        const nextState = !prev[id];
        manualLockRef.current[id] = Date.now() + 1500;
        publishMQTT(mqttLedControlTopic(id), nextState ? "1" : "0");
        return { ...prev, [id]: nextState };
      });
    },
    [publishMQTT],
  );

  const resetLiveData = useCallback(() => {
    cancelBatchedState();
    setWokwiResponded(false);
    setSensorData(makeEmptySensorData());
    setRoomClimate(makeEmptyRooms());
    setRoomHistory(makeEmptyRoomHistories());
    setTempHistory([]);
    setHumHistory([]);
    setGasHistory([]);
    setPmHistory([]);
    setPzemHistory([]);
    setSystemInfo({
      ip: "-",
      subnet: "-",
      gateway: "-",
      mac: "-",
      rssi: "-",
      clientId: "-",
    });
    alertStateRef.current = new Map();
  }, [cancelBatchedState, setWokwiResponded]);

  const toggleMQTTConnection = useCallback(() => {
    if (isConnected) {
      manualDisconnectRef.current = true;
      pushBrokerLog({
        direction: "SYS",
        event: "DISCONNECT",
        topic: `${broker.trim()}:${Number(port)}`,
        payload: "Manual disconnect requested",
        level: "warn",
      });
      if (mqttClientRef.current) mqttClientRef.current.disconnect();
      setIsConnected(false);
      resetLiveData();
      return;
    }

    if (!window.Paho) {
      pushBrokerLog({
        direction: "SYS",
        event: "LIBRARY_MISSING",
        topic: "Paho",
        payload: "Paho MQTT library is not loaded in index.html",
        level: "alert",
      });
      alert("Paho MQTT Library ยังไม่ถูกโหลดใน index.html");
      return;
    }

    manualDisconnectRef.current = false;
    resetLiveData();
    setConnecting(true);

    const clientId =
      MQTT_CONFIG.clientPrefix + Math.random().toString(16).substring(2, 8);
    const useSSL =
      Number(port) === 8884 || Number(port) === 8883 || Number(port) === 443;
    pushBrokerLog({
      direction: "SYS",
      event: "CONNECT",
      topic: `${broker.trim()}:${Number(port)}`,
      payload: `clientId=${clientId} user=${username.trim() || "-"} tls=${useSSL ? "on" : "off"}`,
      level: "system",
    });
    const client = new window.Paho.MQTT.Client(
      broker.trim(),
      Number(port),
      clientId,
    );

    client.onConnectionLost = (responseObject) => {
      if (manualDisconnectRef.current) {
        manualDisconnectRef.current = false;
        return;
      }
      pushBrokerLog({
        direction: "SYS",
        event: "DISCONNECTED",
        topic: `${broker.trim()}:${Number(port)}`,
        payload: responseObject?.errorMessage || "Connection lost",
        level: "alert",
      });
      console.warn("MQTT Connection Lost:", responseObject?.errorMessage);
      setIsConnected(false);
      setConnecting(false);
      resetLiveData();
    };

    client.onMessageArrived = (message) => {
      const rxTopic = message.destinationName;
      const payload = message.payloadString.trim();
      const isRetained = message.retained;

      pushBrokerLog({
        direction: "RX",
        event: "MESSAGE",
        topic: rxTopic,
        payload,
        qos: message.qos ?? 0,
        retained: Boolean(isRetained),
      });

      const {
        leds: setLeds,
        sensorData: setSensorData,
        roomClimate: setRoomClimate,
        roomHistory: setRoomHistory,
        tempHistory: setTempHistory,
        humHistory: setHumHistory,
        gasHistory: setGasHistory,
        pmHistory: setPmHistory,
        pzemHistory: setPzemHistory,
        systemInfo: setSystemInfo,
      } = batchedSetters;

      const timeStr = alertTimeSec(new Date());

      try {
        setWokwiResponded(true);

        const setRoomVal = (roomId, field, val) => {
          setRoomClimate((prev) => ({
            ...prev,
            [roomId]: {
              ...prev[roomId],
              [field]: val,
              lastUpdate: Date.now(),
            },
          }));
          const histKey = field === "temp" ? "temp" : "hum";
          setRoomHistory((prev) => {
            const room = prev[roomId] || { temp: [], hum: [] };
            return {
              ...prev,
              [roomId]: {
                ...room,
                [histKey]: [
                  ...room[histKey].slice(-14),
                  { time: timeStr, value: val },
                ],
              },
            };
          });
        };

        if (rxTopic === MQTT_TOPICS.systemInfo) {
          const sysData = JSON.parse(payload);
          setSystemInfo(sysData);
        } else if (
          rxTopic === MQTT_TOPICS.temp ||
          rxTopic === "home/sensor/temp"
        ) {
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
        } else if (
          rxTopic === MQTT_TOPICS.humidity ||
          rxTopic === "home/sensor/humidity"
        ) {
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
        } else if (rxTopic === MQTT_TOPICS.tempMaster) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("master", "temp", val);
        } else if (rxTopic === MQTT_TOPICS.humidMaster) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("master", "humidity", val);
        } else if (rxTopic === MQTT_TOPICS.tempBath) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("bath", "temp", val);
        } else if (rxTopic === MQTT_TOPICS.humidBath) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("bath", "humidity", val);
        } else if (rxTopic === MQTT_TOPICS.tempKitchen) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("kitchen", "temp", val);
        } else if (rxTopic === MQTT_TOPICS.humidKitchen) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("kitchen", "humidity", val);
        } else if (rxTopic === MQTT_TOPICS.tempLiving) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("living", "temp", val);
        } else if (rxTopic === MQTT_TOPICS.humidLiving) {
          const val = parseFloat(payload);
          if (!isNaN(val)) setRoomVal("living", "humidity", val);
        } else if (rxTopic === MQTT_TOPICS.gas) {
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
        } else if (rxTopic === MQTT_TOPICS.pm1) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            const pm1 = Math.round(val);
            setSensorData((prev) => ({
              ...prev,
              outdoorPm: { ...prev.outdoorPm, pm1, lastUpdate: Date.now() },
            }));
            setPmHistory((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.time === timeStr) {
                return [...prev.slice(0, -1), { ...last, pm1 }];
              }
              return [
                ...prev.slice(-14),
                {
                  time: timeStr,
                  pm1,
                  pm25: last?.pm25 ?? null,
                  pm10: last?.pm10 ?? null,
                },
              ];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pm25) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            const pm25 = Math.round(val);
            setSensorData((prev) => ({
              ...prev,
              outdoorPm: { ...prev.outdoorPm, pm25, lastUpdate: Date.now() },
            }));
            setPmHistory((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.time === timeStr) {
                return [...prev.slice(0, -1), { ...last, pm25 }];
              }
              return [
                ...prev.slice(-14),
                {
                  time: timeStr,
                  pm1: last?.pm1 ?? null,
                  pm25,
                  pm10: last?.pm10 ?? null,
                },
              ];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pm10) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            const pm10 = Math.round(val);
            setSensorData((prev) => ({
              ...prev,
              outdoorPm: { ...prev.outdoorPm, pm10, lastUpdate: Date.now() },
            }));
            setPmHistory((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.time === timeStr) {
                return [...prev.slice(0, -1), { ...last, pm10 }];
              }
              return [
                ...prev.slice(-14),
                {
                  time: timeStr,
                  pm1: last?.pm1 ?? null,
                  pm25: last?.pm25 ?? null,
                  pm10,
                },
              ];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pzem) {
          try {
            const obj = JSON.parse(payload);
            const pick = (keys) => {
              const k = keys.find((key) => obj[key] !== undefined);
              const n = k === undefined ? NaN : Number(obj[k]);
              return Number.isFinite(n) ? n : undefined;
            };
            const reading = {
              voltage: pick(["voltage", "volt", "v"]),
              current: pick(["current", "amp", "a"]),
              power: pick(["power", "watt", "w"]),
              energy: pick(["energy", "energyKwh", "kwh"]),
              frequency: pick(["frequency", "freq", "hz"]),
              powerFactor: pick(["powerFactor", "pf"]),
            };
            const hasAny = Object.values(reading).some((v) => v !== undefined);
            if (hasAny) {
              setSensorData((p) => ({
                ...p,
                pzem: {
                  ...p.pzem,
                  ...Object.fromEntries(
                    Object.entries(reading).filter(([, v]) => v !== undefined),
                  ),
                  lastUpdate: Date.now(),
                },
              }));
              if (Object.keys(reading).length) {
                setPzemHistory((prev) => {
                  const last = prev[prev.length - 1];
                  const nextPoint = {
                    time: timeStr,
                    value: reading.power ?? last?.value ?? null,
                    power: reading.power ?? last?.power ?? null,
                    voltage: reading.voltage ?? last?.voltage ?? null,
                    current: reading.current ?? last?.current ?? null,
                    energy: reading.energy ?? last?.energy ?? null,
                    frequency: reading.frequency ?? last?.frequency ?? null,
                    powerFactor: reading.powerFactor ?? last?.powerFactor ?? null,
                  };
                  if (last && last.time === timeStr) {
                    return [...prev.slice(0, -1), nextPoint];
                  }
                  return [...prev.slice(-29), nextPoint];
                });
              }
            }
          } catch (e) {
            // ignore malformed JSON
          }
        } else if (rxTopic === MQTT_TOPICS.pzemVoltage) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((p) => ({
              ...p,
              pzem: { ...p.pzem, voltage: val, lastUpdate: Date.now() },
            }));
            setPzemHistory((prev) => {
              const last = prev[prev.length - 1];
              const nextPoint = { ...(last || {}), time: timeStr, voltage: val, value: last?.power ?? last?.value ?? null };
              if (last && last.time === timeStr) return [...prev.slice(0, -1), nextPoint];
              return [...prev.slice(-29), nextPoint];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pzemCurrent) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((p) => ({
              ...p,
              pzem: { ...p.pzem, current: val, lastUpdate: Date.now() },
            }));
            setPzemHistory((prev) => {
              const last = prev[prev.length - 1];
              const nextPoint = { ...(last || {}), time: timeStr, current: val, value: last?.power ?? last?.value ?? null };
              if (last && last.time === timeStr) return [...prev.slice(0, -1), nextPoint];
              return [...prev.slice(-29), nextPoint];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pzemPower) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((p) => ({
              ...p,
              pzem: { ...p.pzem, power: val, lastUpdate: Date.now() },
            }));
            setPzemHistory((prev) => {
              const last = prev[prev.length - 1];
              const nextPoint = { ...(last || {}), time: timeStr, power: val, value: val };
              if (last && last.time === timeStr) return [...prev.slice(0, -1), nextPoint];
              return [...prev.slice(-29), nextPoint];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pzemEnergy) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((p) => ({
              ...p,
              pzem: { ...p.pzem, energy: val, lastUpdate: Date.now() },
            }));
            setPzemHistory((prev) => {
              const last = prev[prev.length - 1];
              const nextPoint = { ...(last || {}), time: timeStr, energy: val, value: last?.power ?? last?.value ?? null };
              if (last && last.time === timeStr) return [...prev.slice(0, -1), nextPoint];
              return [...prev.slice(-29), nextPoint];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pzemFrequency) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((p) => ({
              ...p,
              pzem: { ...p.pzem, frequency: val, lastUpdate: Date.now() },
            }));
            setPzemHistory((prev) => {
              const last = prev[prev.length - 1];
              const nextPoint = { ...(last || {}), time: timeStr, frequency: val, value: last?.power ?? last?.value ?? null };
              if (last && last.time === timeStr) return [...prev.slice(0, -1), nextPoint];
              return [...prev.slice(-29), nextPoint];
            });
          }
        } else if (rxTopic === MQTT_TOPICS.pzemPf) {
          const val = parseFloat(payload);
          if (!isNaN(val)) {
            setSensorData((p) => ({
              ...p,
              pzem: { ...p.pzem, powerFactor: val, lastUpdate: Date.now() },
            }));
            setPzemHistory((prev) => {
              const last = prev[prev.length - 1];
              const nextPoint = { ...(last || {}), time: timeStr, powerFactor: val, value: last?.power ?? last?.value ?? null };
              if (last && last.time === timeStr) return [...prev.slice(0, -1), nextPoint];
              return [...prev.slice(-29), nextPoint];
            });
          }
        } else if (rxTopic.startsWith(MQTT_TOPICS.ledStatusPrefix)) {
          const ledId = mqttLedIdFromStatusTopic(rxTopic);
          if (ledId && Date.now() > (manualLockRef.current[ledId] || 0)) {
            const isOn = payload === "1" || payload.toUpperCase() === "ON";
            setLeds((prev) => ({ ...prev, [ledId]: isOn }));
          }
        }
      } catch (e) {
        pushBrokerLog({
          direction: "SYS",
          event: "HANDLER_ERROR",
          topic: rxTopic,
          payload: String(e?.message || e),
          level: "alert",
        });
        console.error("MQTT Error:", e);
      }
    };

    const options = {
      onSuccess: () => {
        pushBrokerLog({
          direction: "SYS",
          event: "CONNECTED",
          topic: `${broker.trim()}:${Number(port)}`,
          payload: `clientId=${clientId}`,
          level: "success",
        });
        console.log(`�o. Connected to MQTT Broker (${broker}:${port})`);
        setIsConnected(true);
        setConnecting(false);
        [
          MQTT_TOPICS.subSystem,
          MQTT_TOPICS.subSensor,
          MQTT_TOPICS.subActuatorStatus,
          MQTT_TOPICS.subRoom,
        ].forEach((topic) => {
          client.subscribe(topic);
          pushBrokerLog({
            direction: "SYS",
            event: "SUBSCRIBE",
            topic,
            payload: "qos=0",
            level: "system",
          });
        });
        const syncRequest = new window.Paho.MQTT.Message("1");
        syncRequest.destinationName = MQTT_TOPICS.systemRequest;
        pushBrokerLog({
          direction: "TX",
          event: "PUBLISH",
          topic: MQTT_TOPICS.systemRequest,
          payload: "1",
          qos: syncRequest.qos ?? 0,
          retained: Boolean(syncRequest.retained),
        });
        client.send(syncRequest);
      },
      onFailure: (err) => {
        pushBrokerLog({
          direction: "SYS",
          event: "CONNECT_FAILED",
          topic: `${broker.trim()}:${Number(port)}`,
          payload: err?.errorMessage || "Connection failed",
          level: "alert",
        });
        console.error("❌ MQTT Connect Failed:", err);
        cancelBatchedState();
        setIsConnected(false);
        setConnecting(false);
        setWokwiResponded(false);
        alert("Failed to connect to MQTT: " + err.errorMessage);
      },
      timeout: 5,
      useSSL,
    };

    if (username.trim()) options.userName = username.trim();
    if (password.trim()) options.password = password.trim();

    client.connect(options);
    mqttClientRef.current = client;
  }, [
    batchedSetters,
    broker,
    cancelBatchedState,
    isConnected,
    password,
    port,
    resetLiveData,
    setWokwiResponded,
    username,
  ]);

  useEffect(() => {
    const id = setInterval(() => setRoomClimateTick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => {
    cancelBatchedState();
    if (mqttClientRef.current?.isConnected?.()) {
      try { mqttClientRef.current.disconnect(); } catch {}
    }
  }, [cancelBatchedState]);

  const roomClimateWithFreshness = useMemo(() => {
    const now = Date.now();
    return Object.fromEntries(
      Object.entries(roomClimate).map(([roomId, data]) => {
        const history = roomHistory[roomId] || { temp: [], hum: [] };
        return [
          roomId,
          {
            ...detectRoomData(data, now),
            tempHistory: history.temp,
            humHistory: history.hum,
          },
        ];
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomClimate, roomHistory, roomClimateTick]);

  const sensorDataWithFreshness = useMemo(() => {
    const now = Date.now();
    return {
      ...sensorData,
      outdoorPm: detectOutdoorPm(sensorData.outdoorPm || {}, now),
      pzem: detectPzem(sensorData.pzem || {}, now),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sensorData, roomClimateTick]);

  const sensorDataWithRooms = useMemo(
    () => ({ ...sensorDataWithFreshness, rooms: roomClimateWithFreshness }),
    [sensorDataWithFreshness, roomClimateWithFreshness],
  );

  useEffect(() => {
    const issues = evaluateSensorAlerts(sensorDataWithRooms);
    const next = new Map();
    const now = new Date();
    const newLogs = [];

    issues.forEach((issue) => {
      next.set(issue.key, issue.level);
      if (alertStateRef.current.get(issue.key) === issue.level) return;
      alertSeqRef.current += 1;
      newLogs.push({
        id: `${issue.key}-${now.getTime()}`,
        time: alertTime(now),
        timeSec: alertTimeSec(now),
        date: alertDateFmt.format(now),
        fullTime: alertFullFmt.format(now),
        level: issue.level,
        category: issue.category,
        roomId: issue.roomId,
        device: issue.device,
        message: issue.message,
        detail: issue.detail,
        reading: issue.reading,
        customPos: issue.customPos,
        total: alertSeqRef.current,
        source: "threshold",
        createdAt: now.getTime(),
        acknowledged: false,
        acknowledgedAt: null,
      });
    });

    alertStateRef.current = next;

    if (newLogs.length) {
      setAlertLogs((prev) => mergeAlertLogs([...newLogs].reverse(), prev));
      newLogs.forEach(publishAlert);
      if (isSupabaseConfigured) {
        const ids = newLogs.map((log) => log.id);
        ids.forEach((id) => pendingAlertIdsRef.current.add(id));
        insertAlertLogs(newLogs).finally(() => {
          ids.forEach((id) => pendingAlertIdsRef.current.delete(id));
        });
      }
    }
  }, [sensorDataWithRooms, publishAlert]);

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
    sensorData: sensorDataWithRooms,
    roomClimate: roomClimateWithFreshness,
    tempHistory,
    humHistory,
    gasHistory,
    pmHistory,
    pzemHistory,
    alertLogs,
    acknowledgeAlerts,
    deleteAlertLog,
    systemInfo,
    toggleLED,
    toggleMQTTConnection,
  };
}
