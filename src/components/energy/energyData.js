import { ROOM_DEVICES, ROOMS } from "../overview/floorPlanData";

export const ENERGY_COLORS = {
  ac: "#f59e0b",
  cabinet: "#e11d2e",
  dc: "#38bdf8",
  load: "#10b981",
  sensor: "#06b6d4",
};

export const PZEM_LIMITS = {
  voltage: { min: 80, max: 260, digits: 1, unit: "V" },
  current: { min: 0, max: 10, digits: 3, unit: "A" },
  power: { min: 0, max: 2300, digits: 1, unit: "W" },
  energy: { min: 0, max: 9999.99, digits: 3, unit: "kWh" },
  frequency: { min: 45, max: 65, digits: 1, unit: "Hz" },
  powerFactor: { min: 0, max: 1, digits: 2, unit: "PF" },
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value, digits) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function finiteOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function normalizeField(raw, limit) {
  const n = finiteOrNull(raw);
  return n === null ? null : roundTo(clamp(n, limit.min, limit.max), limit.digits);
}

export function normalizePzemReading(input = {}) {
  const voltage = normalizeField(input.voltage, PZEM_LIMITS.voltage);
  const current = normalizeField(input.current, PZEM_LIMITS.current);
  const powerFactor = normalizeField(
    input.powerFactor ?? input.pf,
    PZEM_LIMITS.powerFactor
  );
  const rawPower = finiteOrNull(input.power);
  const power =
    rawPower !== null
      ? normalizeField(rawPower, PZEM_LIMITS.power)
      : voltage !== null && current !== null && powerFactor !== null
        ? normalizeField(voltage * current * powerFactor, PZEM_LIMITS.power)
        : null;
  const energy = normalizeField(
    input.energy ?? input.energyKwh,
    PZEM_LIMITS.energy
  );
  const frequency = normalizeField(input.frequency, PZEM_LIMITS.frequency);

  return { voltage, current, power, energy, frequency, powerFactor };
}

function buildDevices() {
  return ROOMS.filter(
    (room) => !room.unmonitored && Array.isArray(ROOM_DEVICES[room.id])
  ).flatMap((room) =>
    ROOM_DEVICES[room.id].map((device) => ({
      id: `${room.id}:${device.id}`,
      roomId: room.id,
      roomName: room.name,
      label: device.label,
      kind: device.kind,
      code: device.id.startsWith("led")
        ? `L${device.id.replace("led", "")}`
        : device.id.toUpperCase().slice(0, 6),
      color: device.kind === "actuator" ? ENERGY_COLORS.ac : ENERGY_COLORS.sensor,
    }))
  );
}

export function getEnergySnapshot(input) {
  const hasData = Boolean(input?.hasData);
  const pzem = hasData
    ? normalizePzemReading(input || {})
    : normalizePzemReading({});
  const syncedAt =
    hasData && input?.lastUpdate
      ? new Date(input.lastUpdate).toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : null;

  return {
    source: "PZEM-004T v3",
    syncedAt,
    hasData,
    ctRating: 10,
    pzem,
    devices: buildDevices(),
  };
}

export function buildEnergySeries(pzemHistory, count = 18) {
  const rows = (pzemHistory || [])
    .map((row) => ({
      time: row.time,
      ac: finiteOrNull(row.value),
    }))
    .filter((row) => row.ac !== null);
  return rows.slice(-count);
}

export function formatNumber(value, digits = 1) {
  const numeric = finiteOrNull(value);
  return numeric === null ? "No data" : numeric.toFixed(digits);
}
