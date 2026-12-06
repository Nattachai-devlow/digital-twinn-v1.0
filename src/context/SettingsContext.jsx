import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export const ACCENT_THEMES = [
  { id: "red", name: { en: "Crimson Red", th: "แดงคริมสัน" }, main: "#e11d2e", light: "#ff4d5a", dark: "#8b0f1c", rgb: "225, 29, 46" },
  { id: "orange", name: { en: "Deep Orange", th: "ส้มเข้ม" }, main: "#ea580c", light: "#fb923c", dark: "#9a3412", rgb: "234, 88, 12" },
  { id: "green", name: { en: "Emerald Green", th: "เขียวมรกต" }, main: "#10b981", light: "#34d399", dark: "#065f46", rgb: "16, 185, 129" },
  { id: "mono", name: { en: "Mono White", th: "ขาวดำ" }, main: "#e4e4e7", light: "#ffffff", dark: "#71717a", rgb: "228, 228, 231" },
  { id: "purple", name: { en: "Deep Purple", th: "ม่วงเข้ม" }, main: "#9333ea", light: "#c084fc", dark: "#581c87", rgb: "147, 51, 234" },
];

const DICT = {
  en: {
    overview: "Overview", security: "Security", incidents: "Incidents", energy: "Energy", setting: "Setting",
    networkConfig: "Network Configuration", mqttConfig: "MQTT Config", system: "System",
    language: "Language", themeColor: "Theme Color", thai: "Thai", english: "English",
    systemSettings: "System Settings", close: "Close",
    outdoorAir: "OUTDOOR AIR QUALITY", totalEvents: "TOTAL EVENTS", alerts: "ALERTS", warnings: "WARNINGS",
    alertRadar: "ALERT RADAR", logs: "LOGS", alert: "ALERT", warn: "WARN", total: "TOTAL",
    deviceEventTotals: "DEVICE EVENT TOTALS", alertLocationMonitor: "ALERT LOCATION MONITOR",
    events: "EVENTS", expand: "Expand", closeEsc: "Close (Esc)",
    acknowledge: "Acknowledge", clearAll: "Delete all", cancel: "Cancel",
    clearAlertLog: "Clear Alert Log",
    confirmClearAlerts: "Delete all alert logs? This cannot be undone.",
    retention1d: "Logs kept for 1 day",
    energyFlow: "ENERGY FLOW", openFullEnergy: "Open full energy dashboard",
    roomZones: "ROOM ZONES", dragRotateClick: "Drag to rotate • Click room to highlight",
    voltage: "VOLTAGE", current: "CURRENT", power: "POWER", energyKwh: "ENERGY",
    digitalTwin: "DIGITAL TWIN · 3D PREVIEW", envTelemetry: "ENVIRONMENT TELEMETRY",
    roomClimateDetail: "ROOM CLIMATE DETAIL",
  },
  th: {
    overview: "ภาพรวม", security: "Security", incidents: "เหตุการณ์", energy: "พลังงาน", setting: "ตั้งค่า",
    networkConfig: "ตั้งค่าเครือข่าย", mqttConfig: "ตั้งค่า MQTT", system: "ระบบ",
    language: "ภาษา", themeColor: "สีธีม", thai: "ไทย", english: "อังกฤษ",
    systemSettings: "ตั้งค่าระบบ", close: "ปิด",
    outdoorAir: "คุณภาพอากาศภายนอก", totalEvents: "เหตุการณ์ทั้งหมด", alerts: "แจ้งเตือน", warnings: "คำเตือน",
    alertRadar: "เรดาร์แจ้งเตือน", logs: "รายการ", alert: "แจ้งเตือน", warn: "เตือน", total: "ทั้งหมด",
    deviceEventTotals: "จำนวนเหตุการณ์ตามอุปกรณ์", alertLocationMonitor: "จอมอนิเตอร์ตำแหน่งแจ้งเตือน",
    events: "เหตุการณ์", expand: "ขยาย", closeEsc: "ปิด (Esc)",
    acknowledge: "รับทราบ", clearAll: "ลบทั้งหมด", cancel: "ยกเลิก",
    clearAlertLog: "ล้าง Alert Log",
    confirmClearAlerts: "ลบ alert log ทั้งหมดหรือไม่? การลบไม่สามารถย้อนกลับได้",
    retention1d: "เก็บ log ย้อนหลัง 1 วัน",
    energyFlow: "การไหลของพลังงาน", openFullEnergy: "เปิดแดชบอร์ดพลังงานแบบเต็ม",
    roomZones: "โซนห้อง", dragRotateClick: "ลากเพื่อหมุน • คลิกห้องเพื่อไฮไลต์",
    voltage: "แรงดัน", current: "กระแส", power: "กำลังไฟ", energyKwh: "พลังงานสะสม",
    digitalTwin: "ดิจิทัลทวิน · พรีวิว 3D", envTelemetry: "ข้อมูลสิ่งแวดล้อม",
    roomClimateDetail: "รายละเอียดสภาพอากาศรายห้อง",
  },
};

const SettingsContext = createContext(null);

const hexToRgb = (hex) => {
  const h = String(hex || "").replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  if (!Number.isFinite(n)) return "255, 255, 255";
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

export function SettingsProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem("app.lang") || "en");
  const [accentId, setAccentId] = useState(() => localStorage.getItem("app.accent") || "red");

  const accent = useMemo(() => ACCENT_THEMES.find((a) => a.id === accentId) || ACCENT_THEMES[0], [accentId]);

  useEffect(() => { localStorage.setItem("app.lang", language); }, [language]);
  useEffect(() => { localStorage.setItem("app.accent", accent.id); }, [accent]);

  useEffect(() => {
    const r = document.documentElement;
    r.style.setProperty("--accent", accent.main);
    r.style.setProperty("--accent-light", accent.light);
    r.style.setProperty("--accent-dark", accent.dark);
    r.style.setProperty("--accent-rgb", accent.rgb);
    r.style.setProperty("--accent-light-rgb", hexToRgb(accent.light));
    r.style.setProperty("--accent-dark-rgb", hexToRgb(accent.dark));
  }, [accent]);

  const value = useMemo(() => {
    const t = (key) => (DICT[language] && DICT[language][key]) || DICT.en[key] || key;
    return { language, setLanguage, accentId, setAccentId, accent, accents: ACCENT_THEMES, t };
  }, [language, accentId, accent]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
