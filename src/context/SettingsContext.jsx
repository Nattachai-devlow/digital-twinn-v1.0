import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export const ACCENT_THEMES = [
  { id: "red", name: { en: "Crimson Red", th: "à¹à¸”à¸‡à¸„à¸£à¸´à¸¡à¸ªà¸±à¸™" }, main: "#e11d2e", light: "#ff4d5a", dark: "#8b0f1c", rgb: "225, 29, 46" },
  { id: "orange", name: { en: "Deep Orange", th: "à¸ªà¹‰à¸¡à¹€à¸‚à¹‰à¸¡" }, main: "#ea580c", light: "#fb923c", dark: "#9a3412", rgb: "234, 88, 12" },
  { id: "green", name: { en: "Emerald Green", th: "à¹€à¸‚à¸µà¸¢à¸§à¸¡à¸£à¸à¸•" }, main: "#10b981", light: "#34d399", dark: "#065f46", rgb: "16, 185, 129" },
  { id: "mono", name: { en: "Mono White", th: "à¸‚à¸²à¸§à¸”à¸³" }, main: "#e4e4e7", light: "#ffffff", dark: "#71717a", rgb: "228, 228, 231" },
  { id: "purple", name: { en: "Deep Purple", th: "à¸¡à¹ˆà¸§à¸‡à¹€à¸‚à¹‰à¸¡" }, main: "#9333ea", light: "#c084fc", dark: "#581c87", rgb: "147, 51, 234" },
];

