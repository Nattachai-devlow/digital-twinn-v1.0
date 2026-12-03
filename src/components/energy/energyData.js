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

export function normalizePzemReading(input = {}) {
  const voltage = roundTo(clamp(Number(input.voltage ?? 220), 80, 260), 1);
  const current = roundTo(clamp(Number(input.current ?? 0), 0, 10), 3);
  const powerFactor = roundTo(
    clamp(Number(input.powerFactor ?? input.pf ?? 0.97), 0, 1),
    2
  );
  const rawPower = Number(input.power);
  const power = roundTo(
    Number.isFinite(rawPower)
      ? clamp(rawPower, 0, 2300)
      : clamp(voltage * current * powerFactor, 0, 2300),
    1
  );
  const energy = roundTo(
    clamp(Number(input.energy ?? input.energyKwh ?? 0), 0, 9999.99),
    3
  );
  const frequency = roundTo(clamp(Number(input.frequency ?? 50), 45, 65), 1);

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
  const pzem = normalizePzemReading(
    input || {
      voltage: 220.4,
      current: 3.18,
      power: 682.7,
      energy: 18.632,
      frequency: 50,
      powerFactor: 0.97,
    }
  );

  return {
    source: "PZEM-004T v3 / TEMPLATE",
    syncedAt: "12:04:36",
    ctRating: 10,
    pzem,
    devices: buildDevices(),
  };
}

export function buildEnergySeries(snapshot, count = 18) {
  const basePower = snapshot?.pzem?.power || 682.7;
  const now = Date.now();
  return Array.from({ length: count }, (_, index) => {
    const step = count - index;
    const date = new Date(now - step * 60000);
    const time = `${String(date.getHours()).padStart(2, "0")}:${String(
      date.getMinutes()
    ).padStart(2, "0")}`;
    const wave = Math.sin(index * 0.62) * 24 + Math.sin(index * 0.21) * 13;
    return {
      time,
      ac: roundTo(Math.max(0, basePower + wave), 1),
    };
  });
}

export function formatNumber(value, digits = 1) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(digits) : "--";
}
