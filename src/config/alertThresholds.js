// เกณฑ์แจ้งเตือนของแต่ละเซนเซอร์ (ใช้ค่าเดียวกับที่แสดงใน UI)
import { ROOMS, ROOM_CLIMATE } from "../components/overview/floorPlanData";

const toNum = (v) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

const roomName = (id) => ROOMS.find((r) => r.id === id)?.name || "Room";

export const SENSOR_THRESHOLDS = {
  dht22: {
    temp: { warnMargin: 0, alertMargin: 3, unit: "°C" },
    humidity: { warnMargin: 0, alertMargin: 10, unit: "%" },
  },
  pms5003: {
    pm1: { warn: 35, alert: 75, unit: "µg/m³" },
    pm25: { warn: 50, alert: 100, unit: "µg/m³" },
    pm10: { warn: 100, alert: 150, unit: "µg/m³" },
  },
  pzem004t: {
    voltage: { warnLow: 200, warnHigh: 240, alertLow: 180, alertHigh: 260, unit: "V" },
    current: { warn: 10, alert: 16, unit: "A" },
    power: { warn: 1500, alert: 2500, unit: "W" },
  },
  mq2: { warn: 600, alert: 1000, unit: "ppm" },
};

function rangeLevel(v, min, max, alertMargin) {
  if (v === null) return null;
  if (v <= min - alertMargin || v >= max + alertMargin) return "alert";
  if (v < min || v > max) return "warn";
  return null;
}

function highLevel(v, warn, alert) {
  if (v === null) return null;
  if (v >= alert) return "alert";
  if (v >= warn) return "warn";
  return null;
}

function bandLevel(v, rule) {
  if (v === null) return null;
  if (v <= rule.alertLow || v >= rule.alertHigh) return "alert";
  if (v <= rule.warnLow || v >= rule.warnHigh) return "warn";
  return null;
}

export function evaluateSensorAlerts(sensorData) {
  const issues = [];

  Object.entries(ROOM_CLIMATE).forEach(([roomId, climate]) => {
    const live = sensorData?.rooms?.[roomId];
    if (!live?.hasData) return;
    const name = roomName(roomId);
    const [tMin, tMax] = climate.tempRange;
    const [hMin, hMax] = climate.humRange;

    const temp = toNum(live.temp);
    const tempLevel = rangeLevel(
      temp,
      tMin,
      tMax,
      SENSOR_THRESHOLDS.dht22.temp.alertMargin
    );
    if (tempLevel) {
      issues.push({
        key: `dht22:${roomId}:temp`,
        level: tempLevel,
        category: "temp",
        roomId,
        device: `DHT22 - ${name}`,
        message: `${name} temperature ${temp.toFixed(1)}°C`,
        detail: `DHT22 temperature is outside comfort range ${tMin}–${tMax}°C.`,
        reading: `${temp.toFixed(1)}°C`,
      });
    }

    const hum = toNum(live.humidity);
    const humLevel = rangeLevel(
      hum,
      hMin,
      hMax,
      SENSOR_THRESHOLDS.dht22.humidity.alertMargin
    );
    if (humLevel) {
      issues.push({
        key: `dht22:${roomId}:hum`,
        level: humLevel,
        category: "hum",
        roomId,
        device: `DHT22 - ${name}`,
        message: `${name} humidity ${hum.toFixed(0)}%`,
        detail: `DHT22 humidity is outside normal range ${hMin}–${hMax}%.`,
        reading: `${hum.toFixed(0)}%`,
      });
    }
  });

  const pm = sensorData?.outdoorPm;
  if (pm?.hasData) {
    const rules = SENSOR_THRESHOLDS.pms5003;
    [
      { field: "pm1", label: "PM1.0" },
      { field: "pm25", label: "PM2.5" },
      { field: "pm10", label: "PM10" },
    ].forEach(({ field, label }) => {
      const value = toNum(pm[field]);
      const level = highLevel(value, rules[field].warn, rules[field].alert);
      if (!level) return;
      issues.push({
        key: `pms5003:${field}`,
        level,
        category: "pm",
        roomId: null,
        device: "PMS5003",
        message: `Outdoor ${label} ${value} ${rules[field].unit}`,
        detail: `PMS5003 ${label} above threshold (warn ${rules[field].warn}, alert ${rules[field].alert}).`,
        reading: `${value} ${rules[field].unit}`,
        customPos: [-6.8, 0.12, -3.2],
      });
    });
  }

  const pzem = sensorData?.pzem;
  if (pzem?.hasData) {
    const rules = SENSOR_THRESHOLDS.pzem004t;

    const voltage = toNum(pzem.voltage);
    const voltageLevel = bandLevel(voltage, rules.voltage);
    if (voltageLevel) {
      issues.push({
        key: "pzem004t:voltage",
        level: voltageLevel,
        category: "power",
        roomId: "kitchen",
        device: "PZEM-004T",
        message: `AC voltage ${voltage.toFixed(1)} V`,
        detail: `Mains voltage outside safe band (warn 200–240 V, alert 180–260 V).`,
        reading: `${voltage.toFixed(1)} V`,
      });
    }

    const current = toNum(pzem.current);
    const currentLevel = highLevel(current, rules.current.warn, rules.current.alert);
    if (currentLevel) {
      issues.push({
        key: "pzem004t:current",
        level: currentLevel,
        category: "power",
        roomId: "kitchen",
        device: "PZEM-004T",
        message: `AC current ${current.toFixed(2)} A`,
        detail: `Load current above threshold (warn ${rules.current.warn} A, alert ${rules.current.alert} A).`,
        reading: `${current.toFixed(2)} A`,
      });
    }

    const power = toNum(pzem.power);
    const powerLevel = highLevel(power, rules.power.warn, rules.power.alert);
    if (powerLevel) {
      issues.push({
        key: "pzem004t:power",
        level: powerLevel,
        category: "power",
        roomId: "kitchen",
        device: "PZEM-004T",
        message: `AC power ${Math.round(power)} W`,
        detail: `AC load above threshold (warn ${rules.power.warn} W, alert ${rules.power.alert} W).`,
        reading: `${Math.round(power)} W`,
      });
    }
  }

  const gas = toNum(sensorData?.mq2?.ppm);
  const gasLevel = highLevel(gas, SENSOR_THRESHOLDS.mq2.warn, SENSOR_THRESHOLDS.mq2.alert);
  if (gasLevel) {
    issues.push({
      key: "mq2:gas",
      level: gasLevel,
      category: "gas",
      roomId: "kitchen",
      device: "MQ-2 - Kitchen",
      message: `Gas/smoke ${Math.round(gas)} ppm`,
      detail: `MQ-2 combustible gas/smoke above threshold (warn ${SENSOR_THRESHOLDS.mq2.warn}, alert ${SENSOR_THRESHOLDS.mq2.alert} ppm).`,
      reading: `${Math.round(gas)} ppm`,
    });
  }

  return issues;
}