const DICT = {
  en: {
    overview: "Overview", security: "Security", incidents: "Incidents", energy: "Energy", setting: "Setting",mqttConfig: "MQTT Config", system: "System",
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
    roomZones: "ROOM ZONES", dragRotateClick: "Drag to rotate â€¢ Click room to highlight",
    voltage: "VOLTAGE", current: "CURRENT", power: "POWER", energyKwh: "ENERGY",
    digitalTwin: "DIGITAL TWIN Â· 3D PREVIEW", envTelemetry: "ENVIRONMENT TELEMETRY",
    roomClimateDetail: "ROOM CLIMATE DETAIL",
  },
  th: {
    overview: "à¸ à¸²à¸žà¸£à¸§à¸¡", security: "Security", incidents: "à¹€à¸«à¸•à¸¸à¸à¸²à¸£à¸“à¹Œ", energy: "à¸žà¸¥à¸±à¸‡à¸‡à¸²à¸™", setting: "à¸•à¸±à¹‰à¸‡à¸„à¹ˆà¸²",mqttConfig: "à¸•à¸±à¹‰à¸‡à¸„à¹ˆà¸² MQTT", system: "à¸£à¸°à¸šà¸š",
    language: "à¸ à¸²à¸©à¸²", themeColor: "à¸ªà¸µà¸˜à¸µà¸¡", thai: "à¹„à¸—à¸¢", english: "à¸­à¸±à¸‡à¸à¸¤à¸©",
    systemSettings: "à¸•à¸±à¹‰à¸‡à¸„à¹ˆà¸²à¸£à¸°à¸šà¸š", close: "à¸›à¸´à¸”",
    outdoorAir: "à¸„à¸¸à¸“à¸ à¸²à¸žà¸­à¸²à¸à¸²à¸¨à¸ à¸²à¸¢à¸™à¸­à¸", totalEvents: "à¹€à¸«à¸•à¸¸à¸à¸²à¸£à¸“à¹Œà¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”", alerts: "à¹à¸ˆà¹‰à¸‡à¹€à¸•à¸·à¸­à¸™", warnings: "à¸„à¸³à¹€à¸•à¸·à¸­à¸™",
    alertRadar: "à¹€à¸£à¸”à¸²à¸£à¹Œà¹à¸ˆà¹‰à¸‡à¹€à¸•à¸·à¸­à¸™", logs: "à¸£à¸²à¸¢à¸à¸²à¸£", alert: "à¹à¸ˆà¹‰à¸‡à¹€à¸•à¸·à¸­à¸™", warn: "à¹€à¸•à¸·à¸­à¸™", total: "à¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”",
    deviceEventTotals: "à¸ˆà¸³à¸™à¸§à¸™à¹€à¸«à¸•à¸¸à¸à¸²à¸£à¸“à¹Œà¸•à¸²à¸¡à¸­à¸¸à¸›à¸à¸£à¸“à¹Œ", alertLocationMonitor: "à¸ˆà¸­à¸¡à¸­à¸™à¸´à¹€à¸•à¸­à¸£à¹Œà¸•à¸³à¹à¸«à¸™à¹ˆà¸‡à¹à¸ˆà¹‰à¸‡à¹€à¸•à¸·à¸­à¸™",
    events: "à¹€à¸«à¸•à¸¸à¸à¸²à¸£à¸“à¹Œ", expand: "à¸‚à¸¢à¸²à¸¢", closeEsc: "à¸›à¸´à¸” (Esc)",
    acknowledge: "à¸£à¸±à¸šà¸—à¸£à¸²à¸š", clearAll: "à¸¥à¸šà¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”", cancel: "à¸¢à¸à¹€à¸¥à¸´à¸",
    clearAlertLog: "à¸¥à¹‰à¸²à¸‡ Alert Log",
    confirmClearAlerts: "à¸¥à¸š alert log à¸—à¸±à¹‰à¸‡à¸«à¸¡à¸”à¸«à¸£à¸·à¸­à¹„à¸¡à¹ˆ? à¸à¸²à¸£à¸¥à¸šà¹„à¸¡à¹ˆà¸ªà¸²à¸¡à¸²à¸£à¸–à¸¢à¹‰à¸­à¸™à¸à¸¥à¸±à¸šà¹„à¸”à¹‰",
    retention1d: "à¹€à¸à¹‡à¸š log à¸¢à¹‰à¸­à¸™à¸«à¸¥à¸±à¸‡ 1 à¸§à¸±à¸™",
    energyFlow: "à¸à¸²à¸£à¹„à¸«à¸¥à¸‚à¸­à¸‡à¸žà¸¥à¸±à¸‡à¸‡à¸²à¸™", openFullEnergy: "à¹€à¸›à¸´à¸”à¹à¸”à¸Šà¸šà¸­à¸£à¹Œà¸”à¸žà¸¥à¸±à¸‡à¸‡à¸²à¸™à¹à¸šà¸šà¹€à¸•à¹‡à¸¡",
    roomZones: "à¹‚à¸‹à¸™à¸«à¹‰à¸­à¸‡", dragRotateClick: "à¸¥à¸²à¸à¹€à¸žà¸·à¹ˆà¸­à¸«à¸¡à¸¸à¸™ â€¢ à¸„à¸¥à¸´à¸à¸«à¹‰à¸­à¸‡à¹€à¸žà¸·à¹ˆà¸­à¹„à¸®à¹„à¸¥à¸•à¹Œ",
    voltage: "à¹à¸£à¸‡à¸”à¸±à¸™", current: "à¸à¸£à¸°à¹à¸ª", power: "à¸à¸³à¸¥à¸±à¸‡à¹„à¸Ÿ", energyKwh: "à¸žà¸¥à¸±à¸‡à¸‡à¸²à¸™à¸ªà¸°à¸ªà¸¡",
    digitalTwin: "à¸”à¸´à¸ˆà¸´à¸—à¸±à¸¥à¸—à¸§à¸´à¸™ Â· à¸žà¸£à¸µà¸§à¸´à¸§ 3D", envTelemetry: "à¸‚à¹‰à¸­à¸¡à¸¹à¸¥à¸ªà¸´à¹ˆà¸‡à¹à¸§à¸”à¸¥à¹‰à¸­à¸¡",
    roomClimateDetail: "à¸£à¸²à¸¢à¸¥à¸°à¹€à¸­à¸µà¸¢à¸”à¸ªà¸ à¸²à¸žà¸­à¸²à¸à¸²à¸¨à¸£à¸²à¸¢à¸«à¹‰à¸­à¸‡",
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

