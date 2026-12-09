// src/config/mqttConfig.js

const env = (key, fallback = "") => {
  const v = process.env[key];
  return v === undefined || v === null || String(v).trim() === ""
    ? fallback
    : String(v).trim();
};

const num = (key, fallback) => {
  const n = Number(env(key, String(fallback)));
  return Number.isFinite(n) ? n : fallback;
};

// Time without a message before a sensor is treated as "No data".
export const SENSOR_STALE_MS = num("REACT_APP_SENSOR_STALE_MS", 15000);

export const MQTT_CONFIG = {
  broker: env("REACT_APP_MQTT_BROKER", "192.168.80.128"),
  port: num("REACT_APP_MQTT_PORT", 9001),
  username: env("REACT_APP_MQTT_USERNAME", "admin"),
  password: env("REACT_APP_MQTT_PASSWORD", "JuniorG4me@PRM"),
  clientPrefix: env("REACT_APP_MQTT_CLIENT_PREFIX", "react_smartroom_"),
};

export const MQTT_TOPICS = {
  systemInfo: env("REACT_APP_MQTT_TOPIC_SYSTEM_INFO", "home/system/info"),
  systemRequest: env(
    "REACT_APP_MQTT_TOPIC_SYSTEM_REQUEST",
    "home/system/request",
  ),
  alert: env("REACT_APP_MQTT_TOPIC_ALERT", "home/system/alert"),
  temp: env("REACT_APP_MQTT_TOPIC_TEMP", "home/sensor/temp"),
  humidity: env("REACT_APP_MQTT_TOPIC_HUMIDITY", "home/sensor/humidity"),
  tempMaster: env(
    "REACT_APP_MQTT_TOPIC_TEMP_MASTER",
    "home/room/master/sensor/dht22/temp",
  ),
  humidMaster: env(
    "REACT_APP_MQTT_TOPIC_HUMID_MASTER",
    "home/room/master/sensor/dht22/humidity",
  ),
  tempBath: env(
    "REACT_APP_MQTT_TOPIC_TEMP_BATH",
    "home/room/bath/sensor/dht22/temp",
  ),
  humidBath: env(
    "REACT_APP_MQTT_TOPIC_HUMID_BATH",
    "home/room/bath/sensor/dht22/humidity",
  ),
  tempKitchen: env(
    "REACT_APP_MQTT_TOPIC_TEMP_KITCHEN",
    "home/room/kitchen/sensor/dht22/temp",
  ),
  humidKitchen: env(
    "REACT_APP_MQTT_TOPIC_HUMID_KITCHEN",
    "home/room/kitchen/sensor/dht22/humidity",
  ),
  tempLiving: env(
    "REACT_APP_MQTT_TOPIC_TEMP_LIVING",
    "home/room/living/sensor/dht22/temp",
  ),
  humidLiving: env(
    "REACT_APP_MQTT_TOPIC_HUMID_LIVING",
    "home/room/living/sensor/dht22/humidity",
  ),
  distance: env("REACT_APP_MQTT_TOPIC_DISTANCE", "home/sensor/distance"),
  gas: env("REACT_APP_MQTT_TOPIC_GAS", "home/sensor/gas"),
  pm1: env("REACT_APP_MQTT_TOPIC_PM1", "home/sensor/pm1"),
  pm25: env("REACT_APP_MQTT_TOPIC_PM25", "home/sensor/pm25"),
  pm10: env("REACT_APP_MQTT_TOPIC_PM10", "home/sensor/pm10"),
  pzem: env("REACT_APP_MQTT_TOPIC_PZEM", "home/sensor/pzem"),
  pzemVoltage: env(
    "REACT_APP_MQTT_TOPIC_PZEM_VOLTAGE",
    "home/sensor/pzem/voltage",
  ),
  pzemCurrent: env(
    "REACT_APP_MQTT_TOPIC_PZEM_CURRENT",
    "home/sensor/pzem/current",
  ),
  pzemPower: env("REACT_APP_MQTT_TOPIC_PZEM_POWER", "home/sensor/pzem/power"),
  pzemEnergy: env(
    "REACT_APP_MQTT_TOPIC_PZEM_ENERGY",
    "home/sensor/pzem/energy",
  ),
  pzemFrequency: env(
    "REACT_APP_MQTT_TOPIC_PZEM_FREQUENCY",
    "home/sensor/pzem/frequency",
  ),
  pzemPf: env("REACT_APP_MQTT_TOPIC_PZEM_PF", "home/sensor/pzem/pf"),
  ledStatusPrefix: env(
    "REACT_APP_MQTT_TOPIC_LED_STATUS_PREFIX",
    "home/actuator/status/led",
  ),
  ledControlPrefix: env(
    "REACT_APP_MQTT_TOPIC_LED_CONTROL_PREFIX",
    "home/actuator/control/led",
  ),
  subSystem: env("REACT_APP_MQTT_SUB_SYSTEM", "home/system/#"),
  subSensor: env("REACT_APP_MQTT_SUB_SENSOR", "home/sensor/#"),
  subActuatorStatus: env(
    "REACT_APP_MQTT_SUB_ACTUATOR_STATUS",
    "home/actuator/status/#",
  ),
  subRoom: env("REACT_APP_MQTT_SUB_ROOM", "home/room/#"),
};

export const mqttLedControlTopic = (id) =>
  `${MQTT_TOPICS.ledControlPrefix}/${id}`;
export const mqttLedIdFromStatusTopic = (topic) =>
  topic.startsWith(MQTT_TOPICS.ledStatusPrefix)
    ? topic.slice(MQTT_TOPICS.ledStatusPrefix.length).replace(/^\//, "")
    : null;

export const MQTT_TOPIC_LIST = [
  {
    key: "broker",
    label: "Broker",
    topic: `${MQTT_CONFIG.broker}:${MQTT_CONFIG.port}`,
    dir: "config",
  },
  {
    key: "systemInfo",
    label: "System info",
    topic: MQTT_TOPICS.systemInfo,
    dir: "sub",
  },
  {
    key: "systemRequest",
    label: "System sync request",
    topic: MQTT_TOPICS.systemRequest,
    dir: "pub",
  },
  {
    key: "alert",
    label: "Alert log (published)",
    topic: MQTT_TOPICS.alert,
    dir: "pub",
  },
  {
    key: "temp",
    label: "Temperature (legacy)",
    topic: MQTT_TOPICS.temp,
    dir: "sub",
  },
  {
    key: "humidity",
    label: "Humidity (legacy)",
    topic: MQTT_TOPICS.humidity,
    dir: "sub",
  },
  {
    key: "tempMaster",
    label: "Bedroom temp (DHT22)",
    topic: MQTT_TOPICS.tempMaster,
    dir: "sub",
  },
  {
    key: "humidMaster",
    label: "Bedroom humidity (DHT22)",
    topic: MQTT_TOPICS.humidMaster,
    dir: "sub",
  },
  {
    key: "tempBath",
    label: "Bathroom temp (DHT22)",
    topic: MQTT_TOPICS.tempBath,
    dir: "sub",
  },
  {
    key: "humidBath",
    label: "Bathroom humidity (DHT22)",
    topic: MQTT_TOPICS.humidBath,
    dir: "sub",
  },
  {
    key: "tempKitchen",
    label: "Kitchen temp (DHT22)",
    topic: MQTT_TOPICS.tempKitchen,
    dir: "sub",
  },
  {
    key: "humidKitchen",
    label: "Kitchen humidity (DHT22)",
    topic: MQTT_TOPICS.humidKitchen,
    dir: "sub",
  },
  {
    key: "tempLiving",
    label: "Living temp (DHT22)",
    topic: MQTT_TOPICS.tempLiving,
    dir: "sub",
  },
  {
    key: "humidLiving",
    label: "Living humidity (DHT22)",
    topic: MQTT_TOPICS.humidLiving,
    dir: "sub",
  },
  {
    key: "distance",
    label: "Ultrasonic distance",
    topic: MQTT_TOPICS.distance,
    dir: "sub",
  },
  { key: "gas", label: "MQ-2 gas/smoke", topic: MQTT_TOPICS.gas, dir: "sub" },
  {
    key: "pm1",
    label: "PM1.0 outdoor (PMS5003)",
    topic: MQTT_TOPICS.pm1,
    dir: "sub",
  },
  {
    key: "pm25",
    label: "PM2.5 outdoor (PMS5003)",
    topic: MQTT_TOPICS.pm25,
    dir: "sub",
  },
  {
    key: "pm10",
    label: "PM10 outdoor (PMS5003)",
    topic: MQTT_TOPICS.pm10,
    dir: "sub",
  },
  {
    key: "pzem",
    label: "PZEM-004T (JSON)",
    topic: MQTT_TOPICS.pzem,
    dir: "sub",
  },
  {
    key: "pzemVoltage",
    label: "PZEM voltage",
    topic: MQTT_TOPICS.pzemVoltage,
    dir: "sub",
  },
  {
    key: "pzemCurrent",
    label: "PZEM current",
    topic: MQTT_TOPICS.pzemCurrent,
    dir: "sub",
  },
  {
    key: "pzemPower",
    label: "PZEM power",
    topic: MQTT_TOPICS.pzemPower,
    dir: "sub",
  },
  {
    key: "pzemEnergy",
    label: "PZEM energy",
    topic: MQTT_TOPICS.pzemEnergy,
    dir: "sub",
  },
  {
    key: "pzemFrequency",
    label: "PZEM frequency",
    topic: MQTT_TOPICS.pzemFrequency,
    dir: "sub",
  },
  {
    key: "pzemPf",
    label: "PZEM power factor",
    topic: MQTT_TOPICS.pzemPf,
    dir: "sub",
  },
  {
    key: "ledStatus",
    label: "LED status",
    topic: `${MQTT_TOPICS.ledStatusPrefix}/<id>`,
    dir: "sub",
  },
  {
    key: "ledControl",
    label: "LED control",
    topic: `${MQTT_TOPICS.ledControlPrefix}/<id>`,
    dir: "pub",
  },
];
